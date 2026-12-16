---
name: global-standards-violation
description: Use when the user says gsv or asks to investigate a suspected MSSRT global standards violation in selected code, a diff, or a transcript.
---

# Global Standards Violation

Bare `gsv` or `/skill:global-standards-violation` with a selection means diagnose, then fix and verify a confirmed violation in the actual target if the active task already authorizes editing it. Honor explicit investigation-only requests. Do not extend scope, publish, or change Verifier settings on the shortcut alone.

Use the target's `docs/workflows/global-standards-violation-workflow.md`, then `agents/workflows/global-standards-violation-workflow.md`; otherwise read the [packaged workflow](../../docs/workflows/global-standards-violation-workflow.md) by resolving that file path from this skill's directory.
