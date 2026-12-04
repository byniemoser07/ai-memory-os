import { retrieveSubgraph } from "./retrieve.js";
import { prisma } from "./db.js";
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
const has = (text, expect) => expect.every((k) => text.toLowerCase().includes(k));
console.log(`Relations in DB: ${await prisma.relation.count()}`);
for (const b of bench.filter((x) => x.split === "dev")) {
  const g = await retrieveSubgraph(b.q, 120);
  console.log(`${has(g.context, b.expect) ? "ok  " : "MISS"} ${g.factCount}/${g.totalFactsAvailable} | ${b.q}`);
}
await prisma.$disconnect();
