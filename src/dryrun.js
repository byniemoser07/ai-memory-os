import { extractTriples } from "./extract.js";
const sentences = [
  "Alpha added Sentry for error tracking.",
  "Alpha migrated its logging from the ELK stack to Splunk.",
  "Project Alpha was created by Anshika and Akarshit.",
  "Alpha depends on Stripe for payments.",
];
for (const s of sentences) {
  const { triples } = await extractTriples(s);
  console.log(`\n"${s}"  ->  ${triples.length} triples`);
  triples.forEach((t) => console.log(`   ${t.subject} --${t.relation}--> ${t.object}`));
}
