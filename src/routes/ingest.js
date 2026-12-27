import express from "express";
import { extractTriples } from "../extract.js";
import { persistTriples } from "../store.js";
import { addNote } from "../notes.js";

const router = express.Router();

router.post("/ingest", async (req, res) => {
  const { text } = req.body;
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return res.status(400).json({ error: "Request body must include a non-empty 'text' field." });
  }
  try {
    const { triples, usage } = await extractTriples(text);
    const saved = await persistTriples(triples, text);
    if (triples.length === 0) await addNote(text.trim());
    res.json({
      triples_extracted: triples.length,
      relations_saved: saved.length,
      stored_as: triples.length ? "graph" : "note",
      triples: triples.map((t) => `${t.subject} --${t.relation}--> ${t.object}`),
      token_usage: usage,
    });
  } catch (err) {
    console.error("Ingest error:", err);
    try { await addNote(text.trim()); } catch {}
    res.json({ triples_extracted: 0, relations_saved: 0, stored_as: "note", triples: [], warning: "Extraction failed, saved as a plain note: " + String(err.message).slice(0, 120) });
  }
});

export default router;
