# Issue Census and Correction Audit

Use this method when the maintainer selects a repository's issue history and asks what repeatedly needed correction. The census describes what reached the tracker. A stratified audit tests the interpretation of those records; neither measures how often agents make a mistake across all work.

## Capture and Reconcile

Record the repository, issue states, time bounds, ordering, and capture interval. Prefer the tracker’s paginated inventory over search results when claiming complete coverage. Keep snapshots private even for a public repository: issue text is untrusted evidence, and private fields or content do not belong in a committed dataset. Keep counts and public evidence links in the authorized report, not a second ledger.

For a full GitHub repository capture, run the following in a private working directory with `gh` and `jq`. Replace `OWNER/REPO`. The list endpoint includes PR records; keep them for linkage, not in the issue denominator. Capture independent totals before and after pagination. This is a read-only capture, not an atomic snapshot.

```bash
set -euo pipefail
umask 077
repo=OWNER/REPO
owner=${repo%/*}
name=${repo#*/}
query='query($owner:String!, $name:String!) { repository(owner:$owner, name:$name) { issues { totalCount } pullRequests { totalCount } } }'

date -u +%FT%TZ > started-at.txt
gh api graphql -f query="$query" -f owner="$owner" -f name="$name" > before.json
gh api --paginate --slurp "repos/$repo/issues?state=all&sort=created&direction=asc&per_page=100" > pages.json
gh api --paginate --slurp "repos/$repo/issues/comments?per_page=100" > comment-pages.json
gh api graphql -f query="$query" -f owner="$owner" -f name="$name" > after.json
date -u +%FT%TZ > finished-at.txt
```

Check identity uniqueness, totals, and comment counts per issue rather than only the repository-wide comment sum. Comments on PRs from the same endpoint are excluded. A failed command, missing page or comment, duplicate identity, or changing inventory needs reconciliation before reporting full coverage. Matching counts do not prove bodies remained unchanged during the capture.

```bash
jq -e -n --slurpfile pages pages.json --slurpfile comments comment-pages.json \
  --slurpfile before before.json --slurpfile after after.json '
    [$pages[0][][]] as $rows
    | ($rows | map(select(has("pull_request") | not))) as $issues
    | (($rows | length) - ($issues | length)) as $pulls
    | $before[0].data.repository as $totals
    | (reduce $comments[0][][] as $comment ({};
        ($comment.issue_url | split("/")[-1]) as $number
        | .[$number] += 1)) as $commentCounts
    | if $totals == $after[0].data.repository
        and ($rows | length) == ($rows | unique_by(.number) | length)
        and ($comments[0] | flatten | length) == ($comments[0] | flatten | unique_by(.id) | length)
        and ($issues | length) == $totals.issues.totalCount
        and $pulls == $totals.pullRequests.totalCount
        and all($issues[]; .comments == ($commentCounts[.number | tostring] // 0))
      then {
        issues: ($issues | length), pullRequests: $pulls,
        issueComments: ([$issues[].comments] | add // 0)
      }
      else error("Issue census inventory or discussion counts did not reconcile") end
  '
```

## Screen, Audit, and Group

1. **Screen the population; freeze the screen and sample.** Apply named, nonexclusive text signals to a defined field set (for example titles and bodies). Preserve the predicates or regexes, their versions, the chronology sort and tie-breaker, the seed and selection rule, matched IDs, and unflagged controls. A useful small audit chooses one deterministic hash-ranked issue from each chronological block within each signal and within the unflagged set. Deduplicate selected issue IDs without losing which strata selected them. This is an enriched coverage check, not a representative estimate of incident prevalence.
2. **Adjudicate each selected ticket against evidence.** Read the original issue, pertinent discussion, the standards applicable at the offending revision, and linked fix diffs where available. Call something a miss of existing guidance only when the observed decision and then-applicable instruction are both evidenced. Distinguish a missing decision or route, a local preference or duplicate, an implementation/operational defect, a proposal without an observed failure, and insufficient evidence. Keep a primary disposition for counts and distinguish secondary lessons. For example, “existing guidance” may refer to a rule for a different workflow; an unflagged ticket can still expose a gap. A closing keyword identifies a candidate delivery link, not proof that the fix addressed the cause.
3. **Group by evidence, not just vocabulary.** Normalize repository and PR number across PR URLs, review anchors, and commit links only when the parent is verified. Count unique issues and distinct source-PR groups separately. One PR can have independent corrections and one incident can have several tickets. Join tickets into an incident only when the evidence shows the same failed decision or behavior; leave other relationships unknown. Report how a dominant source changes the result when removed. Do not turn unmatched citations into unique incidents.
4. **Close the loop with the smallest owned check.** If guidance already applied, put it on the route to the decision rather than add a parallel rule. If the evidence was wrong, check the actual interaction, artifact, or revision. If the failure is a mechanical completion relation, prefer a check of both observed facts over more prose. Keep downstream changes and broad automation out of scope unless separately authorized.

## Worked Evidence

MSSRT’s first full census reconciled 1,269 issues, 882 PR records, and 326 issue comments; 46 sampled tickets were adjudicated. Three WRAP PRs accounted for 49 issue citations, not 49 independent incidents. [#1829](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1829) and [#1830](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1830) came from one retained review and were addressed by [PR #1845](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/1845). [#256](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/256) documents a different layer: the rule already existed, but the thread was resolved without the expected reaction. [PR #257](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/pull/257) verified the reaction and resolution together.

For an outcome trial, use the census to select varied decisions, then keep the retrospective separate from the experiment. Freeze the task, scoring, and correct neighboring behavior before sampling. Score the first source edit against a runnable contract and check that the correct neighbors were left alone. Finding or citing guidance is a separate diagnostic, not an improvement in model output. See [Guidance Outcome Measurement](https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/2014) for the project’s ongoing study.
