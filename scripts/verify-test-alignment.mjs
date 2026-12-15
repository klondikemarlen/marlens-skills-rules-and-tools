import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { runVerification } from "../verifications/test-alignment.mjs"
import registerPrScopeTests from "./verify-test-alignment-pr-scope.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const verifierPath =
  process.env.MARLENS_TEST_ALIGNMENT_ENTRY ?? path.join(root, "verifications/test-alignment.mjs")

const guidance = `<!-- marlens-test-alignment: test-name-when -->
<!-- marlens-test-alignment: arrange-act-assert -->
<!-- marlens-test-alignment: one-direct-expect -->
<!-- marlens-test-alignment: no-mock-calls -->
<!-- marlens-test-alignment: describe-file-class-method -->
`

const alignedTest = `describe('widget.test.ts', () => {
  describe('Widget', () => {
    describe('save', () => {
      it('when the widget is valid, saves the widget', () => {
        // Arrange
        const widget = createWidget();

        // Act
        const saved = save(widget);

        // Assert
        expect(saved).toEqual(widget);
      });
    });
  });
});
`

test("when the PR base is unavailable, the CLI blocks shell continuation", (t) => {
  const cliBlockedProject = createProject()
  t.after(() => rmSync(cliBlockedProject, { recursive: true, force: true }))

  // The standalone CLI keeps BLOCKED evidence and fails closed for shell gates.
  const blockedCli = runStandalone(cliBlockedProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "missing-pr-base",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
  })
  assert.equal(blockedCli.status, 1)
  const blockedResult = standaloneResult(blockedCli)
  assert.equal(blockedResult.status, "BLOCKED")
  assert.match(blockedResult.nextCheck, /accessible PR base ref/u)

  const continuationPath = path.join(cliBlockedProject, "continued")
  const shellContinuation = spawnSync(
    "sh",
    ["-c", `node "$1" && printf reached > "$2"`, "test", verifierPath, continuationPath],
    {
      cwd: cliBlockedProject,
      encoding: "utf8",
      env: {
        ...process.env,
        MARLENS_TEST_ALIGNMENT_BASE: "missing-pr-base",
        OMP_VERIFIER_CHANGED_PATHS: undefined,
      },
    }
  )
  assert.equal(shellContinuation.status, 1)
  assert.equal(JSON.parse(shellContinuation.stdout).status, "BLOCKED")
  assert.equal(existsSync(continuationPath), false)
})

test("when a failing branch test is corrected, the CLI changes from FAIL to PASS", (t) => {
  const failingCliProject = createProject()
  t.after(() => rmSync(failingCliProject, { recursive: true, force: true }))

  write(failingCliProject, "tests/README.md", guidance)
  write(failingCliProject, "tests/widget.test.ts", alignedTest)
  commit(failingCliProject, "baseline")
  git(failingCliProject, ["switch", "--quiet", "-c", "feature"])
  write(
    failingCliProject,
    "tests/widget.test.ts",
    "test('saves widget', () => { expect(true).toEqual(true) })\n"
  )

  const failingCli = runStandalone(failingCliProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
  })
  assert.equal(failingCli.status, 1)
  assert.equal(standaloneResult(failingCli).status, "FAIL")

  write(failingCliProject, "tests/widget.test.ts", `${alignedTest}\n// Corrected on branch.\n`)
  const passingCli = runStandalone(failingCliProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
  })
  assert.equal(passingCli.status, 0)
  assert.equal(standaloneResult(passingCli).status, "PASS")
})

test("when synchronous test options are supplied, the CLI accepts the callback", (t) => {
  const failingCliProject = createProject()
  t.after(() => rmSync(failingCliProject, { recursive: true, force: true }))

  write(failingCliProject, "tests/README.md", guidance)
  write(failingCliProject, "tests/widget.test.ts", alignedTest)
  commit(failingCliProject, "baseline")
  git(failingCliProject, ["switch", "--quiet", "-c", "feature"])
  write(
    failingCliProject,
    "tests/README.md",
    `<!-- marlens-test-alignment: test-name-when -->
<!-- marlens-test-alignment: arrange-act-assert -->
`
  )

  write(
    failingCliProject,
    "tests/widget.test.ts",
    `test("when a synchronous option is supplied, reads the value", { skip: false }, () => {
  // Arrange
  const input = 1;

  // Act
  const result = input + 1;

  // Assert
  expect(result).toBe(2);
});
`
  )
  const synchronousOptionsCli = runStandalone(failingCliProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
  })
  assert.equal(synchronousOptionsCli.status, 0)
  assert.equal(standaloneResult(synchronousOptionsCli).status, "PASS")
})

test("when asynchronous test options are supplied, the CLI accepts the callback", (t) => {
  const failingCliProject = createProject()
  t.after(() => rmSync(failingCliProject, { recursive: true, force: true }))

  write(failingCliProject, "tests/README.md", guidance)
  write(failingCliProject, "tests/widget.test.ts", alignedTest)
  commit(failingCliProject, "baseline")
  git(failingCliProject, ["switch", "--quiet", "-c", "feature"])
  write(
    failingCliProject,
    "tests/README.md",
    `<!-- marlens-test-alignment: test-name-when -->
<!-- marlens-test-alignment: arrange-act-assert -->
`
  )

  write(
    failingCliProject,
    "tests/widget.test.ts",
    `test("when an asynchronous option is supplied, reads the value", { skip: false }, async () => {
  // Arrange
  const input = 1;

  // Act
  const result = await Promise.resolve(input + 1);

  // Assert
  expect(result).toBe(2);
});
`
  )
  const asynchronousOptionsCli = runStandalone(failingCliProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
  })
  assert.equal(asynchronousOptionsCli.status, 0)
  assert.equal(standaloneResult(asynchronousOptionsCli).status, "PASS")
})

test("when a parameterized test has a timeout, the CLI retains its callback", (t) => {
  const failingCliProject = createProject()
  t.after(() => rmSync(failingCliProject, { recursive: true, force: true }))

  write(failingCliProject, "tests/README.md", guidance)
  write(failingCliProject, "tests/widget.test.ts", alignedTest)
  commit(failingCliProject, "baseline")
  git(failingCliProject, ["switch", "--quiet", "-c", "feature"])
  write(
    failingCliProject,
    "tests/README.md",
    `<!-- marlens-test-alignment: test-name-when -->
<!-- marlens-test-alignment: arrange-act-assert -->
`
  )

  write(
    failingCliProject,
    "tests/widget.test.ts",
    `test.each([2])("when a row is supplied, keeps its callback", (input) => {
  // Arrange
  const value = input;

  // Act
  const result = value;

  // Assert
  expect(result).toBe(2);
}, 100);
`
  )
  const parameterizedTimeoutCli = runStandalone(failingCliProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
  })
  assert.equal(parameterizedTimeoutCli.status, 0)
  assert.equal(standaloneResult(parameterizedTimeoutCli).status, "PASS")
})

test("when a modified test has a timeout, the CLI retains its callback", (t) => {
  const failingCliProject = createProject()
  t.after(() => rmSync(failingCliProject, { recursive: true, force: true }))

  write(failingCliProject, "tests/README.md", guidance)
  write(failingCliProject, "tests/widget.test.ts", alignedTest)
  commit(failingCliProject, "baseline")
  git(failingCliProject, ["switch", "--quiet", "-c", "feature"])
  write(
    failingCliProject,
    "tests/README.md",
    `<!-- marlens-test-alignment: test-name-when -->
<!-- marlens-test-alignment: arrange-act-assert -->
`
  )

  write(
    failingCliProject,
    "tests/widget.test.ts",
    `test.skip("when a test is skipped, keeps its callback", () => {
  // Arrange
  const value = 2;

  // Act
  const result = value;

  // Assert
  expect(result).toBe(2);
}, 100);
`
  )
  const modifiedTimeoutCli = runStandalone(failingCliProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
  })
  assert.equal(modifiedTimeoutCli.status, 0)
  assert.equal(standaloneResult(modifiedTimeoutCli).status, "PASS")
})

test("when an options callback omits Act, the CLI reports FAIL", (t) => {
  const failingCliProject = createProject()
  t.after(() => rmSync(failingCliProject, { recursive: true, force: true }))

  write(failingCliProject, "tests/README.md", guidance)
  write(failingCliProject, "tests/widget.test.ts", alignedTest)
  commit(failingCliProject, "baseline")
  git(failingCliProject, ["switch", "--quiet", "-c", "feature"])
  write(
    failingCliProject,
    "tests/README.md",
    `<!-- marlens-test-alignment: test-name-when -->
<!-- marlens-test-alignment: arrange-act-assert -->
`
  )

  write(
    failingCliProject,
    "tests/widget.test.ts",
    `test("when the Act phase is missing, reports a violation", { skip: false }, () => {
  // Arrange
  const value = 2;

  // Assert
  expect(value).toBe(2);
});
`
  )
  const missingOptionPhaseCli = runStandalone(failingCliProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
  })
  assert.equal(missingOptionPhaseCli.status, 1)
  assert.equal(standaloneResult(missingOptionPhaseCli).status, "FAIL")
})

test("when an options callback orders phases incorrectly, the CLI reports FAIL", (t) => {
  const failingCliProject = createProject()
  t.after(() => rmSync(failingCliProject, { recursive: true, force: true }))

  write(failingCliProject, "tests/README.md", guidance)
  write(failingCliProject, "tests/widget.test.ts", alignedTest)
  commit(failingCliProject, "baseline")
  git(failingCliProject, ["switch", "--quiet", "-c", "feature"])
  write(
    failingCliProject,
    "tests/README.md",
    `<!-- marlens-test-alignment: test-name-when -->
<!-- marlens-test-alignment: arrange-act-assert -->
`
  )

  write(
    failingCliProject,
    "tests/widget.test.ts",
    `test("when the phases are out of order, reports a violation", { skip: false }, () => {
  // Act
  const value = 2;

  // Arrange
  const input = value;

  // Assert
  expect(input).toBe(2);
});
`
  )
  const outOfOrderOptionPhasesCli = runStandalone(failingCliProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
  })
  assert.equal(outOfOrderOptionPhasesCli.status, 1)
  assert.equal(standaloneResult(outOfOrderOptionPhasesCli).status, "FAIL")
})

test("when one handler's exact call sequence is compared directly, the local rule allows it", (t) => {
  const project = createProject()
  t.after(() => rmSync(project, { recursive: true, force: true }))
  write(project, "README.md", "<!-- marlens-test-alignment: no-mock-calls -->\n")
  write(
    project,
    "tests/delivery.test.ts",
    `test("when processing a shipment, notifies the handler in delivery order", () => {
  // Arrange
  const deliverySpy = vi.fn()

  // Act
  processShipment(deliverySpy)

  // Assert
  expect(deliverySpy.mock.calls).toEqual([["accepted"], ["dispatched"]])
})
`
  )

  const result = runStandalone(project, {
    OMP_VERIFIER_CHANGED_PATHS: JSON.stringify(["tests/delivery.test.ts"]),
  })
  assert.equal(standaloneResult(result).status, "PASS")
})

test("when call histories are bundled, projected or matched partially, the local rule rejects them", (t) => {
  const project = createProject()
  t.after(() => rmSync(project, { recursive: true, force: true }))
  write(project, "README.md", "<!-- marlens-test-alignment: no-mock-calls -->\n")

  const assertions = [
    `expect([...deliverySpy.mock.calls, ...auditSpy.mock.calls]).toEqual([["sent"], ["recorded"]])`,
    `expect(deliverySpy.mock.calls.map(([event]) => event)).toEqual(["sent"])`,
    `expect(deliverySpy.mock.calls).toEqual(expect.arrayContaining([["sent"]]))`,
    `expect(deliverySpy.mock.calls).not.toEqual([["sent"]])`,
    `expect(deliverySpy.mock.calls).toEqual([[auditSpy["mock"]["calls"]]])`,
    'expect(deliverySpy.mock.calls).toEqual([[auditSpy.mock[`calls`]]])',
  ]
  for (const assertion of assertions) {
    write(
      project,
      "tests/delivery.test.ts",
      `test("when processing a shipment, reports the observed effects", () => {
  // Arrange
  const deliverySpy = vi.fn()
  const auditSpy = vi.fn()

  // Act
  processShipment(deliverySpy, auditSpy)

  // Assert
  ${assertion}
})
`
    )
    const result = runVerification(project, {
      OMP_VERIFIER_CHANGED_PATHS: JSON.stringify(["tests/delivery.test.ts"]),
    })
    assert.equal(result.status, "FAIL", assertion)
    assert.match(result.evidence, /marlens-test-alignment: no-mock-calls/u, assertion)
  }
})

test("when a branch test becomes misaligned, every rule and CLI failure is reported", (t) => {
  const project = createProject()
  t.after(() => rmSync(project, { recursive: true, force: true }))

  write(project, "tests/README.md", guidance)
  write(project, "tests/widget.test.ts", alignedTest)
  commit(project, "baseline")
  git(project, ["switch", "--quiet", "-c", "feature"])
  write(project, "tests/widget.test.ts", `${alignedTest}\n// Changed on this branch.\n`)
  commit(project, "aligned test change")

  const aligned = runVerification(project, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(aligned.status, "PASS")
  assert.match(aligned.evidence, /tests\/widget\.test\.ts/)

  write(
    project,
    "tests/widget.test.ts",
    `describe('widget.test.ts', () => {
  test('saves widget', () => {
    expect(save.mock.calls).toEqual([]);
    expect(true).toEqual(true);
  });

  it.only('returns its state', function () {
    expect(state).toEqual('ready');
    expect(result).toEqual(state);
    expect(complete).toBe(true);
  });

  it('waits for completion', done => {
    expect(complete).toBe(true);
    expect(done).toBeDefined();
  });

  it.each([[true]])('reports parameterized cases', () => {
    expect(complete).toBe(true);
    expect(result).toEqual('ready');
  });
});
`
  )
  commit(project, "misaligned test change")

  const misaligned = runVerification(project, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(misaligned.status, "FAIL")
  assert.match(misaligned.evidence, /tests\/widget\.test\.ts:2/)
  assert.match(misaligned.evidence, /marlens-test-alignment: test-name-when/)
  assert.match(misaligned.evidence, /marlens-test-alignment: arrange-act-assert/)
  assert.match(misaligned.evidence, /marlens-test-alignment: one-direct-expect/)
  assert.match(
    misaligned.evidence,
    /test "saves widget" contains 2 direct `expect\(\.\.\.\)` calls/
  )
  assert.match(
    misaligned.evidence,
    /test "returns its state" contains 3 direct `expect\(\.\.\.\)` calls/
  )
  assert.match(
    misaligned.evidence,
    /test "waits for completion" contains 2 direct `expect\(\.\.\.\)` calls/
  )
  assert.match(
    misaligned.evidence,
    /test "reports parameterized cases" contains 2 direct `expect\(\.\.\.\)` calls/
  )
  assert.match(misaligned.evidence, /marlens-test-alignment: no-mock-calls/)
  assert.match(misaligned.evidence, /marlens-test-alignment: describe-file-class-method/)
  assert.match(misaligned.nextCheck, /Rename the test/)
  assert.throws(
    () =>
      execFileSync(process.execPath, [path.join(root, "verifications/test-alignment.mjs")], {
        cwd: project,
        encoding: "utf8",
        env: { ...process.env, MARLENS_TEST_ALIGNMENT_BASE: "main" },
      }),
    (error) => error.status === 1
  )
})

test("when source-aligned suites opt into optional methods, only changed source suites need both levels", (t) => {
  const project = createProject()
  t.after(() => rmSync(project, { recursive: true, force: true }))

  const sourceOnlyPath = "web/tests/components/WidgetEditor.test.ts"
  const subjectOnlyPath = "web/tests/components/WidgetPreview.test.ts"
  const untouchedPath = "web/tests/components/WidgetList.test.ts"
  const featurePath = "web/tests/features/widget-editing.test.ts"
  const testCase = `  test("when the name changes, saves the new name", () => {
    // Arrange
    const widget = createWidget()

    // Act
    const saved = renameWidget(widget, "New name")

    // Assert
    expect(saved.name).toBe("New name")
  })
`
  const sourceOnly = `describe("web/src/components/WidgetEditor.vue", () => {
  // A commented-out describe("WidgetEditor", () => { is not a suite.
${testCase}})
`
  const subjectOnly = `describe("WidgetPreview", () => {
${testCase}})
`
  const feature = `describe("widget editing", () => {
${testCase}})
`
  const changedSuites = [
    [sourceOnlyPath, sourceOnly],
    [subjectOnlyPath, subjectOnly],
    [featurePath, feature],
  ]

  write(project, "web/tests/README.md", "Source-aligned suites use a source path and subject.\n")
  for (const [testPath, contents] of changedSuites) write(project, testPath, contents)
  write(project, untouchedPath, subjectOnly.replace("WidgetPreview", "WidgetList"))
  commit(project, "baseline")
  git(project, ["switch", "--quiet", "-c", "feature"])
  for (const [testPath, contents] of changedSuites) {
    write(project, testPath, `${contents}// Changed at the PR head.\n`)
  }
  commit(project, "touch only the selected suites")

  const environment = {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
    OMP_VERIFIER_CHANGED_PATHS: undefined,
    OMP_VERIFIER_PR_SCOPE: undefined,
  }

  const proseOnly = runStandalone(project, environment)
  assert.equal(proseOnly.status, 0)
  assert.equal(standaloneResult(proseOnly).status, "PASS")

  const localReadme = "web/tests/components/README.md"
  write(project, localReadme, "<!-- marlens-test-alignment: describe-file-class-method method-optional -->\n")

  const missingLevels = runStandalone(project, environment)
  assert.equal(missingLevels.status, 1)

  const findings = standaloneResult(missingLevels).evidence.split("\n")
  assert.deepEqual(findings.map((finding) => finding.split(":")[0]), [
    sourceOnlyPath,
    subjectOnlyPath,
  ])
  for (const finding of findings) {
    assert.ok(finding.includes("is not nested under source-file and subject `describe` blocks"))
    assert.ok(finding.includes(`${localReadme}:1 (\`marlens-test-alignment: describe-file-class-method method-optional\`)`))
  }

  write(project, sourceOnlyPath, `describe("web/src/components/WidgetEditor.vue", () => {
  describe("WidgetEditor", () => {
${testCase}  })
})
`)
  write(project, subjectOnlyPath, `describe("web/src/components/WidgetPreview.vue", () => {
${subjectOnly}})
`)

  const corrected = runStandalone(project, environment)
  assert.equal(corrected.status, 0)
  const correctionEvidence = standaloneResult(corrected)
  assert.equal(correctionEvidence.status, "PASS")
  for (const [testPath] of changedSuites) assert.ok(correctionEvidence.evidence.includes(testPath))
  assert.ok(!correctionEvidence.evidence.includes(untouchedPath))

  write(project, localReadme, "<!-- marlens-test-alignment: describe-file-class-method -->\n")
  const methodRequired = runStandalone(project, environment)
  assert.equal(methodRequired.status, 1)
  assert.match(standaloneResult(methodRequired).evidence, /is not nested under file, class, and method/u)
})

test("when automatic selection changes, only the selected test contributes evidence", (t) => {
  const automaticScopeProject = createProject()
  t.after(() => rmSync(automaticScopeProject, { recursive: true, force: true }))

  write(automaticScopeProject, "tests/README.md", guidance)
  write(automaticScopeProject, "tests/current.test.ts", alignedTest)
  write(
    automaticScopeProject,
    "tests/legacy.test.ts",
    "test('legacy test', () => { expect(true).toEqual(true) })\n"
  )

  const currentPaths = JSON.stringify(["tests/current.test.ts"])
  const scopedPassing = runVerification(automaticScopeProject, {
    OMP_VERIFIER_CHANGED_PATHS: currentPaths,
  })
  assert.equal(scopedPassing.status, "PASS")
  assert.match(scopedPassing.evidence, /tests\/current\.test\.ts/u)

  const legacyPaths = JSON.stringify(["tests/legacy.test.ts"])
  const scopedFailing = runVerification(automaticScopeProject, {
    OMP_VERIFIER_CHANGED_PATHS: legacyPaths,
  })
  assert.equal(scopedFailing.status, "FAIL")
  assert.match(scopedFailing.evidence, /tests\/legacy\.test\.ts/u)
  assert.doesNotMatch(scopedFailing.evidence, /tests\/current\.test\.ts/u)
})

registerPrScopeTests({ createProject, write, git, commit, runStandalone, standaloneResult })

test("when local guidance is absent, changed tests still use the shared baseline", (t) => {
  const noGuidanceProject = createProject()
  t.after(() => rmSync(noGuidanceProject, { recursive: true, force: true }))

  write(noGuidanceProject, "tests/widget.test.ts", alignedTest)
  commit(noGuidanceProject, "baseline")
  git(noGuidanceProject, ["switch", "--quiet", "-c", "feature"])
  write(
    noGuidanceProject,
    "tests/widget.test.ts",
    `it('saves widget', () => {
  expect(saved).toEqual(widget);
  expect(result).toEqual(saved);
});
`
  )
  commit(noGuidanceProject, "test without guidance")

  const baseline = runVerification(noGuidanceProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(baseline.status, "FAIL")
  assert.match(baseline.evidence, /shared baseline:1/)
  assert.match(baseline.evidence, /marlens-test-alignment: test-name-when/)
  assert.match(baseline.evidence, /marlens-test-alignment: arrange-act-assert/)
})

test("when only production code changes, unrelated verifier configuration remains accepted", (t) => {
  const nonTestProject = createProject()
  t.after(() => rmSync(nonTestProject, { recursive: true, force: true }))

  write(nonTestProject, "src/widget.ts", "export const widget = 1;\n")
  commit(nonTestProject, "baseline")
  git(nonTestProject, ["switch", "--quiet", "-c", "feature"])
  write(nonTestProject, "src/widget.ts", "export const widget = 2;\n")
  commit(nonTestProject, "non-test change")

  const noTests = runVerification(nonTestProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(noTests.status, "PASS")
  assert.match(noTests.summary, /No changed test files/)

  write(
    nonTestProject,
    ".marlens-verifications.json",
    JSON.stringify({
      defaultFunctionExports: { paths: ["src/**/*.ts"] },
    })
  )
  assert.equal(
    runVerification(nonTestProject, { MARLENS_TEST_ALIGNMENT_BASE: "main" }).status,
    "PASS"
  )
})

test("when a branch adds an untracked test, verification includes its violations", (t) => {
  const untrackedTestProject = createProject()
  t.after(() => rmSync(untrackedTestProject, { recursive: true, force: true }))

  write(untrackedTestProject, "README.md", guidance)
  commit(untrackedTestProject, "baseline")
  git(untrackedTestProject, ["switch", "--quiet", "-c", "feature"])
  write(
    untrackedTestProject,
    "tests/untracked.test.ts",
    `it('saves widget', () => {
  expect(save.mock.calls).toEqual([]);
  expect(true).toEqual(true);
});
`
  )

  const untracked = runVerification(untrackedTestProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(untracked.status, "FAIL")
  assert.match(untracked.evidence, /tests\/untracked\.test\.ts:1/)
})

test("when local comments request multiple expectations, the shared assertion policy still applies", (t) => {
  const exemptionProject = createProject()
  t.after(() => rmSync(exemptionProject, { recursive: true, force: true }))

  write(exemptionProject, "README.md", "# Assertion policy scope\n")
  commit(exemptionProject, "baseline")
  git(exemptionProject, ["switch", "--quiet", "-c", "feature"])
  const coupledInvariantTest = `test('when a transfer fails, rolls back both balances', async () => {
  // Arrange
  const sourceAccount = await createAccount({ balance: 10 });
  const destinationAccount = await createAccount({ balance: 20 });

  // Act
  await failTransfer(sourceAccount, destinationAccount);

  // Assert
  expect(await reload(sourceAccount)).toEqual({ balance: 10 });
  expect(await reload(destinationAccount)).toEqual({ balance: 20 });
});
`
  write(exemptionProject, "tests/transfer.test.ts", coupledInvariantTest)

  const defaultPolicy = runVerification(exemptionProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(defaultPolicy.status, "FAIL")
  assert.match(
    defaultPolicy.evidence,
    /contains 2 direct `expect\(\.\.\.\)` calls; expected exactly 1/u
  )
  assert.match(defaultPolicy.evidence, /source shared baseline:1/u)

  write(exemptionProject, "tests/README.md", "<!-- marlens-test-alignment: one-direct-expect -->\n")
  const localPolicy = runVerification(exemptionProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(localPolicy.status, "FAIL")
  assert.match(localPolicy.evidence, /source shared baseline:1/u)

  write(
    exemptionProject,
    "tests/transfer.test.ts",
    coupledInvariantTest.replace(
      "  // Assert",
      "  // Assert\n  // marlens-test-alignment: allow-multiple-expects -- Both balances prove atomic rollback."
    )
  )
  const exempt = runVerification(exemptionProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(exempt.status, "FAIL")

  write(
    exemptionProject,
    "tests/transfer.test.ts",
    coupledInvariantTest.replace(
      "  // Assert",
      "  // Assert\n  // marlens-test-alignment: allow-multiple-expects"
    )
  )
  assert.equal(
    runVerification(exemptionProject, { MARLENS_TEST_ALIGNMENT_BASE: "main" }).status,
    "FAIL"
  )
})

for (const [scenario, assertions, expectedStatus, expectedCount] of [
  ["no assertion", "const result = 1;", "FAIL", 0],
  [
    "only factories and counters",
    "expect.any(Number); expect.anything(); expect.objectContaining({ id: 7 }); expect.assertions(1); expect.hasAssertions();",
    "FAIL",
    0,
  ],
  [
    "one assertion with factories",
    "expect(result).toEqual(expect.objectContaining({ id: expect.any(Number), value: expect.anything() }));",
    "PASS",
  ],
  [
    "strings comments and regex",
    String.raw`const text = "expect(result)"; const pattern = /expect\(result\)/; /* expect(other) */ expect(result).toBe(1);`,
    "PASS",
  ],
  ["template expression", "const text = `value: ${expect(result).toBe(1)}`;", "PASS"],
  ["two assertions", "expect(result).toBe(1); expect(result).toBeDefined();", "FAIL", 2],
  ["native import without assertions", "const value = result;", "FAIL", 0],
  ["native assertions", "assert.equal(result, 1); assert.ok(result);", "PASS"],
  [
    "mixed native and multiple expectations",
    "assert.ok(result); expect(result).toBe(1); expect(result).toBeDefined();",
    "FAIL",
    2,
  ],
]) {
  test(`when parsing ${scenario}, counts only assertion calls`, (t) => {
    const exemptionProject = createProject()
    t.after(() => rmSync(exemptionProject, { recursive: true, force: true }))
    write(exemptionProject, "tests/README.md", "<!-- marlens-test-alignment: one-direct-expect -->\n")
  
    write(
      exemptionProject,
      "tests/count.test.ts",
      `import assert from "node:assert/strict";
  test("when ${scenario}, checks the result", () => {
  // Arrange
  const input = 1;
  // Act
  const result = input;
  // Assert
  ${assertions}
  });
  `
    )
    const serializedPaths = JSON.stringify(["tests/count.test.ts"])
    const checked = runVerification(exemptionProject, {
      OMP_VERIFIER_CHANGED_PATHS: serializedPaths,
    })
    assert.equal(checked.status, expectedStatus, `${scenario}: ${checked.evidence}`)
    if (expectedCount !== undefined) {
      assert.ok(checked.evidence.includes(`contains ${expectedCount} direct \`expect(...)\` calls`))
    }
  })
}

test("when independent worksheet saves assert concrete spy payloads, both scenarios pass", (t) => {
  const exemptionProject = createProject()
  t.after(() => rmSync(exemptionProject, { recursive: true, force: true }))
  write(exemptionProject, "tests/README.md", "<!-- marlens-test-alignment: one-direct-expect -->\n")

  // Independent saves remain separate scenarios with API spies and concrete payloads.
  write(
    exemptionProject,
    "tests/saves.test.ts",
    `test("when the first worksheet is saved, sends its payload", async () => {
  // Arrange
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ id: 7, hours: 4 });
  const worksheet = createWorksheet({ id: 7, hours: 4 });
  // Act
  await worksheet.save();
  // Assert
  expect(patch).toHaveBeenCalledExactlyOnceWith("/worksheets/7", { hours: 4 });
});
test("when a saved worksheet changes, sends the second payload", async () => {
  // Arrange
  const patch = vi.spyOn(api, "patch").mockResolvedValue({ id: 7, hours: 4 });
  const worksheet = createWorksheet({ id: 7, hours: 4 });
  await worksheet.save();
  patch.mockClear();
  worksheet.hours = 8;
  // Act
  await worksheet.save();
  // Assert
  expect(patch).toHaveBeenCalledExactlyOnceWith("/worksheets/7", { hours: 8 });
});
`
  )
  const serializedPaths = JSON.stringify(["tests/saves.test.ts"])
  const focusedSaves = runVerification(exemptionProject, {
    OMP_VERIFIER_CHANGED_PATHS: serializedPaths,
  })
  assert.equal(focusedSaves.status, "PASS", focusedSaves.evidence)
})

for (const [testPath, expectedStatus] of [
    ["tests/controllers/widgets.test.ts", "PASS"],
    ["tests/controller/widgets.test.ts", "PASS"],
    ["tests/widgets.controller.test.ts", "PASS"],
    ["tests/widgets-controller.spec.ts", "PASS"],
    ["tests/widgets_controller.test.ts", "PASS"],
    ["tests/WidgetsController.test.ts", "PASS"],
    ["tests/controller-client/widgets.test.ts", "FAIL"],
    ["tests/controller.test.ts", "FAIL"],
    ["tests/http-response.test.ts", "FAIL"],
    ["tests/services/widgets.test.ts", "FAIL"],
  ]) {
  test(`when the path is ${testPath}, applies the controller assertion exception precisely`, (t) => {
    const exemptionProject = createProject()
    t.after(() => rmSync(exemptionProject, { recursive: true, force: true }))
    write(exemptionProject, "tests/README.md", "<!-- marlens-test-alignment: one-direct-expect -->\n")
  
    write(
      exemptionProject,
      testPath,
      `test("when a widget is requested, returns its status and body", async () => {
  // Arrange
  const widget = await createWidget({ id: 7 });
  // Act
  const response = await request(app).get("/widgets/7");
  // Assert
  expect(response.status).toBe(200);
  expect(response.body).toEqual({ id: widget.id });
  });
  `
    )
    const serializedPaths = JSON.stringify([testPath])
    const controllerScope = runVerification(exemptionProject, {
      OMP_VERIFIER_CHANGED_PATHS: serializedPaths,
    })
    assert.equal(controllerScope.status, expectedStatus, `${testPath}: ${controllerScope.evidence}`)
  })
}

for (const nativeImport of [
    'import * as nativeAssert from "node:assert";',
    'const nativeAssert = require("node:assert/strict");',
    'import { equal as nativeEqual } from "node:assert/strict";',
    'const { equal: nativeEqual } = require("node:assert");',
  ]) {
  test(`when native assertions use ${nativeImport}, preserves multiple native calls`, (t) => {
    const exemptionProject = createProject()
    t.after(() => rmSync(exemptionProject, { recursive: true, force: true }))
    write(exemptionProject, "tests/README.md", "<!-- marlens-test-alignment: one-direct-expect -->\n")
  
    const nativeCalls = nativeImport.includes("nativeEqual")
      ? "nativeEqual(result, 1); nativeEqual(typeof result, 'number');"
      : "nativeAssert.equal(result, 1); nativeAssert.ok(result);"
    write(
      exemptionProject,
      "tests/native.test.ts",
      `${nativeImport}
  test("when native assertions are used, retains the framework", () => {
  // Arrange
  const input = 1;
  // Act
  const result = input;
  // Assert
  ${nativeCalls}
  });
  `
    )
    const serializedPaths = JSON.stringify(["tests/native.test.ts"])
    const nativeResult = runVerification(exemptionProject, {
      OMP_VERIFIER_CHANGED_PATHS: serializedPaths,
    })
    assert.equal(nativeResult.status, "PASS", nativeResult.evidence)
  })
}

test("when a legacy suppression applies, current test violations remain visible", (t) => {
  const suppressionProject = createProject()
  t.after(() => rmSync(suppressionProject, { recursive: true, force: true }))

  write(
    suppressionProject,
    ".marlens-verifications.json",
    JSON.stringify({
      suppressions: [
        {
          id: "marlens-rules:test-alignment",
          path: "tests/legacy",
          reason: "Legacy tests are being migrated separately.",
          expiresOn: "2099-01-01",
        },
      ],
    })
  )
  write(suppressionProject, "tests/legacy/widget.test.ts", alignedTest)
  write(suppressionProject, "tests/current/widget.test.ts", alignedTest)
  commit(suppressionProject, "baseline")
  git(suppressionProject, ["switch", "--quiet", "-c", "feature"])
  write(
    suppressionProject,
    "tests/legacy/widget.test.ts",
    `it('legacy widget', () => {
  expect(saved).toEqual(widget);
  expect(result).toEqual(saved);
});
`
  )
  commit(suppressionProject, "suppressed legacy test")

  const suppressedPass = runVerification(suppressionProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(suppressedPass.status, "PASS")
  assert.match(suppressedPass.evidence, /tests\/legacy\/widget\.test\.ts/)
  assert.match(suppressedPass.evidence, /Legacy tests are being migrated separately/)

  write(
    suppressionProject,
    "tests/current/widget.test.ts",
    `it('current widget', () => {
  expect(saved).toEqual(widget);
  expect(result).toEqual(saved);
});
`
  )
  commit(suppressionProject, "scoped suppression")

  const suppression = runVerification(suppressionProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(suppression.status, "FAIL")
  assert.match(suppression.evidence, /shared baseline:1/)
  assert.match(
    suppression.evidence,
    /Suppressed marlens-rules:test-alignment for tests\/legacy\/widget\.test\.ts/
  )
  assert.match(suppression.evidence, /Legacy tests are being migrated separately/)
})

test("when suppression metadata omits a reason, verification is BLOCKED", (t) => {
  const invalidSuppressionProject = createProject()
  t.after(() => rmSync(invalidSuppressionProject, { recursive: true, force: true }))

  write(invalidSuppressionProject, "tests/widget.test.ts", alignedTest)
  commit(invalidSuppressionProject, "baseline")
  git(invalidSuppressionProject, ["switch", "--quiet", "-c", "feature"])
  write(
    invalidSuppressionProject,
    ".marlens-verifications.json",
    JSON.stringify({
      suppressions: [{ id: "marlens-rules:test-alignment", path: "tests" }],
    })
  )
  write(
    invalidSuppressionProject,
    "tests/widget.test.ts",
    `${alignedTest}\n// Changed on this branch.\n`
  )

  const invalidSuppression = runVerification(invalidSuppressionProject, {
    MARLENS_TEST_ALIGNMENT_BASE: "main",
  })
  assert.equal(invalidSuppression.status, "BLOCKED")
  assert.match(invalidSuppression.evidence, /reason must be a non-empty string/)
})

for (const [phases, expectedStatus] of [
    ["// Arrange\nconst response = makeResponse();\n// Act / Assert", "PASS"],
    ["// Arrange\nconst response = makeResponse();\n// Act and Assert", "PASS"],
    ["// Arrange\nconst response = makeResponse();\n// Act & Assert", "PASS"],
    ["/* Arrange */\nconst response = makeResponse();\n/* Act & Assert */", "PASS"],
    ["// Arrange\nconst response = makeResponse();\n// Act\n// Assert", "PASS"],
    ["// Act / Assert\nconst response = makeResponse();\n// Arrange", "FAIL"],
    ["// Arrange\nconst response = makeResponse();\n// Act", "FAIL"],
    ["// Act & Assert\nconst response = makeResponse();\n// Arrange", "FAIL"],
    ["// Act & Assert", "FAIL"],
    ["// Arrange\nconst response = makeResponse();\n// Assert", "FAIL"],
  ]) {
  test(`when phase comments are ${JSON.stringify(phases)}, reports ${expectedStatus}`, (t) => {
    const combinedPhaseProject = createProject()
    t.after(() => rmSync(combinedPhaseProject, { recursive: true, force: true }))
  
    write(
      combinedPhaseProject,
      "tests/README.md",
      "<!-- marlens-test-alignment: one-direct-expect -->\n"
    )
    write(
      combinedPhaseProject,
      "tests/response.test.ts",
      `test("when the response matches, accepts the HTTP contract", () => {
  ${phases}
  expect(response).toHaveHttpResponse(200, { id: 7 });
  });
  `
    )
    const serializedPaths = JSON.stringify(["tests/response.test.ts"])
    const result = runVerification(combinedPhaseProject, {
      OMP_VERIFIER_CHANGED_PATHS: serializedPaths,
    })
    assert.equal(result.status, expectedStatus, result.evidence)
  })
}

test("when regex source is rewritten, reparses the callback and reports the updated declaration", (t) => {
  const regexProject = createProject()
  t.after(() => rmSync(regexProject, { recursive: true, force: true }))

  // Arrange: a compliant callback whose regex used to consume its closing brace.
  write(
    regexProject,
    "tests/csv.test.ts",
    String.raw`test("when CSV text starts with formula markers, neutralizes the cells", () => {
  // Arrange
  const text = "'=Title,'=Waiting On (User),Open,'+Creator,";

  // Act
  const csv = text;

  // Assert
  expect(csv).toMatch(/'=Title,'=Waiting On \(User\),Open,.*,'\+Creator,/);
});
`
  )

  const serializedPaths = JSON.stringify(["tests/csv.test.ts"])

  // Act
  const compliantRegex = runVerification(regexProject, {
    OMP_VERIFIER_CHANGED_PATHS: serializedPaths,
  })

  // Assert
  assert.equal(compliantRegex.status, "PASS", compliantRegex.evidence)

  // Arrange: rewrite that same file with a missing phase and a shifted declaration.
  write(
    regexProject,
    "tests/csv.test.ts",
    String.raw`// Updated source snapshot.

test("when CSV text starts with formula markers, neutralizes the cells", () => {
  // Arrange
  const csv = "'=Title,'=Waiting On (User),Open,'+Creator,";

  // Assert
  expect(csv).toMatch(/'=Title,'=Waiting On \(User\),Open,.*,'\+Creator,/);
});
`
  )

  // Act
  const missingPhase = runVerification(regexProject, {
    OMP_VERIFIER_CHANGED_PATHS: serializedPaths,
  })

  // Assert
  assert.deepEqual(missingPhase, {
    status: "FAIL",
    summary: "1 test-alignment violation(s) found.",
    evidence:
      'tests/csv.test.ts:3: `test("when CSV text starts with formula markers, neutralizes the cells", () => {` — does not contain ordered Arrange, Act, and Assert comments; source shared baseline:1 (`marlens-test-alignment: arrange-act-assert`).',
    nextCheck: "Add ordered Arrange, Act, and Assert comments to the test.",
  })
})

test("when a large selected scope is corrected, bounds FAIL and PASS evidence without losing full output", (t) => {
  const largeScopeProject = createProject()
  t.after(() => rmSync(largeScopeProject, { recursive: true, force: true }))

  // Arrange: a large scope exceeds the coordinator's evidence limit on both outcomes.
  const largePaths = Array.from(
    { length: 100 },
    (_, index) =>
      `tests/scenario-${String(index).padStart(3, "0")}-${"readable-detail-".repeat(5)}.test.ts`
  )
  const serializedPaths = JSON.stringify(largePaths)
  const largeScope = { OMP_VERIFIER_CHANGED_PATHS: serializedPaths }
  for (const testPath of largePaths) {
    write(largeScopeProject, testPath, alignedTest.replace("when the widget is valid, ", ""))
  }

  // Act
  const largeFailure = runStandalone(largeScopeProject, largeScope)
  const boundedFailure = standaloneResult(largeFailure)
  const fullFailureProcess = runStandalone(largeScopeProject, largeScope, ["--full"])
  const fullFailure = standaloneResult(fullFailureProcess)

  // Assert
  assert.equal(largeFailure.status, 1)
  assert.equal(fullFailureProcess.status, 1)
  assert.equal(boundedFailure.status, "FAIL")
  assert.equal(boundedFailure.summary, "100 test-alignment violation(s) found.")
  assert.ok(boundedFailure.evidence.length <= 4000)
  assert.ok(boundedFailure.evidence.includes(`${largePaths[0]}:4:`))
  assert.match(boundedFailure.evidence, /Evidence shortened.*[\s\S]*--full/u)
  assert.equal(fullFailure.status, "FAIL")
  assert.equal(fullFailure.summary, boundedFailure.summary)
  assert.ok(fullFailure.evidence.includes(`${largePaths[99]}:4:`))
  assert.equal(fullFailure.evidence.split("\n").length, 100)

  // Arrange: correct every file without changing selection.
  for (const testPath of largePaths) write(largeScopeProject, testPath, alignedTest)

  // Act
  const largeSuccess = runStandalone(largeScopeProject, largeScope)
  const boundedSuccess = standaloneResult(largeSuccess)
  const fullSuccessProcess = runStandalone(largeScopeProject, largeScope, ["--full"])
  const fullSuccess = standaloneResult(fullSuccessProcess)

  // Assert
  assert.equal(largeSuccess.status, 0)
  assert.equal(fullSuccessProcess.status, 0)
  assert.equal(boundedSuccess.status, "PASS")
  assert.ok(boundedSuccess.evidence.length <= 4000)
  assert.match(boundedSuccess.evidence, /Evidence shortened.*[\s\S]*--full/u)
  assert.equal(fullSuccess.status, "PASS")
  assert.equal(fullSuccess.summary, boundedSuccess.summary)
  for (const testPath of largePaths) assert.ok(fullSuccess.evidence.includes(testPath))
})

test("when expired suppression diagnostics are oversized, bounds BLOCKED evidence but preserves full output", (t) => {
  const largeScopeProject = createProject()
  t.after(() => rmSync(largeScopeProject, { recursive: true, force: true }))

  const largePaths = Array.from(
    { length: 100 },
    (_, index) =>
      `tests/scenario-${String(index).padStart(3, "0")}-${"readable-detail-".repeat(5)}.test.ts`
  )
  const serializedPaths = JSON.stringify(largePaths)
  const largeScope = { OMP_VERIFIER_CHANGED_PATHS: serializedPaths }
  for (const testPath of largePaths) write(largeScopeProject, testPath, alignedTest)
  // Arrange: expired suppression metadata can itself contain oversized diagnostics.
  const expiredPath = "long-scope/".repeat(500)
  write(
    largeScopeProject,
    ".marlens-verifications.json",
    JSON.stringify({
      suppressions: [
        {
          id: "marlens-rules:test-alignment",
          path: expiredPath,
          reason: "Legacy migration",
          expiresOn: "2000-01-01",
        },
      ],
    })
  )

  // Act
  const largeBlocker = runStandalone(largeScopeProject, largeScope)
  const boundedBlocker = standaloneResult(largeBlocker)
  const fullBlockerProcess = runStandalone(largeScopeProject, largeScope, ["--full"])
  const fullBlocker = standaloneResult(fullBlockerProcess)

  // Assert
  assert.equal(largeBlocker.status, 1)
  assert.equal(fullBlockerProcess.status, 1)
  assert.equal(boundedBlocker.status, "BLOCKED")
  assert.ok(boundedBlocker.evidence.length <= 4000)
  assert.match(boundedBlocker.evidence, /Evidence shortened.*[\s\S]*--full/u)
  assert.equal(fullBlocker.status, "BLOCKED")
  assert.ok(fullBlocker.evidence.includes(expiredPath))
  assert.match(fullBlocker.evidence, /expired on 2000-01-01/u)
})

function runStandalone(projectDirectory, environment, argumentsList = []) {
  return spawnSync(process.execPath, [verifierPath, ...argumentsList], {
    cwd: projectDirectory,
    encoding: "utf8",
    env: { ...process.env, ...environment },
  })
}

function standaloneResult(processResult) {
  assert.equal(processResult.error, undefined, processResult.error?.message)
  assert.equal(processResult.stderr, "")
  return JSON.parse(processResult.stdout)
}

function git(directory, argumentsList) {
  return execFileSync("git", argumentsList, {
    cwd: directory,
    stdio: "ignore",
  })
}

function write(directory, relativePath, contents) {
  const filePath = path.join(directory, relativePath)
  mkdirSync(path.dirname(filePath), { recursive: true })
  writeFileSync(filePath, contents)
}

function createProject() {
  const directory = mkdtempSync(path.join(os.tmpdir(), "marlens-test-alignment-"))
  git(directory, ["init", "--quiet"])
  git(directory, ["config", "user.email", "test@example.com"])
  git(directory, ["config", "user.name", "Test User"])
  git(directory, ["branch", "-M", "main"])
  return directory
}

function commit(directory, message) {
  git(directory, ["add", "."])
  git(directory, ["commit", "--quiet", "-m", message])
}
