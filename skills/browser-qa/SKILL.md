---
name: browser-qa
description: Use for authorized website or hosted-service setup that needs browser control, browser QA, PR screenshot capture or upload, and product listing or release preview captures.
---

# Browser Control and QA

For authorized browser-control tasks, including non-QA website setup, start with [Browser Control Discovery](../../docs/references/browser-qa-techniques-reference.md#browser-control-discovery) alongside project-local setup. Check installed Firefox/Geckodriver and maintained bindings/helpers when Firefox is requested, before declaring automation unavailable, recommending a relay, or substituting the requested engine. Discovery is not permission to launch a browser, hand off a visible sign-in window, use an existing profile, or write to a live account.

For browser QA, use the local `docs/workflows/browser-qa-workflow.md`, then `agents/workflows/browser-qa-workflow.md`; otherwise use the [packaged workflow](../../docs/workflows/browser-qa-workflow.md).

For PR testing instructions, use the local `docs/workflows/testing-instructions-workflow.md`, then `agents/workflows/testing-instructions-workflow.md`; otherwise use the [packaged testing workflow](../../docs/workflows/testing-instructions-workflow.md).

For PR screenshot capture or upload, also use the local `docs/workflows/upload-pr-screenshots-workflow.md`, then `agents/workflows/upload-pr-screenshots-workflow.md`; otherwise use the [packaged screenshot workflow](../../docs/workflows/upload-pr-screenshots-workflow.md). Resolve this route even when the local browser-QA workflow has no screenshot link; preserve deliberate local policy and report conflicting instructions.

For product listing or release preview media, use the applicable browser-QA workflow's capture guidance. If it does not cover that use, follow [Product Listing and Release Preview Captures](../../docs/workflows/browser-qa-workflow.md#product-listing-and-release-preview-captures) alongside project-local requirements. Reuse capture preflight only; the PR upload workflow is not a listing publication route.
