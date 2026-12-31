# Project Knowledge Base Workflow

Use when establishing or materially revising a repository-local `docs/` knowledge base for a project with durable domain, product, architecture, decision, or QA knowledge.

## Intent

**WHY this workflow exists:** A project needs one discoverable home for durable knowledge without confusing domain facts with implementation details, duplicating shared agent guidance, or treating a documentation-site boundary as repository confidentiality.

**WHAT this workflow produces:** A project-local docs entry point, only the knowledge sections with current consumers, explicit authority boundaries, and a publication boundary that can later support a documentation site.

**Decision Rules:**

- Read the target project’s local instructions, README, source-adjacent READMEs, existing `docs/`, and contribution/release guidance before moving or creating documentation.
- Reuse the project’s naming and documentation conventions. Do not impose a fixed tree or create empty directories.
- Write complete logical paragraphs without fixed-column manual line breaks; let the editor or renderer wrap prose naturally. Preserve paragraph boundaries, lists, tables, code blocks, and intentional hard breaks. Follow explicit repository formatting requirements; do not change global formatter settings to reflow one document.
- Keep durable human-level project knowledge under `docs/`. Source-directory READMEs own architectural purpose and responsibility boundaries, not feature implementation walkthroughs; non-obvious code-local rationale belongs beside the code.
- Keep `docs/domain/workflows/` for product or operator processes and `docs/workflows/` for developer or agent procedures.
- Treat documentation as intended domain and product meaning, code as current implementation behavior, and tests or QA scenarios as observed evidence. Record conflicts rather than inferring a resolution.
- Local workflow and template overlays supplement shared guidance; they do not copy the generic body.
- Establishing a docs tree does not select a static-site generator or authorize site publication. Repository visibility controls access: confidential material MUST NOT be committed to a public repository.

## Adopting Shared Standards

When a project adopts a packaged shared standard, declare that base in existing project-root guidance: its owner, supported direct source, local overlay, and any genuine compatibility requirement. Keep those references stable rather than maintaining copied rule lists or an installed-version inventory. This makes adoption discoverable without changing skill selectors, overriding local precedence, or copying a shared workflow into root instructions. See [Adopting Shared Standards](../references/project-knowledge-base-reference.md#adopting-shared-standards) for authority and evidence boundaries.

1. **Resolve the source first.** In OMP, point directly to the relevant packaged workflow document, such as `skill://code-review/workflow.md`; do not route back through the selecting skill, which can re-enter local workflow selection. In other clients, identify and verify the corresponding workflow file in the installed or otherwise resolved release. Do not substitute a copied checklist or a personal machine-specific path. Record observed release/version and source identity in the adoption PR or existing verification evidence; keep prior-version results historical when the selected release changes.
2. **Load only task-relevant shared bases.** For each task, read the directly relevant shared workflow before its local overlay, then apply only the local deltas. Do not load unrelated shared standards merely because they are adopted.
3. **Inventory and decide rule by rule.** Compare local guidance with the shared base. Replace duplicated generic rules with a concise reference to the direct shared source. Keep a local rule when it expresses a project domain, security, cultural, command, tool, or other genuine constraint, or a compatible deliberate exception. For a real conflict, retain current project-local precedence, report the competing rules, and obtain an explicit project-owner decision before removing coverage or claiming alignment.
4. **Do not delete before proving replacement.** Before removing local coverage, verify that the exact adopted version/source is available to the intended consumer and that the root declaration and overlay lead to it. If the release/version or required source cannot be resolved, preserve the local coverage and block only the affected adoption or task until the prerequisite is restored; unrelated work may continue.
5. **Prove consumption, not just links.** From the project root, exercise a representative authoring, review, backend, or test decision as applicable: load the relevant shared source and overlay, apply their standards to the decision, retain local commands and one valid local exception, and confirm the source/version can be identified. Also check that the source is available and that no reference routes back into skill selection. Link checks and literal source presence prove discoverability only, not semantic compliance.

Keep the overlay small; [the shared-standards overlay template](../templates/shared-standards-overlay-template.md) provides a compact form. This documentation adoption procedure does not install tools or change runtime/executable behavior; handle executable adoption separately. Do not maintain a second, permanent ledger of duplicated guidance.

## Selecting Documentation Content

For a README, first distinguish [folder guidance from a discovery index](../references/project-knowledge-base-reference.md#documentation-layers). Adding a design artifact alone doesn't change the folder's purpose or maintenance instructions.

Before editing repository documentation:

1. Name the durable reader question or architectural contract that changed. Update its existing durable owner only when the current knowledge no longer answers that question or describes the contract.
2. If the knowledge remains correct, record documentation as intentionally unchanged; do not invent a README section to satisfy a generic cleanup request.
3. Keep PR-specific change lists, transient execution state, migration rollout summaries, and verification reports in their owning PR, issue, or release record.
4. Retain historical context when it explains a current decision, invariant, compatibility constraint, or operator procedure, and make that relevance clear.
5. Preserve actual documentation needs and project-local changelog, release-metadata, verification, and publishing requirements. Do not attribute an unverified instruction to this workflow or package; if its actual owner is established, reconcile it there separately. Translate corrective feedback into a positive, durable explanation of product design and reader value. Avoid preserving conversation rebuttals, dismissing legitimate preferences as arbitrary quotas, or framing complementary goals as a false choice; retain concrete tradeoffs that still explain the design.

For a changed source-directory README, read the actual proposed paragraphs alongside the project's documentation-purpose rule and the existing owner before keeping the addition. Separate layer-authoring advice from concrete domain payload fields, current implementation inventories, and another layer's consumer decisions. Keep useful when/why/how/boundary guidance; replace duplicated detail with a concise link to its existing owner, or leave the README unchanged when no authoring question changed. Repeat this passage-to-rule comparison during the touched-area preflight before the first push; a generic statement that documentation was reviewed is not evidence that the changed passage serves its reader.

## Required Inputs

- The project’s local documentation, agent, and contribution guidance.
- Existing documentation roots, source-adjacent READMEs, issue/decision records, and QA material.
- The domain, product, architecture, or QA knowledge that needs durable ownership.
- The intended audiences and any publication or confidentiality constraints.

## Process

1. **Frame the outcome.** State which readers cannot currently find which durable knowledge. Name the success condition, non-goals, audiences, and whether the work is documentation-only or includes a future publication decision.
2. **Inventory before organizing.** Read existing docs and the nearest source-adjacent guidance. Classify each relevant item as domain, product, architecture, decision, QA scenario, task workflow, template, reference, plan, or implementation-local detail. Preserve a project convention that already serves the same role.
3. **Choose only needed sections.** Use the vocabulary in [`project-knowledge-base-reference.md`](../references/project-knowledge-base-reference.md) to select sections with a current reader. Add a root `docs/README.md` or `docs/index.md` discovery entry point using [`project-knowledge-base-template.md`](../templates/project-knowledge-base-template.md); remove template rows for unused sections.
4. **Write authority boundaries.** Identify the source for each class of claim: domain/product documentation for intent, code for current behavior, and tests or QA scenarios for observed evidence. A code/document mismatch becomes a cited finding with an owner and a decision request.
5. **Capture knowledge at the narrowest durable home.** Update an existing owner when possible. Create a new document only for an independently discoverable concept. Keep developer procedures in `docs/workflows/`, and keep domain or operator processes in `docs/domain/workflows/`.
6. **Preserve source adjacency without duplicating code.** Source-directory READMEs explain the folder or layer's architectural purpose, responsibilities, boundaries, and dependency direction. For a service layer, explain when to use it and how to author services there for human and agent readers; do not inventory methods or repeat implementation specifics from code. Keep feature-specific method inventories, algorithm walkthroughs, and SQL mechanics in the code; explain non-obvious implementation rationale beside its owner. Put durable human-level domain concepts and architecture knowledge in the knowledge base and link to it rather than maintaining a second implementation description. Local overlays supplement shared guidance rather than copying it.
7. **Choose repository documentation references.** Prefer repo-root `/docs/...` paths over deep `../` chains for repository documentation links and source-comment `@see` references, including heading fragments. These are documentation references, not TypeScript import aliases or runtime paths; do not alter module resolution. Verify the target file and heading anchor. Clickability depends on the Markdown, JSDoc, editor, or site renderer; check the intended surface before claiming support and preserve an evidenced project-specific renderer constraint. Repository visibility controls access, so keep confidential material out of public repositories. A future site still needs an explicit generator and publication allowlist or audience metadata.
   Apply [Maintained Documentation Images](../references/project-knowledge-base-reference.md#maintained-documentation-images) to retained screenshots and illustrations, including assets imported by conversion.

8. **Verify the result.** Check every docs link, verify implementation claims against code, ensure no sensitive material crosses the chosen publication boundary, and confirm the discovery entry point leads readers to the actual authoritative document.
   Assess the changed passages under [Documentation Purpose and Placement](code-review-workflow.md#documentation-purpose-and-placement): identify the reader question and existing owner, and verify that the content serves its intended purpose rather than merely describing the implementation. Keep this semantic result separate from link and formatting checks.

## Enrich Reviewed Project Knowledge

Use [Data Mine](session-insight-mining-workflow.md) to find a specific decision or operational fact in explicitly selected evidence. Keep the fact at its existing durable owner: code or config for current behavior, tests for the verified boundary, a project decision for product intent, and a release record for history. Add rationale only when that source cannot explain it. Keep a local exception local; never turn a tested dialect, provider contract, design choice, or superseded release into a universal default.

Review and deliver changes through the project's normal contribution process. You can do this without enabling memory, selecting files, or writing any bank. The index below is independently optional.

## Opt In to Project Memory

At the project root, commit a `.mssrt/project-memory.yaml` selection through normal review. Use `sources` for exact repository-relative files and `globs` for a reviewed knowledge directory whose Markdown should stay covered as files are added. Either list is optional when the other is present:

```yaml
sources:
  - tests/search-panel.test.ts
globs:
  - "docs/decisions/**/*.md"
```

Existing `.mssrt/project-memory.json` manifests still work. To switch formats, replace the JSON file with the YAML file in the same reviewed commit; having both is an error. YAML selections use plain mappings and lists, not aliases.

A glob must start inside a literal repository directory and end in `.md`. `*` matches within a path segment; `**` as a whole segment also crosses directory boundaries. For example, `docs/decisions/*.md` selects direct children and `docs/decisions/**/*.md` includes nested decisions. Repo-wide `**/*.md` is not supported. Matching uses only regular files in the reviewed Git revision; overlapping selectors index a file once. An empty match selects nothing. A matching symlink or restricted path stops the operation; narrow the selection rather than relying on a silent skip.

Select small files (up to 32 KiB each) whose entire committed contents may be indexed in the project. Never select credentials, personal records, private transcripts, or other restricted text; a Git commit alone does not establish visibility. Markdown is split at headings; other selected UTF-8 text is indexed as one file. The index does not discover or follow links and symlinks.

1. Start OMP at the repository root you normally use for recall, with an active Mnemopi project bank (`per-project` or `per-project-tagged`). OMP scopes by working directory; a different checkout or worktree can get a different bank. The command cannot enable memory, change settings, or fall back to a shared bank.
2. Run `/project-memory preview <full-reviewed-SHA>` to confirm the repository, exact `HEAD` revision, resolved paths, and OMP-reported destination. Preview lists sources that would enter or leave the current index; it does not write memory. A staged selection or file edit is not imported.
3. Run `/project-memory sync <full-reviewed-SHA>` only after you approve that source and destination. The result reports inserted, updated, retired, and unchanged entries. In a fresh OMP process at that project root, use `recall` and read the full result with `memory://<id>`; open the cited Git path, revision and line before relying on the fact.
4. After a reviewed update, rerun `sync` on the new revision. The same snapshot is idempotent; edits update the derived entries and removed files or selections retire theirs. To empty the derived index, review and sync `sources: []` rather than just removing the manifest. Other memory, including authored entries and the MSSRT conventions import, is not part of this sync.

Agents can use `mssrt_project_memory` with `action: "preview"` or `"sync"` and the same `revision`. Do not sync because a manifest happens to exist; an explicit user request for the reviewed revision is required. The tested host is OMP 19.4.1, with MSSRT's pinned Mnemopi 18.16.0 import API. If OMP can't report the bank or the API is incompatible, stop: don't infer a database path or use the global bank.

## Reconcile a Wrong-Bank Memory

Reconciliation is separate from ordinary indexing and requires explicit authorization for the selected banks and exact source record. For a purely global preference with no project fact, use the selected-bank mining workflow; do not create project coverage for it.

1. **Find new or changed authored entries.** For each selected source, run `/project-memory scan <exact-bank-name>` in an OMP session where that bank is the active retain target. For a shared or `default` bank intentionally selected as a source, use an invocation-only OMP configuration selecting the runtime-reported shared database in `global` scope; do not change persistent routing. Confirm the name and database with `/memory stats`. Each scan returns private IDs, stores and version fingerprints for supported native authored entries, without memory content. Compare to the previous private run if available; rescan every run so late arrivals and edits are not missed. Consolidated summaries without explicit authored provenance, transcripts, fact projections and importer rows are not candidates.
2. **Separate the facts before editing anything.** Read the full source row privately with `read memory://<id>`; match the returned bank and store to the scan. Establish project ownership and the permitted audience from evidence, not bank name alone. Decompose every material clause. For shared guidance, read the actual installed MSSRT source: reuse a full match, propose a missing rule or clause, or propose an amendment to the governing standard for a conflict. A proposal or topic match is not coverage. Keep local exceptions and unresolved mixed entries active. Never paste raw memory, transcripts, secrets, or the scan receipt into tickets or PRs.
3. **Verify the complete replacement.** For the project fact, use the authoritative committed file, or deliver the minimum missing material through that repository's separately authorized review process. A draft, rejection, or ambiguous ownership or visibility leaves the original untouched. Include the canonical file in the reviewed project selection. Verify the project bank with `preview` and independently record the shared and project dispositions. A covered shared clause needs its installed source path, section's starting line, and exact installed source revision from `/mssrt memory sync status`. Review semantic coverage yourself; the tool can verify locators but cannot decide equivalence.
4. **Retire exactly one reviewed row.** In the owning project's normal OMP session, run `/project-memory retire <reviewed JSON receipt>` with the shape below, or call `mssrt_reconcile_project_memory` with `action: "retire"` and the object as `receipt`. Agents use `action: "scan", bank: "<exact-bank-name>"` for the read-only scan. Use the bank identity and `id`, `store`, `version` exactly as returned, and the selected replacement section's starting line (line 1 for a non-Markdown file). Only submit an affirmative receipt after the maintainer authorizes this exact retirement. The write rechecks the row, store, and source database and uses native invalidation in the same SQLite transaction. A changed or moved source is retained; rescan and review it again.
5. **Index and verify.** Run `sync` on the reviewed Git replacement after retirement. If interrupted, resume from that durable Git revision, not the retired text. If `HEAD` has advanced, verify the current reviewed successor still covers the fact before syncing it. Repeating retirement with the same receipt does not re-retire a linked source; repeating sync does not duplicate rows. Fresh recall in the wrong bank must no longer return the authored ID, and the owning project must find the Git-backed replacement with the cited path and revision. The original is still retained in native history; no hard deletion is implied. Report retirement and indexing separately, including any pending index or unreadable bank.

Example receipt for a wholly project-specific fact (identifiers below are illustrative):

```json
{
  "source": { "bank": "default", "database": "/path/to/selected.db", "fileIdentity": "101:202" },
  "record": {
    "id": "<authored ID>",
    "store": "working",
    "version": "<64-character scan fingerprint>"
  },
  "replacement": {
    "repository": "github.com/example/project",
    "revision": "<full-reviewed-SHA>",
    "path": "docs/decisions/search-panel.md",
    "line": 1
  },
  "review": {
    "ownership": "verified",
    "visibility": "authorized",
    "externalization": "reviewed",
    "shared": "project-only"
  }
}
```

For a mixed entry, use `shared: "covered"` and `sharedSources: [{"revision":"<installed fingerprint>","path":"<MSSRT source path>","line":1}]` with every covering passage. Use neither value to bypass `missing` or `conflict`; an unresolved clause keeps the whole authored record active. This command doesn't create issues, edit repositories, install rules, or claim that an open proposal shipped. Keep the receipt in the existing private task evidence, not in Git.

## Output Contract

```text
Purpose: <knowledge gap and intended readers>
Success condition: <what a reader can now find and trust>
Sections: <created or retained docs sections and why>
Authority: <domain/product, code, and QA/test sources>
Publication boundary: <repository visibility and explicit documentation-site policy>
Verification: <links and source claims checked>
Residual risk: <open ownership, source conflict, or none>
```
