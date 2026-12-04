import { retrieveSubgraph } from "./retrieve.js";
import { prisma } from "./db.js";

const misses = [
  { q: "What caching does Alpha use?", expect: ["redis"] },
  { q: "How does Alpha handle authentication now?", expect: ["auth0"] },
  { q: "Why did Alpha move its CI pipeline to Jenkins?", expect: ["control"] },
];

for (const m of misses) {
  // huge budget = the full ranked candidate list, in ranked order
  const full = await retrieveSubgraph(m.q, 100000);
  const lines = full.context.split("\n");
  console.log("\nQ:", m.q);
  console.log("entities matched:", full.entitiesFound.join(", "), "| pool size:", full.totalFactsAvailable);
  for (const k of m.expect) {
    const ranks = lines
      .map((l, i) => (l.toLowerCase().includes(k) ? i + 1 : null))
      .filter(Boolean);
    console.log(`  "${k}" rank in candidate pool:`, ranks.length ? ranks.join(", ") : "NOT IN POOL");
    const rows = await prisma.relation.findMany({
      where: {
        OR: [
          { source: { name: { contains: k, mode: "insensitive" } } },
          { target: { name: { contains: k, mode: "insensitive" } } },
        ],
      },
      include: { source: true, target: true },
      take: 6,
    });
    console.log(
      `  "${k}" edges in DB:`,
      rows.length
        ? rows.map((r) => `${r.source.name} --${r.relationType}--> ${r.target.name}`).join(" | ")
        : "none"
    );
  }
}
await prisma.$disconnect();
