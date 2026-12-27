import "dotenv/config";
import Groq from "groq-sdk";
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const BASE = "You are a helpful, concise assistant. Answer in 2-4 sentences.";
const WITH_MEMORY = `${BASE}
You have a long-term memory of the user's projects and team, listed under MEMORY below.
- Treat MEMORY as true for anything about the user's own projects, people and tools. Facts marked [superseded] are history, not current.
- Combine related facts into one explanation. For example, if MEMORY says X migrated_from A, X migrated_to B, and X used_for C (or B used_for C), explain that X moved from A to B for C. Only say nothing is stored if no relevant fact is present.
- For anything not in MEMORY, answer from general knowledge, but never invent facts about the user's projects or people.
- If the user asks about their own projects or people and MEMORY has nothing relevant, say you have nothing stored about it.`;
const NO_MEMORY = `${BASE}
You have no memory of this user, their projects or their team. If asked about them, say you do not know.`;
export async function chatReply(message, history, memory) {
  const system = memory ? `${WITH_MEMORY}\n\nMEMORY:\n${memory}` : NO_MEMORY;
  const r = await groq.chat.completions.create({
    model: "openai/gpt-oss-120b",
    reasoning_effort: "low",
    messages: [{ role: "system", content: system }, ...history, { role: "user", content: message }],
  });
  return { answer: r.choices[0].message.content, tokens: r.usage.prompt_tokens };
}
