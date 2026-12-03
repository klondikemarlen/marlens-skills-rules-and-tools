import { createHash, randomUUID } from "node:crypto"
import { readFile, rename, unlink, writeFile } from "node:fs/promises"
import { join } from "node:path"

import { Mnemopi } from "@oh-my-pi/pi-mnemopi"

import { reviewedReplacement } from "./replacement-policy.js"

const ROW_BOOKKEEPING = new Set(["recall_count", "last_recalled", "valid_until", "superseded_by"])

export async function reconcileAuthoredGlobalMemory({ captured, completion, stateDirectory, recheck }) {
  const path = reconciliationReceiptPath(stateDirectory, completion)
  const prior = await readReconciliationReceipt(path)
  if (prior?.status === "complete") return

  const { target } = completion
  const memory = new Mnemopi({
    dbPath: target.database,
    bank: target.bank,
    sessionId: target.bank,
    noEmbeddings: true,
    llm: false,
    reconcile: false,
    proactiveLinking: false,
  })
  try {
    const { working_memory: rows } = memory.beam.exportToDict()
    const proof = reviewedReplacement(captured)
    const decisions = planReconciliation(rows, target.bank, proof, prior)
    const pending = decisions.filter(({ status }) => status === "pending")
    const report = {
      schema: 1,
      status: "pending",
      revision: completion.revision,
      syncReceipt: completion.id,
      target,
      passages: proof?.passages.map(({ record, source }) => ({
        id: record.id,
        path: source.path,
        line: source.line,
        heading: source.heading,
        digest: source.digest,
      })) ?? [],
      decisions,
    }
    if (pending.length) {
      await assertSearchableReplacement(memory, rows, proof.passages)
      // Write the intent first. After an interruption, the native historical row
      // distinguishes a committed retirement from a still-active or changed record.
      await saveReceipt(path, report)
      await recheck()
      applyReconciliation(memory, pending, proof.passages)
    }

    report.status = "complete"
    report.completedAt = new Date().toISOString()
    await saveReceipt(path, report)
  } finally {
    memory.close()
  }
}

export function reconciliationReceiptPath(stateDirectory, { revision, target }) {
  return join(stateDirectory, `reconcile-${digest([revision, target.database, target.bank])}.json`)
}

export async function readReconciliationReceipt(path) {
  try {
    const receipt = JSON.parse(await readFile(path, "utf8"))
    if (receipt?.schema !== 1 || !["complete", "pending"].includes(receipt.status) || !Array.isArray(receipt.decisions)) {
      throw new Error("Unexpected reconciliation receipt format.")
    }

    return receipt
  } catch (error) {
    if (error.code === "ENOENT") return undefined
    throw error
  }
}

function planReconciliation(rows, bank, proof, prior) {
  const decisions = prior?.decisions.filter(({ status }) => status === "retired") ?? []
  const pendingById = new Map(prior?.decisions.filter(({ status }) => status === "pending").map((decision) => [decision.id, decision]))

  for (const row of rows) {
    const interrupted = pendingById.get(row.id)
    pendingById.delete(row.id)
    if (interrupted) {
      if (row.superseded_by === interrupted.replacementId && row.valid_until && fingerprint(row) === interrupted.fingerprint) {
        decisions.push({ ...interrupted, status: "retired", reason: "covered", retiredAt: row.valid_until })
        continue
      }
      if (!active(row) || fingerprint(row) !== interrupted.fingerprint) {
        decisions.push({ id: row.id, status: "retained", reason: "record-changed" })
        continue
      }
    }

    const authored = authoredMetadata(row, bank)
    if (authored === null || !active(row)) continue

    if (!proof) {
      decisions.push({ id: row.id, status: "retained", reason: "no-complete-reviewed-replacement" })
    } else if (!proof.covers(row.content, authored.context)) {
      decisions.push({ id: row.id, status: "retained", reason: "complete-content-and-context-not-covered" })
    } else {
      decisions.push({ id: row.id, status: "pending", replacementId: proof.passages[0].record.id, fingerprint: fingerprint(row) })
    }
  }

  for (const id of pendingById.keys()) {
    decisions.push({ id, status: "retained", reason: "record-no-longer-present" })
  }

  return decisions
}

function authoredMetadata(row, bank) {
  const tool = row.source === "coding-agent-learn" ? "learn" : row.source === "coding-agent-retain" ? "retain" : null
  if (!tool || row.session_id !== bank || row.scope !== "bank" || row.veracity !== "tool" || row.memory_type !== "fact") {
    return null
  }

  let metadata
  try {
    metadata = JSON.parse(row.metadata_json)
  } catch {
    return null
  }
  if (metadata?.tool !== tool || typeof metadata.session_id !== "string" || typeof metadata.cwd !== "string") return null
  if (metadata.context !== null && typeof metadata.context !== "string") return null

  return metadata
}

function active(row) {
  return row.valid_until === null && row.superseded_by === null
}

function digest(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex")
}

function fingerprint(row) {
  const hash = createHash("sha256")
  for (const [key, value] of Object.entries(row)) {
    if (!ROW_BOOKKEEPING.has(key)) hash.update(JSON.stringify([key, value]))
  }

  return hash.digest("hex")
}

function assertSyncedPassages(rowsById, passages) {
  for (const { record } of passages) {
    const current = rowsById.get(record.id)
    if (
      !current || !active(current) || current.scope !== "global" || current.content !== record.content ||
      current.source !== record.source || current.session_id !== record.session_id || current.metadata_json !== record.metadata_json
    ) {
      throw new Error("The exact installed replacement passages are not active in the synced bank.")
    }
  }
}

async function assertSearchableReplacement(memory, rows, passages) {
  assertSyncedPassages(new Map(rows.map((row) => [row.id, row])), passages)

  for (const { record, source } of passages) {
    const results = await memory.recall(source.heading, 50, { source: record.source, queryEmbedding: null })
    if (!results.some(({ id }) => id === record.id)) {
      throw new Error("An exact installed replacement passage is not available to native recall.")
    }
  }
}

function applyReconciliation(memory, pending, passages) {
  memory.db.transaction(() => {
    const { working_memory: current } = memory.beam.exportToDict()
    const rowsById = new Map(current.map((row) => [row.id, row]))
    assertSyncedPassages(rowsById, passages)

    for (const decision of pending) {
      const row = rowsById.get(decision.id)
      if (!row || !active(row) || fingerprint(row) !== decision.fingerprint) {
        decision.status = "retained"
        decision.reason = "record-changed"
        continue
      }

      if (!memory.beam.invalidate(decision.id, decision.replacementId)) {
        throw new Error("Mnemopi did not confirm native soft invalidation.")
      }

      decision.status = "retired"
      decision.reason = "covered"
      decision.retiredAt = memory.beam.get(decision.id).valid_until
    }
  }).immediate()
}

async function saveReceipt(path, report) {
  const temporary = `${path}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, `${JSON.stringify(report, null, 2)}\n`, { mode: 0o600, flag: "wx" })
    await rename(temporary, path)
  } finally {
    await unlink(temporary).catch((error) => {
      if (error.code !== "ENOENT") throw error
    })
  }
}
