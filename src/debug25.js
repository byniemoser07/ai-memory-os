import { extractTriples } from "./extract.js";
import { persistTriples } from "./store.js";
import { retrieveSubgraph } from "./retrieve.js";
import { generateAnswer } from "./answer.js";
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
const q = "Why did Alpha migrate to PostgreSQL?";
await prisma.relation.deleteMany();
await prisma.entity.deleteMany();
for (const t of coreTurns) {
  const { triples } = await extractTriples(t);
  await persistTriples(triples, t);
}
const g = await retrieveSubgraph(q, 120);
console.log(g.context);
console.log(`\n${g.factCount}/${g.totalFactsAvailable} facts`);
for (let i = 0; i < 3; i++) {
  const a = await generateAnswer(q, g.context);
  console.log("\nANSWER", i + 1, ":", a.answer);
}
await prisma.$disconnect();
