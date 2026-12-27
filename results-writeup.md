# AI Memory OS: Results, Error Analysis, Limitations

## Results

Setup: a 100-turn synthetic engineering conversation (Project Alpha plus other projects as noise), 20 questions (10 dev, 10 held-out test), 2 trials per question. Graph extraction used gpt-oss-20b; answers for both systems used gpt-oss-120b, with a 120-token retrieval budget for the graph.

| Split | Questions | Retrieval hit | Graph accuracy | Baseline accuracy | Graph input tokens | Baseline input tokens |
|---|---|---|---|---|---|---|
| Dev | 10 | 9/10 | 80% | 100% | 370 | 1431 |
| Test (held out) | 10 | 8/10 | 80% | 90% | 355 | 1598 |

- Graph retrieval used about 74-78% fewer input tokens per query than sending the full history.
- Accuracy was slightly lower for the graph (80% vs 90-100%). With 20 questions and 2 trials, the difference is not statistically meaningful.
- An earlier sweep with gpt-oss-20b (3 questions per size) showed graph cost flat at about 380 tokens from 10 to 100 turns, while baseline cost grew linearly. Savings were about 1-4% at 10 turns, about 34% at 25, about 53% at 50 and about 70% at 100.
- Building the graph cost about 84k extraction tokens for 100 turns (83.6k and 84.2k in two runs), so the graph pays back after roughly 70-80 queries.
- Accuracy is scored by keyword match, not by a human or LLM judge.

## Rerun after the entity-name fix

"Project X" and "X" are now stored as one entity. The graph was rebuilt and the same questions were run again.

| Split | Retrieval hit | Graph accuracy | Baseline accuracy | Graph input tokens | Baseline input tokens |
|---|---|---|---|---|---|
| Dev | 9/10 | 85% | 95% | 386 | 1559 |
| Test | 9/10 | 65% | 90% | 374 | 2008 |

Test accuracy for the graph fell from 80% to 65%. The cause is not known; extraction is not deterministic and only one rerun was made. Some API calls reported far more input tokens for similar input, so raw token averages are unreliable. A typical call used 378 (graph) vs 1303 (baseline), about 71% fewer.

After this rerun, an example of a change with a reason was added to the extraction prompt, prompted by the dev question about Jenkins. It captured the reason in single tests but has not been benchmarked.

## Error analysis (first run)

The graph answered all 16 non-causal questions (what / which / before-after) correctly in both trials. All 4 failures were causal "why" questions, which the baseline answered correctly:

| Question | Failure stage | Cause |
|---|---|---|
| Why migrate to PostgreSQL? | Generation | The reason was retrieved but stored as a terse `used_for relational queries` edge; the model said no reason was stated. |
| Why move CI to Jenkins? | Extraction (confirmed) | The stated reason ("more control") has no edge in the graph. |
| Why was Zeta deprecated? | Extraction (confirmed) | No edge stores the deprecation turn. |
| Why introduce microservices for Alpha? | Retrieval (likely) | The reason edge exists but attaches to "microservices architecture", not Alpha. Substring entity matching missed the entity because the question says "microservices". |

Takeaway: structured memory stores what happened more reliably than why it happened.

## Limitations

- Data and questions are synthetic and written by the authors; the sample is small.
- Retrieval heuristics were tuned on the same conversation that the test questions come from. The test questions themselves were not used for tuning. The test set has now been run twice, with a code change in between.
- A closed vocabulary of 9 relation types keeps extraction consistent but drops facts such as deprecation and rationale. Extraction is not fully deterministic.
- Consolidation handles only migration pairs, with no general conflict resolution or forgetting.
- Entity matching is a substring match; retrieval ranking is a heuristic (graph structure, same-source-sentence boost, IDF-weighted word overlap).
- Extraction used gpt-oss-20b, benchmark answers used gpt-oss-120b, and the earlier sweep used the 20B, so those tables are not directly comparable.
- An earlier hand-written hosting rule was removed; that question still passed without it.

## Future work

- Store causal links explicitly (a because-style relation, or the source sentence attached to each fact).
- Move to an open or learned relation vocabulary.
- Add embedding-based entity matching and one-hop neighbor expansion.
- Add general consolidation and forgetting.
- Build a larger benchmark with an LLM judge, and measure run-to-run variance.
