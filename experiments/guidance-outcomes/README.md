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

`inventory` lists every item and its assigned cases. An assigned case is not an observed effect. For a **paid live comparison**, preview routes in the experiment checkout. The primary uses the configured default; workers use their named task-agent overrides, not the advisor or small-model aliases. If a worker override omits effort, supply a private JSON record keyed by worker name with the exact `model` and `thinking` from a comparable actual OMP dispatch. Do not infer it from the model name. A receipt supplies evidence of a previous dispatch, not a guarantee that future dispatches are identical. Keep it current with the worker definition. Use `--observed-efforts` only when needed. Only exact supported OpenAI chat routes are eligible for automatic trials. The isolated author uses a process-local overlay; an unavailable author is an unavailable observation. No persistent OMP configuration changes.

One repetition starts three fresh processes per case. Check the count and provider before opting in. Use a new private output file outside the checkout; existing files are never replaced.

```sh
node "$study" plan --observed-efforts "$RECEIPTS"
node "$study" run "$RESULTS" 2 --observed-efforts "$RECEIPTS"
node "$study" report "$RESULTS"
```

To run just the two decision-and-evidence tasks, pass `--case board-export-audit --case save-continuation-audit` to both `plan` and `run`. The [task pack](evidence-tasks.json) freezes the prompts, expected decisions and supporting record IDs. Each completed raw row records correct decisions and citation sets (each 0–3) and a separate JSON-format flag. A fenced JSON object can earn content credit but not format credit. Unparseable text has unknown content scores (null); an unavailable attempt has no scores. The raw row has `pass: true` only when all three decisions and citation sets are correct and the format is valid. These machine scores describe the requested artifact, not unexpressed reasoning.

The first JSONL record freezes the run ID, Git revision, OMP version, resolved route per owner, character budget, planned ordered item IDs, and randomized arm order in each task/repetition block. Every finished attempt appends its supplied item IDs, answer or error, elapsed milliseconds and score. Keep raw artifacts private; provider diagnostics may contain local information. `report` needs no model and reads existing scores, including the original single-model pilot format. Keep the revision to reconstruct prompts and audit scoring. An interrupted run retains its plan and complete records; never replace missing attempts with unreported retries.

When independent evidence identifies an exact provider snapshot for the selected route, pass `--observed-snapshots FILE` to `plan` and `run`. Like effort receipts, this is a private JSON object keyed by role; each supplied entry has `model` (the resolved selector) and `snapshot` (the independently identified snapshot). Retain its source alongside the raw run. Do not guess a snapshot from an alias or use a historical receipt as proof when that alias may have changed. Omit an entry when no stable identity is known.

## Isolate a Guidance Change

Use one controlled comparison rather than treating changes to retrieved text as evidence of a rule's effect. Select the exact committed item IDs from `inventory`. For two optional items, write a JSON recipe with an ordered `layout` that contains both items and a `factors` array with their IDs in comparison order:

```json
{
  "layout": ["BACKGROUND_ITEM", "FIRST_RULE", "SECOND_RULE"],
  "factors": ["FIRST_RULE", "SECOND_RULE"]
}
```

The four arms deliver the same background, with neither factor, the first only, the second only, or both. They keep every other item in relative order. To compare alternate wording instead, replace `factors` with `"rewrite": {"target": "FIRST_RULE", "text": "Candidate wording"}`. The two arms replace only that slot; the candidate receives a content-specific identity. No arm reruns retrieval, fills space with other items, or truncates text to make an oversize recipe fit.

```sh
node "$study" plan --case "$CASE_ID" --controlled "$RECIPE"
# Only after explicit opt-in to paid attempts:
node "$study" run "$RESULTS" 1 --case "$CASE_ID" --controlled "$RECIPE"
node "$study" report "$RESULTS"
```

Archive the chosen recipe and task/scorer revision before sampling. The recorded run freezes the roles, items, budget, comparison identities, and randomized arm order before the first attempt. Read `first-background` and `both-second` within each complete factorial block to see what adding the first rule changed without and with the second. `interaction` is the second effect minus the first. The report shows each incomplete block and withholds its interaction; a matrix can still report an individually paired marginal comparison without claiming an interaction. Offline fixtures are not live evidence. Do not use these experiments to switch off mandatory safeguards in an installed stack.

## Compare Evidence Across Runs

Build a sparse matrix from private JSONL receipts. The command rebuilds a read-only view in an in-memory SQLite index; no persistent database, model selection, or inference is required.

```sh
node "$study" matrix "$FIRST_RUN" "$SECOND_RUN" --model openai-codex/example-model
node "$study" matrix "$FIRST_RUN" "$SECOND_RUN" --item "$RULE_ID"
node "$study" matrix "$FIRST_RUN" "$SECOND_RUN" --cell "$CELL_ID"
```

Repeat `--item` in delivery order for the exact combination. An isolated item and the same item inside a retrieved collection are different comparisons; a retrieved bundle gets no member-by-member credit. Compare within cells: they keep the exact model, effort, role, task kind, task/scorer/guidance revisions, and delivery methods and ordered IDs. The runner's frozen repository revision identifies its tasks, scorer, and guidance when there are no separate revisions. Unknown fields stay `null`. If the snapshot, effort, or versioned inputs are unknown, the matrix won't pool those effects across runs even when selectors match.

Read the signed paired difference with wins, losses, both-pass ties, both-fail ties, unavailable pairs, distinct tasks, and repeats. An all-tie result differs from an absent cell, and a scheduled cell can have no completed pairs. Each contribution has the run, zero-based block, task, paired outcome, and observed versus planned delivery. Exact legacy copies are deduplicated; earlier and later append-only receipts with the same current run ID use the longer receipt. Legacy logs without a run ID cannot establish whether two different receipts are prefixes of the same run. The matrix does not retain file paths, prompts, answers, or provider diagnostics. Review its guidance IDs and classification evidence before sharing.

### Compare Capability Classes

Select a dated, versioned JSON mapping explicitly with `--capabilities FILE`. Keep earlier mapping files with the analysis so replay after retirement or reclassification uses the same evidence. A mapping entry names an exact `model`, `snapshot`, task `kind`, capability `class`, `hosting`, and independent `evidence` reference:

```json
{
  "version": "fixture-v1",
  "asOf": "2026-12-22",
  "entries": [
    {
      "model": "fixtures/local-model",
      "snapshot": "v1",
      "kind": "capability",
      "class": "large",
      "hosting": "local",
      "evidence": "Synthetic integration assessment for the offline replay only"
    }
  ]
}
```

Before looking at guidance effects, freeze comparable representative tasks and their pass criteria for the task kind. Record the repeatable independent assessment supporting each exact snapshot's highest demonstrated level: **tiny** for a well-specified mechanical transformation, **small** for scoped evidence retrieval with an independently verifiable answer, **medium** for a correct bounded implementation against runnable acceptance cases, **large** for resolving ambiguous constraints across boundaries with independent integration proof. These are work-relative levels, not marketing names, parameter counts, pricing, or configured roles. Don't infer a level from a missing or retired model; leave it `unclassified` if exact identity or evidence is unavailable. `--hosting local|hosted|unknown` filters independently of class. A mapping can record known hosting with an `unclassified` capability.

The class view puts matched within-model effects side by side, retaining distinct model snapshots, tasks, repeats, missing pairs, and opposing signs. It does not pool different revisions, roles, efforts, task sets, or delivered guidance, and it never turns repeated runs on one model into class-wide evidence. The example mapping is synthetic; it establishes neither a production capability claim nor a route change.

### Recheck a Recommendation on a Replacement Model

Treat an older model's result as a hypothesis about the replacement. Choose one exact guidance contrast and two frozen cases in the same task family: a reference case already represented in the historical matrix, and an independent held-out case not used to make the prediction. Record the replacement's exact model, snapshot, effort, and capability evidence before observing any replacement outcomes.

Prepare a historical matrix with the dated capability mapping. Before collecting or opening replacement results, save a registration:

```sh
node experiments/guidance-outcomes/model-replacement.mjs freeze "$SPEC" "$HISTORICAL_MATRIX" "$REGISTRATION"
```

Use these fields in the spec:

| Field          | Required Contents                                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `evidenceKind` | `observed` for real records, or `fixture` for synthetic rehearsal.                                                                                                 |
| `target`       | `model`, `snapshot`, `thinking`, `capability`, `capabilityEvidence`.                                                                                               |
| `comparison`   | Matrix `design`, `kind`, `role`, `taskRevision`, `scorerRevision`, `guidanceRevision`, and exact ordered `treatment` and `control` objects (`method` and `items`). |
| `cases`        | `family`, `reference` case ID, and a distinct `heldOut` case ID.                                                                                                   |
| `policy`       | `minimumPairs` per case (at least two), positive `minimumEffect` magnitude, and `maximumLosses` allowed against the recommended arm.                               |

The registration preserves the matched source cells, mapping version, comparison, thresholds, and prediction. It excludes the replacement snapshot and source cells containing the held-out case, even when old and new snapshots share a selector. It refuses to nominate an effect without consistent historical evidence. Keep the registration and its fingerprint in an independently dated review record; a fingerprint alone does not establish that it preceded sampling.

If a paid controlled comparison is approved, run only the replacement with its exact registered effort and the same cases, versions, and variants. The old model does not need to be available. Build a separate matrix from the replacement receipts and compare:

```sh
node experiments/guidance-outcomes/model-replacement.mjs compare "$REGISTRATION" "$REPLACEMENT_MATRIX"
```

Agreement on both cases is `held`; adequate opposite effects on both are `reversed`. Missing attempts, unknown snapshots, changes in versioned inputs, contradictory case effects, or ties below the registered threshold are `inconclusive`. Keep the current guidance in those cases and use the retest list. A result is report-only: it does not change guidance, mandatory checks, route configuration, or provider permissions. The offline tests use synthetic agreement and reversal, not model-performance evidence.

## What Changes Between Arms

| Arm          | Available source                                                                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| `none`       | Empty collection.                                                                                          |
| `item`       | Only the case's predeclared rule or section.                                                               |
| `collection` | The complete inventoried Markdown corpus, without the scorer or case files. The selector has no target ID. |

Within a block all arms use the same task, [configured author and thinking setting](routes.mjs), reference-envelope format, neutral system prompt, 120-second session deadline and fresh empty working directory. `auto` preserves the adaptive setting, not a fixed token count. The [author process](answer.mjs) disables tools, memory, context files, rules, skills and extensions and uses a [trial-only configuration](author-config.yml) that disables advisors, model fallback, and unexpected-stop detection. Smart stop detection can classify a complete answer as unfinished and start another response. Trials predating these overrides do not establish equivalent isolation; multiple completed assistant messages remain inadmissible. The recorded answer must come from the expected provider and model. No answer is executed. The [runner](study.mjs) gives [retrieval](corpus.mjs) an 8,000-code-unit JSON budget for whole items. The target must fit; collection retrieval can miss it. This measures **single-turn answers on representative routes** under this retrieval policy, not live orchestration, worker system prompts, tools, repair, or an installation with every feature enabled.

The inventory reads committed Git blobs, not local edits: whole rule files, heading sections and nonempty preambles in root guides, docs, examples, knowledge, skills and other guidance directories. Heading bodies stop at the next heading, including a child; duplicate headings have occurrence IDs. It excludes release history, plans, assets, the rule index, evaluator sources and skill copies recognized as canonical mirrors. Executable tools and machine-readable verifier definitions are not prose items. Use the returned revision with every ID; a rename can change it.

## Read the Result

Read `strata` first. Each group holds one owner, configured model and thinking setting, and one case kind (capability or regression). Each distinct case gets equal weight in `meanCaseDifference`, regardless of repetition count; a group with a wholly unpaired case has no point estimate. `missingBounds` gives the smallest and largest effect consistent with the scheduled answers, assigning unknown outcomes in both directions and retaining any known partner. These are missing-data bounds, **not confidence intervals**: identical endpoints still leave sampling uncertainty. The pooled block count is descriptive, not a model leaderboard. Different routes receive different jobs.

For each task and across all scheduled blocks, compare `item − none`, `collection − none` and `collection − item`. A win is a control failure paired with a treatment pass; a loss is the reverse. Both-pass and both-fail ties stay separate. `pairedDifference` is `(wins − losses) / completed pairs`, in pass-rate units. Errors and absent partners are reported separately, never scored as incorrect answers or counted as completed comparisons. If missingness differs by arm, the completed-pair estimate can be biased. Inspect the raw rows before interpreting it. An item gains coverage only from a scored item–control pair, not because it appeared in a collection prompt.

One block is a wiring pilot, not statistical support. Over several independent tasks, report task-level effects and uncertainty; repeated samples of the same task are not independent tasks. Both-pass ties can indicate ceiling effects. These public cases are not a secret holdout. Do not rank, remove, or endorse rules from this pilot. To extend coverage, add distinct realistic tasks, pin independent acceptance checks and plausible near misses in `cases.mjs` and `cases.test.mjs`, commit them before sampling and retain all outcomes, including regressions. Validate larger claims on unseen tasks and at least one other time or model. A separate installed-stack comparison is needed for effects of native retrieval, tools, verifier feedback and repair together. See the [prior memory comparison](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1789) and [Verifier final-code pilot](https://github.com/klondikemarlen/omp-verifier/issues/439).

The distinction between regression and capability cases follows [Anthropic’s agent evaluation guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents). Keep the regression cases after a ceiling result. Freeze capability tasks before scoring and test the grader against plausible near misses. A public incident-derived task is not a secret holdout.
