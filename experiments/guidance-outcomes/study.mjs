import { execFileSync } from "node:child_process"
import { randomInt, randomUUID } from "node:crypto"
import { closeSync, openSync, readFileSync, writeSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import { cases, evaluateAnswer } from "./cases.mjs"
import { loadCorpus, selectContext } from "./corpus.mjs"
import { collectAnswer, systemPrompt } from "./answer.mjs"
import {
  prepareControlledComparison,
  summarizeControlledComparison,
} from "./controlled-comparison.mjs"
import { summarize } from "./report.mjs"
import { loadRoutes } from "./routes.mjs"

const budget = 8000
const root = fileURLToPath(new URL("../../", import.meta.url))
const usage = `study.mjs inventory | plan | run RESULTS.jsonl [REPETITIONS] | report RESULTS.jsonl
study.mjs matrix RESULTS.jsonl [...] [--model SELECTOR] [--item ID ...] [--cell ID] [--capabilities FILE] [--hosting local|hosted|unknown]
plan and run accept --case ID (repeatable), --observed-efforts FILE, --observed-snapshots FILE, and --controlled FILE`
const [command, ...args] = process.argv.slice(2)

function prepareCases(items, tasks) {
  const byId = new Map(items.map((item) => [item.id, item]))
  return tasks.map((task) => {
    const target = byId.get(task.target)
    if (!target) throw new Error(`Unknown target: ${task.target}`)
    const contexts = {
      none: [],
      item: selectContext([target], task.prompt, budget),
      collection: selectContext(items, task.prompt, budget),
    }
    if (!contexts.item.length) throw new Error(`Target exceeds context budget: ${task.target}`)
    return { ...task, contexts }
  })
}

function shuffledArms(contexts) {
  const order = Object.keys(contexts)
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

function configuredPlan(availableTasks) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      case: { type: "string", multiple: true },
      "observed-efforts": { type: "string" },
      "observed-snapshots": { type: "string" },
      controlled: { type: "string" },
    },
  })
  if (command === "plan" ? positionals.length !== 0 : ![1, 2].includes(positionals.length))
    throw new Error(usage)

  const [output, repetitions = "1"] = positionals
  if (!/^[1-9]\d*$/.test(repetitions) || !Number.isSafeInteger(Number(repetitions)))
    throw new Error(usage)
  const selected = new Set(values.case)
  const tasks = selected.size
    ? availableTasks.filter((task) => selected.has(task.id))
    : availableTasks
  if (selected.size && tasks.length !== selected.size) throw new Error("Unknown case ID")
  if (values.controlled && !selected.size)
    throw new Error("Choose explicit --case values for a controlled comparison")
  const receiptFile = values["observed-efforts"]
  const observedEfforts = receiptFile ? JSON.parse(readFileSync(receiptFile, "utf8")) : {}
  const roles = new Set(tasks.map((task) => task.role))
  const routes = Object.fromEntries(loadRoutes([...roles], { observedEfforts }))
  const snapshotFile = values["observed-snapshots"]
  if (snapshotFile) {
    const receipts = JSON.parse(readFileSync(snapshotFile, "utf8"))
    for (const [role, receipt] of Object.entries(receipts)) {
      const route = routes[role]
      if (
        !Object.hasOwn(routes, role) ||
        receipt?.model !== route.model ||
        typeof receipt.snapshot !== "string" ||
        !receipt.snapshot.trim()
      ) {
        throw new Error(
          "Snapshot evidence must name an exact selected role, model, and identified snapshot"
        )
      }
      route.snapshot = receipt.snapshot
    }
  }

  return {
    tasks,
    routes,
    output,
    repetitions: Number(repetitions),
    controlledFile: values.controlled,
  }
}

function run() {
  const dirty = execFileSync(
    "git",
    ["status", "--porcelain", "--untracked-files=all", "--", "experiments/guidance-outcomes"],
    { cwd: root, encoding: "utf8" }
  )
  if (dirty) throw new Error("Commit experiment sources before running live attempts")
  const { revision, items } = loadCorpus()
  const { tasks, routes, output, repetitions, controlledFile } = configuredPlan(cases)
  const controlled = controlledFile
    ? prepareControlledComparison(JSON.parse(readFileSync(controlledFile, "utf8")), items, budget)
    : null
  const prepared = controlled
    ? tasks.map((task) => ({ ...task, contexts: controlled.contexts }))
    : prepareCases(items, tasks)
  const frozenContexts = prepared.map((task) => ({
    ...task,
    contextIds: Object.fromEntries(
      Object.entries(task.contexts).map(([arm, context]) => [
        arm,
        context.map(({ id }) => {
          if (arm === "candidate" && id === controlled.rewrite.target)
            return controlled.candidateIdentity

          return id
        }),
      ])
    ),
  }))
  const blocks = []
  for (let repeat = 0; repeat < repetitions; repeat++) {
    for (const {
      id: caseId,
      target,
      kind,
      role,
      routingReason,
      contexts,
      contextIds,
    } of frozenContexts) {
      blocks.push({
        repeat,
        caseId,
        target,
        kind,
        role,
        routingReason,
        contextIds,
        ...(controlled && { design: controlled.design }),
        order: shuffledArms(contexts),
      })
    }
  }
  const plan = {
    runId: randomUUID(),
    revision,
    routes,
    omp: execFileSync("omp", ["--version"], { encoding: "utf8" }).trim(),
    itemCount: items.length,
    budget,
    systemPrompt,
    blocks,
  }
  if (controlled) {
    const { design, layout, factors, rewrite, candidateIdentity } = controlled
    plan.controlled = { design, layout, factors, rewrite, candidateIdentity }
  }
  if (command === "plan") return plan
  const byId = new Map(prepared.map((task) => [task.id, task]))
  const file = openSync(output, "wx", 0o600)
  const rows = []
  try {
    writeSync(file, JSON.stringify(plan) + "\n")
    for (const [block, { caseId, order, contextIds }] of blocks.entries()) {
      const task = byId.get(caseId)
      for (const arm of order) {
        const context = task.contexts[arm]
        const prompt = `References: ${JSON.stringify(context)}\n\nTask: ${task.prompt}`
        const result = collectAnswer(routes[task.role], prompt)
        const row = { block, arm, contextIds: contextIds[arm], ...result }
        if (!Object.hasOwn(result, "error")) Object.assign(row, evaluateAnswer(task, result.answer))
        writeSync(file, JSON.stringify(row) + "\n")
        rows.push(row)
      }
    }
  } finally {
    closeSync(file)
  }
  const report = reportForPlan(plan, rows)
  if (report.errors) process.exitCode = 1
  return report
}

function reportForPlan(plan, rows) {
  if (plan.controlled) return summarizeControlledComparison(plan, rows)

  return summarize(plan, rows)
}

async function matrix() {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      model: { type: "string" },
      item: { type: "string", multiple: true },
      cell: { type: "string" },
      capabilities: { type: "string" },
      hosting: { type: "string" },
    },
  })
  if (!positionals.length) throw new Error(usage)
  if (values.hosting && !["local", "hosted", "unknown"].includes(values.hosting))
    throw new Error(usage)

  const { guidanceMatrix, readCapabilityMapping } = await import("./guidance-matrix.mjs")
  const mapping = values.capabilities ? readCapabilityMapping(values.capabilities) : null
  return guidanceMatrix(positionals, {
    model: values.model,
    items: values.item,
    cell: values.cell,
    hosting: values.hosting,
    mapping,
  })
}

let result
if (command === "inventory" && !args.length) {
  const { revision, items } = loadCorpus()
  result = {
    revision,
    items: items.map(({ id }) => ({
      id,
      cases: cases.filter((task) => task.target === id).map((task) => task.id),
    })),
  }
} else if (command === "run" || command === "plan") {
  result = run()
} else if (command === "report" && args.length === 1) {
  const [plan, ...rows] = readFileSync(args[0], "utf8")
    .trimEnd()
    .split("\n")
    .map((line) => JSON.parse(line))
  result = reportForPlan(plan, rows)
} else if (command === "matrix") {
  result = await matrix()
} else {
  throw new Error(usage)
}
console.log(JSON.stringify(result, null, 2))
