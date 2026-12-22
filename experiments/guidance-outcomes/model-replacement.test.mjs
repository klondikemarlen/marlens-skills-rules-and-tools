import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const study = fileURLToPath(new URL("./study.mjs", import.meta.url))
const replacementStudy = fileURLToPath(new URL("./model-replacement.mjs", import.meta.url))
const scope = { design: "rewrite", kind: "capability", role: "primary" }
const versions = {
  taskRevision: "tasks-v1",
  scorerRevision: "scorer-v1",
  guidanceRevision: "guidance-v1",
}
const contexts = { original: ["original"], candidate: ["candidate@rewrite:fixed"] }
const target = {
  model: "fixtures/author",
  snapshot: "replacement-v2",
  thinking: "low",
  capability: "large",
  capabilityEvidence: "Independent synthetic integration qualification",
}
const previous = { ...target, snapshot: "retired-v1" }
const cases = { family: "optional naming guidance", reference: "reference", heldOut: "transfer" }

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "guidance-replacement-"))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const file = (name, value) => {
    const path = join(root, name)
    writeFileSync(path, JSON.stringify(value) + "\n")
    return path
  }
  const invoke = (command, args) =>
    execFileSync(process.execPath, ["--no-warnings", command, ...args], {
      encoding: "utf8",
      stdio: "pipe",
    })
  const mapping = file("capability.json", {
    version: "fixture-v1",
    asOf: "2026-12-22",
    entries: [previous, target].map((route) => ({
      model: route.model,
      snapshot: route.snapshot,
      kind: "capability",
      class: "large",
      hosting: "local",
      evidence: "Independent synthetic capability check",
    })),
  })
  function matrix(name, route, tasks, revisionOverrides = {}) {
    const runFile = join(root, `${name}.jsonl`)
    const blocks = []
    const rows = []
    for (const [caseId, pairs] of Object.entries(tasks)) {
      for (const [original, candidate] of pairs) {
        const block = blocks.length
        blocks.push({ ...scope, caseId, contextIds: contexts, order: ["original", "candidate"] })
        for (const [arm, pass] of Object.entries({ original, candidate })) {
          if (pass === null) continue

          rows.push({ block, arm, pass, contextIds: contexts[arm] })
        }
      }
    }
    const plan = {
      runId: name,
      ...versions,
      ...revisionOverrides,
      blocks,
      routes: { primary: route },
    }
    writeFileSync(runFile, [plan, ...rows].map((value) => JSON.stringify(value)).join("\n") + "\n")
    return file(
      `${name}.json`,
      JSON.parse(invoke(study, ["matrix", runFile, "--capabilities", mapping]))
    )
  }
  function freeze(historical) {
    const specification = file("spec.json", {
      evidenceKind: "fixture",
      target,
      cases,
      comparison: {
        ...scope,
        ...versions,
        treatment: { method: "controlled", items: contexts.candidate },
        control: { method: "controlled", items: contexts.original },
      },
      policy: { minimumPairs: 2, minimumEffect: 0.5, maximumLosses: 0 },
    })
    const registration = join(root, "registration.json")
    invoke(replacementStudy, ["freeze", specification, historical, registration])
    return registration
  }
  function compare(registration, replacement) {
    return JSON.parse(invoke(replacementStudy, ["compare", registration, replacement]))
  }
  return { matrix, freeze, compare, file }
}

test("when a replacement agrees on reference and held-out tasks, the replay reports a bounded recommendation", (t) => {
  // Arrange
  const { matrix, freeze, compare } = fixture(t)
  const historical = matrix("historical", previous, {
    reference: [
      [false, true],
      [false, true],
    ],
  })
  const registration = freeze(historical)
  const replacement = matrix("agreement", target, {
    reference: [
      [false, true],
      [false, true],
    ],
    transfer: [
      [false, true],
      [true, true],
    ],
  })

  // Act
  const report = compare(registration, replacement)

  // Assert
  assert.deepEqual(
    {
      verdict: report.verdict,
      kind: report.evidenceKind,
      source: report.sourceEvidence[0].snapshot,
      replacement: report.target.snapshot,
      recommendation: report.recommendation,
      heldOut: report.replacement.heldOut.difference,
    },
    {
      verdict: "held",
      kind: "fixture",
      source: "retired-v1",
      replacement: "replacement-v2",
      recommendation: "consider-treatment-in-a-separate-trial",
      heldOut: 0.5,
    }
  )
})

test("when a replacement in the same class reverses both effects, the report favors the control", (t) => {
  // Arrange
  const { matrix, freeze, compare } = fixture(t)
  const historical = matrix("historical", previous, {
    reference: [
      [false, true],
      [false, true],
    ],
  })
  const registration = freeze(historical)
  const replacement = matrix("reversal", target, {
    reference: [
      [true, false],
      [true, false],
    ],
    transfer: [
      [true, false],
      [true, true],
    ],
  })

  // Act
  const report = compare(registration, replacement)

  // Assert
  assert.deepEqual(
    [report.verdict, report.prediction.direction, report.recommendation],
    ["reversed", "positive", "retain-control"]
  )
})

test("when historical data comes only from the replacement snapshot, it cannot nominate its own prediction", (t) => {
  // Arrange
  const { matrix, freeze } = fixture(t)
  const historical = matrix("same-model", target, {
    reference: [
      [false, true],
      [false, true],
    ],
  })

  // Act
  const register = () => freeze(historical)

  // Assert
  assert.throws(register, /No consistent independent historical effect/)
})

test("when the replacement lacks a completed held-out contrast, no prediction is validated", (t) => {
  // Arrange
  const { matrix, freeze, compare } = fixture(t)
  const historical = matrix("historical", previous, {
    reference: [
      [false, true],
      [false, true],
    ],
  })
  const registration = freeze(historical)
  const replacement = matrix("interrupted", target, {
    reference: [
      [false, true],
      [false, true],
    ],
    transfer: [
      [false, true],
      [true, null],
    ],
  })

  // Act
  const report = compare(registration, replacement)

  // Assert
  assert.deepEqual(
    [report.verdict, report.replacement.heldOut.unavailable, report.retest],
    ["inconclusive", 1, ["transfer"]]
  )
})

test("when the replacement's scorer changes, its effects are not treated as a match", (t) => {
  // Arrange
  const { matrix, freeze, compare } = fixture(t)
  const historical = matrix("historical", previous, {
    reference: [
      [false, true],
      [false, true],
    ],
  })
  const registration = freeze(historical)
  const replacement = matrix(
    "different-scorer",
    target,
    {
      reference: [
        [false, true],
        [false, true],
      ],
      transfer: [
        [false, true],
        [false, true],
      ],
    },
    { scorerRevision: "scorer-v2" }
  )

  // Act
  const report = compare(registration, replacement)

  // Assert
  assert.deepEqual(
    [
      report.verdict,
      report.replacement.mismatchedVersions.map((x) => x.scorerRevision),
      report.retest,
    ],
    ["inconclusive", ["scorer-v2"], ["reference", "transfer"]]
  )
})

test("when nothing was collected on the replacement, the report keeps both cases open", (t) => {
  // Arrange
  const { matrix, freeze, compare, file } = fixture(t)
  const historical = matrix("historical", previous, {
    reference: [
      [false, true],
      [false, true],
    ],
  })
  const registration = freeze(historical)
  const unavailable = file("no-access.json", { cells: [] })

  // Act
  const report = compare(registration, unavailable)

  // Assert
  assert.deepEqual([report.verdict, report.retest], ["inconclusive", ["reference", "transfer"]])
})

test("when the provider snapshot is unknown, matching the selector alone does not validate a replacement", (t) => {
  // Arrange
  const { matrix, freeze, compare } = fixture(t)
  const historical = matrix("historical", previous, {
    reference: [
      [false, true],
      [false, true],
    ],
  })
  const registration = freeze(historical)
  const unknown = matrix(
    "unknown",
    { ...target, snapshot: null },
    {
      reference: [
        [false, true],
        [false, true],
      ],
      transfer: [
        [false, true],
        [false, true],
      ],
    }
  )

  // Act
  const report = compare(registration, unknown)

  // Assert
  assert.deepEqual([report.verdict, report.replacement.reference.completed], ["inconclusive", 0])
})

test("when both arms tie, the replay does not validate the recommendation", (t) => {
  // Arrange
  const { matrix, freeze, compare } = fixture(t)
  const historical = matrix("historical", previous, {
    reference: [
      [false, true],
      [false, true],
    ],
  })
  const registration = freeze(historical)
  const ties = matrix("ties", target, {
    reference: [
      [true, true],
      [true, true],
    ],
    transfer: [
      [false, false],
      [true, true],
    ],
  })

  // Act
  const report = compare(registration, ties)

  // Assert
  assert.deepEqual(
    [
      report.verdict,
      report.replacement.reference.bothPassed,
      report.replacement.heldOut.bothFailed,
    ],
    ["inconclusive", 2, 1]
  )
})

test("when the registration is edited after freezing, the replay rejects changed acceptance criteria", (t) => {
  // Arrange
  const { matrix, freeze, compare } = fixture(t)
  const historical = matrix("historical", previous, {
    reference: [
      [false, true],
      [false, true],
    ],
  })
  const registration = freeze(historical)
  const replacement = matrix("agreement", target, {
    reference: [
      [false, true],
      [false, true],
    ],
    transfer: [
      [false, true],
      [true, true],
    ],
  })
  const edited = JSON.parse(readFileSync(registration, "utf8"))
  edited.spec.policy.minimumEffect = 0.1
  writeFileSync(registration, JSON.stringify(edited))

  // Act
  const replay = () => compare(registration, replacement)

  // Assert
  assert.throws(replay, /frozen registration was modified/)
})
