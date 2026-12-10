import { spawnSync } from "node:child_process"
import process from "node:process"
import { readGit } from "./worktree-retirement-removal.mjs"

export function createGitHubRetirementTransport(primary) {
  const fetchUrl = readGit(primary, ["remote", "get-url", "--all", "origin"]).trimEnd()
  const pushUrl = readGit(primary, ["remote", "get-url", "--push", "--all", "origin"]).trimEnd()
  const repository = githubRepository(fetchUrl)
  if (!repository || githubRepository(pushUrl) !== repository) {
    throw new Error("Automatic GitHub retirement requires one matching GitHub.com origin fetch and push target.")
  }

  function gh(args) {
    return spawnSync("gh", args, {
      cwd: primary,
      env: { ...process.env, GH_PROMPT_DISABLED: "1" },
      encoding: "utf8",
      timeout: 30_000,
      maxBuffer: 4 * 1024 * 1024,
    })
  }

  function readJson(args, purpose) {
    const result = gh(args)
    if (result.status !== 0) throw new Error(`${purpose}: ${failure(result)}`)
    return JSON.parse(result.stdout)
  }

  return {
    repository,
    pull(pr) {
      return readJson(["api", "--hostname", "github.com", `repos/${repository}/pulls/${pr}`], "Cannot read the exact PR")
    },
    merge({ pr, method, head }) {
      const methodArgs = method === "queue" ? [] : [`--${method}`]
      const result = gh([
        "pr", "merge", String(pr), "--repo", `github.com/${repository}`, "--match-head-commit", head, ...methodArgs,
      ])
      return result.status === 0 ? null : `GitHub merge did not complete: ${failure(result)}`
    },
    recentMergedPulls(limit) {
      return readJson([
        "pr", "list", "--state", "merged", "--limit", String(limit), "--repo", `github.com/${repository}`,
        "--json", "number,baseRefName,headRefName,headRefOid,isCrossRepository",
      ], "Cannot read recent merged PRs")
    },
  }
}

function githubRepository(url) {
  const match = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+\/[\w.-]+)$/iu.exec(url)
  return match?.[1].replace(/\.git$/iu, "").toLowerCase()
}

function failure(result) {
  return result.stderr?.trim() || result.error?.code || `exit ${result.status ?? result.signal}`
}
