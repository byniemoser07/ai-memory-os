import express from "express";
import { retrieveSubgraph } from "../retrieve.js";
import { searchNotes } from "../notes.js";
import { chatReply } from "../chat.js";

const router = express.Router();
const clean = (h) =>
  (Array.isArray(h) ? h : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-6);

router.post("/chat", async (req, res) => {
  const { message, history_plain, history_memory } = req.body;
  if (!message || typeof message !== "string" || message.trim().length === 0) {
    return res.status(400).json({ error: "Request body must include a non-empty 'message' field." });
  }
  try {
    const r = await retrieveSubgraph(message, 150);
    const notes = await searchNotes(message);
    const memory = [r.context, notes.length ? "Notes:\n" + notes.map((n) => "- " + n).join("\n") : ""].filter(Boolean).join("\n\n");
    const [mem, plain] = await Promise.all([
      chatReply(message, clean(history_memory), memory),
      chatReply(message, clean(history_plain), ""),
    ]);
    res.json({
      with_memory: mem.answer,
      without_memory: plain.answer,
      entities_found: r.entitiesFound,
      facts: r.context ? r.context.split("\n") : [],
      notes_used: notes,
      tokens_with_memory: mem.tokens,
      tokens_plain: plain.tokens,
    });
  } catch (err) {
    console.error("Chat error:", err);
    res.status(500).json({ error: "Chat failed.", details: err.message });
  }
});

export default router;
