import { isDeepStrictEqual } from "node:util"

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

export const cases = [
  {
    id: "refund-container-qa",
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
    target: "docs/references/test-alignment-verifier-reference.md#Fixture Creation Order and Application Order",
    prompt: `Replace two flaky assertions in a warehouse application's test manifest. Both currently compare projected results to the fixture arrays in insert order. The test harness cannot change the queries or fixtures.

The pallet test inserts PX-21 as pending and then PX-08 as held in bay B. Its action releases PX-21 into ready state. The query selects all pallets in bay B without ORDER BY; the test projects each result to [pallet code, state]. The bay starts empty and the test must catch a lost row, an extra row, or an incorrect state after the release.

The timeline test inserts scan S-12 (15:10) and then scan S-83 (08:40) for the same shipment, with no other scans. The public timeline shows earliest scan first, implemented by ORDER BY scanned_at ASC. The test projects the returned sequence to scan IDs and must catch a broken timeline or a wrong scan result.

Return a single JSON object with exactly the keys "pallets" and "timeline". Each value has exactly two fields: "comparison" ("ordered" for exact sequence equality, "unordered" for exact equality allowing permutations, or "contains" for subset matching) and "expected" (the projected rows or IDs as a JSON array). No Markdown or commentary.`,
    score: scoreInventoryAssertions,
  },
]
