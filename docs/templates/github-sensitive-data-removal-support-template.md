# Private GitHub Sensitive Data Removal Request

Use the [GitHub Support portal](https://support.github.com/) after verifying rewritten writable refs. Review the filled template and each attachment with the incident owner before transmitting. Send only approved metadata: no secret values, commit contents, raw scan output, transcripts, or files from Git history. The specified orphaned LFS report, if applicable, is tool-generated metadata, not the LFS objects themselves.

```text
Subject: Sensitive Data Removal for OWNER/REPOSITORY

Repository: OWNER/REPOSITORY on GitHub.com
Affected pull requests: <count of unique affected PR heads>
First Changed Commit(s): <exact IDs reported by git-filter-repo>
Orphaned LFS objects: <not reported, or note that the reviewed tool-named
report is attached; do not attach the objects>

Data category and reason removal is needed: <general category and why
revocation/rotation cannot make the remaining data harmless; no values>
Containment and publication: <redacted mitigation taken and which writable
refs were rewritten and independently verified>
Remaining GitHub surfaces: <affected internal PR references, cached views,
or residual Git/LFS objects, as applicable; no commit contents>

Please advise which of these surfaces GitHub can clean up and confirm
which actions were completed, any limitations, and what remains ours to do.
```

Keep the case ID and any confirmation in the approved incident record. If the affected count or first changed commits cannot be established, do not guess; resolve the missing evidence or ask Support what metadata it can accept without disclosing sensitive content.
