import { createHash, randomUUID } from "node:crypto"
import { readFile, rename, unlink, writeFile } from "node:fs/promises"
import { join } from "node:path"

import { Mnemopi } from "@oh-my-pi/pi-mnemopi"

import { replacementPolicies } from "./replacement-policy.js"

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
    const { decisions, passagesById } = planReconciliation(rows, target.bank, replacementPolicies(captured), prior)
    const searchable = await searchablePassageIds(memory, rows, passagesById)
    const pending = []
    const checkedPassages = new Set()
    for (const decision of decisions) {
      if (decision.status !== "pending") continue

      if (!decision.coveringPassageIds.every((id) => searchable.has(id))) {
        decision.status = "retained"
        decision.reason = "replacement-not-recallable"
        continue
      }

      pending.push(decision)
      for (const id of decision.coveringPassageIds) checkedPassages.add(passagesById.get(id))
    }

    const receiptPassages = new Map(prior?.passages?.map((passage) => [passage.id, passage]))
    for (const [id, { source }] of passagesById) {
      receiptPassages.set(id, {
        id,
        path: source.path,
        line: source.line,
        heading: source.heading,
        digest: source.digest,
      })
    }
    const report = {
      schema: 1,
      status: "pending",
      revision: completion.revision,
      syncReceipt: completion.id,
      target,
      passages: [...receiptPassages.values()],
      decisions,
    }
    if (pending.length) {
      // Write the intent first. After an interruption, the native historical row
      // distinguishes a committed retirement from a still-active or changed record.
      await saveReceipt(path, report)
      await recheck()
      applyReconciliation(memory, pending, checkedPassages)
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

function planReconciliation(rows, bank, policies, prior) {
  const decisions = prior?.decisions.filter(({ status }) => status === "retired") ?? []
  const passagesById = new Map()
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

    const passages = policies.find(row.content, authored.context)
    if (!passages) {
      decisions.push({
        id: row.id,
        status: "retained",
        reason: policies.hasPolicies ? "complete-content-and-context-not-covered" : "no-complete-reviewed-replacement",
      })
      continue
    }

    for (const passage of passages) passagesById.set(passage.record.id, passage)
    decisions.push({
      id: row.id,
      status: "pending",
      replacementId: passages[0].record.id,
      coveringPassageIds: passages.map(({ record }) => record.id),
      fingerprint: fingerprint(row),
    })
  }

  for (const id of pendingById.keys()) {
    decisions.push({ id, status: "retained", reason: "record-no-longer-present" })
  }

  return { decisions, passagesById }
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

function matchesSyncedPassage(current, desired) {
  return current && active(current) && current.scope === "global" &&
    current.content === desired.content && current.source === desired.source &&
    current.session_id === desired.session_id && current.metadata_json === desired.metadata_json
}

async function searchablePassageIds(memory, rows, passagesById) {
  const searchable = new Set()
  if (passagesById.size === 0) return searchable

  const rowsById = new Map(rows.map((row) => [row.id, row]))
  for (const [id, { record, source }] of passagesById) {
    if (!matchesSyncedPassage(rowsById.get(id), record)) continue

    const results = await memory.recall(source.heading, 50, { source: record.source, queryEmbedding: null })
    if (results.some((result) => result.id === id)) searchable.add(id)
  }

  return searchable
}

function applyReconciliation(memory, pending, passages) {
  memory.db.transaction(() => {
    const { working_memory: current } = memory.beam.exportToDict()
    const rowsById = new Map(current.map((row) => [row.id, row]))
    for (const { record } of passages) {
      if (!matchesSyncedPassage(rowsById.get(record.id), record)) {
        throw new Error("The synced replacement changed before native soft invalidation.")
      }
    }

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
