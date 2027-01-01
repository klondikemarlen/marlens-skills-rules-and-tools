# Changelog

All notable changes to this project are documented here, based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/). This project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

An open release PR’s version heading and UTC date identify a candidate, not a release. The merge to `main` releases that version; check the date against the linked PR’s `mergedAt`. Historical dates are merge dates, not install or deployment dates. Entries migrated from the README retain their original prose.

## Unreleased

## [8.1.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2599) - 2027-01-01

### Fixed

- Split the Code Organization Reference so automatic review can capture each document separately. For moved sections, follow the links at the top of the original reference.

## [8.1.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2597) - 2026-12-31

### Changed

- Trace runtime delegation separately from imports when checking for circular decisions.
- Prefer Lodash emptiness checks on known collections without treating missing results as empty.

## [8.1.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2595) - 2026-12-31

### Changed

- Make nested setup visible before deciding whether to split a file.
- Check examples against their assumptions and require evidence for claims about actual behavior.

## [8.1.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2592) - 2026-12-31

### Changed

- Keep nullable Vue inputs required and hide unavailable Edit links without changing direct access.
- Distinguish public sort defaults from fallbacks needed only for grouped pagination.

## [8.1.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2587) - 2026-12-31

### Changed

- Review self-contained instructions without requiring history for illustrative links or proof of publication for candidate headings.
- Separate TypeScript conversions from behavior changes and keep parent API names visible in nested calls.

## [8.1.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2585) - 2026-12-31

### Fixed

- Match skill review evidence to what changed. Check new destinations through the installed consumer and test missing-source behavior with the source absent, not by repeating successful loads for wording edits.

## [8.1.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2580) - 2026-12-31

### Fixed

- Stop before collecting diagnostics or posting if `/skill:bug-report` cannot read the required reporting procedure.

## [8.1.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2578) - 2026-12-31

### Changed

- Distinguish permission to submit from required preloads and business prerequisites, including for administrators.
- Explain how to maintain design artifacts without duplicating an index in the folder README.

## [8.1.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2574) - 2026-12-31

### Added

- Use `/skill:bug-report` for Ubuntu Launchpad reports. Save a private draft before restarting, match the incident to the right boot and verify a submitted comment before retrying.

## [8.0.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2573) - 2026-12-31

### Changed

- Name test actors for the role or relationship that explains access. Keep neutral names when the role doesn't matter.
- When routes become nested, follow sibling API modules for scoped writes and keep independent reads in place.

## [8.0.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2569) - 2026-12-31

### Changed

- Apply collection visibility to rows and counts. Keep ordinary updates in one policy and enforce server-owned fields at runtime.
- Separate rejection tests from proof of rollback. Test application validation rather than built-in ORM behavior.
- Prefer established authentication protocols over custom handshakes.

## [8.0.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2561) - 2026-12-30

### Changed

- Distinguish field updates from read access and general edit grants. Keep inherited inputs, service imports and fresh responses with their existing owners.
- Choose QA accounts by scenario, distinguish confirmed regressions from suspicions, preserve PR checklist wording and link pushed commits directly.

## [8.0.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2551) - 2026-12-30

### Changed

- Compare outcomes with and without optional review feedback before reducing coverage for a model. Keep mandatory checks in place.

## [8.0.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2550) - 2026-12-30

### Changed

- Try ordinary project-local tool discovery before adding a launch wrapper.
- Check every rewritten PR in a stack against its own description template before publishing and after saving.

## [8.0.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2549) - 2026-12-30

### Changed

- Preserve service rejection coverage when removing duplicate tests. Match logging to the errors it covers and name the affected resource in public errors.
- Distinguish fixed enum references and useful SQL aliases from cases that need different treatment.
- Keep lasting product stories discoverable and verify local development tools through the editor that uses them.

## [8.0.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2548) - 2026-12-30

### Changed

- Keep a single editable-state gate in one policy. Separate permission to act from the fields a client may submit.
- Use the trusted route parent for nested writes and constrain both list results and counts to that parent.

## [8.0.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2546) - 2026-12-30

### Fixed

- Skip administrator approval when Linux already prevents the command from gaining privileges.

## [8.0.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2531) - 2026-12-29

### Changed

- Show how to test rollback without mistaking an early failure for a reverted write.

## [8.0.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2525) - 2026-12-29

### Changed

- Clarify how workflow state controls writable fields, when persistence checks suffice, and how tests reference saved records.

## [8.0.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2516) - 2026-12-29

### Changed

- Clarify when nested writes check visibility on a loaded record instead of applying a collection filter.

## [8.0.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2514) - 2026-12-29

### Removed

- **Breaking:** Removed `/mssrt memory reconcile`, `conventions-memory reconcile` and the `reconcileAuthoredGlobalMemory` setting. Old opt-ins no longer run. Existing memories and prior retirements are unchanged. Use `/mssrt memory sync on`, `off` or `status` to manage only imported conventions.

## [7.1.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2511) - 2026-12-29

### Changed

- Distinguish ancestor visibility from permission to create, update or delete a child.
- Check source meaning before blocking imports, and distinguish atomic saves from additional concurrency controls.
- Preserve the list history entry after creation and show requested terminal demos in the conversation.

## [7.1.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2510) - 2026-12-29

### Fixed

- Show pending approvals in GNOME Overview and put the exact administrator command directly below its intended effect.

## [7.1.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2508) - 2026-12-28

### Changed

- Clarify nested create and update permissions, and distinguish public validation errors from unexpected controller failures.

## [7.1.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2506) - 2026-12-28

### Fixed

- Restore Prettier and Balanced formatting checks for embedded PostgreSQL examples with named parameters.

## [7.1.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2505) - 2026-12-28

### Changed

- Revise existing guidance first and check that the correction changes the intended decision without breaking valid exceptions.

## [7.1.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2502) - 2026-12-28

### Changed

- Clarify when a partial update replaces child records, how to report the first invalid selection, and when to recalculate a stored total.

## [7.1.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2500) - 2026-12-28

### Changed

- Share 11 more installed workflows, including Feature, Commit, and both merge routes. Direct workflow links retain their section headings.

## [7.1.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2498) - 2026-12-28

### Changed

- Route 22 skill fallbacks to the same procedures as their repository guides. Existing workflow links open section indexes; project-local workflows still take priority.

## [7.0.31](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2497) - 2026-12-28

### Changed

- Shorten Vue guidance on component reuse, editing, and asynchronous state while keeping existing section links.

## [7.0.30](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2495) - 2026-12-28

### Changed

- Shorten the Code Organization guidance on test scenarios, error handling, service methods, and guards while keeping existing section links.

## [7.0.29](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2491) - 2026-12-28

### Changed

- Start Code Review with a short checklist and read specialist checks by affected behavior. Installed and repository reviews now use the same shared guidance.

## [7.0.28](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2480) - 2026-12-28

### Fixed

- Format the cohesive module review example with the project's Prettier configuration.

## [7.0.27](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2478) - 2026-12-28

### Changed

- Review replaced entry points through their last production caller, test, and barrel export while preserving documented public deprecation windows.

## [7.0.26](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2476) - 2026-12-28

### Changed

- Explain what Budget, Balanced, and Quality verification results establish, and require explicit coverage decisions for new and changed checks.

## [7.0.25](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2475) - 2026-12-28

### Fixed

- Preserve stale local topics with undelivered submodule revisions even when Git is configured to hide submodule changes.

## [7.0.24](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2473) - 2026-12-28

### Changed

- Explain when `/reload keep` verifies local extension changes and why released plugins still need fresh-process QA.

## [7.0.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2472) - 2026-12-28

### Fixed

- Print an ownership-repair command that works in an ordinary terminal without adding the plugin to `PATH`.
- Report a delivered detached checkout separately from its stale local topic and offer a tip-pinned branch-only cleanup when the topic’s changes are accounted for.

## [7.0.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2468) - 2026-12-24

### Fixed

- Prevent unexpected-stop correction from adding another author response to isolated guidance outcome trials.

## [7.0.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2463) - 2026-12-24

### Changed

- Prefer the project's default test harness while keeping inputs and overrides that drive each scenario visible in Arrange.

## [7.0.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2466) - 2026-12-24

### Changed

- Show how a shared client module can own its public name while keeping existing default imports and barrel imports on the same instance.

## [7.0.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2465) - 2026-12-24

### Changed

- Show how a clean npm consumer install provisions local packages and their runtime dependencies without a separate sibling install.

## [7.0.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2464) - 2026-12-23

### Changed

- Show how Vue views keep loading until the latest read settles, separately from per-request model flags.

## [7.0.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2462) - 2026-12-23

### Fixed

- Keep a failed terminal preview open so operators can read the command's diagnostic before returning its exit status to the caller.

## [7.0.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2459) - 2026-12-23

### Fixed

- Reconcile temporary configuration backups against the verified surviving owner before finishing cleanup, preserving unique or uncertain copies privately.

## [7.0.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2458) - 2026-12-23

### Fixed

- Report the standalone cleanup path for a detached checkout at the exact merged pull request head without removing the checkout or its topic refs.

## [7.0.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2452) - 2026-12-23

### Changed

- Use verified, audience-appropriate named Hiver web links on Jira reports and keep distinct customer conversations findable on the same issue.

## [7.0.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2451) - 2026-12-23

### Changed

- Put a primary operation before the convenience functions that delegate to it without changing execution order.

## [7.0.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2450) - 2026-12-23

### Changed

- Check screenshot framing and legibility at the intended display size, separately from upload and placement.

## [7.0.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2453) - 2026-12-23

### Changed

- Keep valid rows visible while loading replacements, align equivalent list status messages, and use realistic paginated test responses.

## [7.0.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2448) - 2026-12-23

### Fixed

- Carry unresolved worktree and branch cleanup across follow-ups, and recheck it before scheduling exit.

## [7.0.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2442) - 2026-12-23

### Changed

- Keep rich-text sanitization with the model and escape ordinary text at the template's output boundary.

## [7.0.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2441) - 2026-12-23

### Changed

- Make TypeScript field keys, writable request attributes, declaration types, and caller-facing hover documentation explicit.

## [7.0.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2439) - 2026-12-23

### Changed

- Keep ordinary client saves simple and handle necessary recovery reads separately from the failed write.

## [7.0.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2438) - 2026-12-23

### Changed

- Apply named predicate guidance and Scoped Readability across TypeScript while preserving actual inputs, narrowing, and deliberate primitive-only checks.

## [7.0.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2437) - 2026-12-23

### Changed

- Review computed inputs in moved expressions and restored writes, distinguish live instance reads from snapshots, and copy shared defaults at the mutable-state boundary.

## [7.0.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2435) - 2026-12-23

### Changed

- Clarify Vue setup order through route-backed state and show how compatible field rules handle independent numeric constraints.

## [7.0.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2434) - 2026-12-23

### Changed

- Name maintained documentation images for their subjects and use CSS for separate decorative borders without losing screenshot content or required print fidelity.

## [7.0.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2433) - 2026-12-23

### Changed

- Make paired outcomes, scenario-specific setup, and collaborator import order easier to check when adding or moving tests.

## [7.0.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2432) - 2026-12-23

### Changed

- Clarify where error class fields and constructors belong, and when to keep a generic error directly constructible.

## [7.0.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2431) - 2026-12-23

### Changed

- Rename `/skill:global-standards-violation` to `/skill:violation`. The former slash name is removed; `gsv` still works as a prompt shortcut.

## [6.3.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2426) - 2026-12-23

### Fixed

- Declare the actual scope of each Verifier rule so directory audits do not imply repository-wide coverage and snapshot audits do not pass rules that need a comparison.

## [6.3.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2424) - 2026-12-23

### Added

- Ask Jira Report to review a live saved description without editing the issue or treating correct headings as proof of good content.

## [6.2.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2402) - 2026-12-22

### Changed

- Distinguish evidence of per-operation cleanup from a policy-level bound on shared resource growth.

## [6.2.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2400) - 2026-12-22

### Changed

- Explain when a request needs its own timeout and how to justify its duration for reads and writes without assuming cancellation rolls back a write.

## [6.2.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2399) - 2026-12-22

### Changed

- Distinguish peer decision branches from guards, keep short branch-local error text inline, and clarify when Lodash emptiness checks preserve string semantics.

## [6.2.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2397) - 2026-12-22

### Changed

- Clarify required props and control parity across equivalent Vue components, and show where to put URL-backed UI state and how to name watcher inputs.

## [6.2.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2395) - 2026-12-22

### Fixed

- Correct formatting in the Vue component authoring reference.

## [6.2.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2392) - 2026-12-22

### Added

- Inspect, repair ownership, and remove one disposable generated directory without retiring its worktree. Administrator approval applies only to ownership repair; removal runs separately as the ordinary user.

## [6.1.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2390) - 2026-12-22

### Added

- Freeze guidance predictions and recheck them on a known replacement model snapshot. Report agreement, reversal, or inconclusive evidence without changing guidance or model settings.

## [6.1.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2389) - 2026-12-22

### Added

- Compare local guidance-study receipts across exact model routes and dated capability mappings. Run controlled additions or rewrites without changing unrelated context or treating incomplete trials as evidence.

## [6.0.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2386) - 2026-12-22

### Changed

- Match named frontend request inputs to their backend wire contracts without passing view-only or server-only fields.

## [6.0.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2385) - 2026-12-22

### Changed

- Clarify Vue draft editing: reuse field validation, preserve sibling model settings, keep message visibility consistent, and prevent obsolete async watcher runs from committing.

## [6.0.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2382) - 2026-12-22

### Fixed

- Find MCP Task for enable, disable, disconnect, and restore requests. Use the owning host's control for configured connectors and unmount only session mounts.

## [6.0.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2380) - 2026-12-22

### Changed

- Clarify how to make state-changing branches readable and keep duplicate handling consistent across sibling ID payloads.

## [6.0.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2378) - 2026-12-22

### Changed

- Use `/skill:purge` for sensitive data in Git, GitHub, container images, or other retained copies. Location-specific procedures stay out of autocomplete.

### Removed

- The public `/skill:git-history-purge` and `/skill:git-history-scrub` invocations. Use `/skill:purge` instead; existing links to the Git walkthrough still work.

## [5.44.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2375) - 2026-12-22

### Fixed

- Correct formatting in the worktree cleanup source and tests. Cleanup behavior is unchanged.

## [5.44.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2365) - 2026-12-22

### Added

- Use Cleanup on its own or during Wrap-Up to dispose of verified task resources. On Linux, `retire-merged-worktree repair-ownership` repairs the blocking directories after terminal approval without unregistering or deleting the checkout.

## [5.43.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2366) - 2026-12-22

### Fixed

- When purging Git history, check whether historical container builds received the affected content and whether it persists in published image layers or build caches.

## [5.43.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2358) - 2026-12-22

### Changed

- Find the Git history cleanup guide with `/skill:git-history-purge`. The old `git-history-scrub` invocation still leads to the guide; neither invocation rewrites or publishes history.

## [5.43.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2357) - 2026-12-22

### Fixed

- Make support replies ask for confirmation only when the sender needs it, and omit duplicate closings when the sender’s account adds a signature.

## [5.43.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2352) - 2026-12-21

### Fixed

- Initialize fresh drafts and validation when reusable Vue editors open, not while they are closing.

## [5.43.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2353) - 2026-12-21

### Added

- Inspect an exact merged worktree and its topic refs without changing them. Wrap-Up now reports pending retirement separately from Compose shutdown and preserves topics whose historical merge is no longer on the live base.

## [5.42.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2349) - 2026-12-21

### Fixed

- Diagnose MCP entries in the host that shows them and guide temporary activation, user-led sign-in, and verified cleanup.

## [5.42.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2348) - 2026-12-21

### Fixed

- Give operators copyable ownership repair commands with literal, verified paths when a worktree preview is unavailable.

## [5.42.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2344) - 2026-12-21

### Fixed

- Give retained legacy job payload readers a removal date and an explicit queue-drain condition.

## [5.42.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2343) - 2026-12-21

### Fixed

- Reuse existing error types for message-only failures without changing how callers distinguish recovery.

## [5.42.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2342) - 2026-12-21

### Fixed

- Document a user-led Snap Firefox handoff through the existing desktop session when the agent shell cannot launch it.

## [5.42.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2341) - 2026-12-21

### Fixed

- Check production options against binding local layout rules even when the formatter accepts compact arguments.

## [5.42.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2313) - 2026-12-21

### Changed

- Keep enum names visible in comparisons while allowing useful runtime fields to be destructured.

## [5.42.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2336) - 2026-12-21

### Fixed

- Name shared internal decision values and preserve enough context at their use sites.

## [5.42.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2335) - 2026-12-21

### Fixed

- Keep context required through Vue wrappers and reuse records already available to the wrapper.

## [5.42.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2334) - 2026-12-21

### Fixed

- Keep standalone callable delegates thin and resolve application-owned runtime files from an explicit root.

## [5.42.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2340) - 2026-12-21

### Fixed

- Keep Git history scrub publication within approved refs even when local Git settings follow tags or recurse into submodules.

## [5.42.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2338) - 2026-12-21

### Added

- Guide repository owners through credential containment, a rehearsed Git history scrub, guarded publication, and private GitHub cleanup.

## [5.41.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2333) - 2026-12-18

### Fixed

- Distinguish short exit guards from conditional actions in scoped readability, and make normalization and absence decisions explicit.

## [5.41.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2332) - 2026-12-18

### Fixed

- Describe intended results in progress copy and match recovery instructions to the reader’s permissions.

## [5.41.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2331) - 2026-12-18

### Fixed

- Retain the original review-and-merge instruction when a verified correction leaves every current PR file viewed by the reviewing maintainer.

## [5.41.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2311) - 2026-12-18

### Changed

- Keep the six semantic Verifier checks in Quality until a cheaper tier is validated.

## [5.41.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2309) - 2026-12-17

### Fixed

- Retry a recorded partial worktree retirement after Git unregisters the checkout, without elevating or adopting replacements.

## [5.41.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2308) - 2026-12-17

### Fixed

- Keep an operator’s trusted ownit shortcut in the manual cleanup handoff without bypassing safety refusals.

## [5.41.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2307) - 2026-12-17

### Added

- Generate and refresh an editable inventory of current product behavior with stable decision IDs.

## [5.40.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2306) - 2026-12-17

### Added

- Draft or revise technical replies and first-contact emails with the email skill, without mailbox access or sending.

## [5.39.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2305) - 2026-12-17

### Fixed

- Resolve verified nonsecret target arguments before handing off an exact operational command.

## [5.39.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2304) - 2026-12-17

### Fixed

- Trace migrated routes through first-party client ownership and request types, not just the URL and payload.

## [5.39.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2303) - 2026-12-17

### Fixed

- Check existing behavior before adding a mechanism and keep review corrections within the accepted scope.

## [5.39.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2299) - 2026-12-17

### Fixed

- Make pending previews discoverable from desktop notifications and show a single approval deadline for waits up to 72 hours.

## [5.39.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2298) - 2026-12-17

### Fixed

- Show and copy the exact administrator command beside Continue without expanding Details.

## [5.39.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2295) - 2026-12-17

### Fixed

- After a failed Command Preview, distinguish uncertain effects from a safe operator handoff and reuse the owning bug report.

## [5.39.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2290) - 2026-12-17

### Fixed

- Keep independently reusable fixtures separate and document how their composition controls teardown.

## [5.39.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2289) - 2026-12-17

### Fixed

- Serialize the agreed request shape in first-party clients while preserving server validation, authorization, and supported legacy forms.

## [5.39.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2288) - 2026-12-17

### Fixed

- Construct safe public and log views, retain meaningful error codes, and match distinctive expected causes without pinning incidental wrappers.

## [5.39.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2287) - 2026-12-17

### Fixed

- Keep collection preconditions explicit and share discriminator matching with the transformation.

## [5.39.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2286) - 2026-12-17

### Fixed

- Finish authorized standards follow-ups in one invocation and link exact correction commits.

## [5.39.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2285) - 2026-12-17

### Fixed

- Use Command Preview for authorized worktree ownership repair and distinguish verified leftovers from unknown directories.

## [5.39.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2282) - 2026-12-17

### Fixed

- Allow Automatic Verifier to lint only the changed Python files in this repository.

## [5.39.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2280) - 2026-12-17

### Added

- Preview the exact command before running it in an optional current-user terminal, and report the child exit status without recording terminal input or output.

## [5.38.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2279) - 2026-12-17

### Fixed

- Match project formatting in the worktree retirement helper and its tests.

## [5.38.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2275) - 2026-12-17

### Fixed

- Use the retirement helper for supported Wrap-Up cleanup and make an ownership-blocked checkout safe to retry after manual repair.

## [5.38.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2274) - 2026-12-17

### Changed

- Prefer YAML for project memory selection, preserve existing JSON manifests, and opt this repository in for its maintainer and deployment guides.

## [5.37.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2269) - 2026-12-16

### Changed

- Select reviewed knowledge directories with Markdown globs and preview which source files would enter or leave project memory.

## [5.36.28](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2267) - 2026-12-16

### Changed

- Keep expected messages visible in the consuming test while preserving log suppression through asynchronous fixture teardown.

## [5.36.27](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2261) - 2026-12-16

### Changed

- Fix Prettier formatting in the two reported guidance files without collapsing the intentional multiline example.

## [5.36.26](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2259) - 2026-12-16

### Changed

- Expose intentionally shared input contracts with their functions without tying consumers to parameter positions.

## [5.36.25](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2258) - 2026-12-16

### Changed

- Separate simple initialization, required derived state, and caller-visible conversion or actions.

## [5.36.24](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2257) - 2026-12-16

### Changed

- Distinguish genuine user selections, derived values, and deliberate neutral substitutes.

## [5.36.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2255) - 2026-12-16

### Changed

- Separate expected-log filters from fixture setup with one blank line.

## [5.36.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2250) - 2026-12-16

### Changed

- Separate warning and error logs from the next action without padding block endings or splitting log groups.

## [5.36.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2249) - 2026-12-16

### Changed

- Use explicit branches by default and reserve ternaries for materially clearer, side-effect-free value mappings.

## [5.36.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2248) - 2026-12-16

### Changed

- Keep meaningful scenario records on separate lines, including lists passed directly in Act.

## [5.36.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2247) - 2026-12-16

### Changed

- Keep code with independent reasons to change separate; extract a named boundary for a shared contract.

## [5.36.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2246) - 2026-12-16

### Changed

- Ask for documented reauthentication when an expired session blocks a required live check, then retry that check.

## [5.36.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2245) - 2026-12-16

### Changed

- Finish authorized GSV corrective delivery and tracker filing in the same invocation without extending either authority.

## [5.36.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2244) - 2026-12-16

### Changed

- Put exact expected-log filters first and choose a stable failure at the scenario boundary.

## [5.36.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2234) - 2026-12-16

### Added

- Open the existing Prototype workflow with /skill:wireframe; /skill:prototype still works.

## [5.36.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2233) - 2026-12-16

### Fixed

- GSV traces why a repeat violation was missed and drafts an actionable report when it cannot file one.

## [5.36.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2230) - 2026-12-16

### Changed

- Omit unnecessary product names and read needed identity from the existing branding configuration.

## [5.36.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2229) - 2026-12-16

### Changed

- Keep troubleshooting-only lifecycle traces at debug and scope suppression to deliberately triggered diagnostics.

## [5.36.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2228) - 2026-12-16

### Changed

- Use a useful authorized paginated list for count consumers when a minimal page is cheap.

## [5.36.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2227) - 2026-12-16

### Changed

- Predictive previews use the same eligibility decisions as the operation without acting or replacing authorization.

## [5.36.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2226) - 2026-12-16

### Changed

- Revise saved previews at the same link, or verify a permitted alias when a move is unavoidable.

## [5.36.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2220) - 2026-12-16

### Changed

- Vue guidance shows how to keep collection prop references stable across unrelated renders without hiding real updates.

## [5.36.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2219) - 2026-12-16

### Changed

- Test guidance matches expected logs message by message so unexpected diagnostics remain visible.

## [5.36.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2216) - 2026-12-16

### Fixed

- Wrap-Up verifies worktree, branch, and Compose cleanup before an explicitly requested exit, even after merge and handoff.

## [5.36.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2213) - 2026-12-16

### Changed

- Consolidate shared setup in one hook at each suite level without changing nested or runner-wide ownership.

## [5.36.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2212) - 2026-12-16

### Fixed

- GSV fixes and verifies confirmed violations in editable targets, traces why they were missed, and links an authorized follow-up report in a short reply.

## [5.36.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2209) - 2026-12-15

### Changed

- Keep the owner visible on repeated domain constants when it identifies the target; preserve useful locals and property-access behavior.

## [5.36.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2208) - 2026-12-15

### Changed

- Fixture guidance shows how to load server-backed test data through the real composable without bypassing related state.

## [5.36.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2205) - 2026-12-15

### Changed

- Distinguish independent outcomes and scenario flags from genuine result collections and homogeneous input cases.

## [5.36.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2204) - 2026-12-15

### Changed

- Add a quick skill entrypoint for investigating reported global standards violations.

## [5.35.40](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2203) - 2026-12-15

### Changed

- Check required local suite levels within the structural verifier’s supported scope.

## [5.35.39](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2202) - 2026-12-15

### Changed

- Name computed payload lookups without changing their evaluation order or scope.

## [5.35.38](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2201) - 2026-12-15

### Changed

- Keep fixture projections local to each API representation and put scenario-specific router setup in Arrange.

## [5.35.37](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2200) - 2026-12-15

### Changed

- Record material implementation tradeoffs without turning mechanisms or performance proxies into product requirements.

## [5.35.36](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2190) - 2026-12-15

### Changed

- Background-job guidance keeps domain notifications in the concrete job or its service without changing queue lifecycle behavior.

## [5.35.35](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2189) - 2026-12-15

### Fixed

- Triage reconciles each selected ticket and separates native Priority updates from recommendations.

## [5.35.34](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2188) - 2026-12-15

### Fixed

- Command Preview reports request acceptance, GTK presentation and approval on stderr without changing the final JSON result.

## [5.35.33](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2184) - 2026-12-15

### Changed

- Name distinct composable result types by domain role while preserving actual row, domain and transport contracts.

## [5.35.32](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2183) - 2026-12-15

### Changed

- Pass an already-loaded actor to a new in-process action service, and extract the ID at persistence without another lookup.

## [5.35.31](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2182) - 2026-12-15

### Changed

- Distinguish pre-action help from feedback for routine conditional outcomes, without hiding prerequisites or recovery guidance.

## [5.35.30](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2179) - 2026-12-15

### Changed

- Separate explicit refresh from eligible automatic request sharing.

## [5.35.29](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2178) - 2026-12-15

### Changed

- Distinguish a scalar held fixed within one evaluation from a reactive normalized identifier.

## [5.35.28](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2177) - 2026-12-15

### Changed

- Invoke the application-owned entry point for behavior while preserving registration tests.

## [5.35.27](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2175) - 2026-12-15

### Changed

- Allow a fresh shared auth baseline without hiding scenario-defining roles, relationships or actor state.

## [5.35.26](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2174) - 2026-12-15

### Changed

- Apply a standing recurrence request to unviewed files without altering review markers.

## [5.35.25](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2173) - 2026-12-15

### Fixed

- PR handoffs recheck live assignees and labels even after a session resumes.

## [5.35.24](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2170) - 2026-12-15

### Changed

- Review and Merge summarizes changes since the request, including code-style tweaks, and asks before major corrections without changing the manual re-review gate.

## [5.35.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2169) - 2026-12-15

### Changed

- The Vitest framework-handler example shows how to catch missing, duplicate, and wrong-message error deliveries with one full-history assertion.

## [5.35.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2163) - 2026-12-15

### Changed

- Polling guidance keeps routine cadence inside the poller without moving feature eligibility, stopping conditions, or immediate refresh out of the caller.

## [5.35.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2160) - 2026-12-14

### Changed

- Vue authoring guidance shows one dynamic outlet with only the props and listeners each route variant accepts.

## [5.35.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2159) - 2026-12-14

### Changed

- Code review links directly to explanatory comment guidance and distinguishes redundant narration from rationale the code cannot show.

## [5.35.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2158) - 2026-12-14

### Added

- Data Mine documents how to reconcile a GitHub issue census and audit correction patterns without mistaking repeated citations for independent incidents.

## [5.35.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2154) - 2026-12-14

### Changed

- Backend import guidance groups the project logger before domain dependencies without overriding project order or initialization requirements.

## [5.35.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2153) - 2026-12-14

### Changed

- Runtime-check guidance distinguishes guarantees from configured producers from untrusted values that still need validation.

## [5.35.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2152) - 2026-12-14

### Changed

- Action guidance distinguishes the action's own outcome or conditional effect from a separate decision that belongs to the caller.

## [5.35.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2147) - 2026-12-14

### Changed

- Lifecycle examples distinguish flexible callback slots from call-specific recovery and subtype-wide policy.

## [5.35.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2151) - 2026-12-14

### Changed

- Page authoring and review guidance traces which request overlaps the UI actually supports before adding guards or race tests.

## [5.35.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2148) - 2026-12-14

### Changed

- Vue guidance shows how resource-bound components share reactive selectors without owning another fetch or store.

## [5.35.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2144) - 2026-12-14

### Changed

- Test preflight checks which implementation owns a behavior before moving its tests, while preserving public facade and feature coverage.

## [5.35.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2139) - 2026-12-14

### Changed

- Test guidance contrasts separately named backend safeguards with table-driven variations of one contract.

## [5.35.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2137) - 2026-12-14

### Changed

- Guarded Computations shows when to forward an option and when its presence requires a separate decision.

## [5.35.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2133) - 2026-12-14

### Changed

- Private helper guidance distinguishes explicit request inputs from fixed imports and dependencies the caller actually selects.

## [5.35.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2132) - 2026-12-14

### Changed

- Vue guidance distinguishes automatic reads, explicit refresh, and loading display without turning view state into request ownership.

## [5.35.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2130) - 2026-12-14

### Changed

- Before changing a JavaScript or TypeScript test assertion, use a short guide to choosing matchers, isolating setup calls, and checking complete ordered requests.

## [5.35.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2129) - 2026-12-14

### Fixed

- Learn checks existing guidance and recalled preferences before writing a memory, so a new example doesn't create a duplicate lesson.

## [5.35.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2126) - 2026-12-14

### Changed

- Review large result sets page by page without bringing every row into the conversation. In composed workflows, read the instructions needed for the current decision without skipping checks or relying on instructions lost from context.

## [5.35.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2122) - 2026-12-14

### Changed

- Control the dependency operation and exercise the application code that handles its result.

## [5.35.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2121) - 2026-12-14

### Changed

- Distinguish shared policy from matching literals, prepared values from display formatting, and operation inputs from owned state.

## [5.35.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2120) - 2026-12-14

### Changed

- Pause before a correction expands scope or invalidates substantial review, not before routine local fixes.

## [5.35.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2119) - 2026-12-14

### Changed

- Keep clear failure reporting and required safeguards; omit speculative recovery for ordinary failures.

## [5.35.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2114) - 2026-12-14

### Added

- Confirmed `temporary-mcp-task` runs now report child-only token usage on stderr and save the latest receipt without storing the prompt, transcript, or tool output.

## [5.34.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2108) - 2026-12-11

### Changed

- Shared guidance requests now ask which decision another project faces and what the existing guidance leaves unanswered. A local implementation choice or an already-covered example does not need a shared ticket.

## [5.34.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2105) - 2026-12-11

### Changed

- Turning Verifier off removes its merge gate. No waiver is needed; independent checks and approvals still apply.

## [5.34.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2103) - 2026-12-11

### Changed

- The readability rule points to one guide for guard clauses, including when a named predicate helps a caller and when an inline check is clearer.

## [5.34.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2100) - 2026-12-11

### Changed

- Vue guidance links component-extraction decisions to state-specific content ownership and shows how async handlers preserve the clicked item's identity.

## [5.34.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2097) - 2026-12-10

### Changed

- Eligible GitHub deliveries check the exact merged task worktree and report which resources were retired or retained and why.

## [5.33.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2096) - 2026-12-10

### Changed

- Lock guidance separates periodic skips from interactive retries and preserves callback results and unrelated failures.

## [5.33.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2095) - 2026-12-10

### Changed

- A server-rendered report example keeps variants, locale-backed labels, and formatting with the producer, and escaping with the template.

## [5.33.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2094) - 2026-12-10

### Changed

- Guidance for narrow lists keeps identifying filename suffixes and extensions available before selection.

## [5.33.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2093) - 2026-12-10

### Changed

- Clients can inherit first-party API defaults rather than repeating settings such as page size.

## [5.33.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2092) - 2026-12-10

### Added

- Use the engineering and review guidance to choose storage and test automatic retention for long-lived local histories, including analytics, and recommend upgrades for unbounded JSON histories.

## [5.33.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2086) - 2026-12-10

### Fixed

- The Vue loading example notifies the parent even when a refresh starts and finishes within the same tick.

## [5.33.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2087) - 2026-12-10

### Fixed

- Screenshot publishing preserves the original PR prose around duplicate link definitions. Firefox can verify an already-saved batch in a later screenshot section without repeating the uploads.

## [5.33.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2083) - 2026-12-10

### Changed

- Try `/command-preview demo` in OMP or `command-preview --demo` in a terminal with the package commands on `PATH`. The existing `privilege-preview` spellings still work in both places.
- Start with the shorter README for installation and first use, or open [Choose Well](docs/choose-well.md) when making a code design decision.
- Maintainers can explicitly waive Verifier for a named PR without enabling the plugin. Other merge gates still apply.

## [5.32.27](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2079) - 2026-12-08

### Changed

- The Vue authoring guide shows how to expand either end of an ordered list without interrupting the row sequence or changing the other disclosure.

## [5.32.26](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2078) - 2026-12-08

### Changed

- Error-handling guidance distinguishes a failed operation from the specific recovery its view presents, without treating an empty result or cancellation as a failure.

## [5.32.25](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2076) - 2026-12-08

### Changed

- A reviewer that needs an explicit model receives the already-authorized selector on an in-scope retry. A changed comparison still requires its own verdict.

## [5.32.24](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2072) - 2026-12-08

### Changed

- Component test review follows table labels into their consumers. It distinguishes rows hiding separate rendering behaviors from titles displaying real inputs to a single rule.

## [5.32.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2071) - 2026-12-08

### Changed

- The frontend API template distinguishes routine CRUD from named lifecycle transitions in existing mixed clients without changing endpoint ownership.

## [5.32.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2070) - 2026-12-08

### Changed

- Service signature guidance places the actor after required operation data and before optional options, in both constructors and calls.

## [5.32.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2069) - 2026-12-08

### Changed

- Collection guidance distinguishes owner-defined empty metadata from meaningful absence. Formatting guidance shows when an event branch needs its own method.

## [5.32.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2068) - 2026-12-08

### Changed

- Naming guidance keeps adequate variables and names guards for the condition they enforce, even when they return the confirmed resource.

## [5.32.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2067) - 2026-12-08

### Changed

- The complete-collection example checks persisted records directly in the established read order rather than sorting or reshaping them for the assertion.

## [5.32.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2066) - 2026-12-08

### Changed

- Resource-bound Vue lists load by identifier unless a measured slowdown justifies passing records. UI-only counts use complete data already available to the view; authorized totals across pages remain server-owned.

## [5.32.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2065) - 2026-12-08

### Changed

- Data-repair guidance covers both invalid records and the writes that produce them. Persistence-test guidance explains how filtering on the expected outcome can hide a missing or unexpected row.

## [5.32.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2064) - 2026-12-08

### Changed

- Readability and review guidance use representative timings to justify speed-only concurrency and optional safeguards.

## [5.32.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2062) - 2026-12-08

### Changed

- Loading guidance follows the visible list: a skipped or obsolete fetch cannot publish a result for its replacement.

## [5.32.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2060) - 2026-12-08

### Changed

- Vue guidance reuses labels for equivalent actions and keeps transient search cues separate from persistent field instructions.

## [5.32.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2059) - 2026-12-08

### Fixed

- Wrap-up checks whether the linked ticket needs an authorized status update based on observed delivery.

## [5.32.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2058) - 2026-12-08

### Changed

- Vue component guidance distinguishes shared edits, child-owned loading transitions, successful saves with record IDs, and imperative refresh.

## [5.32.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2056) - 2026-12-08

### Changed

- Integration preview instructions now distinguish opening a real sandbox resource from displaying simulated results.

## [5.32.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2054) - 2026-12-08

### Fixed

- Review and merge now tells operators how to confirm an explicitly requested Verifier waiver without waiving CI or host review.

## [5.32.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2052) - 2026-12-08

### Fixed

- Merge decisions distinguish supplementary CI from required checks and stop the session’s local watcher when it is no longer needed.

## [5.32.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2049) - 2026-12-08

### Changed

- Triage prioritizes fixes in maintainer-controlled repositories that unblock other projects, puts external waits lower in the work queue, and favors confirmed bugs and observed delays over speculative improvements.

## [5.32.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2045) - 2026-12-08

### Fixed

- Review and merge recognizes a maintainer’s completed manual re-review after a rebase without treating viewed files as permission to merge.

## [5.32.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2039) - 2026-12-08

### Fixed

- Routine PR corrections now point to the same named-verifier handoff as final reviews, without requesting a merge.

## [5.32.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2035) - 2026-12-07

### Fixed

- Publishing PR screenshots keeps them in the existing Screenshots or QA Screenshots section instead of placing them below testing instructions.

## [5.32.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2031) - 2026-12-07

### Fixed

- Guidance trials no longer inherit the operator’s session advisors.

## [5.32.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2024) - 2026-12-07

### Added

- Guidance studies can select individual tasks and distinguish wrong decisions from citation or format errors in two evidence-based scenarios.

## [5.32.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2023) - 2026-12-07

### Changed

- Rejected guidance-study streams identify the first unexpected role category and count completed messages without copying rejected message text.

## [5.32.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2017) - 2026-12-04

### Changed

- Guidance studies resolve model and effort by task owner and distinguish incident-derived capability tasks from regression checks.

## [5.32.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2015) - 2026-12-04

### Added

- Maintainers can compare model answers with no guidance, one item, and retrieval across the guidance collection using the [paired outcome experiment](experiments/guidance-outcomes/README.md).

## [5.31.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2013) - 2026-12-04

### Changed

- Readable-code guidance distinguishes an application integration from its underlying SDK client when naming a service dependency.

## [5.31.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2006) - 2026-12-04

### Fixed

- Worktree retirement offers `ownit` before Git removes a permission-blocked checkout, so a cancelled repair leaves it registered for retry.

## [5.31.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2011) - 2026-12-04

### Changed

- Test lifecycle guidance pairs fake-clock setup and restoration inside the smallest affected suite, leaving sibling tests on real time.

## [5.31.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2009) - 2026-12-04

### Changed

- The Ruby action example binds required result keys together and prints each named value directly.

## [5.31.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2008) - 2026-12-04

### Changed

- CLI guidance distinguishes thin shell launchers from tools whose validation and file handling belong in a project-supported language.

## [5.31.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2007) - 2026-12-04

### Changed

- The APT adoption guidance shows a refresh and an exact-version install as one approval, with no install after a failed refresh.

## [5.31.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2005) - 2026-12-04

### Fixed

- The operator merge workflow accepts a new merge command after manual review of the same corrected PR head; viewed files alone do not grant permission.

## [5.31.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/2000) - 2026-12-04

### Changed

- The service placement guidance contrasts a parent-scoped line-item audit with an independent line-item operation.

## [5.31.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1999) - 2026-12-04

### Changed

- Trace one affected path and one sibling before passing variant-specific policy through a shared interface.

## [5.31.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1997) - 2026-12-04

### Changed

- The retry example separates the recovery mode from its private polling deadline instead of encoding modes as timestamps.

## [5.31.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1996) - 2026-12-04

### Changed

- Factory guidance now shows when to inherit model defaults and how to test invalid combinations without repairing them in setup.

## [5.31.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1991) - 2026-12-03

### Fixed

- Review and merge continues a pending final verifier request without requiring the operator to repeat the merge instruction.

## [5.31.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1990) - 2026-12-03

### Fixed

- On a verified PR blocked only by GitHub’s approving-review count, `review-and-merge … with override` attempts the administrative merge without asking again.

## [5.31.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1987) - 2026-12-03

### Changed

- Keep short, branch-specific Vue messages next to their display conditions while preserving shared formatting and localization.

## [5.31.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1986) - 2026-12-03

### Changed

- Preserve the evidence around an interrupted task when sanitizing an issue screenshot; crop when the smaller frame tells the whole story.

## [5.31.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1985) - 2026-12-03

### Changed

- Explain what a long wait is for and whether it holds up the requested work.

## [5.31.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1977) - 2026-12-03

### Changed

- Base material design decisions on what users should see and be able to do, not just what the current screen does.

## [5.31.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1981) - 2026-12-03

### Changed

- Give distinct unresolved problems their own linked issues, and route confirmed recurrences to the covering issue without automatically reopening it.

## [5.31.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1963) - 2026-12-03

### Changed

- Default public OMP plugin commands to shell and in-OMP entry points with equivalent outcomes and the same consent boundary.

## [5.31.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1964) - 2026-12-03

### Changed

- Use plain words for unambiguous command modes and offer completion only where the command accepts them.

## [5.31.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1967) - 2026-12-03

### Changed

- Name a derivation for what it computes and distinguish it from capturing a snapshot or writing results.

## [5.31.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1973) - 2026-12-03

### Changed

- Name Vue event handlers for actions delegated through optional component refs, preserving behavior while the child is absent or replaced.

## [5.31.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1972) - 2026-12-03

### Changed

- Keep refresh with the owner of the active record and pass reactive data to the rendering component.

## [5.31.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1975) - 2026-12-03

### Changed

- Find multiple compiled root groups in changed Vue components, with source locations and declared page exceptions.

## [5.30.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1966) - 2026-12-03

### Changed

- Use the message of an application-owned error designed for public display; keep untrusted diagnostics out of user feedback.

## [5.30.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1968) - 2026-12-03

### Changed

- Match comparable endpoints for equivalent failures while preserving required differences in status, response shape, and disclosure.

## [5.30.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1970) - 2026-12-03

### Changed

- Name the single case left in a private test table without changing its input or expectation; keep useful shared and multi-case tables.

## [5.30.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1969) - 2026-12-03

### Changed

- Allow a direct assertion on one spy’s complete delivery sequence while still rejecting bundles of unrelated effects.

## [5.30.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1980) - 2026-12-03

### Changed

- Restore plugin installation when OMP validates commands before initializing session settings.

## [5.30.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1974) - 2026-12-03

### Changed

- Add a separate opt-in to retire authored global memories only when installed guidance fully replaces them; keep unproven matches active.

## [5.29.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1971) - 2026-12-03

### Changed

- Index reviewed Git sources in the owning project memory bank and reconcile a separately authorized wrong-bank record without changing unrelated memories.

## [5.28.44](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1962) - 2026-12-03

### Changed

- Name the outstanding work in wait captions and count completion only when the operation reports comparable work units.

## [5.28.43](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1961) - 2026-12-03

### Changed

- Supply pinned, authorized evidence to an existing review without treating missing context as missing operator permission.

## [5.28.42](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1960) - 2026-12-03

### Changed

- Use native approval for an authorized Ubuntu workstation upgrade, separately from disposable release QA.

## [5.28.41](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1959) - 2026-12-03

### Changed

- Prefer rebasing a topic onto its actual base without disturbing a dirty primary checkout or rewriting shared history without authority.

## [5.28.40](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1958) - 2026-12-03

### Changed

- Re-register an existing GitHub stack in its authorized order without rewriting its branches or disturbing retained history.

## [5.28.39](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1965) - 2026-12-03

### Changed

- Preserve server-authorized target scope through an ID-based provider mutation, including the write itself.

## [5.28.38](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1956) - 2026-12-03

### Changed

- Publish or resume an authorized screenshot batch without a second terminal prompt. Manual Firefox sign-in and profile revocation still require consent.

## [5.28.37](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1932) - 2026-12-03

### Changed

- Deliver generated documents to a private task-specific temporary directory by default, honoring an explicit destination.

## [5.28.36](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1934) - 2026-12-03

### Changed

- Treat reusable maintainer engineering preferences as candidates for shared defaults while keeping project-specific decisions scoped.

## [5.28.35](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1933) - 2026-12-03

### Changed

- Compare a private forwarding helper with its inlined caller and the actual integration base, preserving meaningful domain names and completion behavior.

## [5.28.34](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1946) - 2026-12-03

### Changed

- Resolve nullable display text at the Vue consumer without changing the producer contract or replacing an intentional blank string.

## [5.28.33](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1944) - 2026-12-03

### Changed

- Validate required serializer preloads from the actual root, one association at a time, while preserving loaded nulls and empty collections.

## [5.28.32](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1945) - 2026-12-03

### Changed

- Test errors on the path the framework actually delivers them, using an expected error supported independently of the assertion.

## [5.28.31](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1947) - 2026-12-03

### Changed

- When adopting try-catch-tuple, pin the controlled source that was reviewed and preserve lockfile reproducibility.

## [5.28.30](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1940) - 2026-12-03

### Changed

- Revisit a declined upstream feature only when new evidence addresses the recorded reason for declining it.

## [5.28.29](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1941) - 2026-12-03

### Changed

- Request routine upstream maintenance on the existing pull request when public communication is authorized, then verify its actual head before resuming review.

## [5.28.28](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1943) - 2026-12-03

### Changed

- Accept a clear affirmative answer to a specific merge question without treating a vague acknowledgment as authority or bypassing review gates.

## [5.28.27](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1942) - 2026-12-03

### Changed

- Assign the owner and apply supported labels when creating a draft pull request, then verify the resulting metadata.

## [5.28.26](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1939) - 2026-12-03

### Changed

- Distinguish selecting a TUI command from executing it, and verify the visible result and process shutdown separately.

## [5.28.25](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1937) - 2026-12-02

### Changed

- Verify which daemon an alternate OMP client and its children reach, and clean up only an idle QA-owned daemon.

## [5.28.24](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1931) - 2026-12-02

### Changed

- Keep privilege previews recognizable by separating the authorized privileged operation from unprivileged diagnostics.

## [5.28.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1936) - 2026-12-02

### Changed

- Keep temporary preview indexes confined to a subprocess and verify the real index before primary checkout synchronization.

## [5.28.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1935) - 2026-12-02

### Changed

- Retarget a stacked pull request before publishing a rewrite that would make its head reachable from its old base.

## [5.28.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1930) - 2026-12-02

### Changed

- Inspect only the nonsecret production configuration fields needed for the task and keep recovery data inside its approved boundary.

## [5.28.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1900) - 2026-12-02

### Changed

- Use the binding-specific double-click option for Firefox BiDi and verify the resulting application state.

## [5.28.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1902) - 2026-12-02

### Changed

- Preserve explicitly accepted files during follow-up edits without treating Viewed as permission or acceptance.

## [5.28.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1901) - 2026-12-02

### Changed

- Include archived project items in all-open issue audits and keep membership, status, and issue state distinct.

## [5.28.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1899) - 2026-12-02

### Changed

- Bind specialized reads, edits, and delegated work to the selected worktree.

## [5.28.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1898) - 2026-12-02

### Changed

- Use the verified historical parent to check a child replay after a parent rewrite.

## [5.28.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1892) - 2026-12-02

### Changed

- Explain the user impact, recovery, and expected frequency behind an edge-case review finding before recommending a delivery decision.

## [5.28.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1890) - 2026-12-02

### Changed

- Distinguish live preflight, named verifier pickup, and a retained verdict when handing off review.

## [5.28.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1889) - 2026-12-02

### Changed

- Group related simple guard exits while preserving dependent calculations and project formatting.

## [5.28.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1888) - 2026-12-02

### Changed

- Skip optional module-boundary review for an isolated numeric fixture and direct assertion change. Imports, ambiguous edits and final reviews retain coverage.

## [5.28.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1886) - 2026-12-02

### Fixed

- Preserve literal GitHub label names in triage reports and PR labeling, including Unicode emoji and legacy shortcode names.

## [5.28.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1883) - 2026-12-02

### Changed

- Estimate how often an edge case occurs only when it matters to the decision. For stateful operations, check what the owner already prevents before adding recovery.

## [5.28.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1881) - 2026-12-02

### Fixed

- Fixture reviewers can check the trait a changed test actually calls without expanding review to unrelated code.

## [5.28.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1879) - 2026-12-02

### Changed

- GNOME extension release guidance distinguishes live upgrades, staged updates and same-version recovery, and checks the website Update route separately.

## [5.28.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1878) - 2026-12-02

### Changed

- Decide whether to add edge-case handling from the reachable user action, its consequences and defensible exposure estimates. Unknown rates can remain unknown.

## [5.28.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1876) - 2026-12-01

### Changed

- Endpoint reviews distinguish a justified change in responsibility from an unexplained departure, and check resource-specific route parameter names against actual handler bindings.

## [5.28.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1874) - 2026-12-01

### Changed

- Refactor guidance compares the moved code and tests with their original revision and distinguishes required boundary changes from unrelated rewrites.

## [5.28.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1873) - 2026-12-01

### Changed

- The code organization reference shows when one scalar is enough to represent retry state and where to explain behavior that spans a whole function.

## [5.28.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1872) - 2026-12-01

### Changed

- The domain modeling workflow shows when to reject an unnecessary operation before it starts and when to prevent a resource leak rather than adding a consumer workaround.

## [5.28.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1871) - 2026-12-01

### Changed

- An authorized release can recover a missed named review on its original revisions without repeating approval. The result stays labeled post-merge.

## [5.28.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1870) - 2026-12-01

### Changed

- Projects using the local OBS release workflow can publish tested Ubuntu packages without a second approval prompt. The publisher reference explains how to use GNOME Keyring instead of a terminal password prompt.

## [5.28.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1868) - 2026-12-01

### Added

- Publish screenshots to a GitHub.com PR description with the existing GitHub CLI login. The command verifies the saved slots without claiming that the images rendered; Firefox publishing remains an explicit choice.

## [5.27.31](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1864) - 2026-12-01

### Changed

- Initial feature work stops when the ordinary user action works end to end and meets its requirements. The shared rule distinguishes a hypothetical failure from a bug worth fixing.

## [5.27.30](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1855) - 2026-12-01

### Changed

- The comment examples distinguish ordinary API behavior, patch delivery context, and a constraint that changes which future edits are safe.

## [5.27.29](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1854) - 2026-12-01

### Changed

- Static proposals now require a viewable handoff, with saved previews linked from the project’s existing design index when available.

## [5.27.28](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1853) - 2026-12-01

### Changed

- Temporary user-test handoffs use a directory their consumer can read and retain only the artifacts the user still needs.

## [5.27.27](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1852) - 2026-12-01

### Changed

- The installation guidance distinguishes a supported stable path from a nightly-only prerequisite or an unverified backport.

## [5.27.26](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1851) - 2026-12-01

### Changed

- The mock examples arrange individual pages and failures without implementing a second provider or mistaking call order for argument verification.

## [5.27.25](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1850) - 2026-12-01

### Changed

- The named-result example represents expected absence explicitly without masking lookup failures or granting access.

## [5.27.24](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1849) - 2026-12-01

### Changed

- The component guidance prefers an existing public named export to unpacking a static bundle without changing the public API for style.

## [5.27.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1848) - 2026-12-01

### Changed

- Vue examples distinguish direct event forwarding from argument adaptation and name exposed actions by the effect callers can expect.

## [5.27.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1847) - 2026-12-01

### Changed

- The UI guidance keeps retry feedback separate from status reads, derives display messages from status, and preserves independent guards under a single busy indicator.

## [5.27.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1846) - 2026-12-01

### Changed

- The withdrawal example maps supported state pairs directly to writes and distinguishes a policy denial from a later failed eligibility check.

## [5.27.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1845) - 2026-12-01

### Changed

- Assertion reviews now receive the naming rule for test doubles and distinguish hidden scenario setup from reusable test infrastructure.

## [5.27.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1844) - 2026-12-01

### Changed

- Authoring and review guidance distinguish a useful snapshot from a forwarding helper and explain which identity must still match before each asynchronous effect.

## [5.27.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1843) - 2026-12-01

### Changed

- The error-handling guidance shows which layer can recover without losing a required write or disguising its failure.

## [5.27.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1841) - 2026-12-01

### Changed

- The backend guidance distinguishes authorization denials from invalid transitions and shows which service error messages a controller can safely return.

## [5.27.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1831) - 2026-12-01

### Changed

- The Knex reference explains how to create a second client without losing a non-enumerable password and how to check the result without logging credentials.

## [5.27.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1836) - 2026-12-01

### Changed

- UI-changing pull requests need actual screenshots in the description before review. Drafts can open without finished images, and non-UI changes do not need them.

## [5.27.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1827) - 2026-12-01

### Changed

- The Sequelize ordering example shows how to sort on a mapped attribute and a joined field without exposing database column names to the UI.

## [5.27.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1824) - 2026-12-01

### Changed

- The GitHub tooling reference explains how to check active branch rules when classic protection returns `404`, and what remains unknown when a lookup fails.

## [5.27.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1821) - 2026-12-01

### Changed

- Evolve uses the scope of a follow-up request before falling back to the checkout’s default ticket selection.

## [5.27.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1816) - 2026-12-01

### Changed

- Shape compares simpler workflows with more flexible ones, including how people can still correct mistakes.

## [5.27.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1811) - 2026-12-01

### Changed

- The withdrawal and Send Back example distinguishes caller authorization from service-owned transactions and notifications.

## [5.27.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1807) - 2026-12-01

### Changed

- State naming distinguishes a single in-flight request from independent requests and background work.

## [5.27.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1806) - 2026-12-01

### Changed

- Vue guidance places private composable policy with its owner while preserving independent helpers.

## [5.27.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1805) - 2026-12-01

### Changed

- Routine authorized current-user commands run directly unless preview or native interaction is needed.

## [5.27.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1804) - 2026-12-01

### Changed

- QA handoffs give testers a destination-accessible route to the remaining instructions.

## [5.27.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1803) - 2026-12-01

### Changed

- Domain modeling traces each entry point to its own decisions and effects before sharing implementation.

## [5.27.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1802) - 2026-12-01

### Changed

- Service guidance distinguishes duplicated lines from shared business operations.

## [5.27.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1800) - 2026-12-01

### Changed

- Backend guidance distinguishes entry-point authorization from checks on current workflow state under a lock.

## [5.27.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1795) - 2026-12-01

### Changed

- GitHub write guidance distinguishes a comment’s destination from repositories cited in its text and verifies the posted result in the intended repository.

## [5.27.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1794) - 2026-12-01

### Changed

- Ubuntu release guidance uses the tested source artifact for a specific `main` commit. The maintainer approves OBS submission locally, with separate checks for signed APT publication and installation.

## [5.27.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1782) - 2026-11-30

### Added

- Configuration intent review now covers the root `omp-plugins.json` automatically. Projects can opt other JSON configuration paths in without reviewing unrelated JSON. The check distinguishes necessary separator edits from changes to surviving values or array order.

## [5.26.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1777) - 2026-11-30

### Changed

- Library barrels label bundled namespaces even when the group has only one export.

## [5.26.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1776) - 2026-11-30

### Changed

- Mutation guidance distinguishes supported stored states from unexpected values before changing a record.

## [5.26.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1778) - 2026-11-30

### Changed

- Test authoring guidance shows how to make behavior-selecting configuration visible in Arrange while leaving cleanup to shared fixtures.

## [5.26.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1774) - 2026-11-30

### Added

- Ubuntu package maintainers can verify that users receive the intended OBS package when upgrading from a Launchpad PPA, without granting global APT trust.

## [5.26.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1768) - 2026-11-30

### Added

- YAML configuration reviews compare the requested edit with the full pull request, including earlier changes to the order of a fallback list.

## [5.25.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1770) - 2026-11-30

### Changed

- Feature delivery now explains when to request a managed restart to load changed project instructions and when to leave a manual handoff instead.

## [5.25.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1766) - 2026-11-30

### Changed

- Destructuring guidance distinguishes useful bindings from aliases that hide whose ID a guard checks.

## [5.25.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1761) - 2026-11-30

### Changed

- Feature delivery guidance distinguishes test subscriptions from the verified channel for routine installs and updates.

## [5.25.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1760) - 2026-11-30

### Changed

- Prototype guidance shows how to compare static designs in a browser without adding unrequested variation controls.

## [5.25.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1762) - 2026-11-30

### Changed

- Browser QA guidance distinguishes captures of the running product from illustrations and explains when paired stills or a recording shows a listing workflow best.

## [5.25.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1758) - 2026-11-30

### Changed

- Import guidance and module-boundary review keep names short when the caller already identifies their domain, and retain the distinct public path for dependencies from another domain even when names do not collide.

## [5.25.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1755) - 2026-11-30

### Changed

- Fixture guidance shows how to derive a required field from the intended parent, including when the parent saves a supplied child without running its factory hooks.

## [5.25.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1753) - 2026-11-30

### Changed

- The `browser-qa` skill now lists authorized website setup as a use case and directs agents to Browser Control Discovery. This is guidance, not permission to open a browser or change an account.

## [5.25.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1750) - 2026-11-30

### Changed

- Test authoring guidance makes it easier to choose between a table for one behavioral rule and named tests for distinct causes or outcomes.

## [5.25.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1748) - 2026-11-30

### Changed

- Commit and final PR reviews distinguish what the changed hunks prove from checks that need a whole file or project. The root environment-example policy can check the selected Git paths without reading file contents.

## [5.24.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1747) - 2026-11-28

### Changed

- Serializer guidance distinguishes independent response fields from a deliberately embedded reference contract.

## [5.24.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1744) - 2026-11-28

### Added

- Wrap-Up can retire one disposable linked worktree with `retire-merged-worktree`. If ordinary Git removal fails on permissions, the existing GNOME preview offers to delete that directory as administrator.

## [5.23.26](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1743) - 2026-11-27

### Changed

- Test import guidance shows how to expose a shared helper from an existing support module for both grouped and single-helper consumers.

## [5.23.25](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1741) - 2026-11-27

### Changed

- Wrap-up distinguishes routine lint setup from missing coverage and routes interrupted reviews back to the named verifier.

## [5.23.24](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1740) - 2026-11-27

### Changed

- The Express policy template shows how to express alternative allow paths without changing short-circuit behavior.

## [5.23.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1739) - 2026-11-27

### Changed

- Readability guidance keeps the owner visible in short property reads and distinguishes shorthand aliases from useful local bindings.

## [5.23.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1735) - 2026-11-27

### Changed

- State naming guidance distinguishes failure text from caught errors and shows how to name two warnings at the same display site.

## [5.23.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1733) - 2026-11-27

### Changed

- The Express policy template shows how to keep membership checks private to the action’s policy without coupling sibling permissions.

## [5.23.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1728) - 2026-11-27

### Changed

- Human-facing response-time guidance prefers milliseconds for subsecond values while preserving measurement precision and readable whole-second values. Machine-readable units are unchanged.

## [5.23.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1730) - 2026-11-27

### Changed

- New local GitHub clones default to SSH and include an `origin` check. Use a different transport when explicitly requested, and report SSH failures instead of retrying over HTTPS.

## [5.23.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1727) - 2026-11-27

### Changed

- Standalone report guidance shows how to share approved workload ranges for external sizing while keeping sensitive figures private and separating observed use from tested capacity or concurrency limits.

## [5.23.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1729) - 2026-11-27

### Changed

- The Express controller template shows how to pass the exact authorized resource to its existing destroy service, with the acting user only when the deletion depends on the actor or needs attribution.

## [5.23.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1731) - 2026-11-27

### Fixed

- Review and merge no longer requests or waits for GitHub Codex review by default. Apply it only when the project opts in or the maintainer explicitly requests it for the PR, and verify the exact current head without replacing the other merge gates.

## [5.23.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1725) - 2026-11-27

### Fixed

- Detect when a PR replaces a test’s only assertion without flagging incidental edits in tests that already lacked assertions.

## [5.23.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1721) - 2026-11-27

### Fixed

- Test alignment no longer asks a PR author to clean up unchanged test lines. Explicit whole-file checks still report legacy violations.

## [5.23.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1715) - 2026-11-27

### Changed

- Flag controller actions that build ORM fetch plans for established record loaders. Cite a comparable local loader and preserve explicit authorization and missing-record handling.

## [5.23.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1716) - 2026-11-27

### Changed

- Declare fixed Vue prop defaults where optional props are defined, while preserving explicit values, reactive fallbacks, and each sibling component's wording.

## [5.23.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1717) - 2026-11-27

### Changed

- Stage drafts and alternate exports in a task-specific temporary directory by default, so the delivery folder receives only the requested finished files.

## [5.23.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1713) - 2026-11-27

### Changed

- Accept equally clear compact expected objects in review while keeping multiline as the authoring default. Binding project rules and substantive assertion checks still apply.

### Added

- Document a local way to link rule findings to edit rounds and distinguish layout-only changes from changes to tested behavior.

## [5.23.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1710) - 2026-11-27

### Changed

- Make guidance sync notices start with the MSSRT version and say whether OMP can recall the rules. See `/mssrt memory sync status` for the full import details.

## [5.23.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1707) - 2026-11-27

### Changed

- Distinguish a Snap Chromium profile-lock denial from other browser startup failures and use an isolated writable profile when the installed binding supports one.

## [5.23.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1702) - 2026-11-27

### Changed

- Clarify service tests with domain-named results for rejection assertions and a single, visible reload when checking persisted state.

## [5.23.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1704) - 2026-11-27

### Changed

- Use the Vue copy-recovery example to keep screen visibility separate from polling, show one public explanation for a confirmed failure, and label status checks separately from actions that restart a copy.

## [5.23.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1701) - 2026-11-27

### Changed

- Keep the source visible when forwarding unchanged framework values, and translate provider paging inside the integration rather than in application callers.

## [5.23.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1705) - 2026-11-27

### Changed

- Ask Evolve to continue through a bounded backlog in the supplied order without stopping at a blocker that the remaining work does not depend on. Each outcome keeps its own delivery gates, and bare Evolve defaults stay unchanged.

## [5.23.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1703) - 2026-11-27

### Fixed

- Attribute semantic test findings to the rule that actually applies. Report expectation counts separately from independent outcomes, and preserve the causal steps that prove stale-edit rejection and recovery.

## [5.23.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1700) - 2026-11-27

### Changed

- Rank tickets by the harm or delay users experience, separately from which fix can start next.

## [5.23.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1692) - 2026-11-26

### Changed

- Resume the original conversation for a pull request from a managed ompi terminal without copying a session ID.

## [5.23.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1689) - 2026-11-26

### Added

- Preview and publish ordered Firefox QA screenshots to one GitHub pull request, reuse its repository's managed sign-in, and resume from a private receipt instead of uploading again. The publisher checks the saved body, edit history, and rendered screenshot order; concurrent-edit recovery is best effort.

## [5.22.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1685) - 2026-11-26

### Added

- See what a release changes and open its pull request from the privilege preview without approving the pending command.

## [5.21.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1682) - 2026-11-26

### Changed

- Distinguish throwing assertion services and private guards from model validation and result-producing operations, and keep each property of an explicit test scenario record on its own line.

## [5.21.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1684) - 2026-11-26

### Added

- Guidance on when to keep a small OMP plugin status in the conversation and how to keep its values readable at narrow widths and without a card renderer.

## [5.21.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1686) - 2026-11-26

### Changed

- Keep interrupted Verifier reviews with the named reviewer, route evidenced tool defects, and continue independent checks without treating them as a review verdict.

## [5.21.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1683) - 2026-11-26

### Changed

- Track non-urgent work for another session in the owning repository's issue tracker so it survives a missed message. Keep FYIs and urgent corrections out of that filing path.

## [5.21.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1675) - 2026-11-26

### Changed

- Autonomous delivery should not acquire the operator command’s discretionary post-fix hold, and it must never skip a real human-review requirement.

## [5.20.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1674) - 2026-11-26

### Changed

- Distinguish a late service-method read from an import cycle that reads a binding during initialization.

## [5.20.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1673) - 2026-11-26

### Changed

- Single-item consumers should receive the item’s result and agreed no-match value without unpacking a keyed batch.

## [5.20.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1672) - 2026-11-26

### Changed

- Moving input validation into a service should not silently change the accepted values.

## [5.20.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1671) - 2026-11-26

### Changed

- A trusted typed public message can reach the user without a second registry of display strings. Unclassified errors and legacy diagnostic text must remain private.

## [5.20.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1670) - 2026-11-26

### Changed

- Separate remote-copy failure from failure to record its status. Keep the concrete error name and the final throw visible at the owning boundary.

## [5.20.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1669) - 2026-11-26

### Changed

- A blank line before a loop can distinguish batch execution from result handling; a loop that starts a block needs no leading blank.

## [5.20.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1668) - 2026-11-26

### Changed

- Use the history of touched lines to distinguish a prior deliberate correction from a new readability suggestion.

## [5.20.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1667) - 2026-11-26

### Changed

- TypeScript callers can use a lightweight tuple when it clarifies local recovery, without adopting it as a dependency policy.

## [5.20.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1662) - 2026-11-26

### Changed

- Lint changed files through the project wrapper for source-only edits; widen the check for shared inputs or mandatory project policy.

## [5.20.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1655) - 2026-11-26

### Changed

- Keep source and destination property reads visible when an alias would add no meaning.

## [5.20.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1653) - 2026-11-26

### Fixed

- Test assertion review warns about incidental SQL row order without blocking maintainer-approved positional fixture assertions. It still flags broken ordering guarantees, observed reversals, and assertions that can miss extra or duplicate rows.

## [5.20.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1648) - 2026-11-26

### Changed

- Authors can format a value where its message displays it, without extracting a local just for that string. Shared values and work whose timing matters still stay separate.

## [5.20.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1647) - 2026-11-26

### Changed

- Plain Language guidance explains how to write end-user validation and conflict messages around the user’s task without losing useful recovery steps or developer diagnostics.

## [5.20.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1646) - 2026-11-25

### Changed

- The Express route template shows feature flags beside the handlers they protect and explains when middleware instances must stay shared.

## [5.20.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1639) - 2026-11-25

### Changed

- Replayable matched and near-miss parser requests distinguish implicit skill selection from actual adherence.

## [5.19.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1641) - 2026-11-25

### Changed

- Plugin settings guidance requires native settings, slash commands and Node CLI commands to share one effective setting.

## [5.19.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1642) - 2026-11-25

### Changed

- Readability reviews distinguish ordinary call layout and reasonable loader choices from contract violations, and separate nontrivial traversal without losing scope or failure behavior.

## [5.19.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1640) - 2026-11-25

### Changed

- Controller guidance rejects invalid identities and disabled request-level features before resource lookup without bypassing authorization.

## [5.19.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1637) - 2026-11-25

### Changed

- Error guidance distinguishes caller inputs from settings keys and safe public messages from restricted debugging context.

## [5.19.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1636) - 2026-11-25

### Changed

- Migration examples distinguish draft rollback from the revised chain and backfill required fields without granting access.

## [5.19.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1638) - 2026-11-25

### Changed

- Browser QA now reconciles every run-owned record with a fresh authoritative read, including probe writes.

## [5.19.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1635) - 2026-11-25

### Changed

- The wrap-up procedure compares the private network to the pre-verification inventory before running the owning wrapper.

## [5.19.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1629) - 2026-11-25

### Changed

- Provider reviewers now check whether changed assertion criteria can be judged from the shipped rule and consumer evidence before release.

## [5.19.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1625) - 2026-11-25

### Fixed

- Assertion reviews receive the test import placement rules with the check, without fetching the full authoring guide.

## [5.19.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1614) - 2026-11-25

### Added

- The pr-resume skill looks up the conversation behind a pull request and distinguishes a claim or manual fallback from a confirmed session switch.

## [5.18.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1612) - 2026-11-25

### Changed

- PR stack guidance distinguishes inherited fixes from child-owned adaptations and verifies each published child head.

## [5.18.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1613) - 2026-11-25

### Changed

- Service write examples project unchanged fields from an explicit allowlist while preserving authorized parent identifiers and missing-key semantics.

## [5.18.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1618) - 2026-11-25

### Changed

- Marlen’s OMP plugin guidance now requires a supported way for users and agents to run every feature and verify equivalent outcomes without bypassing permissions or human consent.

## [5.18.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1611) - 2026-11-25

### Fixed

- Module review now selects changed Vue components alongside their tests and checks edited service calls against the existing resource namespace.

## [5.18.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1610) - 2026-11-25

### Changed

- In this repository, a bare Evolve request now covers the open ticket queue, with a disposition for every ticket. The default for consuming projects is unchanged.

## [5.18.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1604) - 2026-11-24

### Fixed

- Assertion reviewers receive the scenario standard with the check. They can judge a successful control and relevant negative outcome from the changed tests without fetching the provider's full authoring guide.

## [5.18.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1599) - 2026-11-24

### Changed

- Read-only merge-readiness answers distinguish missing administrative approval from stale reviews and other outstanding gates.

## [5.18.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1598) - 2026-11-24

### Changed

- Express collection examples now pass computed query bounds without forwarding HTTP page metadata to the ORM.

## [5.18.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1597) - 2026-11-24

### Changed

- Feature delivery and wrap-up now use project-owned checks for worktree cleanup instead of requiring a Verifier receipt. Pending PR source review remains separate.

## [5.17.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1594) - 2026-11-24

### Changed

- Dependency upgrades now check separately shipped declarations against the runtime API and the existing compiler.

## [5.17.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1593) - 2026-11-24

### Changed

- Document when Ruby and JavaScript/TypeScript readers should cache a value and how to distinguish a cache miss from a completed result.

## [5.17.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1592) - 2026-11-24

### Changed

- A direct request to stack GitHub PRs now calls for native registration and membership readback; planning and base-only requests do not.

## [5.17.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1588) - 2026-11-23

### Changed

- Use the supported dependency-heavy checkout inventory during closeout and retain resources that exceed it without asking for redundant permission.

## [5.17.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1587) - 2026-11-23

### Changed

- Surface the conditional `with override` invocation and its post-correction hold in review-and-merge discovery.

## [5.17.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1586) - 2026-11-23

### Changed

- Clarify spy naming, shared mock initialization, and test stimuli through the dependency's public API.

## [5.17.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1585) - 2026-11-23

### Changed

- Address verifier findings by repairing the underlying contract rather than moving the flagged pattern.

## [5.17.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1584) - 2026-11-23

### Changed

- GitHub triage now recommends common names for work types, missing information, external blockers, and recurring reviews while preserving local label conventions.

## [5.17.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1580) - 2026-11-23

### Changed

- Simplify now revisits the caller after each edit to catch newly redundant helpers without widening the cleanup.

## [5.17.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1573) - 2026-11-23

### Changed

- Show elapsed time with explicit units so readers can distinguish a duration from a time of day.

## [5.17.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1571) - 2026-11-23

### Changed

- Give distinct test scenarios literal behavioral titles; keep value-derived titles for interchangeable inputs.

## [5.17.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1570) - 2026-11-23

### Changed

- Keep unrequested policy explanations brief, state material limits, and continue work that remains permitted.

## [5.17.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1569) - 2026-11-23

### Changed

- Build index, show, and reference fixtures through the owning entity factory and review the exact runtime projection, not its type or filename alone.

## [5.17.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1565) - 2026-11-23

### Changed

- Name domain-record component boundaries, show public class methods before their helpers, separate distinct test scenarios, and distinguish pending review from active work.

## [5.17.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1562) - 2026-11-23

### Changed

- Separate Vue watcher handlers from registration and keep defensive checks tied to supported behavior.

## [5.17.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1557) - 2026-11-23

### Changed

- Group frontend plugin dependencies before utilities without moving unrelated imports or the subject of a test.

## [5.17.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1555) - 2026-11-23

### Changed

- Keep forwarding beside local recovery in detached operations while preserving caller-owned rejections and callback dispatcher safeguards.

## [5.17.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1554) - 2026-11-23

### Changed

- Use a named conversion for nontrivial provider parsing; construct errors directly from prepared values and preserve the original cause.

## [5.17.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1551) - 2026-11-23

### Changed

- Scope independently filtered collections through their resource composable, and require a complete matching subset before replacing it.

## [5.17.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1552) - 2026-11-23

### Changed

- Let the error type format permitted provider details from the original cause. Identify the failed operation in its message and construct faithful typed failures in tests.

## [5.16.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1549) - 2026-11-23

### Changed

- Prefer provider IDs for existing items and treat names as data when a parent listing preserves the lookup contract.

## [5.16.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1550) - 2026-11-23

### Changed

- Use a named factory trait for a standard special-role actor without changing ordinary users or one-off role combinations.

## [5.16.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1548) - 2026-11-23

### Changed

- Keep update and destroy decisions independent unless their permission relationship is intentional.

## [5.16.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1545) - 2026-11-21

### Changed

- Use the exact project wrapper to release unused containers and networks while retaining protected volumes and the shared gateway.

## [5.16.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1534) - 2026-11-21

### Changed

- Distinguish a discovery synopsis from a subject contract, and require evidence for claimed owner links.

## [5.16.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1543) - 2026-11-21

### Changed

- Check project-defined dependency groups even when an HTTP test reaches its subject through the router.

## [5.16.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1542) - 2026-11-21

### Changed

- Use one input for each fact, place required parent context first, and check input-only prerequisites before opening a transaction.

## [5.16.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1541) - 2026-11-20

### Changed

- Keep nested writes scoped to the route parent and name each policy builder for its record.

## [5.16.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1540) - 2026-11-20

### Changed

- Keep schema-backed foreign keys together in model declarations without classifying fields by their suffix.

## [5.16.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1535) - 2026-11-20

### Changed

- Report failures at their operation boundary without duplicating control flow in a mutable label.

## [5.16.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1544) - 2026-11-20

### Changed

- Use an existing score for ordering unless consumers independently need a rank.

## [5.16.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1538) - 2026-11-20

### Changed

- Keep optional routing out of standalone configuration without adding wrapper plumbing for shared lifecycle labels.

## [5.16.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1536) - 2026-11-20

### Changed

- Hand reviewers a usable preview, then verify the selected design in the authorized application.

## [5.15.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1537) - 2026-11-20

### Changed

- Keep simple dependent and parent cleanup predicates and write order visible in a new migration.

## [5.15.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1523) - 2026-11-20

### Changed

- Declare TypeScript as the only package needed by MSSRT checks so Verifier 1.18 and later can freeze them without copying unrelated plugin dependencies.

## [5.15.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1514) - 2026-11-20

### Changed

- Default interactive design comparisons to side-by-side HTML with independently operable examples and a readable horizontal rail on narrow screens.

## [5.15.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1509) - 2026-11-20

### Changed

- Allow a one-line JavaScript or TypeScript guard for a short condition followed only by a bare return.

## [5.15.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1507) - 2026-11-20

### Changed

- Choose class-level operations or per-call instances when no shared lifetime is needed; keep shared instances for real lifecycle requirements.

## [5.15.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1508) - 2026-11-20

### Changed

- Give every stacked PR the shared customer goal and acceptance boundaries, then distinguish its own contribution from later slices.

## [5.15.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1510) - 2026-11-20

### Changed

- Hand corrected pull requests back for manual re-review without asking the maintainer to merge immediately.

## [5.15.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1506) - 2026-11-20

### Changed

- Fix confirmed, in-scope problems when a maintainer flags them during coding or PR feedback, without waiting for a second request.

## 5.15.3 - 2026-11-19

### Changed

- Check unchanged serializer fields and required association guards together in scoped readability review.

## 5.15.2 - 2026-11-19

### Changed

- Name counterpart cases and sibling groups by the same membership criterion and reference point.
- Pair acceptance and rejection tests around the promised behavior, not an incidental return value.

## 5.15.1 - 2026-11-19

### Changed

- Explain the feature or fix and identify its PR before asking someone to sign a release.

## [5.15.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1491) - 2026-11-19

### Changed

- Make cohesive file responsibilities, feature public APIs, state ownership, and mature-library selection actionable before authoring and during review.
- Clarify readable CLI scenario setup and goal/caveat instruction organization without file-count quotas, token compression, or weakened safety contracts.

## [5.14.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1489) - 2026-11-19

### Changed

- Connect feature and wrap-up cleanup to exact resource declarations and independent final disposition verification, preserving protected resources and separate source-review handoffs.

## [5.14.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1488) - 2026-11-19

### Changed

- Clarify scoped authoring and review contracts for guards, collection defaults/endpoints, machine values, API snapshots, explicit errors, Ruby bootstrapping, service steps, and intentionally mirrored implementations.
- Keep distinct business workflows explicit in tests while allowing readable inline matcher trees and direct actual-result queries.
- Preserve reactive Vue presentation defaults and caller-owned export predicates; order equivalent query bindings consistently.
- Assign create-only request editability to action-specific policy allowlists without weakening model-owned invariants.

## [5.14.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1476) - 2026-11-18

### Changed

- Prefer existing inherited callable services for single-operation Ruby code before grouped singleton methods, preserve behavioral and visibility contracts, and place attribute readers before initialization.

## [5.14.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1473) - 2026-11-18

### Fixed

- Require disposition of applicable late review findings after completion or during an unrelated discussion, preserving current-source evidence and authorization boundaries.

## [5.14.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1470) - 2026-11-18

### Fixed

- Recover the original MCP configuration before capturing a new temporary-task baseline, and execute both supported command launcher forms.
- Parse JSONC configuration with TypeScript without altering quoted paths or accepting unterminated comments.
- Align positive templates, assertion rules, packaged review obligations, and delivery procedures with their canonical standards.
- Give verification scenarios independent ownership and restore meaningful success/failure controls and test phase placement.

## [5.14.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1468) - 2026-11-18

### Fixed

- Repair altered source-owned convention-memory fields during synchronization, preserving recall counts and last-recalled timestamps.

## [5.14.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1462) - 2026-11-18

### Changed

- Make upstream feature requests self-contained, with concrete benefits and acceptance examples while retaining useful evidence and uncertainty.

## [5.14.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1461) - 2026-11-18

### Changed

- Upgrade installed tools through their existing distribution by default rather than adding a second installation.

## [5.14.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1459) - 2026-11-18

### Changed

- Warn before editing above the bottom open PR in a verified stack, preserving deliberate upper-layer work and existing scope.

## [5.14.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1458) - 2026-11-18

### Changed

- Resolve environment settings in configuration, show human duration units, and reuse owner-defined stable projections without changing values or test oracles.

## [5.14.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1457) - 2026-11-18

### Changed

- Clarify assignment-only service construction, PostgreSQL partial-index rollback and binding limits, and explicit scalar serializer types while preserving existing contracts.

## [5.14.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1456) - 2026-11-18

### Changed

- Clarify required selection events without removing nullable drafts or optional clears, connect API-owned server-table query props to existing data and route owners, and separate successful persistence notifications from parent follow-up failures.

## [5.14.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1460) - 2026-11-18

### Changed

- Define cohesive controller-test contracts for exact action/verb/route scopes, factory-default and named-role setup, supported default subject imports, and nested query transport with native-client equivalence and existing-serializer exceptions. Extend existing semantic review contracts and contrasting consumer scenarios rather than adding a runtime mechanism.
- Clarify that specific verification standards belong in MSSRT while generic enforcement architecture belongs in OMP Verifier.

## [5.14.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1454) - 2026-11-18

### Changed

- Require bounded, task-relevant MSSRT standards retrieval before authoring or review, independently of automatic memory injection. Reuse valid guidance and preserve project overrides without recurring library scans.

## [5.14.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1441) - 2026-11-17

### Changed

- Standardize opt-in early CSV download handoff with exact UTF-8 BOM handling, interrupted generation failures, and cancellation on client disconnect. Keep output first across download helpers and services without replacing true row streaming.

## [5.14.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1436) - 2026-11-17

### Changed

- Ground recommended integration examples in actual consumer workflows and compare responsibilities removed with ownership costs added or retained. Keep functional success separate from downstream adoption and maintenance evidence.

## [5.14.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1438) - 2026-11-17

### Changed

- Clarify human-facing report formatting with attribute-based private methods, named results, and nil guards that preserve meaningful values. Keep supporting formatter constants below the primary function only when initialization is safe.

## [5.14.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1437) - 2026-11-17

### Changed

- Refine scoped readability review for explicit branches, descriptive derived names, semantic barrel groups, multiline assertions, named fallbacks and behavioral options, and established inline policy allowlists. Preserve contextual exceptions and evaluation semantics.

## [5.14.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1435) - 2026-11-17

### Changed

- Keep backend contracts with their owning model, policy, service, serializer, and controller. Clarify domain imports, transactions, ordering, cloned identities, input validation, and foreign-key column order.

## [5.14.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1433) - 2026-11-17

### Changed

- Clarify component-owned Vue table headers, template-local display formatting, computed query type boundaries, and UI-owned snackbar feedback with ordinary save retry. Preserve reactive, editing, and recovery contracts.

## [5.14.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1429) - 2026-11-17

### Fixed

- Emit verifier JSON when invoked through a linked package or executable symlink. Keep imports silent and preserve each check's result and exit status.

## [5.14.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1415) - 2026-11-17

### Fixed

- Allow simple inline serializer field projections without meaningless one-use aliases, while retaining explicit transformations and sequencing. Align authoring guidance, review scenarios, and the semantic review contract.

## [5.14.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1395) - 2026-11-16

### Added

- Extend `data-mine` to review selected project and global memory banks independently, reconcile supported lessons into repository guidance, and verify release-backed regeneration without treating generated memories as new evidence.

### Changed

- Use established historical timezone transitions for gap/fold regression fixtures, preserving separate future scheduling coverage.
- Preserve dirty primary checkouts instead of relying on autostash, and regenerate conflicted lockfiles through the package workflow after reconciling manifest intent.

## [5.13.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1394) - 2026-11-16

### Changed

- Suggest context-aware Sequelize association loading for detail and paginated-list queries, with deterministic child ordering and explicit authorization, pagination, and batching tradeoffs.

## [5.13.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1389) - 2026-11-16

### Fixed

- Reset model-composable loading flags unconditionally when requests finish, including cancellation and supersession, while retaining stale-data/error guards and committed-save ownership.

## [5.13.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1385) - 2026-11-16

### Changed

- Prefer the established seed system for built-in reference records while preserving migration-owned data conversions and released migration history.

## [5.13.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1393) - 2026-11-16

### Changed

- Rename the internal `test-fixtures` skill to `agent-test-fixtures`; use the new name for explicit invocation. Human-facing and dual-use skills keep their existing names. The prefix indicates intended use without hiding skills or restricting access.

## [5.13.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1391) - 2026-11-16

### Changed

- Merge automatically through `review-and-merge` only when review required no changes; keep verified corrections open for explicit merge approval, separate from administrative override.

## [5.13.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1387) - 2026-11-16

### Changed

- Keep QA instructions concise and grounded in actual environment permissions, with nearby expected results and purpose-driven cleanup while preserving safeguards and required transitions.

## [5.13.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1386) - 2026-11-16

### Changed

- Repair established intended contracts during lint cleanup rather than deleting ineffective constructs; verify the accepted behavior and preserve justified obsolete-code removal.

## [5.13.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1388) - 2026-11-16

### Changed

- Name externally owned identifiers with external or provider-specific names while preserving local keys, provider mappings, and legitimate source terminology.

## [5.13.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1382) - 2026-11-16

### Fixed

- Group unreleased Knex migration columns, lifecycle timestamps, and table-level constraints separately; scoped review catches inline or misplaced constraints without allowing schema changes.

## [5.13.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1381) - 2026-11-16

### Changed

- Keep model-access composable notifications with UI owners and preserve read/save error contracts; compose route-backed server-table options without changing URL compatibility or guarded page updates.

## [5.13.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1380) - 2026-11-16

### Changed

- Express accepted domain meaning with precise names while keeping unverified external assumptions explicit and preserving integration source fields.

## [5.13.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1372) - 2026-11-16

### Changed

- Require meaningful successful and negative scenarios in touched test files, preserve independent workflow ownership and explicit scenario setup, and expand multi-property matcher expectations without weakening assertions.

## [5.13.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1373) - 2026-11-16

### Changed

- Review Vue action guards against accepted UI and independent authorization/concurrency owners; prefer safe existing page containment and remove unused properties without losing active default overrides.

## [5.13.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1371) - 2026-11-16

### Changed

- Preserve accepted thin-controller input handoffs without adding or relocating unnecessary guards, and name denied actions and resources without weakening authorization or concealment.

## [5.13.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1374) - 2026-11-16

### Fixed

- Preserve test-alignment verdicts for large scopes by bounding coordinator evidence, with complete standalone diagnostics available through `--full`.

## [5.13.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1370) - 2026-11-16

### Added

- Compose PR review, current-head Codex feedback, fixes, and authorized merge with `review-and-merge`; administrative override remains explicit and does not waive verification.

## [5.12.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1360) - 2026-11-16

### Added

- Create reviewed, session-linked one-shot reminders with `/remind`. Explicit Linux user-timer setup delivers concise desktop notifications after OMP closes, without running models or remembered tasks; cancellation, overdue summaries, and recovery preserve private records.

## [5.11.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1359) - 2026-11-14

### Added

- Review complete fixture scenarios and setup helpers against the installed factory API, finding redundant preload wrappers and nested child construction while preserving valid traits and required reloads.

### Changed

- Arrange native child graphs with named scenario-local records and explicit preloads, preserving values, identities, nulls, persistence, and insertion versus query ordering.

## [5.11.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1358) - 2026-11-13

### Added

- Supply scoped semantic readability review that distinguishes justified normalization from unrelated ordering and formatting churn, reports missing task or baseline evidence honestly, and checks construction and operation ownership.

### Changed

- Apply existing multiline layout to nested non-empty responses and decorator options without expanding narrow cleanup scope.
- Evaluate calls into named values before array/object construction within their original execution scope, and prefer plain or awaited operation calls according to pending/completion and rejection ownership.

## [5.10.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1356) - 2026-11-13

### Changed

- Apply accepted Vue form guards and loading presentation across sibling create/edit actions, including Cancel links, while keeping field and independent concurrency contracts separate.
- Distinguish parsed numeric string-route-prop derivations with `AsNumber`, preserving external names, parsing semantics, and reactive consumers.

## [5.10.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1357) - 2026-11-13

### Changed

- Reconcile unreleased notes to net changes from the verified published baseline: remove fully reverted claims, consolidate replacements, and preserve meaningful safety, migration, and breaking-change information without rewriting published history.

## [5.10.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1355) - 2026-11-13

### Changed

- Prefer framed editor-area plugin demos with visible controls and draft restoration; require populated-conversation and small-terminal QA, keeping terminal, native descriptor, and Tern visual evidence distinct.

## [5.10.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1340) - 2026-11-13

### Added

- Define faithful OMP TUI demos using labeled samples through the real rendering path, with safe execution boundaries and installed-surface QA.

## [5.10.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1338) - 2026-11-13

### Changed

- Give composed page headings one owner and reuse typed default-plugin Vue mount support while preserving fresh plugin state, caller options, and explicit test scenarios.

## [5.10.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1337) - 2026-11-13

### Changed

- Explain authorized pull-request closures in the discussion and keep completion bookkeeping alongside substantive work, including indirect tool orchestration, without skipping review or cleanup gates.

## [5.10.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1332) - 2026-11-13

### Changed

- Keep table headers near component inputs, use links for navigation-only Cancel controls, and show pending work through Vuetify loading presentation without disabled busy styling. Preserve interaction guards and verify disputed behavior in the running interface.

## [5.10.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1330) - 2026-11-13

### Changed

- Apply contextual authoring conventions before generic style defaults. Preserve CRUD service order and lifecycle groups, use verified producer formats, separate fixed factory seeds from per-build values, and keep missing values visible to TypeScript.

## [5.10.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1320) - 2026-11-13

### Changed

- Prefer one helper signature when overloads add no caller guarantee. Distinguish calendar dates from timestamps with Luxon parsing while preserving midnight, accepted syntax, and timezone behavior.

## [5.10.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1319) - 2026-11-13

### Changed

- Place Vue model declarations before props and keep mutable component workflow snapshots reactive. Preserve dependency order, snapshot timing, and private composable state.

## [5.10.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1314) - 2026-11-13

### Changed

- Keep associated-model mapping in dedicated serializers and cross-model conversion in services. Surface required preloads early, name repeated normalization and timestamp conversions, and make summary construction explicit without changing accepted output contracts.

## [5.10.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1312) - 2026-11-13

### Changed

- Prefer named operations, source-named computed projections, direct simple state assignment, and same-name destructuring. Keep single-use test tables beside their runner and integration factories under their integration namespace while preserving behavior and meaningful exceptions.

## [5.10.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1311) - 2026-11-13

### Fixed

- Keep watcher-local hydration driven by the saved fields it consumes, without resetting local state when only record identity changes. Preserve meaningful identity triggers and nullable-field behavior.

## [5.10.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1307) - 2026-11-13

### Changed

- Compose evolve around one iterative delivery: design and prototype where useful, build a working version, improve and simplify with feedback, then finish verification, shipping, and wrap-up. Revisit affected requirements when needed without restarting unrelated work or repeating valid checks.

## [5.9.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1295) - 2026-11-12

### Changed

- Keep serializer fields, mutually exclusive decisions, helper-owned derivations, and timestamp parsing explicit at their owners. Clarify varied factory defaults, error-message assertions, and separate mock response definitions without changing existing test contracts.

## [5.9.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1294) - 2026-11-12

### Changed

- Keep Vue domain workflows ahead of cosmetic setup and existing breadcrumbs last when lifecycle permits. Make watcher-local hydration, record availability, and permission-entry ownership explicit without weakening recovery or authorization.

## [5.9.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1293) - 2026-11-12

### Changed

- Prefer a scoped managed restart after an installed plugin update, with honest pending/completed status and a manual fallback. Keep human-facing command reports focused on useful results without hiding missing data.

## [5.8.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1278) - 2026-11-12

### Changed

- Keep form validation and saving with the form, and distinguish necessary public component APIs from raw form exposure. Place `defineExpose` after its definitions without crossing Vue's setup suspension boundary.

## [5.8.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1275) - 2026-11-12

### Changed

- Clarify Vue form layout, readable locked values, and explicit assignment-before-side-effect bindings. Keep test-support components with components and table load-error recovery inside supported table slots.

## [5.8.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1276) - 2026-11-12

### Changed

- Make code-authoring contracts explicit: preserve accepted lookup misses, reuse verified normalization, guard Luxon validity, and distinguish nullish values, field completeness, and positive boolean state.
- Keep integration-column provenance, named partial indexes, migration field groups, identity-only navigation, and meaningful fixture attributes readable in their existing guidance owners.

## [5.8.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1274) - 2026-11-12

### Changed

- Prepare compatible reusable preview data in the primary development database before copying it into an isolated feature worktree. Keep feature-only migrations at the destination and preserve existing data through the project's safe export/import procedure.

## [5.7.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1270) - 2026-11-12

### Changed

- Consolidate reusable memory lessons into their existing shared standards: independently evolving create/edit workflows, explicit type and policy contracts, meaningful test scenarios, end-to-end cancellation, and recipient-usable handoffs. Project tracker choices and domain facts remain project-owned.
- Clarify browser and native-plugin QA boundaries, exact-source Git evidence, preservation of merge resolutions, and safe recovery from uncertain ready transitions and asynchronous stack merges.

## [5.6.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1258) - 2026-11-12

### Fixed

- Explicit requests to remember reusable shared guidance now lead to a verified new or equivalent existing MSSRT issue, rather than memory alone. Memory-only and no-external-write instructions remain authoritative; filing does not authorize implementation.

## [5.6.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1253) - 2026-11-12

### Changed

- Scale work to the current request: rearchitecture, normal implementation, or quick mechanical tweaks without agent-initiated post-edit verification. Follow-up review and QA reuse valid evidence instead of restarting whole-PR checks; independent CI and delivery gates remain intact.

## [5.5.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1251) - 2026-11-11

### Added

- Native operation previews can run any caller-selected command as the current user without administrator elevation. GPG signing and application/key unlocks are examples, not restrictions. Execution identity and one-preview-per-credential-step guidance distinguish these from the preserved administrator path.

## [5.4.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1250) - 2026-11-11

### Added

- Composable HTTP route-mocking guidance with equivalent single-route and map payload callbacks, preserved shared mocks, explicit lifecycle and failure contracts, and researched native-library alternatives.

## [5.4.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1248) - 2026-11-11

### Fixed

- Continues existing pull requests on their actual head branch and upstream, preserving PR commits and reusing registered worktrees instead of inventing parallel review branches.

## [5.4.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1247) - 2026-11-11

### Changed

- Prefers explicit find/update-or-create for Sequelize persistence and removes ambiguous upsert wording from bounded-sync guidance, preserving identity, transaction, returned-record, and failure contracts.

## [5.4.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1243) - 2026-11-11

### Changed

- Assigns required integration connection-configuration validation to the client boundary, removing redundant service guards while preserving operation-specific validation and runtime failure handling.

## [5.4.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1239) - 2026-11-10

### Changed

- Derives transformed Vue props directly inside computed getters without intermediate derivation-only refs, preserving reactive updates, conversion semantics, and refs with independent consumers.

## [5.4.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1237) - 2026-11-10

### Changed

- Guides model collection reads toward supported APIs instead of thin custom finders, and large synchronizations toward bounded source traversal while preserving query semantics and identifying remaining result-memory growth.

## [5.4.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1233) - 2026-11-10

### Changed

- Requires exactly one direct `expect` in non-controller tests by default, preserving native assertion frameworks and the controller exception. Structural verification rejects zero or multiple expectations; authoring and semantic review preserve concrete payloads and transition coverage without hidden assertions.

## [5.3.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1231) - 2026-11-10

### Changed

- Lists required props and named inputs before optional ones in authoring and review guidance, preserving declaration contracts and runtime behavior.

## [5.3.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1230) - 2026-11-10

### Changed

- Clarifies integration-model ownership and distinct model files, and keeps service implementation runtime exports limited to the service across authoring and review guidance.

## [5.3.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1227) - 2026-11-10

### Fixed

- Keeps code-organization assessment scope separate from the selected improvement: reviews complete in-scope modules and export boundaries before choosing a fix, and preserves remaining findings and coverage limits across improve, tune, and simplify workflows.

## [5.3.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1223) - 2026-11-10

### Changed

- Handles missing component identifiers through explicit render guards or supported child states, rather than caller-side coercion merely to satisfy prop types.

## [5.3.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1219) - 2026-11-10

### Fixed

- Restores supervised authorization handoffs, practical v1 readiness, and focused maintainer-voice comments in packaged workflow fallbacks used by projects without local workflows.

## [5.3.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1217) - 2026-11-10

### Changed

- Uses template-first Vue component examples and authoring guidance, preserving script behavior and stronger project-local conventions.
- Prefers established newer table components when compatible with required filters, refresh behavior, and role-specific contracts, without mandating server pagination.

## [5.3.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1216) - 2026-11-10

### Changed

- Assesses v1 readiness by usefulness and reliability in ordinary development, separately from passing release checks, while preserving project-specific release and versioning contracts.

## [5.3.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1215) - 2026-11-10

### Changed

- Keeps PR comments written in the maintainer's voice focused on the concern and useful direction, without losing concrete behavioral explanations or prescribing unrequested implementation details.

## [5.3.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1213) - 2026-11-09

### Fixed

- Keeps browser authorization handoffs observable through human-length waits, with supervised process recovery and fresh provider challenges instead of replaying failed links. Local preview continuation remains separate from provider success.

## [5.3.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1212) - 2026-11-09

### Fixed

- Keeps authorization handoffs focused on the user's outcome and next action, with optional extra context instead of mandatory progress or disclaimer paragraphs. Meaningful permission decisions remain explicit.

## [5.3.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1206) - 2026-11-09

### Added

- Adds `/mssrt memory sync on|status|off` for immediate installed-guidance import, persistent opt-in, and automatic refresh after package upgrades. Shared convention recall preserves project-local conversations, existing memories, and unrelated settings.

## [5.2.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1203) - 2026-11-09

### Changed

- Treats developer and package-consumer activation, routine use, and maintenance as feature-delivery requirements, with discoverable controls and installed-journey proof that preserve consent and data ownership.

## [5.1.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1200) - 2026-11-09

### Fixed

- Clarifies controller authoring with explicit resource names, matching service imports, contract-compatible query predicates, and loaded-parent handoffs that preserve nested-record visibility and authorization.

## [5.1.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1195) - 2026-11-09

### Fixed

- Clarifies type-safe constructor-tuple inference and reuse of supported collection entrypoints in existing serializer families, preserving target-specific async, empty-array, context, and error contracts without per-record argument-tail slicing.

## [5.1.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1193) - 2026-11-09

### Fixed

- Retires exhausted implementation plans after preserving useful knowledge and task evidence and repairing references; planning and closeout retain active plans, valuable history, and explicit retention requirements.

## [5.1.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1191) - 2026-11-09

### Fixed

- Clarifies index/show serializer ownership by endpoint action in backend authoring, review, and template guidance, preserving operation-specific responses and existing fields.

## [5.1.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1187) - 2026-11-09

### Added

- Requires final newlines in changed non-empty text files and supplies `marlens-rules:final-newlines` through OMP Verifier, preserving line endings, explicit format exceptions, and verbatim-snapshot ownership boundaries.

## [5.0.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1186) - 2026-11-07

### Changed

- **Breaking:** Shortens skill commands without retaining old aliases: `outcome-first-planning` → `plan`, `ui-prototyping` → `prototype`, `hands-off-agentic-coding` → `autopilot`, `pull-request-management` → `pr`, `github-pr-stack` → `pr-stack`, `github-bug-reporting` → `bug-report`, `jira-reporting` → `jira-report`, `git-rebase` → `rebase`, and `worktree-creation` → `worktree`.
- Renames `peer-messaging` → `coordinate`, `project-knowledge-base` → `project-docs`, `domain-modeling` → `domain-map`, `self-improvement` → `tune`, `layered-page-orchestration` → `page-flow`, `temporary-mcp-task` → `mcp-task`, `test-factory-traits-and-service-shape` → `test-fixtures`, and `testing-instructions` → `test-guide`.
- Consolidates `express-light-rail` and its `node-express-api` compatibility alias into `express-api`. Workflow behavior, authorization boundaries, descriptive workflow filenames, and executable helper names remain unchanged; active skill references use the new commands.

## [4.6.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1184) - 2026-11-07

### Added

- Adds `ui-prototyping` for app-aligned wireframes and interactive design previews, with explicit product uncertainty, authorized saving, and reproducible browser handoff independent of application services.

## [4.5.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1183) - 2026-11-07

### Changed

- Makes triage and evolve explain genuine approval decisions and retain approve/reject/defer outcomes, while reserving external-blocker reporting for dependencies outside the maintainer's control.
- Limits extra proposal approval to external contributions with concrete security implications. Maintainer requests and routine low-risk contributions need no repeat acceptance; product decisions, current task limits, and security-verification gates remain distinct.

## [4.4.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1180) - 2026-11-06

### Changed

- Assigns necessary mutation-response loading to the owning service's final return step instead of a redundant controller reload, preserving association graphs, transaction and visibility boundaries, ordinary controller reads, and query-free serializers.

## [4.4.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1179) - 2026-11-06

### Changed

- Preserves verified original support-thread links and appropriate reporting-user attribution in support-derived Jira reports, distinguishing missing evidence from verified sources and respecting access and disclosure boundaries.

## [4.4.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1178) - 2026-11-06

### Changed

- Names new and actively reviewed unreleased data-conversion migrations for both source and destination, preserving runner conventions, recorded history, and cohesive migration boundaries.

## [4.4.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1177) - 2026-11-06

### Changed

- Distinguishes standalone MCP access from native OMP discovery, authentication, and verified service operation, without expanding temporary-task configuration or permission scope.

## [4.4.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1176) - 2026-11-06

### Changed

- Keeps expected-error log filters scoped to their scenario and independent of incidental framework prefixes, while retaining distinctions between same-type failures and contractual message assertions.

## [4.4.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1175) - 2026-11-06

### Fixed

- Makes verified disposable task cleanup the default at delivery and wrap-up, without a second disposal prompt for task-local data or equivalent rewritten topic refs. Ownership, delivery, unique-data, retention, and privilege safeguards remain in place.

## [4.4.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1174) - 2026-11-06

### Fixed

- Closes the GNOME privilege preview immediately after Continue instead of leaving greyed-out controls visible while authentication or execution is pending. Continue retains its enabled native styling; the caller still waits for the actual command result.

## [4.4.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1171) - 2026-11-06

### Changed

- Restores direct OMP chat insight extraction as `data-mine`, replacing the `session-insight-mining` skill name. Select a session ID/path or supply a transcript; historical mining preserves evidence and remains read-only unless follow-up actions are authorized.
- Keeps `wrap-up` on the same mining workflow for current-session lessons and bounded task commit history after delivery.

## [4.3.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1169) - 2026-11-06

### Fixed

- Reuses Firefox's initial tab for screenshot-upload startup, manual login, and headless continuation instead of opening a second tab beside a blank one. The matching Firefox control example follows the same behavior; existing profile isolation and login safeguards remain unchanged.

## [4.3.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1167) - 2026-11-06

### Changed

- Explains evidence-driven implementation loops in the planning reference, separating delivery from demonstrated user improvement and preserving the research sources without adopting product-specific automation or attributing recursive modeling to an unverified implementation.

## [4.3.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1165) - 2026-11-06

### Changed

- Assesses realistic user impact and accepted quality expectations before treating possible failures as mandatory requirements. Useful safeguards still need to belong in the current change; explicit contracts and material safety protections remain binding.
- Checks requirements alignment inside evolve delivery before PR readiness, and refines ambiguous plans through bounded exploration, selective investigation, and whole-outcome coherence checks without adding ceremony to mechanical work.

## [4.3.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1159) - 2026-11-05

### Changed

- Gives unanswered Privilege Preview requests a 30-minute default approval window and lets agents choose 30 seconds through 24 hours with `--expires-in`. Expiry remains mandatory and does not limit a command after approval.

## [4.3.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1156) - 2026-11-05

### Changed

- Makes the README a human-focused starting point, with a prominent safe Privilege Preview demo, practical tool discovery, and shorter routes to installation and detailed guidance.

## [4.3.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1154) - 2026-11-05

### Added

- Adds `github-reviewed-files` for read-only inspection or explicitly requested Viewed markers on exact reviewed PR paths. It verifies viewer, revision, complete pagination, and fresh readback; preserves unrelated markers; and reports partial failures and non-atomic head races without claiming review approval.

## [4.2.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1153) - 2026-11-05

### Changed

- Preserves Marlen's coding conventions in the shared guidance: conditional Vue resource lifetimes, explicit reactive identifier roles, writable composable state, resource-local query setup, readable layouts, controller-local loaders, and distinct local/remote failures.
- Keeps feature proposals human-sized, authorized comments in the user's voice, delegation roles task-relative, and new authorization grants limited to the intended action. Lint corrections must address the underlying behavior rather than hide it from analysis.

## [4.2.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1151) - 2026-11-05

### Added

- Adds `conventions-memory` to rebuild native Mnemopi recall from Git-backed Markdown, with source/revision provenance, repeatable refresh, removed-section retirement, and preservation of unrelated memories.

## [4.1.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1147) - 2026-11-04

### Fixed

- Adds a reproducible Python lint gate for the native privilege dialog in local checks, CI, and Verifier. Invalid request types retain a clean, fail-closed startup error.

## [4.1.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1142) - 2026-11-04

### Fixed

- Makes the native privilege demo available through `/privilege-preview demo` in OMP, with autocomplete and completion/error feedback, without requiring a terminal PATH change. Uses concrete example work instead of verification jargon, removes the redundant reason heading, and labels the demo's closing action **Close Demo**.

## [4.1.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1129) - 2026-11-04

### Added

- Adds `privilege-preview`: a native GNOME explanation of an explicitly requested administrator operation before system authentication. Shows the affected resource, work context, and exact command; cancellation before confirmation runs nothing, and a safe demo needs no authentication. Existing sudo calls remain unchanged.

## [4.0.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1121) - 2026-11-04

### Changed

- Makes handoffs easier to recognize and scan: uses the resource name and version as the title, keeps meaningful changes and the reason for acting, and removes repeated identity, introductory copy, and ready-state notices. Exact addresses and supporting context remain available under Details.

## [4.0.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1115) - 2026-11-04

### Fixed

- Makes browser handoffs a context bridge: leads with the project, requested work, meaningful changes, and why the person's help is needed. Keeps navigation details secondary and moves subsequent mechanics into expandable details. The safe demo uses this package's handoff improvements with hypothetical npm publication; the context guidance remains reusable for future native interfaces such as Ubuntu GNOME without conflating navigation with native permission.

## [4.0.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1112) - 2026-11-04

### Changed

- Makes browser handoffs easier to scan: leads with the person's action and next step, keeps the destination and safety note visible, and puts the full address and background context in an expandable section. Simplifies the demo copy and improves narrow-screen and keyboard presentation.

## [4.0.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1109) - 2026-11-04

### Changed

- Replaces `npm-authorization-preview` with `authorization-preview` and a provider-neutral request schema. The context page accepts credential-free HTTPS destinations, explains the handoff without certifying trust, and preserves explicit continuation and private, expiring sessions. This is a breaking command/schema cutover; see the [migration guide](docs/references/authorization-preview-reference.md#migrating-from-the-npm-specific-command).
- Uses the established `escape-html` library instead of custom HTML escaping and clarifies context-appropriate security-library reuse in authoring guidance.

### Added

- Adds `authorization-preview --demo` to inspect a sample handoff without credentials, stdin, or an external redirect.

## [3.37.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1104) - 2026-11-03

### Added

- Adds `shape` to turn rough ideas into clear, testable feature specs through guided conversation, with explicit scope, unresolved decisions, and a separate opt-in implementation handoff.

## [3.36.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1102) - 2026-11-03

### Changed

- Consolidates repeated hands-off planning, iteration, and handoff instructions into one procedure while retaining verification and delivery safeguards.

## [3.36.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1100) - 2026-11-03

### Changed

- Makes absent-input branches explicit before deriving property locals, retaining stop-date and null-property fallbacks without banning legitimate optional chaining.

## [3.36.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1098) - 2026-11-03

### Changed

- Clarifies multiline Vue class-object entries and named computed caching while preserving reactive updates, utility composition, and legitimate inline bindings.

## [3.36.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1096) - 2026-11-03

### Changed

- Returns persisted existence answers through complete parameterized database predicates instead of loading rows solely for application-side filtering, preserving authorization, null semantics, and transaction contracts.

## [3.36.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1095) - 2026-11-03

### Changed

- Stages Firefox Snap screenshots in verified OS-managed, self-cleaning runtime storage instead of persistent Downloads directories, preserving isolated runs, real file-input checks, and scoped cleanup.

## [3.36.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1092) - 2026-11-03

### Changed

- Prefers controls directly in existing action slots over spacing-only components or DOM wrappers, preserving meaningful boundaries, control behavior, and rendered-layout verification.

## [3.36.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1091) - 2026-11-03

### Changed

- Keeps reusable Vue components' outer spacing and placement with their callers while preserving child-owned presentation and context-specific rendered-layout checks.

## [3.36.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1089) - 2026-11-03

### Changed

- Prefers direct refs for unchanged Vue props and reuse of established watcher guards, preserving automatic fetching, explicit refresh, and request ownership.

## [3.36.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1087) - 2026-11-03

### Changed

- Clarifies execution-order explanations independently of screen layout, including explicit whole-group boundaries without prescribing application rollback behavior.

## [3.36.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1084) - 2026-11-03

### Changed

- Makes editing choices explicit about selected content and draft-only versus persisted effects, while preserving actual Save behavior and avoiding redundant help.

## [3.36.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1083) - 2026-11-03

### Added

- Adds addressed peer-messaging guidance with scoped discovery, deliberate steering, bounded handoffs, and truthful acknowledgement limits; runtime transport remains owned by omp-instance-control.

## [3.35.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1081) - 2026-11-03

### Changed

- Makes Vue emitted-event maps multiline, including single-event declarations, with declaration spacing and consistent no-payload tuples that preserve project and payload contracts.

## [3.35.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1080) - 2026-11-03

### Changed

- Keeps saved resource-bound Vue components self-contained through identifier-based store selection while preserving page-owned initialization and legitimate presentation/editor props.

## [3.35.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1079) - 2026-11-03

### Added

- Reconciles blocked-ticket assignments when explicitly requested, verifying the evidenced blocker owner and preserving ordinary triage authority, existing metadata, and blocked state.

## [3.35.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1074) - 2026-11-03

### Changed

- Names inverse conversion helpers as recognizable symmetric pairs with explicit source and destination, preserving each direction's behavior and distinct responsibilities.

## [3.35.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1073) - 2026-11-03

### Changed

- Compares every requested normalization-family member before selecting shared patterns, aligning structure and equivalent behavior while preserving legitimate role differences.

## [3.35.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1070) - 2026-11-03

### Changed

- Places workflow-owned executables beside their owning GitHub Actions workflow while preserving program behavior and existing shared-tool ownership.

## [3.35.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1069) - 2026-11-03

### Changed

- Separates duplicate job-log events from useful diagnostic content, preserving approved completion payloads and failure context without weakening disclosure policy.

## [3.35.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1068) - 2026-11-03

### Changed

- Prefers complete collection expectations over subset-plus-count workarounds, preserving partial object fields, genuine subset contracts, and unordered result semantics.

## [3.35.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1067) - 2026-11-03

### Changed

- Keeps straightforward persistence fields visible at creation calls while preserving meaningful preparation, shared contracts, evaluation behavior, and spread precedence.

## [3.35.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1066) - 2026-11-03

### Changed

- Keeps homogeneous fixture generation local to each scenario, preserving awaited persistence, meaningful record differences, and independently specified expectations.

## [3.35.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1065) - 2026-11-03

### Changed

- Makes application-owned boolean state props explicit with an `is` prefix while preserving behavior, supported external names, and scoped caller alignment.

## [3.35.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1063) - 2026-11-03

### Changed

- Makes repeated environment configuration easier to read through shared defaults and explicit reusable overrides while preserving runtime values, merge precedence, and state ownership.

## [3.35.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1062) - 2026-11-03

### Changed

- Clarifies shared API-response test support with distinct local response scenarios, preserving visible mount/setup data and focused collaborator mocks instead of repeating infrastructure scaffolding.

## [3.35.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1060) - 2026-11-03

### Changed

- Aligns frontend transport type names and ownership with their backend serializer contracts while preserving build boundaries and distinct UI projections.

## [3.35.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1059) - 2026-11-03

### Fixed

- Records the commit-history mining release on its observed UTC merge date.

## [3.35.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1052) - 2026-11-03

### Added

- Mines bounded task commit-history diffs during wrap-up and supports read-only history retrospectives through the existing session-insight-mining skill, preserving provenance before cleanup and checking lessons against the accepted result.

## [3.34.29](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1057) - 2026-11-03

### Changed

- Makes snackbar composable instances explicit before method calls, including single-call test setup, without changing initialization timing or ownership.

## [3.34.28](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1055) - 2026-11-03

### Changed

- Groups frontend dependency-store imports below composables across the requested review scope while keeping test subjects separate and preserving project overrides and initialization-sensitive order.

## [3.34.27](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1054) - 2026-11-03

### Changed

- Names application-owned public store functions after their resources and returns reactive refs with bound actions for direct destructuring, preserving shared model ownership and edit/save lifecycles.

## [3.34.26](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1046) - 2026-11-02

### Fixed

- Runs real JavaScript/TypeScript repository linting through an explicit Verifier command instead of stopping at the packaged Docker helper's missing lint declaration. CI checks the same non-fixing, zero-warning lint contract, including extensionless Node commands.

## [3.34.25](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1044) - 2026-11-02

### Changed

- Preserves unchanged setup declarations and initialization placement within legitimately edited files, while allowing required dependency ordering and explicitly requested cleanup.

## [3.34.24](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1043) - 2026-11-02

### Fixed

- Keeps idle unavailable actions labeled and disabled without a spinner, while preserving actual pending indicators and duplicate-submission guards.

## [3.34.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1042) - 2026-11-02

### Changed

- Updates model-store factories to lower-camel build names and default imports, keeps stores model-owned, and preserves direct editable form bindings without leaking synchronization bookkeeping.

## [3.34.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1032) - 2026-11-02

### Fixed

- Defers shared whitespace defaults to project-local guidance and keeps incidental-cleanup eligibility at its existing readability owner instead of repeating the policy.

## [3.34.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1031) - 2026-11-02

### Changed

- Distinguishes application-owned store definition functions from returned instances with full resource names, without changing state ownership or third-party APIs.

## [3.34.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1030) - 2026-11-02

### Changed

- Makes process-lifetime infrastructure acquisition explicit at API or worker boot, separate from ordinary registry access and legitimate lazy caches.

## [3.34.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1029) - 2026-11-02

### Changed

- Groups related Sequelize hooks for one model while preserving callback order, awaiting, and instance/bulk lifecycle semantics.

## [3.34.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/994) - 2026-11-02

### Changed

- Chooses permanent tests by uncovered behavior and execution cost, preserving cheap exhaustive utility tables and distinct lower-level risks without requiring a suite per source file.

## [3.34.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1027) - 2026-11-02

### Fixed

- Applies requested-feature scope before review fixups, allowing reasoned deferral of speculative suggestions without automatic code, tickets, or delivery blockers while retaining required fixes and safeguards.

## [3.34.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1026) - 2026-11-02

### Changed

- Keeps optional orchestration work inside a positive feature block without turning that condition into a return from unrelated work.

## [3.34.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1024) - 2026-11-02

### Changed

- Makes single-current-resource initialization page-owned and separates background updates from resets, while keeping routine read failures on existing feedback paths instead of redundant stored error state.

## [3.34.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1020) - 2026-10-30

### Changed

- Keeps live resource-change notifications focused on the client's saved-state refresh decision, preserving authorization and sufficient synchronization metadata.

## [3.34.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1019) - 2026-10-30

### Changed

- Preserves available application model and snapshot contracts through annotations and transformations instead of widening known data to generic records.

## [3.34.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1018) - 2026-10-30

### Changed

- Reuses existing test synchronization support by its actual contract and classifies ongoing suites through supported conventions, preserving intentional-failure observations and integration setup.

## [3.34.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1014) - 2026-10-29

### Fixed

- Requires passage-to-rule comparison for changed source READMEs during authoring preflight and review, separating useful layer guidance from concrete event catalogs and cross-layer consumer details.

## [3.34.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1008) - 2026-10-29

### Fixed

- Reconciles module-boundary review with useful named private orchestration steps while retaining rejection of needless forwarding wrappers and one-implementation registries.

## [3.34.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1007) - 2026-10-29

### Changed

- Distinguishes component-owned load failures from successful empty data through dedicated error/content branches while retaining shared error ownership and recovery contracts.

## [3.34.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1006) - 2026-10-29

### Changed

- Keeps nullable numeric conversion at reusable input boundaries so clearing emits `null` and zero remains numeric, without changing validation or precision contracts.

## [3.34.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1005) - 2026-10-29

### Changed

- Keeps authorized external blocker reminders brief and neutral when the sender cannot direct recipients, without expanding ordinary triage comment permissions.

## [3.34.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1004) - 2026-10-29

### Changed

- Clarifies tester-facing terminology and pairs one primary QA action with its nearby visible result, while keeping prerequisites and developer proof in their proper place.

## [3.34.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1002) - 2026-10-29

### Changed

- Preserves source-relative naming and layout when adapting an explicitly designated exact implementation pattern, allowing required contract differences without copying unrelated features.

## [3.34.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1001) - 2026-10-29

### Changed

- Prefers established domain collection names over redundant availability qualifiers while retaining meaningful lifecycle, filter, and display-projection distinctions.

## [3.34.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/998) - 2026-10-29

### Changed

- Uses concise public type members within existing domain namespaces and keeps services with their companion types in one role-grouped barrel declaration, preserving complete namespace access and independently owned read-only definitions.

## [3.34.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/996) - 2026-10-29

### Changed

- Keeps model-backed creation attributes in one API/model-typed draft and caller-owned ref inputs in descriptive declarations, preserving payload representations, validation, and established editor lifecycles.

## [3.34.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/995) - 2026-10-29

### Changed

- Prefers reusable searchable model inputs for persisted-record selection and established shared request-error feedback, while preserving fixed-option selects, parent-owned form dependencies, and legitimate local recovery.

## [3.34.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/992) - 2026-10-29

### Changed

- Makes worktree and topic-branch disposition an explicit feature/wrap-up gate, including authorized disposal of task-local environment and database/search data, rewritten-history equivalence, checked-out merged topics, absent remote refs, and shared-resource safeguards.

## [3.33.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/987) - 2026-10-29

### Changed

- Keeps authoring and review focused on the requested feature set, deferring speculative error handling, retries, cancellation interfaces, and future-scale machinery while preserving demonstrated correctness and safety needs.

## [3.33.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/980) - 2026-10-29

### Added

- Lets the configured I/O boundary own abort checks it already enforces in the service orchestration reference, requiring evidence of the client's pre-abort and active-cancellation behavior before removing redundant guards while preserving distinct-purpose guards and signal propagation.

## [3.33.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/979) - 2026-10-29

### Added

- Gates workflow-entry actions on known data prerequisites before navigation in the Vue authoring reference, keeping the availability decision with the entry action's page and preserving backend validation and legitimate empty states.

## [3.33.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/977) - 2026-10-29

### Fixed

- Covers the `github-pr-stack` preflight helper with a focused fake-`gh` contract test and aligns its naming and structure with the shared test baseline.

## [3.33.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/975) - 2026-10-29

### Added

- Recommends pull requests of at most 30 changed files, adds gradual-deprecation wrappers as an explicit slicing strategy, and adds a `github-pr-stack` preflight helper plus stack-creation guidance for turning dependent PRs into a verified GitHub stack.

## [3.32.39](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/973) - 2026-10-28

### Added

- Recommends pull requests of at most 50 changed files throughout ticket planning and readiness, with cohesive dependent GitHub stacks, parent-relative review scope, and justified atomic exceptions.
- Requires native registration and remote membership/order verification when GitHub stacking is requested, preserving source heads, draft states, and authorization boundaries.

## [3.32.38](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/968) - 2026-10-28

### Added

- Requires project-appropriate linting and current passing command evidence at readiness, with an executable project requirement for the existing OMP Verifier and explicit language-coverage boundaries.

## [3.32.37](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/966) - 2026-10-28

### Changed

- Keeps scheduler-registration mocks safe across an entire test file while preserving real business callbacks, configured isolation, and explicit timer-lifecycle coverage.

## [3.32.36](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/965) - 2026-10-28

### Changed

- Prefers readable related-record descriptions with `Unknown` for unavailable labels, keeping ID-based lookups and loading inside model-owned description wrappers.

## [3.32.35](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/964) - 2026-10-28

### Changed

- Prefers simplifying avoidable initialization workarounds before documenting them, preserving behavior, isolation, and necessary framework rationale.

## [3.32.34](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/959) - 2026-10-28

### Changed

- Keeps component-owned public Vue types in normal script blocks with type-only consumer imports, preserving domain and component-family ownership.

## [3.32.33](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/957) - 2026-10-28

### Changed

- Orders intentionally changed frontend application import groups as utilities, API clients, then composables, preserving local overrides and the boundary against unrelated churn.

## [3.32.32](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/956) - 2026-10-28

### Changed

- Preserves behavior-oriented feature suites alongside source-aligned tests, choosing organization by the protected contract rather than forcing production extractions.

## [3.32.31](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/954) - 2026-10-28

### Changed

- Prefers inferred `useTemplateRef` declarations for supported static Vue template refs, preserving exposed-method calls and necessary explicit types.

## [3.32.30](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/951) - 2026-10-28

### Changed

- Prefers multiline Vue `defineProps` object types, including single-property declarations, with scoped corrections and unchanged prop contracts.

## [3.32.29](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/950) - 2026-10-28

### Changed

- Keeps scheduled actions and intended local execution times visible at scheduler declarations, distinguishing business schedules from polling cadence.

## [3.32.28](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/949) - 2026-10-28

### Changed

- Prefers parent-qualified names for domain projection helpers, with matching modules and coordinated in-scope renames.

## [3.32.27](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/946) - 2026-10-28

### Changed

- Prefers provide/inject for simple shared Vue values and an appropriate composable or store for object collections, preserving component-tree ownership and lifetime.

## [3.32.26](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/944) - 2026-10-28

### Changed

- Passes original component refs to compatible consumers and keeps necessary DOM-root conversions at the consuming boundary, preserving type and lifecycle contracts.

## [3.32.25](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/943) - 2026-10-28

### Changed

- Prefers Lodash `cloneDeep` at independently mutable nested-data boundaries, with clone-once ownership and nested-mutation isolation checks.

## [3.32.24](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/941) - 2026-10-28

### Changed

- Separates standalone explanatory comment-led code sections with blank lines while preserving comment/code attachment, useful rationale, and tooling directives.

## [3.32.23](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/940) - 2026-10-28

### Changed

- Preserves existing slug-based route inputs when internal features need record IDs, resolving resources inside pages and checking direct and tab entry.

## [3.32.22](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/939) - 2026-10-28

### Changed

- Allows multi-root Vue templates only for Vue Router-registered `Page` components, preserving single-root reusable components and existing page ownership.

## [3.32.21](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/934) - 2026-10-28

### Changed

- Places optional live-update behavior between routed pages and existing base components, preserving component ownership and keeping subscriptions and refresh coordination in the optional wrapper.

## [3.32.20](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/933) - 2026-10-28

### Changed

- Prefers model-first Vue component names with the actual root type last and matching camelCase template refs, applying accepted corrections across analogous in-scope consumers.

## [3.32.19](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/930) - 2026-10-28

### Changed

- Prefers explicit state-specific Vue content owners over mode-flag cards while retaining shared neutral presentation, ordinary visibility/loading, and accepted lifecycle behavior.

## [3.32.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/929) - 2026-10-28

### Changed

- Prefers complete Vue reactive-state object types over assertions on individual initializers while preserving writable refs and runtime behavior.

## [3.32.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/928) - 2026-10-28

### Changed

- Prefers native controller/signal cancellation for obsolete Vue reads while preserving publication guards, ordinary errors, and independent write completion.

## [3.32.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/926) - 2026-10-28

### Fixed

- Restores module-boundary standard loading with a dedicated canonical reference, preserving policy and migrating authoring, review, and verification links.

## [3.32.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/923) - 2026-10-28

### Changed

- Adds Instance Control and Worklog to companion discovery, distinguishing native wrapper participation, local evidence, reviewed filing, and the former Cost Status identity.

## [3.32.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/922) - 2026-10-28

### Added

- Adds discoverable intermediary-response recovery guidance covering JSON classification, safe state and writes, existing error boundaries, listener lifecycle, and optional-preview trust.

## [3.32.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/921) - 2026-10-28

### Changed

- Treats copied production algorithms in test setup as a production-testability warning, preserving real-operation coverage and independent expectations.

## [3.32.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/918) - 2026-10-28

### Changed

- Prefers explicit coordinated Vue wrapper branches while preserving one rendered root, slot content, accessibility, and descendant lifecycle requirements.

## [3.32.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/917) - 2026-10-28

### Changed

- Places resource-specific frontend POST actions in nested create clients while preserving transport contracts and caller-owned workflows.

## [3.32.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/916) - 2026-10-27

### Changed

- Distinguishes process-lifetime subscription registration from bounded business actions and makes callback ownership explicit in each runtime bootstrap.

## [3.32.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/914) - 2026-10-27

### Changed

- Groups composable return bindings into meaningful sections, with derived helpers after resource functions and existing API and evaluation semantics preserved.

## [3.32.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/912) - 2026-10-27

### Changed

- Prefers flat operation-named serializers and operation-specific response types over single-action folders, preserving meaningful namespaces and existing response contracts.

## [3.32.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/911) - 2026-10-27

### Added

- Supports explicitly requested selected-file reviews with conditional personal viewed-state updates, exact-path readback, reviewed-revision checks, and truthful API-race limits.

## [3.32.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/908) - 2026-10-27

### Changed

- Keeps migration-only implementation checks and fixtures disposable while retaining observed evidence, application coverage, and required rollback/recovery proof.

## [3.32.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/907) - 2026-10-27

### Changed

- Clarifies when to remove repetitive source-header provenance prose while preserving required legal notices, central attribution, and useful technical rationale.

## [3.32.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/906) - 2026-10-27

### Changed

- Places primary named function exports before supporting declarations and matching default exports last, preserving initialization and framework requirements.

## [3.32.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/905) - 2026-10-27

### Changed

- Prefers registered Sequelize association selectors while preserving query options, visibility, and installed-ORM compatibility.

## [3.32.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/903) - 2026-10-27

### Changed

- Omits redundant argument-free Sequelize model decorators only when registration and defaults prove equivalence, retaining option-bearing and runtime-required declarations.

## [3.32.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/900) - 2026-10-27

### Changed

- Uses ordinary Firefox for user-led browser review and handoffs, prefers compatible installed Playwright Firefox for automation, and preserves isolated QA profiles and unattended headless Chromium use.

## [3.32.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/899) - 2026-10-27

### Added

- Adds contextual npm authorization previews with an explicit browser continuation, exact destination binding, cancellation, and bounded local cleanup. The preview explains the requested operation without claiming npm approval.

## [3.31.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/898) - 2026-10-27

### Fixed

- Refreshes current-use discovery for Send Context and Project Time, Learner's proposal-first role, changed-path export verification, and the boundary guard's supported approval behavior.

## [3.31.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/896) - 2026-10-27

### Changed

- Places accepted shared update-return defaults with the database client and requires production-dialect evidence while preserving per-operation overrides and return contracts.

## [3.31.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/893) - 2026-10-27

### Changed

- Prefers fixing scoped Vue layout conflicts at their owner instead of adding authored important overrides, while preserving framework output and required local exceptions.

## [3.31.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/892) - 2026-10-27

### Changed

- Keeps UI help focused on useful end-user tasks, clear actions, and coherent explanations, with guidance for below-pagination placement and responsive spacing.

## [3.31.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/891) - 2026-10-27

### Changed

- Makes service ownership visible through existing named namespace bundles, including same-domain calls, while retaining full domain paths and initialization-safe direct dependencies.

## [3.31.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/890) - 2026-10-27

### Changed

- Keeps main README capability and usage guidance aligned with released artifacts, placing pending previews in release history or maintainer documentation instead.

## [3.31.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/888) - 2026-10-27

### Added

- Adds an automatically selected Markdown/MDX semantic contract for documentation purpose, ownership, placement, and material code alignment, preserving legitimate source-local guidance and blocking missing required evidence.

## [3.31.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/887) - 2026-10-27

### Changed

- Aligns equivalent job/service operation vocabulary and reserves Enqueue names for fan-out jobs, preserving meaningful responsibility distinctions and durable job identities.

## [3.31.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/883) - 2026-10-27

### Changed

- Clarifies the narrow private domain-step delegation case for shared validators, preserving rule ownership and validation behavior without requiring wrappers around every external call.

## [3.31.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/874) - 2026-10-27

### Changed

- Places ID uniqueness with producing services and genuine merge boundaries instead of repeated defensive consumer normalization, preserving external validation and intentional operation multiplicity.

## [3.31.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/872) - 2026-10-27

### Changed

- Keeps selected-record data in its owning detail response and preserves normal soft-delete visibility for required associations, includes, and mutation-response reloads.

## [3.31.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/870) - 2026-10-27

### Added

- Documents optional collection summaries through an attributed Travel Authorization example, preserving authorized full-population totals across pagination and omitting unused or forbidden aggregates.

## [3.31.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/864) - 2026-10-27

### Changed

- Composes Ruby action services through class-level `.call` and reuses matching local callable bases instead of duplicate keyword forwarders, while preserving meaningful class-method behavior, client instance APIs, framework callbacks, and parallel result flow.

## [3.31.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/861) - 2026-10-27

### Added

- Adds a default maintainer-approval rule that keeps externally requested features in audit/triage until their scope is explicitly authorized, without repeating approval for directly requested work.
- Provides approval-aware GitHub intake and contribution templates as the default for new public tooling repository setup, without account-wide inheritance or a deployed bot.

## [3.30.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/856) - 2026-10-27

### Changed

- Keeps independently owned operations and reused query builders discoverable in separate files while placing service-owned implementation helpers privately below their callers, without imposing classes or file/function quotas.

## [3.30.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/855) - 2026-10-27

### Changed

- Makes small helper results and Ruby workflow outputs explicit through named locals, preserving meaningful domain objects, parallel execution, legitimate memoized values and clients, and owned lifecycle state.

## [3.30.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/853) - 2026-10-27

### Fixed

- Makes documentation-purpose review explicit in authoring and code review, distinguishing useful source-local patterns from implementation inventories and duplicated ownership without conflating semantic coverage with formatting or code checks.

## [3.30.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/849) - 2026-10-27

### Changed

- Distinguishes managed query propagation from explicit lock-owned transaction handles for commit-bound publication, preserving after-commit timing, rollback suppression, and durable-delivery requirements.

## [3.30.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/846) - 2026-10-27

### Fixed

- Keeps Firefox screenshot-upload checks headless until the user agrees to a separate visible login/MFA window, preserving manual window switching, cancellation, owned-profile cleanup, and headless continuation.

## [3.30.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/845) - 2026-10-27

### Changed

- Preserves project-declared `periodic-review` reminders across completed reviews, separates due reviews from deferred reminders and delivery work, and retains read-only and existing-label safeguards without adding scheduling or helper schema changes.

## [3.30.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/841) - 2026-10-27

### Changed

- Recognizes fresh npm login as a possible publication-authentication recovery step while preserving manual approval, opaque-prompt safeguards, credential privacy, and independent publication verification.

## [3.30.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/839) - 2026-10-27

### Changed

- Includes bounded ticket triage in evolve without a separate invocation, carrying selection evidence forward and preserving read-only and blocked-marker safeguards.
- Defines six everyday skill entrypoints while retaining specialist agent discovery and documenting the current host's unfiltered autocomplete boundary.

## [3.29.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/836) - 2026-10-27

### Changed

- Reconciles evidenced triage blockers with supported tracker-visible markers, preserving independent readiness, read-only modes, automation exclusions, and verified-update reporting.

## [3.29.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/834) - 2026-10-27

### Changed

- Makes deployed shared-environment QA feasible with existing data and reviewer permissions, separating controlled algorithm proof from manual checks and identifying unavailable coverage.

## [3.29.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/830) - 2026-10-26

### Changed

- Guides standalone reports to lead with the current evidence-backed failure, place caveats beside introduced diagnostics, and preserve opening safety limits and requested investigation history.

## [3.29.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/827) - 2026-10-26

### Changed

- Clarifies when optional nullable creation inputs can pass directly to the ORM without redundant null defaults, preserving required guards, meaningful mappings, and omission-versus-null behavior.

## [3.29.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/826) - 2026-10-26

### Changed

- Guides new backfills to preserve usable legacy records while handling known anomalies within project retention rules, without suppressing database failures or treating schema rollback as data recovery.

## [3.29.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/823) - 2026-10-26

### Changed

- Keeps release history in a dedicated changelog and makes evidence-backed Keep a Changelog formatting the shared default while preserving project-local release mechanisms and format exceptions.

## [3.28.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/d7fd300454ec92b827d3fdfd57e9f62e0c479106...232d208613e3c1da68ebbffc3a2e91102554f931) - 2026-10-26

### Changed

- Budgets full-suite CI attempts across each PR, reuses current-head checks, and separates readiness-triggered CI from merge gates without weakening required verification or intentional draft status.

## [3.27.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/00c5793806349aaecfa21c1eda3a6841b4bf4b8f...d7fd300454ec92b827d3fdfd57e9f62e0c479106) - 2026-10-26

### Changed

- Aligns the triage, review, backend, and factory packaged fallbacks with their canonical contracts while preserving portable links, local precedence, and project-template fallback behavior.

## [3.27.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/649acf64ca6794a6abdf27b5d1f5faea990451f2...00c5793806349aaecfa21c1eda3a6841b4bf4b8f) - 2026-10-26

### Added

- Adds `github-bug-reporting` for version-aware, evidence-backed reports with ownership checks, existing-fix reuse, and separate original/recovery evidence. Includes a reusable report template and contrasting consumer examples.

## [3.26.18](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/2cff55c54f88221c7e1d495335ba50e11c839937...649acf64ca6794a6abdf27b5d1f5faea990451f2) - 2026-10-26

### Changed

- Keeps ordinary mutations invariant-preserving and scoped to their intended changes, distinguishing operation-specific ordering updates from explicitly required data repair.

## [3.26.17](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/3368a5679f21e62e931dce29f029ddf0904c5530...2cff55c54f88221c7e1d495335ba50e11c839937) - 2026-10-26

### Changed

- Keeps controller failures visible at the public action/error boundary and ordinary policy-scoped collection queries inline, retaining meaningful service orchestration and existing response/query contracts.

## [3.26.16](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/90eca603f773e464dfacdcfd70025fc72ef9ae84...3368a5679f21e62e931dce29f029ddf0904c5530) - 2026-10-26

### Changed

- Prefers supported loading-only button presentation for unavailable and in-flight actions, with guarded empty-selection and duplicate submission paths.

## [3.26.15](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/65c48d66d6f5febf6d52741b06d4176a341a4154...90eca603f773e464dfacdcfd70025fc72ef9ae84) - 2026-10-26

### Changed

- Alphabetizes new or intentionally changed imports within established groups, preserving untouched groups, initialization-sensitive order, and stronger local conventions.

## [3.26.14](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/8dbe432e79bc3b93aacb356ee23886e8fa51a1ae...65c48d66d6f5febf6d52741b06d4176a341a4154) - 2026-10-26

### Changed

- Pairs positive application-boundary tests with meaningful negative controls that expose incorrect setup or missing filtering/authorization, without duplicate scenarios or assertion quotas.

## [3.26.13](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/2a241dfc2f5790c7acf2430ec1b1a88c400bf3ef...8dbe432e79bc3b93aacb356ee23886e8fa51a1ae) - 2026-10-26

### Changed

- Keeps self-explanatory one-use option literals inline while preserving shared/domain constants, meaningful computed intermediates, and existing option values.

## [3.26.12](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/1ae1407945158b5b9998267d344105f6aa389e20...2a241dfc2f5790c7acf2430ec1b1a88c400bf3ef) - 2026-10-26

### Changed

- Uses one filename builder for related download formats with `<type>, <title>, <date>.<extension>`, preserving existing filename/header safety, disposition, and controller-local ownership.

## [3.26.11](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/f05d2b601e8693e8fd0d0fc8d9194b8090e89caf...1ae1407945158b5b9998267d344105f6aa389e20) - 2026-10-26

### Changed

- Keeps validation-only rules in normal model validators or the established service boundary rather than pre-validation hooks, preserving direct-write enforcement, async errors, and genuine lifecycle side effects.

## [3.26.10](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/c5f6325077296e2120bad55ac593ac4b60262949...f05d2b601e8693e8fd0d0fc8d9194b8090e89caf) - 2026-10-26

### Changed

- Keeps established parent timestamp propagation in the child model lifecycle, with evidence-selected instance/bulk hooks, affected-parent isolation, and transaction/rollback verification.

## [3.26.9](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/4b6d11a04027de91c4f63f5101f624bd7dbe0162...c5f6325077296e2120bad55ac593ac4b60262949) - 2026-10-26

### Changed

- Prefers supported ORM association includes/serializers over manual hydration and preserves omitted PATCH replacement inputs, with dialect, pagination, explicit replacement, and clearing contracts intact.

## [3.26.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/d9e72ae2cd98568076717b09f77beb7c132e3c7a...4b6d11a04027de91c4f63f5101f624bd7dbe0162) - 2026-10-26

### Changed

- Centralizes invariant component auto-unmount registration in runner setup and presents setup before teardown in source, preserving actual runner phases and meaningful explicit disposal.

## [3.26.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/304448a5b7eddcc04e2765fcec8527513aa1de2d...d9e72ae2cd98568076717b09f77beb7c132e3c7a) - 2026-10-26

### Changed

- Uses factories for scenario setup instead of unrelated production services and keeps retired-feature investigation out of permanent tests, preserving feature-test and meaningful negative-contract coverage.

## [3.26.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/159714c1b19e599acf8a7559d1e57a47fbd80459...304448a5b7eddcc04e2765fcec8527513aa1de2d) - 2026-10-26

### Changed

- Strengthens persistence assertions with ordinary model results, complete cardinality-sensitive collections, meaningful unchanged attributes, and reuse/reload of known instances.

## [3.26.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/716828d100fa81079253137f7703dd5930449061...159714c1b19e599acf8a7559d1e57a47fbd80459) - 2026-10-26

### Changed

- Clarifies component-family ownership of plain TypeScript interaction helpers/types, retaining separate domain, generic-library, and reactive-lifecycle responsibilities.

## [3.26.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/e4fce978b307523983c293d7f95ea0e1b4171cd8...716828d100fa81079253137f7703dd5930449061) - 2026-10-26

### Changed

- Derives recovery-dialog presentation from shared state and avoids redundant mount guards, while preserving independent lifecycle, URL, and close-policy contracts.

## [3.26.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/a0c62d3cd9a41a95c21571a30ceaf7b93f3f4da2...e4fce978b307523983c293d7f95ea0e1b4171cd8) - 2026-10-26

### Changed

- Shows explicit readonly-computed/model-value/named-update-handler bindings for derived Vue fields, preserving real dependent-field watchers and the accepted save lifecycle.

## [3.26.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/7f093fdd3d4eef1d52e21b4194699034177a6b54...a0c62d3cd9a41a95c21571a30ceaf7b93f3f4da2) - 2026-10-26

### Changed

- Exposes ordinary writable composable state through toRefs and follows established reset naming, while retaining meaningful invariant-owning actions and distinct operation semantics.

## [3.26.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/754425be086c05a6a154b7f7ccaa0553363f00a3...7f093fdd3d4eef1d52e21b4194699034177a6b54) - 2026-10-26

### Changed

- Scopes asynchronous data, policy, errors, loading completion, and save results to their record/query owner, with controlled stale-request decision coverage and no implied mutation rollback.

## [3.26.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/1b7e0ceaf2f2fca9d2ea0dccf7599a5789c112b0...754425be086c05a6a154b7f7ccaa0553363f00a3) - 2026-10-26

### Changed

- Defines model-mirror composable lifetime, editor-workflow ownership, and direct reactive-ref consumption, preserving legitimate detached drafts and accepted navigation/save contracts.

## [3.25.8](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/5635e057be621769158ef4588b4e12f00fa2f895...1b7e0ceaf2f2fca9d2ea0dccf7599a5789c112b0) - 2026-10-26

### Changed

- Makes routine issue-closing notes reader-focused through before/after examples, preserving material hosted-verification limits, requested audit detail, and no-comment outcomes.

## [3.25.7](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/53ff01c48c566c2fea82fc12f0095a8f7aeecfa4...5635e057be621769158ef4588b4e12f00fa2f895) - 2026-10-26

### Changed

- Handles ordinary requested-review waiting autonomously, using available comparable timings without repeated confirmation, universal deadlines, or implicit review waivers.

## [3.25.6](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/39d75bbac16e16bd4ac61aca503990be91f28a05...53ff01c48c566c2fea82fc12f0095a8f7aeecfa4) - 2026-10-26

### Changed

- Checks existing frontend/backend libraries before adding overlapping dependencies, with evidence-based runtime/security exceptions and independent configuration policies.

## [3.25.5](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/4d12fe2f2895d381a17b4584e1fefd495856d181...39d75bbac16e16bd4ac61aca503990be91f28a05) - 2026-10-26

### Changed

- Prefers short, clear public skill/command names when no real alternative needs a qualifier, without abbreviations, extra aliases, or unrelated renames.

## [3.25.4](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/9f5263b4a6b030033619f21e21583aea97c91f83...4d12fe2f2895d381a17b4584e1fefd495856d181) - 2026-10-26

### Changed

- Prefers explicit await for readable async navigation/recovery while preserving synchronous callback contracts, intentional concurrency, and separate rejection ownership.

## [3.25.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/08d44a41b17f31722b810cb2a546c8e8eda04e95...9f5263b4a6b030033619f21e21583aea97c91f83) - 2026-10-26

### Changed

- Makes indexed lookups inspectable before property access and groups nested assignment inputs after scalar attributes, preserving optional access and evaluation/override order.

## [3.25.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/c56e2fb59292c5b40dd5b379223f9e23b55c6b75...08d44a41b17f31722b810cb2a546c8e8eda04e95) - 2026-10-26

### Changed

- Keeps model classes as ordinary imports even in type positions and isolates test-subject imports from dependencies, preserving required compiler contracts and scoped cleanup.

## [3.25.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/bf6e8f1644bbf56b8d08c03b106281c55a674027...c56e2fb59292c5b40dd5b379223f9e23b55c6b75) - 2026-10-26

### Changed

- Clarifies descriptive helper names, primary export/file identity, and named-symbol barrel re-exports while preserving framework and multi-function module contracts.

## [3.25.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/3d52d26ee768911a6b3516f25f8f4375c18d5430...bf6e8f1644bbf56b8d08c03b106281c55a674027) - 2026-10-26

### Changed

- Makes ordinary triage apply supported evidence-backed ticket updates. Explicit read-only modes and narrower exclusions, including indirect board automation, remain binding; the snapshot CLI stays read-only.

## [3.24.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/628d910049c974842ded3a13c0b6707a08b9d3b8...3d52d26ee768911a6b3516f25f8f4375c18d5430) - 2026-10-26

### Changed

- Selects [implementation pace by pattern fit](docs/workflows/outcome-first-planning-workflow.md#choose-execution-mode-by-pattern-fit): precise planning for known-fit changes, bounded runnable modeling iterations for uncertain or model-breaking seams. Strengthens existing [pattern ownership](docs/references/operations-and-control-flow-reference.md#pattern-fit-and-non-fit) checks so composition preserves responsibilities instead of stretching patterns or leaking their decisions.

## [3.24.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/cf039c95666f20c18968ffe7c42ae656b5f8d857...628d910049c974842ded3a13c0b6707a08b9d3b8) - 2026-10-23

### Added

- Adds the declared [Test Assertion Focus check](docs/references/test-alignment-verifier-reference.md#semantic-assertion-focus-check) for contextual review against ordinary-language project test standards. It distinguishes independent outcomes and hidden assertions from direct native contracts and valid coupled invariants, without a magic directive or universal assertion quota. Structural test alignment and native advisor scheduling remain unchanged. See the [native QA procedure](examples/test-assertion-focus.md).

## [3.23.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/4e477aa2c5738c5f4729a77cfeb17b2f92ff7afe...cf039c95666f20c18968ffe7c42ae656b5f8d857) - 2026-10-23

### Added

- Adds a [verified shared-standards adoption path](docs/workflows/project-knowledge-base-workflow.md#adopting-shared-standards): load the direct shared base before thin local deltas, preserve project authority, and prove consumer decisions rather than link presence alone. Includes a compact [overlay template](docs/templates/shared-standards-overlay-template.md) and [replayable example](examples/shared-standards-adoption.md). The downstream audit now resolves repository-root and percent-encoded Markdown links without treating valid targets as missing.

## [3.22.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/45cdf752c3075c7c3765d6cca870173356cf697f...4e477aa2c5738c5f4729a77cfeb17b2f92ff7afe) - 2026-10-23

### Changed

- Prefers the configured project-root convention for ordinary sibling runtime and type imports. Preserves resolver compatibility, supported Node root spellings, public package boundaries, relative barrel re-exports, and unrelated imports. Self-improvement reuses the [existing import guidance](docs/references/types-modules-and-naming-reference.md#project-root-imports-and-paths) instead of recommending a conflicting sibling-relative default.

## [3.22.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/c87ee5b38c32fcbe0b19bc1c9f5b34a666b7c55c...45cdf752c3075c7c3765d6cca870173356cf697f) - 2026-10-23

### Changed

- Clarifies [Scenario-Oriented Verification](docs/references/code-organization-reference.md#scenario-oriented-verification): leave standard dependency API coverage upstream while preserving application-owned invariants and observed integration regressions. Adds a [replayable review example](examples/dependency-test-ownership.md) for cutovers, upgrades, existing consumer coverage, and version-scoped proof.

## [3.22.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/f4ea86d8e959699419518314b980cda4eec33003...c87ee5b38c32fcbe0b19bc1c9f5b34a666b7c55c) - 2026-10-23

### Changed

- Recognizes trusted current-head Codex review completion in issue comments when the formal Reviews API is empty. Adds bounded recovery for acknowledged reviews that remain running, preserving maintainer wait choices and separate security, approval, CI, and merge gates. See [Requested Codex Reviews](docs/references/github-tooling-reference.md#requested-codex-reviews).

## [3.22.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/b2e54b59cf8582cf8aff78885dff78123364144c...f4ea86d8e959699419518314b980cda4eec33003) - 2026-10-23

### Added

- Adds a deterministic [library index verification](docs/references/rules-and-verifications-reference.md#library-index-verification): application-library indexes bundle/re-export named modules instead of containing implementations. Supports changed-file checks, configurable library roots, and explicit reasoned runtime/package-entrypoint exceptions; malformed or unavailable evidence is blocked rather than treated as a pass.

## [3.21.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/d802bad93baff7b34bbb78908796327cc4958e3f...b2e54b59cf8582cf8aff78885dff78123364144c) - 2026-10-22

### Changed

- Moves organization decisions before authoring and rechecks them before the first push. Clarifies top-down service helper order, project-independent library ownership, and debugger-friendly computed values without adding mandatory artifacts, mechanical extraction, or unrelated cleanup.

## [3.21.0](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/70fd0e285c8165160467c5e473cac47bca591b1a...d802bad93baff7b34bbb78908796327cc4958e3f) - 2026-10-22

### Added

- Adds explicitly authorized classification-label application to the triage skill, alongside default read-only assessment and dry-run. The workflow refreshes evidence, uses existing labels additively, preserves unrelated metadata, and verifies live results. The CLI and assessment schema remain read-only and unchanged.

## [3.20.3](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/9bed4ff6361e805082bab99ae12363dda50756ee...70fd0e285c8165160467c5e473cac47bca591b1a) - 2026-10-22

### Changed

- Accepts `Act & Assert` alongside `Act / Assert` and `Act and Assert` in the test-alignment check. Existing supported comments need no spelling-only edits; genuinely missing or misordered phases still fail.

## [3.20.2](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/compare/314d362303580407af0b7ec951362f0f76846da6...9bed4ff6361e805082bab99ae12363dda50756ee) - 2026-10-22

### Changed

- Clarifies [Pattern Fit and Non-Fit](docs/references/operations-and-control-flow-reference.md#pattern-fit-and-non-fit): preserve a pattern's responsibility, place non-fitting behavior with its actual owner, and generalize only from demonstrated common meaning or invariants. Planning, domain modeling, and semantic boundary review reuse this guidance; no new skill or executable verifier is introduced.

## [3.20.1](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/commit/314d362303580407af0b7ec951362f0f76846da6) - 2026-10-22

### Changed

- Renames the skill and CLI to `triage`, removing the former public entrypoints without aliases. The evidence-backed triage rule and read-only snapshot/validate/render behavior remain unchanged. Existing ticket lifecycle and release workflows remain authoritative for separately authorized implementation.
