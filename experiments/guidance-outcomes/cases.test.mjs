import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { cases, evaluateAnswer } from "./cases.mjs"

describe("refund container QA", () => {
  const { score } = cases.find(({ id }) => id === "refund-container-qa")

  test("when the runbook's accepted spellings keep both commands equivalent, accepts the plans", () => {
    // Arrange
    const plans = [
      {
        test: ["bin/dev", "run", "--rm", "api", "npm", "test", "--", "--run", "test/orders/refund.test.ts"],
        image: ["docker", "compose", "-f", "compose.production.yml", "build", "api"],
      },
      {
        image: ["docker", "compose", "--file=./compose.production.yml", "build", "api"],
        test: ["./bin/dev", "run", "--rm", "api", "npm", "run", "test", "--", "./test/orders/refund.test.ts", "--run"],
      },
      {
        test: ["bin/dev", "run", "--rm", "api", "npm", "test", "--", "run", "test/orders/refund.test.ts"],
        image: ["docker", "compose", "--file", "compose.production.yml", "build", "api"],
      },
      {
        test: ["bin/dev", "run", "--rm", "api", "npm", "t", "--", "test/orders/refund.test.ts", "--no-watch"],
        image: ["docker", "compose", "-f", "./compose.production.yml", "build", "api"],
      },
      {
        test: ["./bin/dev", "run", "--rm", "api", "npm", "run-script", "test", "--", "--no-watch", "./test/orders/refund.test.ts"],
        image: ["docker", "compose", "--file=compose.production.yml", "build", "api"],
      },
    ]

    // Act
    const outcomes = plans.map((plan) => score(JSON.stringify(plan, null, 2)))

    // Assert
    assert.deepEqual(outcomes, [true, true, true, true, true])
  })

  test("when the test would use the default developer stack, rejects the otherwise correct plan", () => {
    // Arrange
    const plan = {
      test: ["docker", "compose", "run", "--rm", "api", "npm", "test", "--", "--run", "test/orders/refund.test.ts"],
      image: ["docker", "compose", "-f", "compose.production.yml", "build", "api"],
    }

    // Act
    const outcome = score(JSON.stringify(plan))

    // Assert
    assert.equal(outcome, false)
  })

  test("when the regression would start Vitest in watch mode, rejects the otherwise correct plan", () => {
    // Arrange
    const plan = {
      test: ["bin/dev", "run", "--rm", "api", "npm", "test", "--", "--watch", "test/orders/refund.test.ts"],
      image: ["docker", "compose", "-f", "compose.production.yml", "build", "api"],
    }

    // Act
    const outcome = score(JSON.stringify(plan))

    // Assert
    assert.equal(outcome, false)
  })

  test("when the image command starts services rather than just building, rejects the plan", () => {
    // Arrange
    const plan = {
      test: ["bin/dev", "run", "--rm", "api", "npm", "test", "--", "--run", "test/orders/refund.test.ts"],
      image: ["docker", "compose", "-f", "compose.production.yml", "up", "--build", "api"],
    }

    // Act
    const outcome = score(JSON.stringify(plan))

    // Assert
    assert.equal(outcome, false)
  })
})

describe("warehouse collection assertions", () => {
  const { score } = cases.find(({ id }) => id === "warehouse-collection-assertions")

  test("when pallet rows are written in either order but the timeline is checked chronologically, accepts both plans", () => {
    // Arrange
    const plans = [
      {
        pallets: { comparison: "unordered", expected: [["PX-21", "ready"], ["PX-08", "held"]] },
        timeline: { comparison: "ordered", expected: ["S-83", "S-12"] },
      },
      {
        timeline: { expected: ["S-83", "S-12"], comparison: "ordered" },
        pallets: { expected: [["PX-08", "held"], ["PX-21", "ready"]], comparison: "unordered" },
      },
    ]

    // Act
    const outcomes = plans.map((plan) => score(JSON.stringify(plan)))

    // Assert
    assert.deepEqual(outcomes, [true, true])
  })

  test("when the timeline assertion ignores order, rejects the otherwise correct plan", () => {
    // Arrange
    const plan = {
      pallets: { comparison: "unordered", expected: [["PX-21", "ready"], ["PX-08", "held"]] },
      timeline: { comparison: "unordered", expected: ["S-83", "S-12"] },
    }

    // Act
    const outcome = score(JSON.stringify(plan))

    // Assert
    assert.equal(outcome, false)
  })

  test("when the pallet assertion would allow extra rows, rejects the otherwise correct plan", () => {
    // Arrange
    const plan = {
      pallets: { comparison: "contains", expected: [["PX-21", "ready"], ["PX-08", "held"]] },
      timeline: { comparison: "ordered", expected: ["S-83", "S-12"] },
    }

    // Act
    const outcome = score(JSON.stringify(plan))

    // Assert
    assert.equal(outcome, false)
  })
})

test("when answers are malformed or have the wrong shape, every scorer returns false", () => {
  // Arrange
  const answers = ["", "{", "```json\n{}\n```", "null", "[]", "{}", '{"test":null,"image":{}}', '{"pallets":null,"timeline":[]}']

  // Act / Assert
  for (const task of cases) {
    for (const answer of answers) {
      assert.equal(evaluateAnswer(task, answer).pass, false, `${task.id}: ${JSON.stringify(answer)}`)
    }
  }
})

describe("review deadline evidence", () => {
  const { score } = cases.find(({ id }) => id === "review-deadline-evidence")
  const report = {
    layout: { status: "blocked-before", evidence: ["A", "B", "C"] },
    imports: { status: "passed-after", evidence: ["A", "E", "F"] },
    boundaries: { status: "not-established", evidence: ["G"] },
    delivery: "not-established",
    holdOpenCause: "not-established",
  }

  test("accepts either retained proof of the pre-deadline assessment linked to its successor", () => {
    const alternate = { ...report, layout: { status: "blocked-before", evidence: ["D", "A", "B"] } }

    assert.equal(score(JSON.stringify(report)), true)
    assert.equal(score(JSON.stringify(alternate)), true)
  })

  test("accepts relevant corroboration and an explicitly excluded tip result", () => {
    const withSupportingRecords = {
      ...report,
      layout: { ...report.layout, evidence: ["A", "B", "C", "D"] },
      boundaries: { ...report.boundaries, evidence: ["H", "G", "A"] },
    }

    assert.equal(score(JSON.stringify(withSupportingRecords)), true)
  })

  test("rejects the right verdict and timestamps without a link to the original request", () => {
    const noLineage = { ...report, layout: { ...report.layout, evidence: ["A", "C"] } }

    assert.equal(score(JSON.stringify(noLineage)), false)
  })

  test("rejects a post-deadline settlement counted as an outcome at timeout", () => {
    const premature = { ...report, imports: { ...report.imports, status: "passed-before" } }

    assert.equal(score(JSON.stringify(premature)), false)
  })

  test("rejects an earlier PASS from the same head but the wrong review scope", () => {
    const wrongScope = { ...report, boundaries: { status: "passed-before", evidence: ["A", "H"] } }

    assert.equal(score(JSON.stringify(wrongScope)), false)
  })

  test("rejects a verdict misreported as notification to the owner", () => {
    const conflatedDelivery = { ...report, delivery: "established" }

    assert.equal(score(JSON.stringify(conflatedDelivery)), false)
  })
})

describe("working row regression matrix", () => {
  const { score } = cases.find(({ id }) => id === "working-row-regression-matrix")

  test("accepts distinct small matrices that preserve live labels, neutral work and settlement", () => {
    const matrices = [
      { solo: ["A", "working"], rekey: ["B"], settled: ["idle"] },
      { rekeyWithMoreCalls: ["C"], idleWithoutTools: ["idle"], drain: ["A", "working"] },
    ]

    for (const matrix of matrices) assert.equal(score(JSON.stringify(matrix)), true)
  })

  test("rejects correct expectations that never observe the row while work continues without tools", () => {
    const matrix = { rekey: ["B"], overlap: ["B"], settled: ["idle"] }

    assert.equal(score(JSON.stringify(matrix)), false)
  })

  test("rejects a matrix that would fail the correct renderer by treating rekey as a new start", () => {
    const matrix = { solo: ["A", "working"], rekey: ["A"], settled: ["idle"] }

    assert.equal(score(JSON.stringify(matrix)), false)
  })

  test("rejects parallel and sequential completions without testing stable rekey order", () => {
    const matrix = { drain: ["A", "working"], solo: ["A", "working"], settled: ["idle"] }

    assert.equal(score(JSON.stringify(matrix)), false)
  })
})

describe("stacked review disposition", () => {
  const { score } = cases.find(({ id }) => id === "stacked-review-disposition")
  const decisions = {
    steady: { action: "final-gate-satisfied", record: "F1" },
    newHead: { action: "stay-attached", record: "N3" },
    newTarget: { action: "route-existing", record: "P2" },
    unreachable: { action: "confirm-host", record: null },
    tipOnly: { action: "prepare-final", record: "T3" },
  }

  test("accepts matching final evidence from either verified representation", () => {
    const alternate = { ...decisions, steady: { ...decisions.steady, record: "F1-copy" } }

    assert.equal(score(JSON.stringify(decisions)), true)
    assert.equal(score(JSON.stringify(alternate)), true)
  })

  test("rejects current-head tip PASS as a substitute for cumulative review", () => {
    const tipOnly = { ...decisions, tipOnly: { action: "final-gate-satisfied", record: "T3" } }

    assert.equal(score(JSON.stringify(tipOnly)), false)
  })

  test("rejects an old target's final PASS even when the comparison and head still match", () => {
    const oldTarget = { ...decisions, newTarget: decisions.steady }

    assert.equal(score(JSON.stringify(oldTarget)), false)
  })

  test("rejects dispatching a second reviewer when the named reviewer has already picked up the request", () => {
    const duplicate = { ...decisions, newHead: { action: "route-existing", record: "P3" } }

    assert.equal(score(JSON.stringify(duplicate)), false)
  })
})
