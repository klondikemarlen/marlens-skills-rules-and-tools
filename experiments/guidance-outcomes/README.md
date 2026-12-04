# Guidance Outcome Experiment

Does guidance change the answer to the same task? This repository experiment scores the answer, not whether the author found a document, quoted a rule, or passed review. It starts with two tasks: produce a usable container QA plan, and replace flaky warehouse assertions without weakening their guarantees. The [coverage issue](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/2014) tracks the untested remainder.

## Run a Comparison

Use a clean committed checkout with the repository's Node dependencies (`npm ci`). The offline commands need no model or credentials:

```sh
npm run test:outcomes
study=experiments/guidance-outcomes/study.mjs
node "$study" inventory > /tmp/guidance-inventory.json
```

`inventory` lists every item and its assigned cases. An assigned case is not an observed effect. For a **paid live comparison**, use an explicitly authorized, exact OMP provider/model selector. One repetition starts three fresh processes per case. Pick a new private file outside the checkout; the runner refuses to replace it.

```sh
node "$study" run "$MODEL" "$RESULTS" 1
node "$study" report "$RESULTS"
```

The first JSONL record freezes the Git revision, OMP version, model, character budget and randomized order in each task/repetition block. Every finished attempt appends its supplied item IDs, answer or error, elapsed milliseconds and score. Keep raw artifacts private; provider diagnostics may contain local information. `report` needs no model and reads existing scores; keep the revision to reconstruct prompts and audit scoring. An interrupted run retains its plan and complete records; do not silently replace missing attempts with retries.

## What Changes Between Arms

| Arm | Available source |
| --- | --- |
| `none` | Empty collection. |
| `item` | Only the case's predeclared rule or section. |
| `collection` | The complete inventoried Markdown corpus, without the scorer or case files. The selector has no target ID. |

All arms use the same task, reference-envelope format, neutral system prompt, low reasoning setting, 120-second session deadline and fresh empty working directory. OMP loads no tools, memory, context files, rules, skills or extensions. No answer is executed. Retrieval selects whole items with lexical overlap and deterministic ties under the same 8,000-code-unit JSON budget. The single target must fit; the collection arm can miss it. The estimate is for **the collection under this retrieval policy**. It is not the effect of inserting every page into a prompt or enabling every plugin feature on a workstation.

The inventory reads committed Git blobs, not local edits: whole rule files, heading sections and nonempty preambles in root guides, docs, examples, knowledge, skills and other guidance directories. Heading bodies stop at the next heading, including a child; duplicate headings have occurrence IDs. It excludes release history, plans, assets, the rule index, evaluator sources and skill copies recognized as canonical mirrors. Executable tools and machine-readable verifier definitions are not prose items. Use the returned revision with every ID; a rename can change it.

## Read the Result

For each task and across all scheduled blocks, compare `item − none`, `collection − none` and `collection − item`. A win is a control failure paired with a treatment pass; a loss is the reverse. Both-pass and both-fail ties stay separate. `pairedDifference` is `(wins − losses) / completed pairs`, in pass-rate units. Errors and absent partners are reported separately, never scored as incorrect answers or counted as completed comparisons. If missingness differs by arm, the completed-pair estimate can be biased. Inspect the raw rows before interpreting it. An item gains coverage only from a scored item–control pair, not because it appeared in a collection prompt.

One block is a wiring pilot, not statistical support. Over several independent tasks, report task-level effects and uncertainty; repeated samples of the same task are not independent tasks. Both-pass ties can indicate ceiling effects. These public cases are not a secret holdout. Do not rank, remove, or endorse rules from this pilot. To extend coverage, add distinct realistic tasks, pin independent acceptance checks and plausible near misses in `cases.mjs` and `cases.test.mjs`, commit them before sampling and retain all outcomes, including regressions. Validate larger claims on unseen tasks and at least one other time or model. A separate installed-stack comparison is needed for effects of native retrieval, tools, verifier feedback and repair together. See the [prior memory comparison](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1789) and [Verifier final-code pilot](https://github.com/klondikemarlen/omp-verifier/issues/439).
