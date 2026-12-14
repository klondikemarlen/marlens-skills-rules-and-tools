import { renameSync, writeFileSync } from "node:fs"

export function extension(omp) {
  const snapshotPath = process.env.MSSRT_MCP_USAGE_SNAPSHOT
  if (!snapshotPath || process.env.MSSRT_MCP_USAGE_OWNER_PID !== String(process.ppid)) return

  const models = new Map()
  let allTurnsAccounted = true

  omp.on("message_end", ({ message }, context) => {
    if (context?.agent?.kind !== "main" || message.role !== "assistant") return

    if (!accountAssistantTurn(models, message)) allTurnsAccounted = false

    writeSnapshot(snapshotPath, models, false)
  })

  // Only a final write may attest completeness; a killed process or failed final write leaves a checkpoint.
  omp.on("session_shutdown", (_event, context) => {
    if (context?.agent?.kind !== "main" || models.size === 0) return

    writeSnapshot(snapshotPath, models, allTurnsAccounted)
  })
}

export function isUsageIdentifier(value) {
  return typeof value === "string" && USAGE_IDENTIFIER.test(value)
}

const USAGE_IDENTIFIER = /^[a-z\d][a-z\d._+@-]*(?:\/[a-z\d][a-z\d._+@-]*)*(?::[a-z\d][a-z\d._+@-]*)?$/i
const COUNTERS = ["input", "output", "cacheRead", "cacheWrite"]
const ACCOUNTABLE_STOPS = new Set(["stop", "toolUse", "length"])

function accountAssistantTurn(models, message) {
  const { provider, model, stopReason, usage } = message
  if (!isUsageIdentifier(provider) || !isUsageIdentifier(model)) return false

  // Native providers can emit an all-zero Usage even when the provider sent no stats.
  if (!COUNTERS.some((counter) => Number.isSafeInteger(usage?.[counter]) && usage[counter] > 0)) {
    return false
  }

  const key = `${provider}\0${model}`
  let totals = models.get(key)
  if (!totals) {
    totals = {
      provider,
      model,
      input: null,
      output: null,
      cacheRead: null,
      cacheWrite: null,
    }
    models.set(key, totals)
  }

  const hasAccountableStop = ACCOUNTABLE_STOPS.has(stopReason)
  let turnAccounted = hasAccountableStop

  for (const counter of COUNTERS) {
    const tokens = usage[counter]
    if (!Number.isSafeInteger(tokens) || tokens < 0 || (!hasAccountableStop && tokens === 0)) {
      turnAccounted = false
      continue
    }

    const subtotal = (totals[counter] ?? 0) + tokens
    if (!Number.isSafeInteger(subtotal)) {
      // NaN keeps an overflowed subtotal unknown on subsequent turns and serializes as null.
      totals[counter] = Number.NaN
      turnAccounted = false
      continue
    }

    totals[counter] = subtotal
  }

  return turnAccounted
}

function writeSnapshot(snapshotPath, models, complete) {
  const stagingPath = `${snapshotPath}.pending`

  try {
    const snapshot = JSON.stringify({
      complete,
      models: [...models.values()],
    })
    writeFileSync(stagingPath, snapshot, {
      mode: 0o600,
    })
    renameSync(stagingPath, snapshotPath)
  } catch {
    // Accounting is best effort. The helper owns cleanup of the private scratch directory.
  }
}

export default extension
