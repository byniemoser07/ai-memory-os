import { extractTriples } from "./extract.js";
const preload = [
  "Project Orion was created by Anshika and Akarshit.",
  "Orion was built using Node.js and MySQL.",
  "Orion was deployed on AWS.",
  "Orion depends on Stripe for payments.",
  "Orion uses Docker for containerization.",
  "The team introduced an API gateway for Orion.",
  "Orion migrated its CI pipeline from Jenkins to GitHub Actions.",
];
const live = [
  "Orion added Redis for caching.",
  "Orion migrated its logging from the ELK stack to Splunk.",
  "Anshika is the project lead for Orion.",
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (process.argv[2] === "seed") {
  for (const t of preload) {
    const r = await fetch("http://localhost:3000/ingest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: t }) });
    const d = await r.json();
    console.log(`${d.triples_extracted ?? "ERR"} triples (${d.stored_as ?? "?"}): ${t}`);
    await sleep(500);
  }
} else {
  for (const t of [...preload, ...live]) {
    const { triples } = await extractTriples(t);
    console.log(`\n${t}  ->  ${triples.length} triples`);
    triples.forEach((x) => console.log(`   ${x.subject} --${x.relation}--> ${x.object}`));
    await sleep(500);
  }
}
