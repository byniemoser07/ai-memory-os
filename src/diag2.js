import { prisma } from "./db.js";
const names = await prisma.entity.findMany({
  where: { OR: [{ name: { contains: "anshika", mode: "insensitive" } }, { name: { contains: "akarshit", mode: "insensitive" } }] },
});
console.log("Matching entities:", names.length ? names.map((n) => n.name).join(", ") : "none");
const rows = await prisma.relation.findMany({ orderBy: { validFrom: "desc" }, take: 6, include: { source: true, target: true } });
rows.forEach((r) => console.log(r.validFrom.toISOString(), `${r.source.name} --${r.relationType}--> ${r.target.name}`));
await prisma.$disconnect();
