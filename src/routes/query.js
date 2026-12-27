import express from "express";
import { retrieveSubgraph } from "../retrieve.js";
import { generateAnswer } from "../answer.js";
import { searchNotes } from "../notes.js";
import { prisma } from "../db.js";

const router = express.Router();

router.post("/query", async (req, res) => {
  const { question, maxTokens } = req.body;
  if (!question || typeof question !== "string" || question.trim().length === 0) {
    return res.status(400).json({ error: "Request body must include a non-empty 'question' field." });
  }
  const budget = Number.isInteger(maxTokens) && maxTokens > 0 ? maxTokens : 120;
  try {
    const retrieval = await retrieveSubgraph(question, budget);
    const notes = await searchNotes(question);
    const parts = [];
    if (retrieval.context) parts.push(retrieval.context);
    if (notes.length) parts.push("Notes (raw sentences):\n" + notes.map((n) => "- " + n).join("\n"));
    if (!parts.length) {
      return res.json({ answer: null, message: "Nothing relevant is stored yet for this question.", entities_found: [], facts: [] });
    }
    const { answer, usage } = await generateAnswer(question, parts.join("\n\n"));
    const sources = await prisma.relation.findMany({ distinct: ["sourceText"], select: { sourceText: true } });
    const historyChars = sources.reduce((n, r) => n + (r.sourceText || "").length, 0);
    res.json({
      answer,
      entities_found: retrieval.entitiesFound,
      facts_used: retrieval.factCount,
      facts_available: retrieval.totalFactsAvailable,
      facts: retrieval.context ? retrieval.context.split("\n") : [],
      notes_used: notes,
      llm_input_tokens: usage.prompt_tokens,
      est_full_history_tokens: Math.ceil(historyChars / 4),
    });
  } catch (err) {
    console.error("Query error:", err);
    res.status(500).json({ error: "Retrieval or answer generation failed.", details: err.message });
  }
});

export default router;
