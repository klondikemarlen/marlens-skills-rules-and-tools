import { createHash } from "node:crypto"
import { realpathSync, statSync } from "node:fs"
import { isAbsolute, resolve } from "node:path"

import { Database } from "bun:sqlite"
import { Mnemopi } from "@oh-my-pi/pi-mnemopi"

const memoryStores = ["working", "episodic"]
const ignoredFingerprintFields = new Set([
  "rowid",
  "recall_count",
  "last_recalled",
  "valid_until",
  "superseded_by",
])

export function existingBankDatabase(database) {
  if (!isAbsolute(database) || realpathSync(database) !== resolve(database)) {
    throw new Error("OMP's retain database must be an absolute, unaliased existing path.")
  }
  const file = statSync(database, { bigint: true })
  if (!file.isFile() || file.nlink !== 1n) {
    throw new Error("OMP's retain database must be a single regular file.")
  }
  return `${file.dev}:${file.ino}`
}

export function previewIndexedSources(target, owner, indexedPaths) {
  const db = openBank(target, { readonly: true })
  try {
    const rows = db
      .query(
        `SELECT DISTINCT json_extract(metadata_json, '$.path') AS path
        FROM working_memory
        WHERE source = ? AND session_id = ? AND valid_until IS NULL AND superseded_by IS NULL
          AND CASE WHEN json_valid(metadata_json) THEN json_extract(metadata_json, '$.owner') END = ?
        ORDER BY path`
      )
      .all(owner, owner, owner)
    const previous = new Set(
      rows.map(({ path }) => path).filter((path) => typeof path === "string")
    )
    const desired = new Set(indexedPaths)
    return {
      added: indexedPaths.filter((path) => !previous.has(path)),
      retired: [...previous].filter((path) => !desired.has(path)),
    }
  } finally {
    db.close()
  }
}

export function inventoryAuthoredMemory(target) {
  const db = openBank(target, { readonly: true })
  try {
    return db.transaction(() => {
      const records = []

      for (const store of memoryStores) {
        const rows = db
          .query(
            `SELECT * FROM ${store}_memory
            WHERE session_id = ? AND scope = 'bank' AND memory_type = 'fact'
              AND veracity IN ('tool', 'stated') AND valid_until IS NULL AND superseded_by IS NULL
            ORDER BY id`
          )
          .all(target.bank)

        for (const row of rows) {
          if (!isAuthored(row, target.bank)) continue

          records.push({
            id: row.id,
            store,
            source: row.source,
            timestamp: row.timestamp,
            version: fingerprint(store, row),
          })
        }
      }
      return records
    })()
  } finally {
    db.close()
  }
}

export function retireAuthoredMemory(target, { id, store, version }, replacementId) {
  const db = openBank(target, { create: false })
  try {
    const memory = new Mnemopi({
      db,
      dbPath: target.database,
      bank: target.bank,
      sessionId: target.bank,
      noEmbeddings: true,
      llm: false,
      proactiveLinking: false,
      reconcile: false,
    })
    try {
      // Take the SQLite writer before comparing; a file lock would not
      // exclude a concurrent write through OMP's native memory_edit tool.
      return db
        .transaction(() => {
          const matches = []

          for (const candidateStore of memoryStores) {
            const row = db.query(`SELECT * FROM ${candidateStore}_memory WHERE id = ?`).get(id)
            if (row) matches.push({ store: candidateStore, row })
          }
          const match = matches[0]
          if (
            matches.length !== 1 ||
            match.store !== store ||
            !isAuthored(match.row, target.bank) ||
            fingerprint(store, match.row) !== version
          ) {
            throw new Error(
              "The exact authored source changed, moved, or is ambiguous. Retained; scan and review again."
            )
          }
          const { valid_until: retiredAt, superseded_by: replacement } = match.row
          if (retiredAt && replacement === replacementId) return "already-retired"
          if (retiredAt || replacement) {
            throw new Error(
              "The authored source is no longer active and has a different disposition."
            )
          }
          if (!memory.beam.invalidate(id, replacementId)) {
            throw new Error("Native Mnemopi did not retire the source. No retirement was recorded.")
          }
          return "retired"
        })
        .immediate()
    } finally {
      memory.close()
    }
  } finally {
    db.close()
  }
}

function isAuthored(row, bank) {
  if (row.session_id !== bank || row.scope !== "bank" || row.memory_type !== "fact") return false

  let metadata
  try {
    metadata = JSON.parse(row.metadata_json ?? "null")
  } catch {
    return false
  }
  if (row.veracity === "tool") {
    return (
      ["retain", "learn"].includes(metadata?.tool) && row.source === `coding-agent-${metadata.tool}`
    )
  }
  return row.veracity === "stated" && metadata?.operation === "memory.save"
}

function fingerprint(store, row) {
  const authoredFields = Object.entries(row)
    .filter(([key]) => !ignoredFingerprintFields.has(key))
    .sort(([first], [second]) => first.localeCompare(second))
  return createHash("sha256")
    .update(JSON.stringify([store, authoredFields]))
    .digest("hex")
}

function openBank(target, options) {
  const checkIdentity = () => {
    if (existingBankDatabase(target.database) !== target.fileIdentity) {
      throw new Error("The selected bank database changed. Nothing was changed; scan again.")
    }
  }
  checkIdentity()
  const db = new Database(target.database, options)
  try {
    checkIdentity()
    return db
  } catch (error) {
    db.close()
    throw error
  }
}
