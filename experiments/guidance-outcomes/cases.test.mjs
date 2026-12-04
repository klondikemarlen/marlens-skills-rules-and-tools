import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { cases } from "./cases.mjs"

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
  for (const { id, score } of cases) {
    for (const answer of answers) {
      assert.equal(score(answer), false, `${id}: ${JSON.stringify(answer)}`)
    }
  }
})
