import express from "express";
import { retrieveSubgraph } from "../retrieve.js";
import { generateAnswer } from "../answer.js";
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

    if (retrieval.entitiesFound.length === 0) {
      return res.json({
        answer: null,
        message: "No known entities were found in the question, so nothing was retrieved.",
        entities_found: [],
      });
    }

    const { answer, usage } = await generateAnswer(question, retrieval.context);

    // rough size of replaying the whole stored history (chars / 4), for comparison only
    const sources = await prisma.relation.findMany({
      distinct: ["sourceText"],
      select: { sourceText: true },
    });
    const historyChars = sources.reduce((n, r) => n + (r.sourceText || "").length, 0);

    res.json({
      answer,
      entities_found: retrieval.entitiesFound,
      facts_used: retrieval.factCount,
      facts_available: retrieval.totalFactsAvailable,
      facts: retrieval.context.split("\n"),
      llm_input_tokens: usage.prompt_tokens,
      est_full_history_tokens: Math.ceil(historyChars / 4),
    });
  } catch (err) {
    console.error("Query error:", err);
    res.status(500).json({ error: "Retrieval or answer generation failed.", details: err.message });
  }
});

export default router;
