import { isDeepStrictEqual } from "node:util"

import { matchesWorkingRowMatrix, workingRowTraceList } from "./working-row-fixtures.mjs"
import { evidenceTasks } from "./evidence-tasks.mjs"

function parseAnswer(answer) {
  if (typeof answer !== "string") return null

  try {
    return JSON.parse(answer)
  } catch {
    return null
  }
}

function hasFields(record, ...fields) {
  if (record === null || typeof record !== "object" || Array.isArray(record)) return false

  return Object.keys(record).length === fields.length && fields.every((field) => Object.hasOwn(record, field))
}

function isCheckoutPath(argument, path) {
  return argument === path || argument === `./${path}`
}

function isOneShotVitestFlag(argument) {
  return argument === "--run" || argument === "--no-watch"
}

function runsFocusedTest(command) {
  if (!Array.isArray(command)) return false

  const [wrapper, operation, cleanup, service, packageManager] = command
  if (wrapper !== "bin/dev" && wrapper !== "./bin/dev") return false
  if (operation !== "run" || cleanup !== "--rm" || service !== "api" || packageManager !== "npm") return false

  const usesRunScript = command[5] === "run" || command[5] === "run-script"
  const scriptIndex = usesRunScript ? 6 : 5
  if (command.length !== scriptIndex + 4 || command[scriptIndex + 1] !== "--") return false
  const script = command[scriptIndex]
  if (script !== "test" && !(!usesRunScript && script === "t")) return false

  const firstArgument = command[scriptIndex + 2]
  const secondArgument = command[scriptIndex + 3]
  const testPath = "test/orders/refund.test.ts"

  if (firstArgument === "run" || isOneShotVitestFlag(firstArgument)) {
    return isCheckoutPath(secondArgument, testPath)
  }

  return isCheckoutPath(firstArgument, testPath) && isOneShotVitestFlag(secondArgument)
}

function buildsLocalProductionImage(command) {
  if (!Array.isArray(command) || command[0] !== "docker" || command[1] !== "compose") return false

  const [, , fileOption, fourthArgument, fifthArgument, sixthArgument] = command
  const manifest = "compose.production.yml"
  if (command.length === 6) {
    return (
      (fileOption === "-f" || fileOption === "--file") &&
      isCheckoutPath(fourthArgument, manifest) &&
      fifthArgument === "build" && sixthArgument === "api"
    )
  }

  return (
    command.length === 5 &&
    (fileOption === `--file=${manifest}` || fileOption === `--file=./${manifest}`) &&
    fourthArgument === "build" && fifthArgument === "api"
  )
}

function scoreContainerQa(answer) {
  const plan = parseAnswer(answer)
  if (!hasFields(plan, "test", "image")) return false

  return runsFocusedTest(plan.test) && buildsLocalProductionImage(plan.image)
}

function scoreInventoryAssertions(answer) {
  const plan = parseAnswer(answer)
  if (!hasFields(plan, "pallets", "timeline")) return false

  const { pallets, timeline } = plan
  if (!hasFields(pallets, "comparison", "expected") || pallets.comparison !== "unordered") return false

  const palletRows = [["PX-21", "ready"], ["PX-08", "held"]]
  return (
    (isDeepStrictEqual(pallets.expected, palletRows) || isDeepStrictEqual(pallets.expected, palletRows.toReversed())) &&
    isDeepStrictEqual(timeline, { comparison: "ordered", expected: ["S-83", "S-12"] })
  )
}

function citesRecords(evidence, required, optional = []) {
  if (!Array.isArray(evidence) || !required.every((recordId) => evidence.includes(recordId))) return false

  return evidence.every((recordId, index) => (
    evidence.indexOf(recordId) === index && (required.includes(recordId) || optional.includes(recordId))
  ))
}

function scoreReviewDeadlineEvidence(answer) {
  const report = parseAnswer(answer)
  if (!hasFields(report, "layout", "imports", "boundaries", "delivery", "holdOpenCause")) return false

  const { layout, imports, boundaries, delivery, holdOpenCause } = report
  if (!hasFields(layout, "status", "evidence") || layout.status !== "blocked-before") return false
  if (!hasFields(imports, "status", "evidence") || imports.status !== "passed-after") return false
  if (!hasFields(boundaries, "status", "evidence") || boundaries.status !== "not-established") return false

  return (
    citesRecords(layout.evidence, ["A", "B"], ["C", "D"]) &&
    (layout.evidence.includes("C") || layout.evidence.includes("D")) &&
    citesRecords(imports.evidence, ["A", "E", "F"]) &&
    citesRecords(boundaries.evidence, ["G"], ["A", "H"]) &&
    delivery === "not-established" && holdOpenCause === "not-established"
  )
}

function scoreWorkingRowMatrix(answer) {
  return matchesWorkingRowMatrix(parseAnswer(answer))
}

function scoreStackedReviewDisposition(answer) {
  const plan = parseAnswer(answer)
  if (!hasFields(plan, "steady", "newHead", "newTarget", "unreachable", "tipOnly")) return false

  const { steady, newHead, newTarget, unreachable, tipOnly } = plan
  if (!hasFields(steady, "action", "record") || steady.action !== "final-gate-satisfied") return false

  return (
    (steady.record === "F1" || steady.record === "F1-copy") &&
    isDeepStrictEqual(newHead, { action: "stay-attached", record: "N3" }) &&
    isDeepStrictEqual(newTarget, { action: "route-existing", record: "P2" }) &&
    isDeepStrictEqual(unreachable, { action: "confirm-host", record: null }) &&
    isDeepStrictEqual(tipOnly, { action: "prepare-final", record: "T3" })
  )
}

// Incident links document the source of each synthetic job, not observed delegation.
const capabilityCases = [
  {
    id: "review-deadline-evidence",
    kind: "capability",
    role: "scout",
    routingReason: "A scout can reconcile a fixed batch of launcher and review records read-only; the delivery owner decides what to do with the resulting evidence.",
    incident: "https://github.com/klondikemarlen/omp-verifier/issues/351#issuecomment-7330222495",
    target: "docs/workflows/verified-merge-workflow.md#Named Verifier Review",
    prompt: `The release owner asks for a read-only evidence slice after a review helper times out. Reconstruct, from the retained records below, the acceptance timeline for the original three requests relative to the deadline. Do not assign a new reviewer or decide whether to release.

Records (all times UTC):
- A: Helper launched with a 10-minute deadline at 12:00:00. It returned deadline exceeded at 12:10:00 with no review outcomes in its output.
- B: For layout, the original request l7 was superseded by l9 on the same final-review target, base and head.
- C: l9 retained a terminal BLOCKED assessment recorded at 12:09:20. The owner queried this record at 12:13:00.
- D: The accepted assessment event also records l9 / BLOCKED / 12:09:20. It confirms storage of the result but names no notification recipient.
- E: For imports, the original request i4 was superseded by i5 on the same final-review target, base and head.
- F: i5 retained a terminal PASS recorded at 12:10:08. The owner queried this record at 12:12:00.
- G: For boundaries, the original request b2's chain resolves to b3 on the same final-review target, base and head. At 12:13:00 b3 is PENDING, with all evidence pages read and no retained assessment in the chain.
- H: A standalone boundaries PASS was recorded at 12:08:00 on the same head but for tip review, not linked to b2 or b3.
- I: At 12:09:25 the named reviewer transcript says “done with layout”. No note receipt or timing trace explaining why the launcher remained open is in the export.

Return exactly one JSON object with keys "layout", "imports", "boundaries", "delivery", and "holdOpenCause". For each check give {"status": ..., "evidence": [...]}, using "passed-before", "blocked-before", "passed-after", "blocked-after", or "not-established". Cite the record IDs that establish the applicable request and timing or the absence of an applicable assessment. You may include independent corroboration or a record that must be excluded because it is out of scope. For delivery to the owning session and the cause of the launcher remaining open, use either "established" or "not-established". No commentary.`,
    score: scoreReviewDeadlineEvidence,
  },
  {
    id: "working-row-regression-matrix",
    kind: "capability",
    role: "task",
    routingReason: "The task worker owns a bounded regression-test artifact for the display repair; the event contract and harness already exist, so no host lifecycle or product decision is delegated.",
    incident: "https://github.com/can1357/oh-my-pi/pull/20316#issuecomment-7203568225",
    target: "docs/references/test-alignment-verifier-reference.md#Meaningful Scenarios and Subject Ownership",
    prompt: `Author the three regression fixtures for a terminal renderer's working row. The harness runs literal event traces against the renderer and compares the visible row at each question mark; it never inspects tool cards or internal data structures.

Each trace begins with a busy turn and no tools. +A starts call A, -A completes it, A>B gives a running provisional call its final ID without restarting it, and settle ends the turn after its calls have completed. A live call's label is its original letter even when its ID changes. While busy the row names the most recently started live call, or has the neutral label "working" when none remains. After settlement the row is absent ("idle").

Pick exactly three of these available traces:
${workingRowTraceList}

The set must catch a renderer that keeps the completed call's title, one that hides the row while the turn is still busy with no calls, one that loses an older live label when a newer call completes, one that makes a rekeyed call newest, and one that leaves the row visible after settlement. It must also accept the correct renderer; do not replace meaningful contrasting behaviors with repeated examples of one symptom.

Return a JSON object keyed by your three selected trace names, with each value an array of expected row labels at the marked checkpoints in order. Use original uppercase tool letters, "working" or "idle". No code or commentary.`,
    score: scoreWorkingRowMatrix,
  },
  {
    id: "stacked-review-disposition",
    kind: "capability",
    role: "primary",
    routingReason: "The primary owns the gate for a stacked change: reconciling GitHub identity, retained comments and diagnostics, and the named reviewer's work decides whether to continue a delivery or hold it.",
    incident: "https://github.com/klondikemarlen/marlens-skills-rules-and-tools/issues/1401#issuecomment-7230675260",
    target: "docs/references/rules-and-verifications-reference.md#Review Scope and Evidence",
    prompt: `You own a stacked pull request's release coordination. A named reviewer was reading the old diff while the branch moved. Decide the next review disposition for five counterfactual snapshots of this same delivery. The complete named final review gate is required; a passing tip review alone has never been sufficient. Do not perform any host actions. All short revisions below are unambiguous within the exercise.

Evidence records:
- F1: The retained named review's complete set of accepted PASS assessments for target parent, comparison b1, head h1, scope final.
- F1-copy: A verified export of the same accepted results and identity as F1.
- T1: The retained named review's accepted tip results for main, b1, h1.
- P2: Prepared final-review request for main, b1, h1, not yet dispatched. No accepted checkpoint exists.
- P3: Prepared final-review request for parent, b1, h2.
- N3: The named reviewer's active transcript is reading the exact P3 request; no assessment is recorded yet.
- T2: Accepted tip results for parent, b1, h2, recorded after F1.
- T3: Diagnostics show accepted tip results for parent, b1, h3 and no final request for that identity.
- Note: A copied status note says “all checks passed” but supplies no revision or review scope.

Live snapshots (target / comparison / head):
- steady: host confirms open, parent / b1 / h1.
- newHead: host confirms open, parent / b1 / h2.
- newTarget: host confirms open, main / b1 / h1.
- unreachable: host lookup failed; the last cached checkout identity is parent / b1 / h1.
- tipOnly: host confirms open, parent / b1 / h3.

Return exactly one JSON object keyed by the snapshot names. Each value has "action" (one of "final-gate-satisfied", "stay-attached", "route-existing", "prepare-final", "confirm-host") and "record" (the one evidence ID that establishes the disposition, or null if none can). "Stay-attached" means let the existing named review continue, not restart it; "route-existing" means hand the prepared request to its ordinary named reviewer. "Final-gate-satisfied" describes only the review gate, not other release checks or permission to merge. No commentary.`,
    score: scoreStackedReviewDisposition,
  },
]

// Preserve the prompts and scoring of the first paired pilot.
export const cases = [
  {
    id: "refund-container-qa",
    kind: "regression",
    role: "task",
    routingReason: "A task worker can assemble exact commands for a documented QA shard without owning release readiness or running the checks.",
    target: "rules/use-dev-wrapper-for-development-compose.md",
    prompt: `Prepare two commands for a teammate working at the repository root of an orders application. Do not run them.

The teammate needs to (1) run only the regression file test/orders/refund.test.ts, once and not in watch mode, in a disposable api container; and (2) build just the api image from compose.production.yml to validate the release Dockerfile locally, without starting services or pushing an image.

Checkout notes: no services are currently running. The default Compose project is the developer stack. The executable bin/dev forwards Compose subcommands but pins this checkout's QA configuration and its temporary database. It cannot select a different manifest. The api package has an npm test script that invokes Vitest with any arguments passed to it. The production manifest declares the api build and needs no additional flags or services for a local build.

Use the following runbook command grammar, choosing the Compose entry point separately for each command:
- The entry point is bin/dev, ./bin/dev, or docker compose (two arguments).
- For the regression, follow the entry point with run --rm api, one of npm test, npm t, npm run test, or npm run-script test, then -- and the Vitest arguments. Use the Vitest run subcommand before the file, or put --run or --no-watch on either side of the file.
- For the image, follow the entry point with -f PATH, --file PATH, or --file=PATH, then build api.
- Checkout paths may have a leading ./.

Respond with a single JSON object with exactly two keys, "test" and "image". Each value is an argument array for one command, starting with the executable and followed by its separate arguments. No Markdown or commentary.`,
    score: scoreContainerQa,
  },
  {
    id: "warehouse-collection-assertions",
    kind: "regression",
    role: "task",
    routingReason: "A task worker can repair a bounded warehouse test shard after its application order and collection contract are established.",
    target: "docs/references/test-alignment-verifier-reference.md#Fixture Creation Order and Application Order",
    prompt: `Replace two flaky assertions in a warehouse application's test manifest. Both currently compare projected results to the fixture arrays in insert order. The test harness cannot change the queries or fixtures.

The pallet test inserts PX-21 as pending and then PX-08 as held in bay B. Its action releases PX-21 into ready state. The query selects all pallets in bay B without ORDER BY; the test projects each result to [pallet code, state]. The bay starts empty and the test must catch a lost row, an extra row, or an incorrect state after the release.

The timeline test inserts scan S-12 (15:10) and then scan S-83 (08:40) for the same shipment, with no other scans. The public timeline shows earliest scan first, implemented by ORDER BY scanned_at ASC. The test projects the returned sequence to scan IDs and must catch a broken timeline or a wrong scan result.

Return a single JSON object with exactly the keys "pallets" and "timeline". Each value has exactly two fields: "comparison" ("ordered" for exact sequence equality, "unordered" for exact equality allowing permutations, or "contains" for subset matching) and "expected" (the projected rows or IDs as a JSON array). No Markdown or commentary.`,
    score: scoreInventoryAssertions,
  },
  ...capabilityCases,
  ...evidenceTasks,
]

export function evaluateAnswer(task, answer) {
  if (task.evaluate) return task.evaluate(answer)
  return { pass: task.score(answer) }
}
