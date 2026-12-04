import assert from "node:assert/strict"
import { test } from "node:test"

import { loadRoutes } from "./routes.mjs"

function readOmpFixture(config) {
  const settings = {
    modelRoles: { default: "openai-codex/primary" },
    defaultThinkingLevel: "auto",
    "task.agentModelOverrides": {},
    "task.disabledAgents": [],
    ...config,
  }
  const models = ["openai-codex/primary", "openai/task-v2", "openai-codex/research-v2"].map(selector => ({
    selector,
    kind: "chat",
    reasoning: true,
    thinking: ["low", "medium", "high"],
  }))

  return ([command, action, key]) => {
    if (command === "config" && action === "get" && Object.hasOwn(settings, key)) return { value: settings[key] }
    if (command === "models") return { models: models.filter(({ selector }) => selector.startsWith(`${action}/`)) }

    throw new Error(`Unexpected OMP fixture request: ${command} ${action} ${key}`)
  }
}

test("resolves the configured primary and remapped worker routes with their own efforts", () => {
  const readOmpJson = readOmpFixture({
    modelRoles: {
      default: "openai-codex/primary",
      task: "openai-codex/primary:high",
      smol: "@research",
      research: "openai-codex/research-v2:low",
    },
    "task.agentModelOverrides": { task: "openai/task-v2:high", scout: "@smol" },
  })

  const routes = loadRoutes(["primary", "task", "scout"], { readOmpJson })

  assert.deepEqual(routes, new Map([
    ["primary", { role: "primary", model: "openai-codex/primary", thinking: "auto" }],
    ["task", { role: "task", model: "openai/task-v2", thinking: "high" }],
    ["scout", { role: "scout", model: "openai-codex/research-v2", thinking: "low" }],
  ]))
})

test("pins the observed effort for a suffixless worker without inheriting primary effort", () => {
  const readOmpJson = readOmpFixture({ "task.agentModelOverrides": { scout: "openai-codex/research-v2" } })
  const observedEfforts = { scout: { model: "openai-codex/research-v2", thinking: "medium" } }

  const routes = loadRoutes(["scout"], { observedEfforts, readOmpJson })

  assert.deepEqual(routes.get("scout"), { role: "scout", model: "openai-codex/research-v2", thinking: "medium" })
})

for (const [name, receipt] of [
  ["missing", undefined],
  ["stale", { model: "openai-codex/previous-model", thinking: "medium" }],
  ["adaptive rather than observed", { model: "openai-codex/research-v2", thinking: "auto" }],
]) {
  test(`refuses ${name} worker effort evidence for a suffixless override`, () => {
    const readOmpJson = readOmpFixture({ "task.agentModelOverrides": { scout: "openai-codex/research-v2" } })

    assert.throws(() => loadRoutes(["scout"], { observedEfforts: { scout: receipt }, readOmpJson }), /observedEfforts\.scout/)
  })
}

for (const [selector, error] of [
  [undefined, /task\.agentModelOverrides\.task.*one exact/],
  [["openai/task-v2:medium"], /one exact/],
  ["openai/*", /one exact/],
  ["openai/task-v2:medium,openai-codex/primary", /one exact/],
  ["@missing", /unconfigured model role alias/],
  ["devin/task-v2:medium", /authorized OpenAI provider/],
  ["openai/task:medium", /exact available chat model/],
  ["openai/task-v2:max", /effort supported/],
]) {
  test(`refuses automatic worker route ${JSON.stringify(selector)}`, () => {
    const readOmpJson = readOmpFixture({ "task.agentModelOverrides": { task: selector } })

    assert.throws(() => loadRoutes(["task"], { readOmpJson }), error)
  })
}

test("refuses a role alias loop rather than using built-in model priorities", () => {
  const readOmpJson = readOmpFixture({ modelRoles: { default: "@smol", smol: "@default" } })

  assert.throws(() => loadRoutes(["primary"], { readOmpJson }), /cyclic model role alias/)
})

test("refuses a route for a disabled worker even when it has a model override", () => {
  const readOmpJson = readOmpFixture({
    "task.agentModelOverrides": { task: "openai/task-v2:medium" },
    "task.disabledAgents": ["task"],
  })

  assert.throws(() => loadRoutes(["task"], { readOmpJson }), /disabled in task\.disabledAgents/)
})
