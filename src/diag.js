import { prisma } from "./db.js";
const rows = await prisma.relation.findMany({
  where: { OR: [
    { sourceText: { contains: "microservices", mode: "insensitive" } },
    { sourceText: { contains: "deprecated", mode: "insensitive" } },
  ] },
  include: { source: true, target: true },
});
console.log(rows.length ? rows.map((r) => `${r.source.name} --${r.relationType}--> ${r.target.name}  <= "${r.sourceText}"`).join("\n") : "no edges");
await prisma.$disconnect();
