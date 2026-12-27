# AI Memory OS

A knowledge-graph memory layer for LLMs. Instead of replaying a whole conversation, it extracts facts as typed triples, stores them with validity windows (old facts are superseded, not deleted), and retrieves a small, ranked subgraph under a token budget to answer questions.

## Pipeline
1. `src/extract.js`: LLM extracts triples from a turn (closed vocabulary of 9 relation types)
2. `src/store.js`: persists entities and relations (Prisma + Postgres), dedups, consolidates migrations (`validTo` / `supersedesId`)
3. `src/retrieve.js`: finds entities in the question, ranks facts (direct edges, same-source-sentence boost, IDF-weighted word overlap), fills a token budget
4. `src/answer.js` and `src/baseline.js`: answer from the subgraph vs from the full conversation

## Live demo
https://ai-memory-os-rlpi.onrender.com (free hosting, so the first load can be slow; inputs and daily usage are limited)

## Results (100-turn synthetic conversation, 20 questions, 2 trials)
| Run | Split | Graph acc | Baseline acc | Graph tokens | Baseline tokens |
|---|---|---|---|---|---|
| First | Dev (10) | 80% | 100% | 370 | 1431 |
| First | Test (10) | 80% | 90% | 355 | 1598 |
| After entity-name fix | Dev (10) | 85% | 95% | 386 | 1559 |
| After entity-name fix | Test (10) | 65% | 90% | 374 | 2008 |

Token columns are raw API-reported averages. Some calls reported far more tokens for similar input, for an unknown reason. A typical call in the rerun used 378 vs 1303 input tokens (about 71% fewer).

A later extraction prompt change (an example of a change with a reason) has not been benchmarked yet.

## Known limitations
- Lower accuracy than sending the full history.
- Only the "Project X" / "X" name variation is merged, not other aliases.

Full analysis is in `results-writeup.md`.

## Run
```bash
docker start ai-memory-db
npx tsx src/seed-long-conversation.js   # build the graph (about 84k tokens)
SKIP_SEED=1 npx tsx src/bench.js        # benchmark without reseeding
```
Needs a `.env` with your Groq API key and database URL. The Groq free tier caps this model at 200k tokens per day, so avoid reseeding repeatedly.

`src/bench.js` without `SKIP_SEED=1` deletes all entities and relations in the database in `DATABASE_URL`. The free tier also limits the extraction model to 100 requests per day.
