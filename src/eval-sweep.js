import fs from "fs";
import { extractTriples } from "./extract.js";
import { persistTriples } from "./store.js";
import { retrieveSubgraph } from "./retrieve.js";
import { generateAnswer } from "./answer.js";
import { generateBaselineAnswer } from "./baseline.js";
import { prisma } from "./db.js";

const CHECKPOINTS = [10, 25, 50, 100];
const BUDGET = 120;

const questions = [
  { q: "Why did Alpha migrate to PostgreSQL?", expect: ["relational", "mongodb"] },
  { q: "What cloud platform is Alpha deployed on?", expect: ["aws"] },
  { q: "What did Alpha use before PostgreSQL?", expect: ["mongodb"] },
];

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const judge = (answer, expect) =>
  expect.every((k) => answer.toLowerCase().includes(k));

async function main() {
  await prisma.relation.deleteMany();
  await prisma.entity.deleteMany();

  const rows = [];
  let seeded = 0;
  let extractionTokens = 0;

  for (const n of CHECKPOINTS) {
    for (; seeded < n; seeded++) {
      const { triples, usage } = await extractTriples(turns[seeded]);
      await persistTriples(triples, turns[seeded]);
      extractionTokens += usage.total_tokens;
      await sleep(300);
    }
    console.log(`Seeded ${n} turns. Evaluating...`);

    for (const { q, expect } of questions) {
      const g = await retrieveSubgraph(q, BUDGET);
      const ga = await generateAnswer(q, g.context);
      const ba = await generateBaselineAnswer(q, turns.slice(0, n));
      rows.push({
        turns: n,
        question: q,
        graphTokens: ga.usage.prompt_tokens,
        baselineTokens: ba.usage.prompt_tokens,
        graphCorrect: judge(ga.answer, expect),
        baselineCorrect: judge(ba.answer, expect),
        factsUsed: `${g.factCount}/${g.totalFactsAvailable}`,
        graphAnswer: ga.answer,
        baselineAnswer: ba.answer,
      });
      await sleep(300);
    }
  }

  const summary = CHECKPOINTS.map((n) => {
    const r = rows.filter((x) => x.turns === n);
    const avg = (k) => Math.round(r.reduce((s, x) => s + x[k], 0) / r.length);
    const acc = (k) => `${r.filter((x) => x[k]).length}/${r.length}`;
    return {
      turns: n,
      graphTokens: avg("graphTokens"),
      baselineTokens: avg("baselineTokens"),
      savedPct: (100 * (1 - avg("graphTokens") / avg("baselineTokens"))).toFixed(1) + "%",
      graphAcc: acc("graphCorrect"),
      baselineAcc: acc("baselineCorrect"),
    };
  });

  console.table(summary);
  console.log(`Extraction cost for 100 turns: ${extractionTokens} tokens`);
  fs.writeFileSync("eval-results.json", JSON.stringify({ summary, rows, extractionTokens }, null, 2));
  console.log("Saved eval-results.json");
  await prisma.$disconnect();
}

main();
