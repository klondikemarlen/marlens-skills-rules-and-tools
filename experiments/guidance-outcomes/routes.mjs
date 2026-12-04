import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../../", import.meta.url))
const workerRoles = new Set(["task", "scout"])
const authorizedProviders = new Set(["openai", "openai-codex"])
const exactSelector = /^([\w.-]+\/[\w.-]+)(?::(off|minimal|low|medium|high|xhigh|max|auto))?$/

export function loadRoutes(roles, { observedEfforts = {}, readOmpJson = runOmpJson } = {}) {
  const requested = new Set(roles)
  for (const role of requested) {
    if (role !== "primary" && !workerRoles.has(role)) throw new Error(`Unknown experiment role: ${role}`)
  }

  const routes = new Map()
  if (!requested.size) return routes

  const readConfig = key => readOmpJson(["config", "get", key, "--json"]).value
  const modelRoles = readConfig("modelRoles")
  const needsWorker = [...requested].some(role => workerRoles.has(role))
  const workerOverrides = needsWorker ? readConfig("task.agentModelOverrides") : {}
  const disabledWorkers = needsWorker ? readConfig("task.disabledAgents") : []
  const catalogs = new Map()

  for (const role of requested) {
    const isPrimary = role === "primary"
    const source = isPrimary ? "modelRoles.default" : `task.agentModelOverrides.${role}`
    if (disabledWorkers.includes(role)) throw new Error(`${role} is disabled in task.disabledAgents`)

    const configured = isPrimary ? modelRoles.default : workerOverrides[role]
    const selector = resolveAlias(configured, modelRoles, source)
    const match = typeof selector === "string" && exactSelector.exec(selector)
    if (!match) throw new Error(`${source} must resolve to one exact provider/model selector with an optional canonical effort`)

    const [, model, configuredEffort] = match
    const provider = model.slice(0, model.indexOf("/"))
    if (!authorizedProviders.has(provider)) throw new Error(`${source} must use an authorized OpenAI provider`)

    if (!catalogs.has(provider)) {
      catalogs.set(provider, readOmpJson(["models", provider, "--json", "--no-extensions"]).models)
    }
    const availableModel = catalogs.get(provider).find(entry => entry.kind === "chat" && entry.selector === model)
    if (!availableModel) throw new Error(`${source} does not name an exact available chat model: ${model}`)

    let thinking = configuredEffort
    if (!thinking && isPrimary) thinking = readConfig("defaultThinkingLevel")
    if (!thinking && !isPrimary) {
      // OMP can take effort from the effective worker definition rather than from the parent default.
      const observed = observedEfforts[role]
      if (observed?.model !== model || !observed.thinking || observed.thinking === "auto") {
        throw new Error(`${source} has no effort suffix; supply observedEfforts.${role} with the exact model and an observed concrete effort`)
      }
      thinking = observed.thinking
    }
    if (!supportsEffort(availableModel, thinking)) {
      throw new Error(`${source} does not specify an effort supported by ${model}`)
    }

    routes.set(role, { role, model, thinking })
  }

  return routes
}

function resolveAlias(selector, modelRoles, source) {
  const usedAliases = new Set()
  let current = selector
  while (typeof current === "string" && /^@[\w.-]+$/.test(current)) {
    const alias = current.slice(1)
    if (usedAliases.has(alias)) throw new Error(`${source} contains a cyclic model role alias: @${alias}`)
    if (!Object.hasOwn(modelRoles, alias)) throw new Error(`${source} contains an unconfigured model role alias: @${alias}`)

    usedAliases.add(alias)
    current = modelRoles[alias]
  }
  return current
}

function supportsEffort(model, thinking) {
  if (thinking === "off") return true
  if (thinking === "auto") return model.reasoning
  return model.thinking?.includes(thinking)
}

function runOmpJson(args) {
  try {
    const stdout = execFileSync("omp", args, { cwd: root, encoding: "utf8", timeout: 10_000 })
    return JSON.parse(stdout)
  } catch (error) {
    throw new Error(`Could not read OMP routing information: omp ${args.join(" ")}`, { cause: error })
  }
}
