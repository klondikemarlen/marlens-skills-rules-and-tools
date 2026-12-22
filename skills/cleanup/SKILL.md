---
name: cleanup
description: Safely dispose of verified task resources, including Docker leftovers, ownership-blocked worktrees, and Git topic refs. Use on its own or from Wrap-Up.
---

# Cleanup

Use the local `docs/workflows/cleanup-workflow.md`, then `agents/workflows/cleanup-workflow.md`; otherwise use the [packaged cleanup workflow](../../docs/workflows/cleanup-workflow.md).

Cleanup does not itself authorize a merge, administrator action, wider disk cleanup, or session exit.
