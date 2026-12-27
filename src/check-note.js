import fs from "fs";
import { prisma } from "./db.js";
console.log("note model on client:", typeof prisma.note);
let n = await prisma.note.count();
if (n === 0 && fs.existsSync("data/notes.txt")) {
  const old = JSON.parse(fs.readFileSync("data/notes.txt", "utf8"));
  for (const o of old) await prisma.note.create({ data: { text: o.text } });
  n = await prisma.note.count();
  console.log("imported old notes from data/notes.txt");
}
console.log("notes in database:", n);
await prisma.$disconnect();
