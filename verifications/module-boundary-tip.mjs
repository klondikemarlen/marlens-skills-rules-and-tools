import { execFileSync } from "node:child_process"

function fixtureNumbers(ts, block, source) {
  if (block.statements.length !== 2) return
  const [setup, assertion] = block.statements
  if (
    !ts.isVariableStatement(setup)
    || !ts.isExpressionStatement(assertion)
  ) {
    return
  }

  const declarations = setup.declarationList
  if (
    !(declarations.flags & ts.NodeFlags.Const)
    || declarations.declarations.length !== 1
  ) {
    return
  }
  const [fixture] = declarations.declarations
  if (
    !ts.isIdentifier(fixture.name)
    || !fixture.initializer
    || !ts.isObjectLiteralExpression(fixture.initializer)
  ) {
    return
  }

  const call = assertion.expression
  if (
    !ts.isCallExpression(call)
    || call.arguments.length !== 2
  ) {
    return
  }
  if (!["assert.equal", "assert.strictEqual"].includes(call.expression.getText(source))) return
  const [actual, expected] = call.arguments
  if (
    !ts.isNumericLiteral(expected)
    || !ts.isPropertyAccessExpression(actual)
  ) {
    return
  }
  if (
    !ts.isIdentifier(actual.expression)
    || actual.expression.text !== fixture.name.text
  ) {
    return
  }

  const properties = fixture.initializer.properties
  if (properties.length !== 1) return
  const [property] = properties
  if (ts.isPropertyAssignment(property) && ts.isIdentifier(property.name)
    && property.name.text === actual.name.text && ts.isNumericLiteral(property.initializer)) {
    return [property.initializer, expected]
  }
}

// Compare all source between recognized numbers, including comments, imports and helper names.
function fixtureShape(ts, path, text) {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest)
  if (source.parseDiagnostics.length) return

  const parts = []
  let start = 0
  function visit(node) {
    const numbers = ts.isBlock(node) && fixtureNumbers(ts, node, source)
    if (!numbers) {
      ts.forEachChild(node, visit)
      return
    }

    for (const number of numbers) {
      parts.push(text.slice(start, number.getStart(source)))
      start = number.end
    }
  }
  visit(source)
  parts.push(text.slice(start))
  return JSON.stringify(parts)
}

async function isLocalFixtureChange() {
  const scope = JSON.parse(process.env.OMP_VERIFIER_PR_SCOPE)
  const paths = JSON.parse(process.env.OMP_VERIFIER_CHANGED_PATHS)
  if (
    scope.reviewScope !== "commit"
    || paths.length !== 1
    || scope.changedPaths.length !== 1
  ) {
    return false
  }

  const [path] = paths
  if (
    scope.changedPaths[0] !== path
    || !/\.(?:test|spec)\.[cm]?[jt]s$/u.test(path)
  ) {
    return false
  }

  const readBlob = commit => new TextDecoder("utf-8", { fatal: true }).decode(
    execFileSync("git", ["cat-file", "blob", `${commit}:${path}`], { stdio: ["ignore", "pipe", "ignore"] })
  )
  const before = readBlob(scope.comparisonCommit)
  const after = readBlob(scope.headCommit)
  if (
    before === after
  ) {
    return false
  }

  const { default: ts } = await import("typescript")
  const previous = fixtureShape(ts, path, before)
  return previous !== undefined && previous === fixtureShape(ts, path, after)
}

const skip = await isLocalFixtureChange()
console.log(JSON.stringify(skip
  ? { status: "N/A", summary: "Only numeric values in local test fixtures and their direct assertions changed." }
  : { status: "BLOCKED", summary: "The pinned change needs module-boundary review." }))
