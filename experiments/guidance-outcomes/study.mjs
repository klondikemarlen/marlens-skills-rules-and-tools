import { execFileSync } from "node:child_process"
import { randomInt } from "node:crypto"
import { closeSync, openSync, readFileSync, writeSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import { cases, evaluateAnswer } from "./cases.mjs"
import { loadCorpus, selectContext } from "./corpus.mjs"
import { collectAnswer, systemPrompt } from "./answer.mjs"
import { summarize } from "./report.mjs"
import { loadRoutes } from "./routes.mjs"

const budget = 8000
const root = fileURLToPath(new URL("../../", import.meta.url))
const usage = "study.mjs inventory | plan | run RESULTS.jsonl [REPETITIONS] | report RESULTS.jsonl; plan and run accept --case ID (repeatable) and --observed-efforts FILE"
const [command, ...args] = process.argv.slice(2)

function prepareCases(items) {
  const byId = new Map(items.map(item => [item.id, item]))
  return cases.map(task => {
    const target = byId.get(task.target)
    if (!target) throw new Error(`Unknown target: ${task.target}`)
    const contexts = {
      none: [], item: selectContext([target], task.prompt, budget),
      collection: selectContext(items, task.prompt, budget),
    }
    if (!contexts.item.length) throw new Error(`Target exceeds context budget: ${task.target}`)
    return { ...task, contexts }
  })
}

function shuffledArms() {
  const order = ["none", "item", "collection"]
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

function configuredPlan(availableTasks) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true,
    options: { case: { type: "string", multiple: true }, "observed-efforts": { type: "string" } } })
  if (command === "plan" ? positionals.length !== 0 : ![1, 2].includes(positionals.length)) throw new Error(usage)

  const [output, repetitions = "1"] = positionals
  if (!/^[1-9]\d*$/.test(repetitions) || !Number.isSafeInteger(Number(repetitions))) throw new Error(usage)
  const selected = new Set(values.case)
  const tasks = selected.size ? availableTasks.filter(task => selected.has(task.id)) : availableTasks
  if (selected.size && tasks.length !== selected.size) throw new Error("Unknown case ID")
  const receiptFile = values["observed-efforts"]
  const observedEfforts = receiptFile ? JSON.parse(readFileSync(receiptFile, "utf8")) : {}
  const roles = new Set(tasks.map(task => task.role))
  const routes = Object.fromEntries(loadRoutes([...roles], { observedEfforts }))
  return { tasks, routes, output, repetitions: Number(repetitions) }
}

function run() {
  const dirty = execFileSync("git", ["status", "--porcelain", "--untracked-files=all", "--", "experiments/guidance-outcomes"], { cwd: root, encoding: "utf8" })
  if (dirty) throw new Error("Commit experiment sources before running live attempts")
  const { revision, items } = loadCorpus()
  const { tasks, routes, output, repetitions } = configuredPlan(prepareCases(items))
  const blocks = []
  for (let repeat = 0; repeat < repetitions; repeat++) {
    for (const { id: caseId, target, kind, role, routingReason } of tasks) {
      blocks.push({ repeat, caseId, target, kind, role, routingReason, order: shuffledArms() })
    }
  }
  const plan = { revision, routes, omp: execFileSync("omp", ["--version"], { encoding: "utf8" }).trim(),
    itemCount: items.length, budget, systemPrompt, blocks }
  if (command === "plan") return plan
  const byId = new Map(tasks.map(task => [task.id, task]))
  const file = openSync(output, "wx", 0o600)
  const rows = []
  try {
    writeSync(file, JSON.stringify(plan) + "\n")
    for (const [block, { caseId, order }] of blocks.entries()) {
      const task = byId.get(caseId)
      for (const arm of order) {
        const context = task.contexts[arm]
        const prompt = `References: ${JSON.stringify(context)}\n\nTask: ${task.prompt}`
        const result = collectAnswer(routes[task.role], prompt)
        const row = { block, arm, contextIds: context.map(item => item.id), ...result }
        if (!Object.hasOwn(result, "error")) Object.assign(row, evaluateAnswer(task, result.answer))
        writeSync(file, JSON.stringify(row) + "\n")
        rows.push(row)
      }
    }
  } finally {
    closeSync(file)
  }
  const report = summarize(plan, rows)
  if (report.errors) process.exitCode = 1
  return report
}

let result
if (command === "inventory" && !args.length) {
  const { revision, items } = loadCorpus()
  const tasks = prepareCases(items)
  result = { revision, items: items.map(({ id }) => ({ id, cases: tasks.filter(task => task.target === id).map(task => task.id) })) }
} else if (command === "run" || command === "plan") {
  result = run()
} else if (command === "report" && args.length === 1) {
  const [plan, ...rows] = readFileSync(args[0], "utf8").trimEnd().split("\n").map(line => JSON.parse(line))
  result = summarize(plan, rows)
} else {
  throw new Error(usage)
}
console.log(JSON.stringify(result, null, 2))
