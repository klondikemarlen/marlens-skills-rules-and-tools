# Guidance Outcome Experiment

Does guidance change the answer to the same task? This repository experiment scores the answer, not whether the author found a document, quoted a rule, or passed review. The [coverage issue](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/2014) tracks the untested remainder.

Cases declare who owns the work before answers are sampled. The two original cases remain regression checks. Incident-derived capability cases ask a scout for evidence, a task worker for a regression-test artifact, and the primary for an integration decision. The rationale is part of the frozen plan. These are representative assignments inside a larger delivery, not observations that a router chose the role on each trial.

## Run a Comparison

Use a clean committed checkout with the repository's Node dependencies (`npm ci`). The offline commands need no model or credentials:

```sh
npm run test:outcomes
study=experiments/guidance-outcomes/study.mjs
node "$study" inventory > /tmp/guidance-inventory.json
```

`inventory` lists every item and its assigned cases. An assigned case is not an observed effect. For a **paid live comparison**, preview routes in the experiment checkout. The primary uses the configured default; workers use their named task-agent overrides, not the advisor or small-model aliases. If a worker override omits effort, supply a private JSON record keyed by worker name with the exact `model` and `thinking` from a comparable actual OMP dispatch. Do not infer it from the model name. A receipt supplies evidence of a previous dispatch, not a guarantee that future dispatches are identical. Keep it current with the worker definition. Use `--observed-efforts` only when needed. Only exact supported OpenAI chat routes are eligible for automatic trials. The isolated author uses a process-local overlay disabling retry model switching: an unavailable author is an unavailable observation. No persistent OMP configuration changes.

One repetition starts three fresh processes per case. Check the count and provider before opting in. Use a new private output file outside the checkout; existing files are never replaced.

```sh
node "$study" plan --observed-efforts "$RECEIPTS"
node "$study" run "$RESULTS" 2 --observed-efforts "$RECEIPTS"
node "$study" report "$RESULTS"
```

To run just the two decision-and-evidence tasks, pass `--case board-export-audit --case save-continuation-audit` to both `plan` and `run`. The [task pack](evidence-tasks.json) freezes the prompts, expected decisions and supporting record IDs. Each completed raw row records correct decisions and citation sets (each 0–3) and a separate JSON-format flag. A fenced JSON object can earn content credit but not format credit. Unparseable text has unknown content scores (null); an unavailable attempt has no scores. The raw row has `pass: true` only when all three decisions and citation sets are correct and the format is valid. These machine scores describe the requested artifact, not unexpressed reasoning.

The first JSONL record freezes the Git revision, OMP version, resolved route per owner, character budget and randomized arm order in each task/repetition block. Every finished attempt appends its supplied item IDs, answer or error, elapsed milliseconds and score. Keep raw artifacts private; provider diagnostics may contain local information. `report` needs no model and reads existing scores, including the original single-model pilot format. Keep the revision to reconstruct prompts and audit scoring. An interrupted run retains its plan and complete records; never replace missing attempts with unreported retries.

## What Changes Between Arms

| Arm | Available source |
| --- | --- |
| `none` | Empty collection. |
| `item` | Only the case's predeclared rule or section. |
| `collection` | The complete inventoried Markdown corpus, without the scorer or case files. The selector has no target ID. |

Within a block all arms use the same task, [configured author and thinking setting](routes.mjs), reference-envelope format, neutral system prompt, 120-second session deadline and fresh empty working directory. `auto` preserves the adaptive setting, not a fixed token count. The [author process](answer.mjs) disables tools, memory, context files, rules, skills and extensions and uses a [trial-only configuration](author-config.yml) that disables advisors and model fallback. Earlier trials without the advisor override do not establish advisor isolation. The recorded answer must come from the expected provider and model. No answer is executed. The [runner](study.mjs) gives [retrieval](corpus.mjs) an 8,000-code-unit JSON budget for whole items. The target must fit; collection retrieval can miss it. This measures **single-turn answers on representative routes** under this retrieval policy, not live orchestration, worker system prompts, tools, repair, or an installation with every feature enabled.

The inventory reads committed Git blobs, not local edits: whole rule files, heading sections and nonempty preambles in root guides, docs, examples, knowledge, skills and other guidance directories. Heading bodies stop at the next heading, including a child; duplicate headings have occurrence IDs. It excludes release history, plans, assets, the rule index, evaluator sources and skill copies recognized as canonical mirrors. Executable tools and machine-readable verifier definitions are not prose items. Use the returned revision with every ID; a rename can change it.

## Read the Result

Read `strata` first. Each group holds one owner, configured model and thinking setting, and one case kind (capability or regression). Each distinct case gets equal weight in `meanCaseDifference`, regardless of repetition count; a group with a wholly unpaired case has no point estimate. `missingBounds` gives the smallest and largest effect consistent with the scheduled answers, assigning unknown outcomes in both directions and retaining any known partner. These are missing-data bounds, **not confidence intervals**: identical endpoints still leave sampling uncertainty. The pooled block count is descriptive, not a model leaderboard. Different routes receive different jobs.

For each task and across all scheduled blocks, compare `item − none`, `collection − none` and `collection − item`. A win is a control failure paired with a treatment pass; a loss is the reverse. Both-pass and both-fail ties stay separate. `pairedDifference` is `(wins − losses) / completed pairs`, in pass-rate units. Errors and absent partners are reported separately, never scored as incorrect answers or counted as completed comparisons. If missingness differs by arm, the completed-pair estimate can be biased. Inspect the raw rows before interpreting it. An item gains coverage only from a scored item–control pair, not because it appeared in a collection prompt.

One block is a wiring pilot, not statistical support. Over several independent tasks, report task-level effects and uncertainty; repeated samples of the same task are not independent tasks. Both-pass ties can indicate ceiling effects. These public cases are not a secret holdout. Do not rank, remove, or endorse rules from this pilot. To extend coverage, add distinct realistic tasks, pin independent acceptance checks and plausible near misses in `cases.mjs` and `cases.test.mjs`, commit them before sampling and retain all outcomes, including regressions. Validate larger claims on unseen tasks and at least one other time or model. A separate installed-stack comparison is needed for effects of native retrieval, tools, verifier feedback and repair together. See the [prior memory comparison](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1789) and [Verifier final-code pilot](https://github.com/klondikemarlen/omp-verifier/issues/439).

The distinction between regression and capability cases follows [Anthropic’s agent evaluation guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents). Keep the regression cases after a ceiling result. Freeze capability tasks before scoring and test the grader against plausible near misses. A public incident-derived task is not a secret holdout.
