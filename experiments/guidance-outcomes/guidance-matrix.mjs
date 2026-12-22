import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"

import { comparisonPairs } from "./controlled-comparison.mjs"

const deliveryMethods = { none: "none", item: "isolated", collection: "retrieved" }
const outcomes = ["wins", "losses", "bothPassed", "bothFailed", "unavailable"]
const classes = new Set(["tiny", "small", "medium", "large", "unclassified"])
const hostingOptions = new Set(["local", "hosted", "unknown"])

export function guidanceMatrix(paths, { model, items, cell, mapping, hosting } = {}) {
  const runs = readUniqueRuns(paths)
  const cells = new Map()
  const selectedItems = items && JSON.stringify(items)
  const index = new DatabaseSync(":memory:")
  try {
    index.exec(`
      CREATE TABLE comparisons (
        run TEXT NOT NULL, block INTEGER NOT NULL, task TEXT NOT NULL,
        identity TEXT NOT NULL, outcome TEXT NOT NULL, attempts TEXT NOT NULL
      ) STRICT;
      CREATE INDEX comparison_order ON comparisons(identity, run, block);
    `)
    const insert = index.prepare("INSERT INTO comparisons VALUES (?, ?, ?, ?, ?, ?)")
    for (const [run, { plan, results }] of runs) {
      index.exec("BEGIN")
      for (const [blockIndex, block] of plan.blocks.entries()) {
        const route =
          plan.routes?.[block.role] ??
          (plan.model ? { model: plan.model, thinking: plan.thinking } : {})
        const modelIdentity = {
          model: route.model ?? null,
          snapshot: route.snapshot ?? null,
          thinking: route.thinking ?? null,
        }
        const classification = classify(mapping, modelIdentity, block)
        if (model && modelIdentity.model !== model) continue
        if (hosting && classification.hosting !== hosting) continue

        const attempts = results.get(blockIndex)
        const taskRevision = plan.taskRevision ?? plan.revision ?? null
        const scorerRevision = plan.scorerRevision ?? plan.revision ?? null
        const guidanceRevision = plan.guidanceRevision ?? plan.revision ?? null
        for (const [treatment, control] of comparisonPairs(block.design)) {
          const treatmentAttempt = describeAttempt(block, treatment, attempts?.get(treatment))
          const controlAttempt = describeAttempt(block, control, attempts?.get(control))
          if (selectedItems && selectedItems !== JSON.stringify(treatmentAttempt.items)) continue
          const identity = {
            ...modelIdentity,
            role: block.role ?? null,
            kind: block.kind ?? null,
            design: block.design ?? "retrieval",
            taskRevision,
            scorerRevision,
            guidanceRevision,
            treatment: contextIdentity(treatmentAttempt),
            control: contextIdentity(controlAttempt),
          }
          if (
            !modelIdentity.snapshot ||
            !modelIdentity.thinking ||
            !taskRevision ||
            !scorerRevision ||
            !guidanceRevision ||
            treatmentAttempt.items === null ||
            controlAttempt.items === null
          ) {
            identity.unverifiedAcrossRuns = run
          }

          insert.run(
            run,
            blockIndex,
            block.caseId,
            JSON.stringify(identity),
            pairOutcome(treatmentAttempt, controlAttempt),
            JSON.stringify([treatmentAttempt, controlAttempt])
          )
        }
      }
      index.exec("COMMIT")
    }

    for (const row of index
      .prepare("SELECT * FROM comparisons ORDER BY identity, run, block")
      .iterate()) {
      const id = digest(row.identity)
      if (cell && cell !== id) continue

      if (!cells.has(id)) {
        const identity = JSON.parse(row.identity)
        cells.set(id, {
          id,
          identity,
          tasks: new Set(),
          contributions: [],
          ...Object.fromEntries(outcomes.map((name) => [name, 0])),
        })
      }
      const entry = cells.get(id)
      entry.tasks.add(row.task)
      entry[row.outcome]++
      entry.contributions.push({
        run: row.run,
        block: row.block,
        task: row.task,
        outcome: row.outcome,
        attempts: JSON.parse(row.attempts),
      })
    }
  } finally {
    index.close()
  }

  const comparisons = [...cells.values()].map(summarizeCell)
  return {
    runs: runs.size,
    status: comparisons.length ? "scheduled" : "untested",
    cells: comparisons,
    ...(mapping && { capability: summarizeCapability(comparisons, mapping) }),
  }
}

function readUniqueRuns(paths) {
  const runs = new Map()
  for (const path of paths) {
    const [header, ...rows] = readFileSync(path, "utf8").trimEnd().split("\n")
    const plan = parseRecord(header, "plan")
    if (!Array.isArray(plan.blocks) || !plan.blocks.length || !plan.blocks.every(validBlock)) {
      throw new Error("A run must schedule valid comparison blocks")
    }

    const planDigest = digest(header)
    const rowDigests = rows.map(digest)
    const run = plan.runId ?? `legacy-${digest(JSON.stringify([planDigest, rowDigests]))}`
    if (typeof run !== "string" || !/^[a-zA-Z0-9-]{1,80}$/.test(run))
      throw new Error("Invalid run identity")

    const prior = runs.get(run)
    if (prior) {
      const sharedRows = Math.min(prior.rowDigests.length, rows.length)
      if (
        prior.planDigest !== planDigest ||
        rowDigests.slice(0, sharedRows).some((value, i) => value !== prior.rowDigests[i])
      ) {
        throw new Error("Conflicting records for the same run")
      }
      if (prior.rowDigests.length >= rows.length) continue
    }

    const results = new Map()
    for (const line of rows) {
      const attempt = parseRecord(line, "attempt")
      const block = plan.blocks[attempt.block]
      const hasError = typeof attempt.error === "string"
      if (
        !Number.isInteger(attempt.block) ||
        !block?.order.includes(attempt.arm) ||
        (hasError ? attempt.pass !== undefined : typeof attempt.pass !== "boolean")
      ) {
        throw new Error("Invalid planned attempt or outcome")
      }
      if (!results.has(attempt.block)) results.set(attempt.block, new Map())

      const attempts = results.get(attempt.block)
      if (attempts.has(attempt.arm)) throw new Error("Duplicate attempt in a run")

      attempts.set(attempt.arm, {
        state: hasError ? "error" : "scored",
        pass: hasError ? null : attempt.pass,
        items: orderedItems(attempt.contextIds),
      })
    }
    const {
      blocks,
      revision,
      taskRevision,
      scorerRevision,
      guidanceRevision,
      routes,
      model,
      thinking,
    } = plan
    runs.set(run, {
      plan: {
        blocks,
        revision,
        taskRevision,
        scorerRevision,
        guidanceRevision,
        routes,
        model,
        thinking,
      },
      planDigest,
      rowDigests,
      results,
    })
  }
  return runs
}

function validBlock(block) {
  if (typeof block?.caseId !== "string" || !Array.isArray(block.order)) return false

  const expected = new Set(comparisonPairs(block.design).flat())
  return block.order.length === expected.size && block.order.every((arm) => expected.delete(arm))
}

function parseRecord(line, kind) {
  try {
    const value = JSON.parse(line)
    if (value && typeof value === "object" && !Array.isArray(value)) return value
  } catch {
    // The original parse error can include excerpts of private prompts or answers.
  }
  throw new Error(`Invalid JSONL ${kind} record`)
}

function orderedItems(value) {
  if (value == null) return null
  if (!Array.isArray(value) || value.some((id) => typeof id !== "string"))
    throw new Error("Invalid delivered item list")

  return value
}

function describeAttempt(block, arm, attempt) {
  const expected = orderedItems(block.contextIds?.[arm])
  const observed = attempt?.items ?? null
  if (
    expected !== null &&
    observed !== null &&
    JSON.stringify(expected) !== JSON.stringify(observed)
  ) {
    throw new Error("Delivered items differ from the frozen plan")
  }

  return {
    method: block.design ? "controlled" : deliveryMethods[arm],
    items: observed ?? expected ?? (arm === "none" ? [] : null),
    observedItems: observed,
    state: attempt?.state ?? "missing",
    pass: attempt?.pass ?? null,
  }
}

function contextIdentity({ method, items }) {
  return { method, items }
}

function pairOutcome(treatment, control) {
  if (treatment.pass === null || control.pass === null) return "unavailable"
  if (treatment.pass && !control.pass) return "wins"
  if (!treatment.pass && control.pass) return "losses"
  if (treatment.pass) return "bothPassed"

  return "bothFailed"
}

function summarizeCell({ tasks, contributions, ...counts }) {
  const completed = contributions.length - counts.unavailable
  return {
    ...counts,
    tasks: [...tasks].sort(),
    distinctTasks: tasks.size,
    scheduledBlocks: contributions.length,
    repeats: contributions.length - tasks.size,
    pairedDifference: completed ? (counts.wins - counts.losses) / completed : null,
    contributions,
  }
}

function digest(value) {
  return createHash("sha256").update(value).digest("hex")
}

export function readCapabilityMapping(path) {
  const mapping = parseRecord(readFileSync(path, "utf8"), "mapping")
  if (
    typeof mapping.version !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(mapping.asOf) ||
    !Array.isArray(mapping.entries)
  ) {
    throw new Error("A capability mapping needs a version, date, and entries")
  }
  const keys = new Set()
  for (const entry of mapping.entries) {
    const { model, snapshot, kind, class: capability, hosting, evidence } = entry
    const key = JSON.stringify([model, snapshot, kind])
    if (
      typeof model !== "string" ||
      typeof snapshot !== "string" ||
      typeof kind !== "string" ||
      !classes.has(capability) ||
      !hostingOptions.has(hosting) ||
      typeof evidence !== "string" ||
      !evidence.trim() ||
      keys.has(key)
    ) {
      throw new Error("Invalid or duplicate capability mapping entry")
    }
    keys.add(key)
  }
  return mapping
}

function classify(mapping, route, { kind }) {
  const entry = mapping?.entries.find(
    (candidate) =>
      candidate.model === route.model &&
      candidate.snapshot === route.snapshot &&
      candidate.kind === kind
  )
  return entry ?? { class: "unclassified", hosting: "unknown", evidence: null }
}

function summarizeCapability(cells, mapping) {
  const groups = new Map()
  for (const cell of cells) {
    const {
      model,
      snapshot,
      thinking,
      role,
      kind,
      design,
      taskRevision,
      scorerRevision,
      guidanceRevision,
      treatment,
      control,
    } = cell.identity
    const comparison = {
      thinking,
      role,
      kind,
      design,
      taskRevision,
      scorerRevision,
      guidanceRevision,
      treatment,
      control,
    }
    const classification = classify(mapping, cell.identity, comparison)
    const key = JSON.stringify([classification.class, comparison, cell.tasks])
    if (!groups.has(key))
      groups.set(key, { class: classification.class, comparison, tasks: cell.tasks, effects: [] })

    const group = groups.get(key)
    group.effects.push({
      cell: cell.id,
      model,
      snapshot,
      thinking,
      hosting: classification.hosting,
      evidence: classification.evidence,
      repeats: cell.repeats,
      missingComparisons: cell.unavailable,
      pairedDifference: cell.pairedDifference,
    })
  }
  return {
    version: mapping.version,
    asOf: mapping.asOf,
    groups: [...groups.values()].map((group) => {
      const effects = group.effects
      const distinctModels = new Set(
        effects.map(({ model, snapshot }) => JSON.stringify([model, snapshot]))
      ).size
      const distinctTasks = group.tasks.length
      const disagreements = effects.some(
        (positive) =>
          positive.pairedDifference > 0 &&
          effects.some(
            (negative) =>
              negative.pairedDifference < 0 &&
              (negative.model !== positive.model || negative.snapshot !== positive.snapshot)
          )
      )
      return { ...group, distinctModels, distinctTasks, disagreements }
    }),
  }
}

export default guidanceMatrix
