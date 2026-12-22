---
name: purge
description: Guide authorized maintainers through containing sensitive data exposure and verifying removal across Git history, GitHub, container images, and other retained copies.
---

# Purge

Use the target project's `docs/workflows/purge-workflow.md`, then `agents/workflows/purge-workflow.md`; otherwise use the [packaged Purge Workflow](../../docs/workflows/purge-workflow.md). Read it before taking incident actions.

Contain exposed credentials first. Do not ask for secret values in chat. Invoking this skill opens guidance; it does not authorize rewriting or publishing refs, changing protections, deleting artifacts, or disclosing incident details.
