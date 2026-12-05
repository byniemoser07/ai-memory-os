import fs from "fs";
const FILE = "data/notes.txt";
const STOP = new Set(["the","and","for","did","does","what","why","how","which","who","whom","was","were","are","has","have","use","uses","used","using","with","its","now","that","this","from","into","been","when","where","about","also","than","then","tell","your","can","you","our"]);
const stem = (w) => w.replace(/(ing|ed|es|s|e)$/, "");
const stems = (t) => (t.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w)).map(stem);
export function loadNotes() { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return []; } }
export function addNote(text) {
  fs.mkdirSync("data", { recursive: true });
  const n = loadNotes(); n.push({ text, at: new Date().toISOString() });
  fs.writeFileSync(FILE, JSON.stringify(n, null, 2));
}
export function searchNotes(question, k = 3) {
  const notes = loadNotes(); if (!notes.length) return [];
  const sets = notes.map((n) => new Set(stems(n.text)));
  const q = [...new Set(stems(question))];
  return notes.map((n, i) => {
    let s = 0;
    for (const w of q) if (sets[i].has(w)) s += Math.log(1 + notes.length / sets.filter((x) => x.has(w)).length);
    return { text: n.text, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, k).map((x) => x.text);
}
