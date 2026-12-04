# AI Memory OS

A knowledge-graph memory layer for LLMs. Instead of replaying a whole conversation, it extracts facts as typed triples, stores them with validity windows (old facts are superseded, not deleted), and retrieves a small, ranked subgraph under a token budget to answer questions.

## Pipeline
1. `src/extract.js`: LLM extracts triples from a turn (closed vocabulary of 9 relation types)
2. `src/store.js`: persists entities and relations (Prisma + Postgres), dedups, consolidates migrations (`validTo` / `supersedesId`)
3. `src/retrieve.js`: finds entities in the question, ranks facts (direct edges, same-source-sentence boost, IDF-weighted word overlap), fills a token budget
4. `src/answer.js` and `src/baseline.js`: answer from the subgraph vs from the full conversation

## Results (100-turn synthetic conversation, 20 questions, 2 trials)
| Split | Graph acc | Baseline acc | Graph tokens | Baseline tokens |
|---|---|---|---|---|
| Dev (10) | 80% | 100% | 370 | 1431 |
| Test (10, held out) | 80% | 90% | 355 | 1598 |

About 75% fewer input tokens per query. The graph answered all lookup questions correctly and failed all four causal "why" questions. Full analysis and limitations are in `results-writeup.md`.

## Run
```bash
docker start ai-memory-db
npx tsx src/seed-long-conversation.js   # build the graph (about 84k tokens)
SKIP_SEED=1 npx tsx src/bench.js        # benchmark without reseeding
```
Needs a `.env` with your Groq API key and database URL. The Groq free tier caps this model at 200k tokens per day, so avoid reseeding repeatedly.
