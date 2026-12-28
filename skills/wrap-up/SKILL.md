---
name: wrap-up
description: Close out a requested unit of work by establishing delivery status, resolving reachable authorized work, preserving evidence, and safely handling session closure.
---

# Wrap-Up

Use the local `docs/workflows/wrap-up-workflow.md`, then `agents/workflows/wrap-up-workflow.md`; otherwise use the [packaged workflow](../../docs/workflows/wrap-up-workflow.md).

For reusable lessons, use `data-mine`; for implementation delivery and release gates, use the existing `feature` workflow. Verify the disposition of the task's worktree, topic refs, and Compose resources before scheduling an explicitly requested exit. A merged PR or sent handoff is not cleanup evidence. Bare wrap-up does not authorize exit.
