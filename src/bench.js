import fs from "fs";
import { extractTriples } from "./extract.js";
import { persistTriples } from "./store.js";
import { retrieveSubgraph } from "./retrieve.js";
import { generateAnswer } from "./answer.js";
import { generateBaselineAnswer } from "./baseline.js";
import { prisma } from "./db.js";
const coreTurns = [
  "Project Alpha was created using Python and MongoDB.",
  "Alpha was deployed on AWS shortly after launch.",
  "The team also started Project Zeta, a separate internal tool built with Rust.",
  "Zeta uses PostgreSQL from the start.",
  "Alpha's team added a logging service using the ELK stack.",
  "The team migrated Alpha from MongoDB to PostgreSQL because relational queries were becoming difficult to manage.",
  "Redis was added to Alpha for caching purposes.",
  "Zeta was deployed on Google Cloud Platform.",
  "The team introduced a microservices architecture for Alpha to improve scalability.",
  "Alpha's authentication was migrated from custom JWT handling to Auth0.",
  "Zeta added a Redis cache as well, separate from Alpha's.",
  "The team wrote unit tests for Alpha using Jest.",
  "Alpha's CI pipeline was set up using GitHub Actions.",
  "Zeta's CI pipeline uses CircleCI instead.",
  "Alpha added rate limiting using a token bucket algorithm.",
  "The team deprecated Zeta due to low internal adoption.",
  "Alpha introduced a GraphQL API layer on top of its existing REST endpoints.",
  "Alpha's PostgreSQL database was later sharded across three nodes for scale.",
  "The team added Prometheus and Grafana for monitoring Alpha.",
  "Alpha's microservices were containerized using Docker.",
  "The team orchestrated Alpha's containers using Kubernetes.",
  "Alpha migrated its CI pipeline from GitHub Actions to Jenkins for more control.",
  "A new caching layer using Memcached was evaluated but ultimately rejected in favor of keeping Redis.",
  "Alpha's team adopted a trunk-based development workflow.",
  "The team documented Alpha's architecture in a shared wiki for onboarding.",
];

const projects = ["Beta", "Gamma", "Delta", "Omega", "Sigma", "Kappa", "Theta"];
const techs = ["Django", "Flask", "Spring Boot", "Elasticsearch", "Kafka",
  "RabbitMQ", "Cassandra", "MySQL", "Terraform", "Nginx", "Celery", "Vue"];
const clouds = ["AWS", "Azure", "Google Cloud Platform"];
const purposes = ["search", "monitoring", "queuing", "caching"];

function fillerTurn(i) {
  const p = projects[i % projects.length];
  const a = techs[i % techs.length];
  const b = techs[(i * 5 + 3) % techs.length];
  const c = clouds[i % clouds.length];
  const purpose = purposes[i % purposes.length];
  switch (i % 6) {
    case 0: return `Project ${p} was created using ${a} and ${b}.`;
    case 1: return `${p} was deployed on ${c}.`;
    case 2: return `The team added ${a} to ${p} for ${purpose}.`;
    case 3: return `${p} uses PostgreSQL for its reporting data.`;
    case 4: return `The team added ${b} to Alpha for ${purpose}.`;
    default: return `${p} migrated from ${a} to ${b} because query costs kept rising.`;
  }
}

const turns = [...coreTurns];
for (let i = 0; turns.length < 100; i++) turns.push(fillerTurn(i));

const BUDGET = 120;
const TRIALS = 2;

const bench = [
  // DEV: we may look at failures and tune retrieval against these
  { split: "dev", q: "Why did Alpha migrate to PostgreSQL?", expect: ["relational", "mongodb"] },
  { split: "dev", q: "What cloud platform is Alpha deployed on?", expect: ["aws"] },
  { split: "dev", q: "What did Alpha use before PostgreSQL?", expect: ["mongodb"] },
  { split: "dev", q: "What caching does Alpha use?", expect: ["redis"] },
  { split: "dev", q: "What does Alpha use for monitoring?", expect: ["prometheus", "grafana"] },
  { split: "dev", q: "How does Alpha handle authentication now?", expect: ["auth0"] },
  { split: "dev", q: "What CI tool does Alpha use now?", expect: ["jenkins"] },
  { split: "dev", q: "What CI tool did Alpha use before Jenkins?", expect: ["github actions"] },
  { split: "dev", q: "Why did Alpha move its CI pipeline to Jenkins?", expect: ["control"] },
  { split: "dev", q: "Which database does Zeta use?", expect: ["postgresql"] },
  // TEST: frozen. Do not tune against these. Run once at the end.
  { split: "test", q: "What container orchestration does Alpha use?", expect: ["kubernetes"] },
  { split: "test", q: "What did Alpha's authentication use before Auth0?", expect: ["jwt"] },
  { split: "test", q: "How did Alpha implement rate limiting?", expect: ["token bucket"] },
  { split: "test", q: "What testing framework does Alpha use?", expect: ["jest"] },
  { split: "test", q: "What cloud platform is Zeta deployed on?", expect: ["google cloud"] },
  { split: "test", q: "Why was Zeta deprecated?", expect: ["adoption"] },
  { split: "test", q: "What API layer did Alpha add on top of its REST endpoints?", expect: ["graphql"] },
  { split: "test", q: "What logging stack does Alpha use?", expect: ["elk"] },
  { split: "test", q: "Why did the team introduce microservices for Alpha?", expect: ["scalab"] },
  { split: "test", q: "What CI tool does Zeta use?", expect: ["circleci"] },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function retry(fn) {
  for (let i = 0; i < 30; i++) {
    try { return await fn(); }
    catch (e) {
      if (e.status !== 429) throw e;
      console.log("Rate limited, waiting 5 min before retrying...");
      await sleep(5 * 60 * 1000);
    }
  }
  throw new Error("still rate limited after 30 retries");
}
const has = (text, expect) =>
  expect.every((k) => text.toLowerCase().includes(k));

async function main() {
  if (!process.env.SKIP_SEED) {
    await prisma.relation.deleteMany();
    await prisma.entity.deleteMany();
    for (const [i, t] of turns.entries()) {
      const { triples } = await retry(() => extractTriples(t));
      await persistTriples(triples, t);
      await sleep(300);
      if ((i + 1) % 25 === 0) console.log(`Seeded ${i + 1}/${turns.length} turns`);
    }
  }

  const results = [];
  for (const b of bench) {
    const g = await retrieveSubgraph(b.q, BUDGET);
    const retrieved = has(g.context, b.expect);
    let gOk = 0, bOk = 0, gTok = 0, bTok = 0;
    const gAnswers = [];
    for (let t = 0; t < TRIALS; t++) {
      const ga = await retry(() => generateAnswer(b.q, g.context));
      const ba = await retry(() => generateBaselineAnswer(b.q, turns));
      if (has(ga.answer, b.expect)) gOk++;
      if (has(ba.answer, b.expect)) bOk++;
      gTok += ga.usage.prompt_tokens;
      bTok += ba.usage.prompt_tokens;
      gAnswers.push(ga.answer);
      await sleep(300);
    }
    results.push({
      ...b, retrieved, gOk, bOk,
      gTok: Math.round(gTok / TRIALS), bTok: Math.round(bTok / TRIALS),
      context: g.context, gAnswers,
    });
  }

  const summary = ["dev", "test"].map((s) => {
    const r = results.filter((x) => x.split === s);
    const n = r.length;
    const sum = (k) => r.reduce((a, x) => a + x[k], 0);
    return {
      split: s,
      questions: n,
      retrievalHit: `${r.filter((x) => x.retrieved).length}/${n}`,
      graphAcc: (sum("gOk") / (n * TRIALS) * 100).toFixed(0) + "%",
      baselineAcc: (sum("bOk") / (n * TRIALS) * 100).toFixed(0) + "%",
      graphTok: Math.round(sum("gTok") / n),
      baselineTok: Math.round(sum("bTok") / n),
    };
  });
  console.table(summary);

  console.log("\nDEV details (retrieved = needed fact reached the LLM):");
  for (const r of results.filter((x) => x.split === "dev")) {
    console.log(
      `${r.retrieved ? "ok  " : "MISS"} graph ${r.gOk}/${TRIALS} base ${r.bOk}/${TRIALS} | ${r.q}`
    );
  }
  fs.writeFileSync("bench-results.json", JSON.stringify({ summary, results }, null, 2));
  console.log("\nTest details saved to bench-results.json (not printed on purpose).");
  await prisma.$disconnect();
}

main();
