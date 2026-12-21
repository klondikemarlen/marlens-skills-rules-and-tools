# Rehearse a Git History Scrub With Dummy Data

This [workflow](../docs/workflows/git-history-scrub-workflow.md) example uses only disposable local repositories. Run the Bash block with Git and `git-filter-repo` 2.47 or later on `PATH`. It contacts no network service and deletes its own fixture on exit. The simulated host refuses client updates to `refs/pull/`; it does not reproduce GitHub's caches, object retention, or Support behavior.

```bash
(
  set -euo pipefail
  unset GIT_DIR GIT_COMMON_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_OBJECT_DIRECTORY
  unset GIT_ALTERNATE_OBJECT_DIRECTORIES GIT_NAMESPACE GIT_CONFIG_COUNT
  export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
  umask 077
  fixture=$(mktemp -d)
  trap 'rm -rf -- "$fixture"' EXIT
  cd "$fixture"

  git init -q --initial-branch=main source
  git -C source config user.name 'Fixture Author'
  git -C source config user.email 'fixture@example.invalid'
  printf 'keep this file\n' >source/README.md
  git -C source add README.md
  git -C source commit -qm baseline
  git -C source branch unrelated
  unrelated=$(git -C source rev-parse refs/heads/unrelated)

  printf 'SYNTHETIC-ONLY-NOT-A-CREDENTIAL\n' >dummy.txt
  cp dummy.txt source/old.env
  git -C source add old.env
  git -C source commit -qm introduce
  git -C source mv old.env renamed.env
  { printf 'keep this setting\n'; cat dummy.txt; } >source/settings.txt
  git -C source add settings.txt
  git -C source commit -qm 'rename and copy'
  git -C source tag -am 'preserve release' v1
  printf 'later work\n' >source/later.txt
  git -C source add later.txt
  git -C source commit -qm 'inherit the copied value'
  old_main=$(git -C source rev-parse refs/heads/main)
  old_tag=$(git -C source rev-parse refs/tags/v1)

  git clone -q --mirror --no-local source host.git
  git -C host.git update-ref refs/pull/7/head "$old_main"
  git -C host.git config receive.hideRefs refs/pull/
  git clone -q --mirror --no-local host.git rewrite.git
  git clone -q --mirror --no-local host.git racing-host.git
  git -C rewrite.git grep -q -F -f "$fixture/dummy.txt" "$old_main" -- settings.txt
  git -C rewrite.git log --format=%H --all -- old.env >old-path-commits
  test -s old-path-commits

  sed 's/^/literal:/; s/$/==>[redacted]/' dummy.txt >replacements.txt
  git -C rewrite.git filter-repo --sensitive-data-removal --no-fetch \
    --invert-paths --path old.env --path renamed.env \
    --replace-text "$fixture/replacements.txt" >rewrite.log 2>&1 || {
      cat rewrite.log >&2
      exit 1
    }
  grep -q 'First Changed Commit(s)' rewrite.log
  test "$(grep -c '^refs/pull/[0-9]*/head$' rewrite.git/filter-repo/changed-refs)" = 1
  new_main=$(git -C rewrite.git rev-parse refs/heads/main)
  new_tag=$(git -C rewrite.git rev-parse refs/tags/v1)
  test "$new_main" != "$old_main"
  test "$new_tag" != "$old_tag"
  test "$(git -C rewrite.git rev-parse refs/heads/unrelated)" = "$unrelated"
  git -C rewrite.git fsck --full

  assert_scrubbed() {
    local repository=$1 commit status removed_path_history
    shift
    removed_path_history=$(git -C "$repository" log --format=%H "$@" -- old.env renamed.env)
    test -z "$removed_path_history"
    git -C "$repository" rev-list "$@" >commits.txt
    while IFS= read -r commit; do
      status=0
      git -C "$repository" grep -q -F -f "$fixture/dummy.txt" "$commit" -- || status=$?
      test "$status" = 1 || return 1
    done <commits.txt
    test "$(git -C "$repository" show "$new_main:settings.txt")" = $'keep this setting\n[redacted]'
    test "$(git -C "$repository" show "$new_main:later.txt")" = 'later work'
  }
  assert_scrubbed rewrite.git --all

  git -C rewrite.git -c user.name='Fixture Author' -c user.email='fixture@example.invalid' \
    tag -am 'unapproved local tag' local-only "$new_main"
  git -C rewrite.git config push.followTags true

  publish_fixture_refs() {
    git -C rewrite.git push --atomic --no-follow-tags --recurse-submodules=no \
      --force-with-lease="refs/heads/main:$old_main" \
      --force-with-lease="refs/tags/v1:$old_tag" \
      "$1" refs/heads/main:refs/heads/main refs/tags/v1:refs/tags/v1
  }
  publish_fixture_refs "$fixture/host.git"
  if git -C host.git show-ref --verify --quiet refs/tags/local-only; then
    printf 'ERROR: unapproved tag was published\n' >&2
    exit 1
  fi
  git clone -q --no-local host.git fresh
  test "$(git -C fresh rev-parse refs/remotes/origin/main)" = "$new_main"
  test "$(git -C fresh rev-parse refs/tags/v1)" = "$new_tag"
  test "$(git -C fresh rev-parse refs/remotes/origin/unrelated)" = "$unrelated"
  assert_scrubbed fresh refs/remotes/origin/main refs/remotes/origin/unrelated refs/tags/v1
  test "$(git -C host.git rev-parse refs/pull/7/head)" = "$old_main"
  git -C host.git grep -q -F -f "$fixture/dummy.txt" refs/pull/7/head -- settings.txt

  # Move main after the starting inventory to exercise the lease's last-moment check.
  git -C source commit -qm 'concurrent collaborator' --allow-empty
  concurrent_main=$(git -C source rev-parse refs/heads/main)
  git -C source push -q "$fixture/racing-host.git" refs/heads/main:refs/heads/main
  if publish_fixture_refs "$fixture/racing-host.git" >stale.log 2>&1; then
    printf 'ERROR: stale publication succeeded\n' >&2
    exit 1
  fi
  grep -q 'stale info' stale.log
  test "$(git -C racing-host.git rev-parse refs/heads/main)" = "$concurrent_main"
  test "$(git -C racing-host.git rev-parse refs/tags/v1)" = "$old_tag"
  printf 'PASS: scrubbed writable history, excluded the unapproved tag, preserved unrelated work and the host PR ref, and rejected stale publication atomically.\n'
)
```

In the [private request template](../docs/templates/github-sensitive-data-removal-support-template.md), the rehearsal corresponds to `example-owner/example-repo`, **one** affected PR, the tool's reported first changed commit(s), and `not reported` for LFS. Describe the category without the dummy value (for example, personal data that cannot be revoked); say that writable refs were verified and a host-managed PR ref remains. Do not submit the exercise to Support. Host cleanup is **not requested**, not confirmed.
