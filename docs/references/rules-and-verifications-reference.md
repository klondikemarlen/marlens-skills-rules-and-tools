# Rules and Verifications

Rules and verifications are complementary enforcement layers, not interchangeable packaging.

## Choose the Smallest Layer

| Concern                                                                                     | Use                        | Reason                                                                                               |
| ------------------------------------------------------------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------- |
| An agent must make a contextual decision or follow a procedure                              | Rule                       | It needs intent, repository context, or human judgment.                                              |
| A final repository state has a deterministic, bounded pass/fail condition                   | Verification               | A read-only script can produce repeatable evidence without model judgment.                           |
| Both are true                                                                               | Rule and verification      | The rule prevents the mistake early; the verification is a backstop at the boundary.                 |
| An accepted quality standard has explicit success criteria, a rubric, and required evidence | Agentic verification       | The existing verifier model evaluates the declared contract; unknown or missing evidence is BLOCKED. |
| The signal is subjective, incomplete, or too costly to specify precisely                    | Advisor or review guidance | A blocking script would create false positives and reward mechanical compliance.                     |

A verification must declare a concrete input scope, fail condition, evidence, and remediation. Do not add one merely because a rule exists. A rule must explain the decision an agent must make; do not replace that explanation with a script name.

## Design and Review Progressive Coverage

For each new or materially changed check, keep one authoritative standard. Identify the independently testable claims, the minimum evidence for each, and the cheapest reliable check. At review, compare those claims with what the declared checks actually run and report. Reuse existing deterministic facts; record what remains unassessed. A complete executable needs no higher-tier review of the same claim. If no useful partial claim can be assessed safely, say what evidence or judgment is missing instead of requiring three implementations.

In Verifier's [tiered selection](https://github.com/klondikemarlen/omp-verifier/blob/main/docs/references/verifier-concepts-reference.md#automatic-edit-feedback), Budget includes applicable executables and eligible low-cost semantic checks; Balanced adds medium-cost checks; Quality adds high-cost and unclassified semantic checks. These are selection budgets, not stronger versions of a verdict. `run --tier <tier>` overrides one on-demand invocation, not the profile. The explicit delivery coordinator and required delivery checks have their own selection and evidence rules.

A lower-tier `PASS` establishes only the named check's claim for the current scope. `SUPPRESSED` means not run; `PENDING` means not yet decided; `BLOCKED` means a prerequisite was missing or execution could not establish a verdict. Inapplicable checks have no verdict. Read the check ID, scope, and result, not just the process exit code or report total. Higher tiers must retain applicable coverage, adding new questions or material context rather than reporting the same defect twice. A partial verdict never satisfies a required full review.

Before enabling a new tier or subset, compare it with the current baseline on independent good cases, seeded defects, legitimate exceptions, and missing context. Verify real after-edit selection, exact citation acceptance, false findings, misses and blockers. Compare elapsed time and total model tokens per comparable edit, including multi-file edits and any overlapping review. Preserve project requirements, local guidance, and routing. An isolated prompt comparison or cost-label change is not evidence for activation.

Existing declarations support independent checks with their own IDs, costs, triggers, and scopes. They do not make one check's result evidence for another. If a proven subset needs result reuse or overlapping finding consolidation, specify to Verifier which current evidence identity, scope, and claims can be shared and which checks must still run. Do not add a parallel coordinator or assume that lowering one cost label makes a full contract safe to run.

## Review Scope and Evidence

**Execution scope** limits what runs and what source it reads. **Evidence scope** is what the standard needs for a verdict. **Finding attribution** is where the result can cite a defect. A file-aware check does not become hunk-executing by filtering diagnostics to changed lines. For example, ESLint still reads whole files even if only changed-line diagnostics are reported.

| Review context        | Source identity and boundary                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Commit review         | Compare the published PR tip with its first parent, restricted to the PR paths. Earlier commits are not covered by this verdict.                                                                                                                                                                                                                                                               |
| Final PR review       | Compare the PR merge base with the current head, covering cumulative PR hunks. Use the actual PR target (the parent branch for a stack), not `HEAD^`. Reconfirm the target, base, and head before relying on the final verdict. `--full` selects all applicable checks without widening either comparison.                                                                                     |
| Explicit manual audit | Select a separate file or project audit for the evidence needed. A named `/verifier verify <check-id>` uses the active working tree and the provider's own scope. Explicit path or whole-file selection is only for a separately requested audit and does not narrow a project-wide command. Keep manual audit results, independent CI, and release checks separate from committed hunk proof. |

For example, if a PR's first commit adds `.envrc.example` and its tip changes only a test, the tip's hunk review supplies no verdict about the earlier path addition. The final comparison still includes the root path and can report it.

Commit and final hunk review use the [OMP Verifier manifest contract](https://github.com/klondikemarlen/omp-verifier/blob/main/docs/references/verifier-concepts-reference.md#manifest-contract) (1.41.0 or later). The executable and every child command must honor the selected paths and both sides of `OMP_VERIFIER_PR_SCOPE`: head-side `lineRanges`, comparison-side `removedLineRanges`, pinned `headCommit` and `comparisonCommit`, and old/new identities for renames and deletions. The root `.envrc.example` identity rule is this package's only executable with `executionScope: "changed-lines"`; it needs no file contents.

Committed scope includes both identities of a rename in `changedPaths`, but keys both sets of line ranges by the destination. A pure rename away from `.envrc.example` can be selected by the old root path alone: the rename pair establishes removal and there are no destination hunks to omit. If the rename also edits content and selection matches only the old name, Verifier blocks dispatch rather than dropping the destination's hunks. Missing coverage is `BLOCKED`, not proof that the root path was removed.

An applicable optional executable without hunk support is `SUPPRESSED` (skipped, not run); an unsuppressed required check without support is `BLOCKED`, with the check ID and missing capability. A supported, expressly bounded suppression records its reason, not a `PASS`. A non-applicable check supplies no verdict. `PASS` is evidence only for the applicable check and exact scope that met its standard; neither a missing provider nor a successful broader audit supplies the missing hunk verdict.

For repository and directory audits, `repositoryScope` is independent of commit `executionScope`. Final Newlines, Vue Template Roots, Default Function Exports, and Barrel-Only Library Indexes receive the selected files. Test Alignment inspects one selected test per result, keeping its findings separate from other tests. Repository-wide checks for the root environment example, oversized sources, and TypeScript runtime entrypoints run once from the root; a directory result cannot certify them. Configuration Intent and Scoped Readability require a comparison, so naming them in a snapshot audit reports a missing comparison rather than a pass.

## Agentic Semantic Verification

A **quality standard** names the concrete engineering outcome and evidence required to assess it. It can address correctness, security, and readability, with diligence in verification; priorities follow the applicable standard and project requirements rather than a universal ranking.

Choose initial delivery scope with [Simple-First Delivery](../workflows/hands-off-agentic-coding-workflow.md#simple-first-delivery).

Some review policies require contextual judgment and therefore cannot be implemented as deterministic scripts. The package may declare such a policy as an `agentic` entry in the existing `omp.verifications` manifest, pointing to a versioned JSON contract that names the standard/source, expected outcome, required context, and rubric. The provider owns that policy and keeps its existing guidance authoritative; the verifier runtime owns discovery, fresh evidence capture, and evaluation through its existing verifier advisor. Do not add a dummy executable, a metric proxy, another registry, or a new advisor.

The base semantic contract requires OMP Verifier 0.10.0 or later; commit and final hunk review use the newer runtime described above. Unsupported contracts and unavailable material evidence are `BLOCKED`, with the actual check ID and missing prerequisite. Project-specific guidance takes precedence over shared policy. Correct a reported issue and request a fresh evaluation, or apply a supported, bounded suppression with its reason. Stale assessments cannot clear later changes.

In automatic hunk review, apply the full rubric to the exact changed hunks on their original sides. A `PASS` needs evidence for every applicable criterion over the selected scope, not merely a local example or an absence of visible defects. A `FAIL` cites the changed path and original line with an exact quote and explains the violated standard. Cite the change or removal that proves the finding, not an unchanged caller by itself. Governing instructions and configuration are inputs, not additional review targets.

If a hunk omits a complete test, passage, caller, or other contract evidence needed for the verdict, name the missing source or relationship and why it could change the conclusion. Do not block on unrelated optional context. Do not read whole files or recover extra review targets to make a hunk verdict possible. Keep wider evidence collection (including supported `review --context` recovery) in a separately requested audit.

Before changing code in response to a finding, name the observable behavior or maintenance burden the finding concerns. For example, moving the same cases from `test.each` to `describe.each` does not fix redundant coverage. Identify the distinct outcomes the tests must protect, keep a case for each meaningful distinction, and remove duplication only where those outcomes stay covered. Parameterization itself is not the defect. Check the revised tests against that contract as well as requesting a fresh evaluation.

An agentic verification result is not by itself a hard completion gate. The provider contract and runtime protocol are documented in the [Module Boundary Alignment guidance](module-boundary-reference.md#semantic-module-boundary-review) and the [OMP Verifier scope and manifest contract](https://github.com/klondikemarlen/omp-verifier/blob/main/README.md); final completion-veto behavior depends on OMP's native advisor.

`marlens-rules:documentation-purpose-alignment` selects changed root and nested `.md` and `.mdx` files. Its [governing standard](../workflows/code-review-workflow.md#documentation-purpose-and-placement) requires complete changed passages, applicable project guidance, and material referenced implementation or owner documents. Legitimate source-local patterns, operator procedures, and discovery links are accepted. See the contrasting [documentation-purpose examples](../../examples/documentation-purpose-review.md); formatting, working links, and primary assertions are not semantic evidence.

For cross-project responsibility and promotion of prose into checks, use [`quality-ownership-reference.md#correction-coverage-and-verification-evidence`](quality-ownership-reference.md#correction-coverage-and-verification-evidence). It distinguishes Learner's correction-coverage result from an accepted rule, a supplied supported contract, and Verifier's evidence from applicable current code. This package owns reusable policy and check assets; Verifier owns discovery, execution, and correction; Learner owns eligible feedback and proposal routing.

The default `whitespace-matters` rule selects commit/push and PR creation/readiness/merge commands, not an operation merely named `review`. Request/evidence inspection is not a readiness claim. The rule still requires project formatter/checker use and `git diff --check` at delivery, with existing project/user precedence and explicit overrides.

### Configuration Intent Alignment

`marlens-rules:configuration-intent-alignment` compares captured configuration changes with the accepted task, issue, or current PR description supplied to the reviewer. Give the reviewer the path and setting or sequence, the change to make, and any values or order to preserve. Do not infer permission from the diff. A final review uses the pinned cumulative PR comparison, not just the latest commit. Account for every selected hunk, including removals on their original side and any change in path identity.

The check selects YAML at any depth and the root `omp-plugins.json` snapshot automatically. Other JSON is not selected by default. To opt another JSON configuration into the same review, use an existing [scoped Verifier requirement](https://github.com/klondikemarlen/omp-verifier#scoped-requirements-and-automatic-check-suppression) in `.omp-verifier.json`, for example:

```json
{
  "requirements": [
    { "id": "marlens-rules:configuration-intent-alignment", "path": "config/services.json" }
  ]
}
```

If a hunk omits the owning key, container, YAML anchor, or other evidence that could change the judgment, return `BLOCKED` and name the gap; do not widen hunk review to a whole-file audit. Missing intent also blocks review. Self-contained hunks do not need unrelated surrounding text. Cite changes on their original sides, and keep the verdict limited to alignment with intent. Whole-document syntax, schema validity, effective configuration, and runtime behavior (including provider reachability) require separate checks.

#### YAML Configuration Intent

If the task says to remove one named entry from an ordered fallback list, that removal can pass when the old-side line identifies the intended entry and the full selected comparison shows no other edit. A second deletion, replacement, or reordering is a finding unless independently justified by the stated intent or binding project guidance, even if it came from an earlier commit.

For a one-line deletion with no other edits, expect one removed line and no inserted lines. A surviving item removed in one hunk and inserted in another is not unchanged merely because its text matches. For example, after deleting line 3, the former line 4 should be line 3. If it is still line 4 in the new sequence, the requested deletion alone does not explain the change.

#### JSON Configuration Intent

Identify the owning object path or array and compare its affected values and surviving entries. Removing the last item from `["primary", "fallback"]` may require removing the comma after `"primary"` in a multiline array. That punctuation-only replacement is part of the requested edit, not a change to the surviving entry. A change to the surviving entry's value or an unrelated array reorder still fails. The same separator principle applies when removing the last object member. If the hunk could instead belong to a different array or object and the accepted intent does not resolve which one, report the missing identity as `BLOCKED`.

## Project Linting Verification

Projects need working lint configuration appropriate to their maintained source. Use the project's existing linter and documented non-fixing command: ESLint with suitable language/framework support, or an equivalent native tool. Inspect effective configuration, included files, parsers/plugins, and the configured warning policy; a dependency or a successful command that ignores the changed source does not establish coverage. Formatting, typechecking, tests, and rendered behavior protect different contracts.

For a source-only edit, prefer the wrapper’s file-targeted invocation. For example, pass `src/cart.js` to a supported lint command rather than scanning every module. Confirm it actually checks that file with the normal rules and warning policy: appending a filename to a script that already runs `eslint .` does not narrow its scope. If the wrapper cannot target files, use its documented broader check rather than bypassing it.

For a shared configuration, plugin dependency, or ignore-pattern change, check the source governed by that input, not just the configuration file. Cross-file rules and mandatory project checks can also require broader coverage.

The shared [`project-linting`](../../rules/project-linting.md) rule requires applicable lint evidence at readiness. When using OMP Verifier, express the executable check through its existing [project-specific requirements](https://github.com/klondikemarlen/omp-verifier#project-specific-verifier-requirements), not a new command runner, package manifest entry for an unspecified command, or generic model judgment.

For a project whose only documented lint command is a non-fixing `npm run lint` over `src/**/*.js`, merge this requirement into its existing project `WATCHDOG.yml` verifier entry:

```yaml
advisors:
  - name: verifier
    tools: [bash]
    instructions: |
      @/home/<user>/.omp/agent/verifier/WATCHDOG.md

      - Check id project:lint. When src/**/*.js, eslint.config.js, package.json, or package-lock.json changes, run `npm run lint`. The quality standard is that the configured ESLint rules pass for the maintained JavaScript source, evidenced by actual command exit 0 and its lint output. Report lint violations as FAIL; missing or broken tooling/configuration or an unexecuted check is BLOCKED. Correct violations and execute a fresh check after changes.
```

Use the actual generated Verifier guidance path for the active user/profile, preserving existing verifier model routing and other requirements. Replace the illustrative paths and command with the project's real source/configuration triggers and documented wrapper; for Dockerized projects use their development/test wrapper, not a host command that bypasses it. This example assumes an already configured JavaScript linter, not a universal npm convention or automatic project setup. A new `WATCHDOG.yml` is read by a fresh OMP process.

Separate source languages or independently configured subprojects need their actual commands and coverage named in that entry. For changed CSS or embedded Vue styles, inspect whether the configured linter supports those blocks; use the project's supported style diagnostic provider where the main linter does not. A diagnostic's source and rule id establish its provider, not the word "lint". See [CSS Diagnostics for Style Changes](../workflows/code-review-workflow.md#css-diagnostics-for-style-changes).

Observe execution rather than merely recommending the command. PASS requires a current successful run covering the applicable source and configuration. A real lint violation is FAIL; missing tooling/configuration, unsupported required source, or an unexecuted check is BLOCKED with the missing prerequisite. Preserve the project's warning policy and fix violations without disabling rules or excluding affected files merely to pass. Following a correction, run the command again; an earlier PASS cannot clear later changes.

Fit checks: an unused binding under an enabled error rule must fail, then pass after its correction; a project with no working lint command cannot pass; a Vue script-only configuration cannot clear a changed style block; and a documentation-only change outside the declared trigger is N/A rather than a whole-project lint verdict.

MSSRT supplies this policy and requirement example; the consuming project owns its lint configuration and setup, and Verifier owns execution and result delivery. The requirement does not register a new `/verifier checks` manifest id, install tools, or provide a hard host-level completion veto. Direct lint execution without a working verifier is command evidence, not proof of native advisor delivery.

### Semantic Lint Fixes

A diagnostic is a reason to understand a contract, not proof of a runtime defect or a target to hide. Before accepting helper extraction or a syntactic rewrite as its fix, explain which underlying risk/invariant changes and verify that behavior separately from the fresh lint run. A meaningful helper remains valid when its boundary clarifies or enforces the contract; an accepted intentional policy change is also valid.

For paused tasks, extracting a throwing cleanup block into `await resumeAndWaitForTasks()` inside `finally` may evade `no-unsafe-finally` analysis while still replacing an earlier failure. Reject that as a semantic fix when failure replacement is the warned-about risk. Make failure ownership explicit: resume/settle the required tasks, preserve the original failure and required background diagnostics through the established error/reporting boundary, then report according to the accepted contract. A refactor that actually prevents an unowned cleanup failure from masking the original is a fix; a renamed helper with unchanged behavior is not.

Use controlled failures to observe normal completion, original-operation failure, cleanup/background failure, and both together: verify required cleanup completes and the required original/background diagnostics remain available. Do not assume a test framework lost a diagnostic without inspecting its output, mandate `AggregateError` for every cleanup path, or treat lint PASS as this proof. Preserve accepted reporting semantics and avoid unrelated changes.

For intentional unbounded loops, follow the [readable loop preference](code-organization-reference.md#intentional-unbounded-loops): keep ordinary constant-condition diagnostics and document the breadth of any supported loop exemption rather than rewriting a clear loop solely to appease lint.

## Current Package Classification

Rules such as `solve-real-user-needs`, `omp-not-opencode-target-check`, and `use-dev-wrapper-for-development-compose` govern contextual decisions; they are not providers. `whitespace-matters` and `no-envrc-example-commits` guide authoring and delivery alongside the executable backstops below. The project's own lint requirement is separate from this package's manifest.

The IDs below omit the `marlens-rules:` prefix. File and project scopes describe supported broader evidence, not permission to widen a commit or final PR review. Verifier's file-scoped delivery route requires `executionScope: "changed-files"`; a provider reading selected whole files is not by itself such an opt-in.

For the named checks below, Budget and Balanced offer the same applicable executable coverage today. The six agentic checks remain at Quality; the proposed cuts below are design candidates, not installed checks. Budget or Balanced can still run independently configured project checks. A `PASS` from one of those checks is evidence only for its own contract.

### Executable Providers

| Provider                         | What Runs and Minimum Evidence                                                                                                                                                                                                                                 | Finding Attribution                                                                                                                                                                    | Supported Scope                                                                                                                                         |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no-envrc-example`               | Checks Git path identities only. Hunk review needs the selected old/new identities of the exact root `.envrc.example`, including renames and deletions; it does not inspect blobs.                                                                             | The selected root path is forbidden if present on the resulting side. A deletion or rename away can prove removal when that identity is in scope. No line attribution.                 | **Hunk:** selected identity only. **Manual:** root path in the active Git index.                                                                        |
| `final-newlines`                 | Reads complete selected file bytes to identify supported text and its final terminator, using applicable exclusions.                                                                                                                                           | Path missing its terminator, not an individual changed line.                                                                                                                           | **File:** selected paths. **Project:** named manual check or policy configuration change.                                                               |
| `no-oversized-source-files`      | Counts lines in whole tracked source files using the configured ceiling and allowlist. The separate staged helper reads staged blobs.                                                                                                                          | Path and total lines over the ceiling, not the line that crossed it.                                                                                                                   | **Project:** tracked source; separate staged helper for staged source. No selected-file or hunk entrypoint.                                             |
| `default-function-exports`       | Scans complete eligible TypeScript modules for default function declarations using the configured path policy.                                                                                                                                                 | File, declaration line, and symbol.                                                                                                                                                    | **File:** selected TypeScript paths. **Project:** named manual check scans all eligible modules.                                                        |
| `barrel-only-indexes`            | Parses whole library index modules with TypeScript, using configured roots and runtime entrypoint exceptions.                                                                                                                                                  | File and line of a disallowed construct or parse error; no claim about transitive import behavior.                                                                                     | **File:** selected matching indexes. **Project:** named manual check or policy configuration change.                                                    |
| `typescript-runtime-entrypoints` | Discovers lazy compiler scripts, checks configured declarations and source imports, and runs finite entrypoint wrappers and, when needed, the configured full typecheck. Needs package/configuration, relevant source and declarations, and runnable commands. | A source import or declaration where evidenced; otherwise an entrypoint/command result, not a changed-line finding.                                                                    | **Project:** commands and import discovery may reach unselected files.                                                                                  |
| `test-alignment`                 | Parses whole selected JS/TS test files and applies the shared baseline and local README directives. Its location filtering and baseline attribution may also use the original test.                                                                            | Test file, rule, and eligible source line; a changed replacement can be the anchor for an assertion removed from an otherwise unchanged callback. It does not judge assertion quality. | **File:** explicit selected tests or the provider's working-tree/base diff selection. Reading whole tests and filtering findings is not hunk execution. |
| `vue-template-roots`             | Compiles complete selected Vue SFC templates and checks reusable components for multiple compiled root groups.                                                                                                                                                 | Each reported group's original SFC path, line, and kind; unresolved page ownership is `BLOCKED`.                                                                                       | **File:** selected `.vue` files. **Project:** named manual check. Not a hunk check.                                                                     |

### Agentic Providers

These run the existing Verifier semantic review, not an executable or child command. A hunk can prove a local criterion when it shows the full relevant change. A cited local observation is not a whole-scope verdict. In a wider audit, the file or project bounds must be explicitly selected; complete files and material relationships are evidence, not a blanket instruction to inspect the project.

| Provider                          | Minimum Evidence                                                                                                                                                                                                                                                                                                      | Finding Attribution                                                                                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `test-assertion-focus`            | Complete changed tests and applicable test guidance. Assess successful and negative controls in the relevant file and inspect the actual subject, setup, and helpers when material. A changed assertion alone cannot establish the scenario or coverage it preserves.                                                 | Changed test, setup, or import tied to an observable test contract and the applicable rule; not a syntax count or an unrelated helper critique.                         |
| `test-fixture-api-alignment`      | Complete affected scenarios, their invoked setup and relevant hooks, installed factory APIs, and material traits, associations, or lifecycle relationships. A changed helper may need caller scenarios to establish what it must preserve.                                                                            | Changed fixture construction or helper behavior tied to the owning API and scenario invariant. No factory migration finding for tests without applicable fixture setup. |
| `module-boundary-alignment`       | Complete relevant implementation and material callers, siblings, or collaborators that establish responsibility, public surface, state lifetime, and effects. A self-contained change can establish a local boundary; an unseen caller cannot prove a lifecycle or API obligation.                                    | Changed implementation or wiring tied to an actual ownership, dependency, or behavior consequence, not size or an unrelated sibling.                                    |
| `documentation-purpose-alignment` | Complete changed passage and enough surrounding context to establish its purpose, plus governing guidance and the material owner or implementation it relies on. A complete self-contained passage can establish a local placement decision; a truncated passage or unseen source cannot establish material accuracy. | Changed passage with the applicable policy, actual subject owner, or current implementation that supports the finding.                                                  |
| `scoped-readability`              | Accepted task and constraints, complete selected before/after comparison, governing guidance, and enough of each changed decision to assess ordering, construction, or operation ownership. Local layout can be self-contained; lifecycle ordering may need an enclosing operation or caller.                         | Changed decision tied to its concrete readability, behavior, or binding requirement; optional alternatives are not violations or repository-wide style findings.        |
| `configuration-intent-alignment`  | Stated intent, binding project guidance, and the complete selected YAML or JSON configuration comparison, including old-side removals and changed path identity.                                                                                                                                                      | Changed or removed configuration on its original side that satisfies or departs from the intended edit; no whole-document or runtime claim.                             |

### Candidate Balanced Claims and Their Limits

The preceding tables specify the current claims, minimum evidence, and attribution. Use the narrowest independently useful question only where the evidence and validation support it. None of these candidates changes the Quality contract above.

| Quality family                           | Possible narrower question and evidence                                                                                                                                                                             | Still needs the full review                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Test Assertion Focus                     | Does the assertion observe the action's result rather than its own fixture? Requires the scenario, assertion, and material subject/setup. Test Alignment already checks the structural baseline, not this question. | Hidden branch inputs, applicable policy, and whether before/after changes remove meaningful coverage.                  |
| Test Fixture API Alignment               | Does the changed setup use the owning factory's documented input correctly? Requires the exact call and factory API.                                                                                                | Whether hooks, traits, persisted relationships, or material callers preserve the intended scenarios.                   |
| Module Boundary Alignment                | Does a changed dependency cross a defined public boundary? Requires the import, target, and governing boundary. Barrel shape alone cannot prove this.                                                               | Whether the lifecycle, effects, and change ownership fit across modules and callers.                                   |
| Documentation Purpose and Code Alignment | Is a complete changed passage placed with the known owner? Requires the passage, its intended reader, and the owning source or guidance.                                                                            | Accuracy or duplication when the relationship depends on other source or documentation.                                |
| Configuration Intent Alignment           | Does one self-contained config edit match stated intent? Requires the accepted intent, owning key, and exact before/after hunk. Syntax/schema checks, if available, prove different facts.                          | Whether all selected changes, removals, and ordering preserve intent, including material local rules and moved values. |
| Scoped Readability                       | Did a changed local expression move evaluation across a visible guard? Requires both versions and the enclosing operation.                                                                                          | Whether the whole change respects task scope, evaluation timing, ownership, and caller or lifecycle constraints.       |

### Read the Result by Check

Use the `verifier` command or its [documented launcher fallback](https://github.com/klondikemarlen/omp-verifier#install-and-uninstall) when the command is not on your shell's `PATH`.

- **Deterministic control:** `verifier run note.txt --rule marlens-rules:final-newlines --tier budget` can pass or fail the terminator check with no semantic assessment. A newline says nothing about the note's accuracy.
- **Test quality:** Run `verifier run tests/reservation.test.js --rule marlens-rules:test-alignment --tier budget` on an eligible test file. A structural `PASS` can coexist with an assertion that echoes a fixture. Select `marlens-rules:test-assertion-focus` instead: at Balanced it is not run, and at Quality the on-demand command without `--model` prepares evidence, not a verdict.
- **Configuration intent:** Select `marlens-rules:configuration-intent-alignment` in the same way for a draft change, omitting the file target so the command uses the draft comparison. Balanced does not run the semantic check. At Quality an explicit review needs both an actual comparison and accepted intent. A YAML parse can succeed even if removing `east` also reordered `west` and `north`; if intent or the affected list is missing, no alignment `PASS` is justified.

## Default-Enabled Package Policies

Shared package policies and manifest verifications are available by default; a consuming project may explicitly opt out only where documented configuration supports it. Automatic execution still requires OMP Verifier and a matching trigger. [Test alignment](test-alignment-verifier-reference.md#shared-baseline) enforces exactly one direct `expect(...)` per non-controller expect-based test without local opt-in; zero and multiple calls fail. Controller tests retain their explicit response-contract exception, and native `node:assert` tests retain their framework. Explicit local additions supplement this shared structural baseline. `test-assertion-focus` separately reviews meaningful observable contracts, hidden assertions, synthetic bundles, and preserved scenario coverage against the shared default and applicable ordinary-language local policy; a structural count alone does not prove assertion quality.

For `default-function-exports`, a project-wide check inspects eligible tracked and nonignored untracked TypeScript modules by default. Add the following to `.marlens-verifications.json` only to disable that verification:

```json
{
  "defaultFunctionExports": false
}
```

## Final-Newline Verification

`marlens-rules:final-newlines` checks Git-tracked and nonignored untracked files, including dotfiles and configuration files. Automatic runs select `OMP_VERIFIER_CHANGED_PATHS`; manual runs inspect the whole scope. Changing `.marlens-verifications.json` rechecks the whole scope so removing an exception cannot leave an unchecked violation.

Changed paths and exclusions must use canonical repository-relative paths, such as `nested/settings.yaml`, without a leading `./` or repeated separators. Noncanonical input is `BLOCKED` rather than silently selecting no files.

The check reads bytes without rewriting files. Non-empty UTF-8 text without NUL bytes and BOM-marked UTF-16 text must end with LF (including CRLF). Empty files, binary data (NUL-containing or non-UTF-8 bytes without a UTF-16 BOM), deleted files, and symbolic links are excluded. It does not validate other encodings. An unreadable selected file, incomplete UTF-16 code unit, repository escape, or invalid scope/configuration is `BLOCKED`, not `PASS`. A missing terminator is `FAIL` with relative paths and remediation, never file contents.

For a documented format that forbids a final newline, add an exact repository-relative path and explanation to the existing `.marlens-verifications.json`:

```json
{
  "finalNewlines": {
    "exclusions": [
      {
        "path": "fixtures/exact-wire-payload.txt",
        "reason": "The protocol fixture requires exact bytes without a terminator."
      }
    ]
  }
}
```

Exclusions are reported with their reasons; they are not permission to suppress an ordinary formatting defect. Append only the missing terminator using the file's established convention. For verbatim snapshots, follow [Final Newlines](../../rules/whitespace-matters.md#final-newlines): repository normalization must not silently change live configuration or misrepresent bootstrap parity.

Run `omp-verifier verify marlens-rules:final-newlines` through the installed Verifier, or invoke the supplied script with Node from the target Git project. This package supplies the rule/check; Verifier owns automatic selection and advisor delivery. A check result does not itself establish a hard merge or completion veto.

## Vue Template Root Verification

`marlens-rules:vue-template-roots` applies [One Template Root and Existing Components](vue-component-authoring-reference.md#one-template-root-and-existing-components) to complete inline Vue 3 HTML templates. It counts compiled root groups, ignoring comments and whitespace. Within one `v-if` / `v-else-if` / `v-else` chain it counts the widest branch, including siblings inside a transparent `<template v-if>`.

Separate `v-if` directives are separate groups. For example, sibling elements guarded by `v-if="ready"` and `v-if="!ready"` are both reported: the checker does not compare their predicates. Inspect the reported SFC lines before adding a wrapper. If the elements are alternatives, a single `v-if` / `v-else` chain expresses that relationship to both Vue and the checker.

A `v-for` group, slot outlet, or child component counts as one compiled group; the check does not evaluate runtime list lengths, slot contents, or child render functions. An external or preprocessed template or a compiler error is `BLOCKED`, not a single-root result. A file without rendered template roots is not applicable.

Use the existing `.marlens-verifications.json` to declare page paths that are known from the project's router. Use exact registered files for explicit routing or a glob where the project actually uses file-based routing. `componentPaths` can confirm a reusable component whose name resembles a page:

```json
{
  "vueTemplateRoots": {
    "pagePaths": ["src/views/ReportPage.vue"],
    "componentPaths": ["src/components/PreviewPage.vue"]
  }
}
```

An undeclared multi-root `*Page.vue` or a multi-root file matching both lists is ambiguous: resolve its routing classification instead of adding a wrapper to silence the check. Under the default convention, an unmatched SFC without the `Page` suffix is reusable; merely putting it in a `pages` directory does not exempt it. When a project uses another naming or routing convention, declare its actual page paths. Do not add reusable components to `pagePaths`.

Run `omp-verifier automatic --worktree` to select changed working-tree SFCs, or `omp-verifier automatic src/components/AttachmentFilesList.vue` for an explicit file audit. For committed changes, a separate file-scope audit can use `omp-verifier automatic --base <actual-base> <changed-sfc-path>` to include the delivery's changed paths. `omp-verifier verify marlens-rules:vue-template-roots` audits all Git-tracked and nonignored untracked Vue files. These commands require the provider in the active Verifier generation. An ordinary commit or final PR hunk review does not run this provider: optional matches are `SUPPRESSED` and required matches without a suppression are `BLOCKED`. Use the separate file audit or a separately authorized project command; do not treat a skip as evidence.

## Library Index Verification

`marlens-rules:barrel-only-indexes` checks Git-tracked and nonignored untracked `index.js`, `index.jsx`, `index.mjs`, `index.cjs`, `index.ts`, `index.tsx`, `index.mts`, and `index.cts` files under a directory segment named `lib` by default. Dependencies under `node_modules` and declaration files are excluded. It parses syntax with the installed TypeScript dependency; comments and empty statements are harmless.

Supported barrels contain re-exports (including type/namespace exports), imports with bindings, local export lists of imported bindings, and default exports of an imported identifier or a static object of imported bindings. Implementations, local declarations, side-effect-only imports, computed/spread/method object members, calls, and other executable statements fail with file/line evidence. This checks barrel syntax, not imported modules' side effects, module resolution, or semantic cohesion; the existing default-function-export check still owns implementation export spelling.

Projects with different library locations can replace the default scope with repository-relative `roots`. Explicit runtime/package initialization entrypoints need an exact path and nonblank reason:

```json
{
  "barrelOnlyIndexes": {
    "roots": ["web/src/lib", "packages/widgets"],
    "entrypoints": [
      {
        "path": "packages/widgets/runtime/index.ts",
        "reason": "Starts the widget worker rather than bundling its public API."
      }
    ]
  }
}
```

Put this configuration in a regular `.marlens-verifications.json` file. Source indexes and configuration must be regular files: symlinks are blocked because edits to their targets would otherwise bypass the matching-path trigger. Omit `roots` to retain the default `lib` scope; set `barrelOnlyIndexes` to `false` only for an explicit project opt-out. A package export is not automatically exempt because it may itself be a barrel.

Automatic checks inspect matching `OMP_VERIFIER_CHANGED_PATHS`; a configuration-file change checks the complete configured scope. Manual checks inspect the whole scope. Evidence names inspected and explicitly excluded paths, including exception reasons; no matching files is an explicit not-applicable result. Invalid configuration or changed-path context, unreadable source, syntax errors, and paths escaping the repository produce `BLOCKED`, not a guessed pass. Deleted paths are skipped. Automatic execution/discovery belongs to OMP Verifier; this package supplies the policy and deterministic check.

## Code-Style Advice

`source.activity === "unlabelled" ? "" : normalizeNote(source.activity)` is not behaviorally wrong, but it compresses two decisions: a domain sentinel means no activity, and real activity is normalized. Review it when that compression hides why normalization is skipped.

Name the domain policy when it deserves a reusable boundary:

```ts
const sourceActivity = source.activity

function normalizeActivity(activity: typeof sourceActivity) {
  if (activity === "unlabelled") return ""

  return normalizeNote(activity)
}

const activity = normalizeActivity(sourceActivity)
```

This remains advisor or review guidance unless the project defines an objective policy and transformation contract. A verifier for this pattern would need to prove that `"unlabelled"` returns `""`, ordinary values receive `normalizeNote`, and the normalizer is not called for the sentinel. Without that contract, a syntax-only failure would be a false-positive style gate.
