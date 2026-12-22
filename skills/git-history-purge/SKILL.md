---
name: git-history-purge
description: Open guidance for authorized maintainers scrubbing sensitive data from Git history, from containment through local rehearsal, approved publication, and private host cleanup.
---

# Git History Purge

`/skill:git-history-purge` opens guidance, not an executable purge. A local rehearsal, publishing rewritten refs, and requesting GitHub-side cleanup are separate steps with separate approvals. Invoking this skill does not authorize or perform a rewrite, change protections, publish refs, or disclose incident details.

Use the target project's `docs/workflows/git-history-scrub-workflow.md`, then `agents/workflows/git-history-scrub-workflow.md`; otherwise use the [packaged Git History Purge Workflow](../../docs/workflows/git-history-scrub-workflow.md). Read it before running incident commands.

If affected snapshots may have fed container builds, [check historical build inputs, caches, and published image layers](../../docs/workflows/git-history-scrub-workflow.md#check-container-builds-and-published-images) unless the project workflow already covers them.

Contain exposed credentials first. Do not ask for secret values in chat.
