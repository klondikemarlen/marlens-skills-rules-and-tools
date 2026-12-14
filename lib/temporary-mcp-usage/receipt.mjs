import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import path from "node:path"

const counterNames = ["input", "output", "cacheRead", "cacheWrite"]
const identifier = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,191}$/u

export function createUsageScratch() {
  try {
    return mkdtempSync(path.join(tmpdir(), "temporary-mcp-usage-"))
  } catch {
    return null
  }
}

function readUsage(scratch, outcome) {
  const receipt = { outcome, accounting: "unavailable", models: [] }
  if (!scratch) return receipt

  try {
    const snapshot = JSON.parse(readFileSync(path.join(scratch, "usage.json"), "utf8"))
    let complete = snapshot.complete === true && outcome === "completed"
    for (const entry of snapshot.models) {
      if (typeof entry.provider !== "string" || !identifier.test(entry.provider) ||
          typeof entry.model !== "string" || !identifier.test(entry.model)) {
        complete = false
        continue
      }

      const model = { provider: entry.provider, model: entry.model }
      for (const key of counterNames) {
        const count = entry[key]
        model[key] = Number.isSafeInteger(count) && count >= 0 ? count : null
        if (model[key] === null) complete = false
      }
      receipt.models.push(model)
    }
    if (receipt.models.some(model => counterNames.some(key => model[key] !== null))) {
      receipt.accounting = complete ? "complete" : "partial"
    }
  } catch {
    // A child may exit without publishing a readable snapshot.
  }
  return receipt
}

function saveLatest(line) {
  const root = process.env.XDG_STATE_HOME || path.join(homedir(), ".local", "state")
  const directory = path.join(root, "marlens-skills-rules-and-tools", "temporary-mcp-task")
  mkdirSync(directory, { recursive: true, mode: 0o700 })
  const staging = mkdtempSync(path.join(directory, ".pending-"))
  try {
    const temporary = path.join(staging, "receipt.json")
    writeFileSync(temporary, line, { mode: 0o600 })
    renameSync(temporary, path.join(directory, "latest.json"))
  } finally {
    rmSync(staging, { recursive: true, force: true })
  }
}

export function finishUsage(scratch, outcome) {
  const line = JSON.stringify(readUsage(scratch, outcome))
  try {
    saveLatest(`${line}\n`)
  } catch {
    console.error("temporary-mcp-task: could not save the usage receipt")
  }
  console.error(`temporary-mcp-task usage: ${line}`)
  if (scratch) {
    try {
      rmSync(scratch, { recursive: true, force: true })
    } catch {
      console.error("temporary-mcp-task: could not remove temporary accounting data")
    }
  }
}
