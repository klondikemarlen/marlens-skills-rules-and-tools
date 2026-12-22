import { createHash } from "node:crypto"
import { readFileSync, writeFileSync } from "node:fs"

const usage = `model-replacement.mjs freeze SPEC.json HISTORICAL_MATRIX.json REGISTRATION.json
model-replacement.mjs compare REGISTRATION.json REPLACEMENT_MATRIX.json`

function freeze(spec, historical) {
  validateSpec(spec)
  const { target, comparison, cases, policy } = spec
  const sourceCells = new Set()
  for (const group of historical.capability?.groups ?? []) {
    if (group.class !== target.capability) continue

    for (const effect of group.effects) sourceCells.add(effect.cell)
  }
  const eligible = historical.cells.filter((cell) => {
    const route = cell.identity
    return (
      sourceCells.has(cell.id) &&
      route.model &&
      route.snapshot &&
      !sameSnapshot(route, target) &&
      route.thinking === target.thinking &&
      matchesComparison(route, comparison) &&
      cell.tasks.includes(cases.reference) &&
      !cell.tasks.includes(cases.heldOut)
    )
  })
  const sourceEvidence = summarizeByModel(eligible, cases.reference, policy)
  const signatures = new Set(sourceEvidence.map((source) => source.direction))
  if (signatures.size !== 1 || signatures.has(null)) {
    throw new Error(
      "No consistent independent historical effect to nominate; retain the current guidance"
    )
  }
  const [direction] = signatures
  const registration = {
    spec,
    capabilityMapping: { version: historical.capability.version, asOf: historical.capability.asOf },
    prediction: {
      direction,
      candidateRecommendation: direction === "positive" ? "try-treatment" : "retain-control",
    },
    sourceEvidence,
  }
  return { ...registration, registrationId: digest(registration) }
}

function compare(registration, replacement) {
  const { registrationId, ...registered } = registration
  if (typeof registrationId !== "string" || digest(registered) !== registrationId) {
    throw new Error("The frozen registration was modified")
  }
  const { spec, prediction, sourceEvidence } = registered
  validateSpec(spec)
  const { target, comparison, cases, policy, evidenceKind } = spec
  const candidates = replacement.cells.filter(
    (cell) =>
      sameSnapshot(cell.identity, target) &&
      cell.identity.thinking === target.thinking &&
      hasSelectedContexts(cell.identity, comparison) &&
      (cell.tasks.includes(cases.reference) || cell.tasks.includes(cases.heldOut))
  )
  const matched = candidates.filter((cell) => matchesComparison(cell.identity, comparison))
  const mismatchedVersions = candidates
    .filter((cell) => !matchesComparison(cell.identity, comparison))
    .map((cell) => ({
      cell: cell.id,
      taskRevision: cell.identity.taskRevision,
      scorerRevision: cell.identity.scorerRevision,
      guidanceRevision: cell.identity.guidanceRevision,
    }))

  const reference = summarizeCase(matched, cases.reference, policy)
  const heldOut = summarizeCase(matched, cases.heldOut, policy)
  const directions = [reference.direction, heldOut.direction]
  const complete = directions.every((direction) => direction !== null)
  let verdict = "inconclusive"
  if (
    !mismatchedVersions.length &&
    complete &&
    directions.every((direction) => direction === prediction.direction)
  ) {
    verdict = "held"
  } else if (
    !mismatchedVersions.length &&
    complete &&
    directions.every((direction) => direction !== prediction.direction)
  ) {
    verdict = "reversed"
  }

  let recommendation = "retain-current-guidance-and-retest"
  if (verdict !== "inconclusive") {
    recommendation =
      reference.direction === "positive"
        ? "consider-treatment-in-a-separate-trial"
        : "retain-control"
  }
  const retest = new Set()
  const limitations = []
  if (!candidates.length)
    limitations.push("No evidence for this exact replacement snapshot, effort, and comparison")
  for (const result of [reference, heldOut]) {
    if (result.direction) continue

    retest.add(result.case)
    limitations.push(
      `${result.case} did not meet the registered complete-pair, effect, and regression criteria`
    )
  }
  if (mismatchedVersions.length || (complete && reference.direction !== heldOut.direction)) {
    retest.add(cases.reference)
    retest.add(cases.heldOut)
  }
  if (mismatchedVersions.length)
    limitations.push("Changed task, scorer, or guidance versions prevent comparison")
  if (complete && reference.direction !== heldOut.direction)
    limitations.push("Reference and held-out effects disagree")

  return {
    registrationId,
    evidenceKind,
    target,
    prediction,
    sourceEvidence,
    replacement: { reference, heldOut, mismatchedVersions },
    verdict,
    recommendation,
    limitations,
    retest: [...retest],
  }
}

function validateSpec({ evidenceKind, target, comparison, cases, policy }) {
  if (
    !["observed", "fixture"].includes(evidenceKind) ||
    !["tiny", "small", "medium", "large"].includes(target?.capability) ||
    ![
      target.model,
      target.snapshot,
      target.thinking,
      target.capabilityEvidence,
      cases?.family,
      cases?.reference,
      cases?.heldOut,
    ].every(nonempty) ||
    cases.reference === cases.heldOut
  ) {
    throw new Error(
      "Register an exact replacement snapshot, independent capability evidence, and separate reference and held-out cases"
    )
  }
  if (
    ![
      comparison?.design,
      comparison?.role,
      comparison?.kind,
      comparison?.taskRevision,
      comparison?.scorerRevision,
      comparison?.guidanceRevision,
    ].every(nonempty) ||
    !validContext(comparison.treatment) ||
    !validContext(comparison.control) ||
    JSON.stringify(comparison.treatment) === JSON.stringify(comparison.control)
  ) {
    throw new Error(
      "Register distinct ordered guidance variants, exact task and guidance versions, and the task role"
    )
  }
  if (
    !Number.isInteger(policy?.minimumPairs) ||
    policy.minimumPairs < 2 ||
    !Number.isInteger(policy.maximumLosses) ||
    policy.maximumLosses < 0 ||
    !Number.isFinite(policy.minimumEffect) ||
    policy.minimumEffect <= 0 ||
    policy.minimumEffect > 1
  ) {
    throw new Error(
      "Register a minimum pair count, nonzero material effect, and maximum regression losses"
    )
  }
}

function nonempty(value) {
  return typeof value === "string" && value.trim().length > 0
}

function validContext(context) {
  return nonempty(context?.method) && Array.isArray(context.items) && context.items.every(nonempty)
}

function sameSnapshot(left, right) {
  return left.model === right.model && left.snapshot === right.snapshot
}

function hasSelectedContexts(cell, comparison) {
  return (
    cell.design === comparison.design &&
    cell.role === comparison.role &&
    cell.kind === comparison.kind &&
    sameContext(cell.treatment, comparison.treatment) &&
    sameContext(cell.control, comparison.control)
  )
}

function sameContext(left, right) {
  return left.method === right.method && JSON.stringify(left.items) === JSON.stringify(right.items)
}

function matchesComparison(cell, comparison) {
  return (
    hasSelectedContexts(cell, comparison) &&
    cell.taskRevision === comparison.taskRevision &&
    cell.scorerRevision === comparison.scorerRevision &&
    cell.guidanceRevision === comparison.guidanceRevision
  )
}

function summarizeByModel(cells, caseId, policy) {
  const models = new Map()
  for (const cell of cells) {
    const { model, snapshot, thinking } = cell.identity
    const key = JSON.stringify([model, snapshot, thinking])
    if (!models.has(key)) models.set(key, { model, snapshot, thinking, cells: [] })

    models.get(key).cells.push(cell)
  }
  return [...models.values()].map(({ cells, ...route }) => ({
    ...route,
    ...summarizeCase(cells, caseId, policy),
  }))
}

function summarizeCase(cells, caseId, { minimumPairs, minimumEffect, maximumLosses }) {
  const evidence = []
  const counts = { wins: 0, losses: 0, bothPassed: 0, bothFailed: 0, unavailable: 0 }
  for (const cell of cells) {
    for (const { run, block, task, outcome } of cell.contributions) {
      if (task !== caseId) continue
      if (!Object.hasOwn(counts, outcome)) throw new Error("Unknown matched-pair outcome")

      counts[outcome]++
      evidence.push({ cell: cell.id, run, block, outcome })
    }
  }
  const completed = evidence.length - counts.unavailable
  const difference = completed ? (counts.wins - counts.losses) / completed : null
  let direction = null
  if (completed >= minimumPairs && counts.unavailable === 0) {
    if (difference >= minimumEffect && counts.losses <= maximumLosses) direction = "positive"
    if (difference <= -minimumEffect && counts.wins <= maximumLosses) direction = "negative"
  }
  return { case: caseId, ...counts, completed, difference, direction, evidence }
}

function digest(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex")
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"))
}

const [command, ...args] = process.argv.slice(2)
if (command === "freeze" && args.length === 3) {
  const [spec, historical, registration] = args
  const value = freeze(readJson(spec), readJson(historical))
  writeFileSync(registration, JSON.stringify(value, null, 2) + "\n", { flag: "wx", mode: 0o600 })
  console.log(value.registrationId)
} else if (command === "compare" && args.length === 2) {
  const [registration, replacement] = args
  console.log(JSON.stringify(compare(readJson(registration), readJson(replacement)), null, 2))
} else {
  throw new Error(usage)
}
