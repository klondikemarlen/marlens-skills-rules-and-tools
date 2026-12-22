# Purge Workflow

Use this guidance to contain an exposure and account for separately retained copies. It does not execute a purge or grant authority to mutate or disclose anything.

## Contain and Inventory

Tell the incident owner what kind of data was exposed and where, without relaying its value. Have the authorized credential owner revoke or rotate exposed credentials first; do not test them against live services. Check retention and legal-hold obligations before deleting anything. Keep originals, tool inputs, and raw evidence in an approved restricted location. Do not put sensitive values in command arguments, environment variables, transcripts, public reports, or Support requests.

Identify each location, owner, and exact authorized scope; start with the known occurrence and trace how it could have been copied. A single incident may require several routes. Do not assume the source was Git or that remediation at the source clears its copies.

## Choose Procedures by Location

- **Git or GitHub:** Use the target project's `docs/workflows/git-history-scrub-workflow.md`, then `agents/workflows/git-history-scrub-workflow.md`, or the [packaged Git History Purge Workflow](git-history-scrub-workflow.md). It covers the local rehearsal, separately authorized ref publication, and private GitHub Support cleanup.
- **Container builds and published images:** Use [Container Builds and Published Images](container-image-purge-workflow.md), even if the source never appeared in Git. Identify build inputs and caches separately from image layers, registry copies, and deployed copies.
- **Other locations:** For object storage, backups, CI artifacts, or other surfaces, use the location owner's approved process. If no process or authorized owner can be established, report the location as blocked. Do not substitute a Git rewrite or invent a deletion procedure.

## Verify Each Location Separately

For each location, record the owner, exact scope, evidence, and disposition: **verified** (say what was verified and what remains), **not applicable** (why it cannot be affected), or **blocked** (name the missing access, records, authorization, or supported procedure). Track cleanup status separately from verification. A clean scan of one location does not establish that another is clean. Keep the record private, and get separate authorization before deleting artifacts, rewriting or publishing refs, changing protections, or disclosing incident information.
