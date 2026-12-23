# Jira Reporting Workflow

Use when filing or drafting Jira Bugs, features, or general reports, or reviewing a saved Jira description.

## Intent

**WHY this workflow exists:** Jira reports need enough preserved evidence and structure to let the receiving team understand the request without inventing a cause or losing the reporter's words.

**WHAT this workflow produces:** A readable Jira description with reusable structure, project-local fields, and evidence that distinguishes observed behavior from the proposed response.

**Decision Rules:**

- Read the target project's Jira guidance, comparable tickets, and field requirements before choosing issue type, labels, components, or relationships.
- Keep project keys, issue types, labels, components, clients, and cross-system processes in project-local guidance.
- Use H1 headings for `Context`, `User Report`, and `Proposed Solution` or `Proposed Solutions`; do not use bold text as a primary-section heading.
- Make `User Report` a self-contained, human-readable account of the current problem and impact. Explain what conversational shorthand refers to; an approval fragment alone is not a problem report. Keep the issue distinct from its proposed solution.
- Apply [Standalone Reports](../../docs/references/guidance-precedence-reference.md#standalone-reports) within the project's report shape: write from the current evidence-backed understanding, not a rebuttal to earlier assumptions. Put qualifications beside introduced evidence unless a material uncertainty or safety limit belongs in the opening. Preserve necessary diagnostics and explicitly requested chronology; see the [contrasting examples](../../examples/reader-focused-publication.md#standalone-reports).
- Preserve material user quotes in a blockquote with enough context to understand their referent. Quote only actual source wording; never fabricate quotations or attribute an assistant-written explanation as verbatim user speech. Name a reporter only when that disclosure is appropriate.
- Use H2 `To Reproduce` and `Expected Behavior` under `Context` for Bugs when known and useful. State observed versus expected behavior without inventing a root cause.
- Use H3 headings only for individual reports or numbered options beneath an H1 section.
- Embed supplied screenshots when the target supports media embeds. Do not invent source links from email message IDs or opaque identifiers; link a real remote source only when one exists.
- For support-derived reports, retain both original-thread traceability and appropriate reporting-user attribution under [Support-Report Provenance](#support-report-provenance).

- Link related Jira issues with the relationship that matches the evidence: use a dependency only when one issue blocks or requires the other, otherwise keep the relationship independent.
- Filing or drafting a report alone does not start implementation. When asked to work on a Jira ticket, apply [Ticket Lifecycle](../feature/workflow.md#ticket-lifecycle) for assignment, active work, review, and post-merge transitions. Resolve the intended person's Jira account separately from GitHub and use currently allowed transition IDs; a board column is not necessarily one issue status.

## Human-Sized Feature Descriptions

An ordinary feature proposal is not an implementation specification. Keep a short problem, proposed change, a few essential acceptance criteria, and useful links within the project's required report shape. Remove repeated caveats, exhaustive field inventories, and speculative implementation plans while retaining agreed scope, material risks, necessary diagnostics, and explicitly requested detail. There is no rigid word limit.

Before: “Add tag search with a tokenizer, indexing pipeline, API fields, UI events, rollout stages, several repeated no-migration caveats, and an exhaustive list of possible future syntax.”

After, using the existing report headings:

```markdown
# Context

Finding tagged workflows requires opening individual records.

# User Report

Tags should help people find workflows across the workflow list.

# Proposed Solution

Add workflow-wide tag search.

Acceptance:

- Search finds workflows by their tags across the workflow list.
- Changed tags are searchable.
- Existing tags are not migrated.
```

The example assumes that scope was agreed; do not invent it for another request. Link real supporting issues when useful instead of repeating their implementation detail.

## Authorized Comment Voice

For an authorized comment spoken on the user's behalf through their account, express views they actually supplied in first person or omit unnecessary attribution. Replace “Marlen considers richer tags useful” with “I think richer tags could be useful” only when the user expressed that view. Keep comments brief and natural; detailed scope belongs in the description. Distinguish this from a third-party report, where legitimate reporter attribution or a requested formal report remains appropriate. This governs wording after publication is authorized: it does not invent opinions, impersonate another account, or authorize posting.

## Support-Report Provenance

For a support-derived report, pair a verified link to the original support thread with the reporting user's verified reference when disclosure to the issue's audience is appropriate. Use comparable project tickets to choose the attribution format and placement, normally alongside the evidence in `User Report`. Attribute the person who reported the problem, not the agent or triager. Hiver is one possible source, not a required support system.

Verify the original thread URL rather than constructing one from an opaque message ID. If the thread or identity cannot be verified, state that specific limitation instead of inventing a link or attribution; add the verified references when access and publication authorization permit. Respect support-system access and audience/privacy boundaries, including withholding inappropriate identity disclosure. Reports without a support-conversation origin need no fabricated thread reference.

Fictional format example, assuming both references are verified and appropriate for the audience; use actual authorized sources, not these example URLs:

```markdown
Source: [Original support thread](https://support.example.test/threads/123)
Reported by: [Customer 42](https://app.example.test/users/42)
```

When only an opaque email ID is available and the identity is unknown, report the evidence gap instead:

```text
Original support thread: not verified; only an email message ID is available.
Reporting user: not verified from the available evidence.
```

### Hiver Web Links

When authorized to file or update a Jira issue, add a separate remote web link for the Hiver report. Keep the verified source and attribution in the description where appropriate: a hyperlink in the description or a comment does not create a remote web link. If a later Hiver report is about the same problem or request, add its link to the existing issue rather than filing a duplicate issue.

1. Verify the original conversation permalink in Hiver and the actual reporting user's name and email, not the support agent's or triager's. Before sharing any of them, check what the Jira issue's audience is allowed to see. If any detail cannot be verified or disclosed, omit the named web link and state the limitation without revealing private information. Keep only verified, shareable details in the description.
2. Check the issue's existing remote links. Match by the original conversation permalink, not by title or reporter. Keep one link per conversation and separate links for distinct conversations, even from the same person.
3. Title the remote web link `User Report - Name <email>` and point it to the verified original conversation permalink. If the conversation is already linked under a different title, correct that link only when authorized and appropriate for the audience; do not add another. Fictional example: `User Report - Example Reporter <reporter@example.com>` pointing to `https://support.example.test/conversations/123`.
4. Read back the remote link on the intended issue and confirm both the saved title and destination before claiming success. Use only an authorized Jira interface that supports the needed operations. Jira Cloud documents [remote issue link creation and retrieval](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-remote-links/); do not assume the installed connector exposes them. If you cannot save or verify the link, report what remains incomplete.

## Process

1. Read the project-local Jira workflow, comparable tickets, and target field requirements.
2. Separate reusable report content from project-local metadata and routing.
3. Draft `# Context` with the concise problem and impact. For a Bug, add `## To Reproduce` and `## Expected Behavior` when evidence supports them.
4. Add `# User Report` with a concise explanation understandable without conversation history. Explain the current problem and impact separately from the proposed solution, then include useful material source language with `>`.
5. Add `# Proposed Solution` for one response, or `# Proposed Solutions` with H3 headings for explicit alternatives.
6. Embed supplied visual evidence when supported. Add source links only for real external URLs.
7. Before filing, verify headings, project-local metadata, links, evidence, and issue relationships against comparable tickets.
8. When authorized to file or update a Hiver-derived report, add or confirm its remote web link under [Hiver Web Links](#hiver-web-links).

## Review a Saved Description

When asked to verify a saved Jira description, use the authorized Jira connector to fetch that exact issue by site and key. Use the MCP Task workflow if access needs temporary activation. Recheck a new saved version after an edit; a draft, screenshot, or earlier read is not proof of the current body. Do not edit, transition, or post to the issue during review.

- **Structure:** Check the actual heading levels and section roles against this workflow and applicable project overrides. A title or heading check cannot certify the description.
- **Substance:** Check that the problem and impact stand on their own, that relevant actual and expected behavior are supported, that claims and quotations match available evidence, and that the proposed response is separate. Correct headings around “as discussed, do the same thing” do not make a self-contained User Report.
- **Result:** Identify the issue and report `PASS`, `FAIL`, or `BLOCKED` for the saved description. On `FAIL`, name the section and concrete mismatch. If the saved body or evidence needed for a judgment cannot be read, return `BLOCKED` with the missing prerequisite and distinguish any independently established findings. Keep private descriptions and evidence out of published reports. This is an on-demand review, not an automatic source-code Verifier result.

## Output Contract

```markdown
# Context

<problem and impact>

## To Reproduce

<supported steps, when applicable>

## Expected Behavior

<supported expected behavior, when applicable>

# User Report

<self-contained explanation of the current problem and impact; explain conversational referents>

> <material verbatim source quote, when useful; not an assistant-written paraphrase>

# Proposed Solution

<concrete response>
```
