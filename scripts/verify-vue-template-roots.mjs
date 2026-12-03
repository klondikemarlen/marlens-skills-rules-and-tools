import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { test } from "node:test"

import { runVerification } from "../verifications/vue-template-roots.mjs"

const filesList = "src/components/AttachmentFilesList.vue"
const siblingRoots = `<template>
  <button>Refresh Attachments</button>
  <!-- keep the list below the action -->
  <AttachmentList />
</template>
`
const correctedList = `<template>
  <!-- a static control in the list slot is not a sibling root -->
  <AttachmentList>
    <button>Refresh Attachments</button>
  </AttachmentList>
</template>
`

function projectFor(testContext) {
  const root = mkdtempSync(path.join(os.tmpdir(), "vue-template-roots-"))
  testContext.after(() => rmSync(root, { recursive: true, force: true }))
  execFileSync("git", ["init", "--quiet"], { cwd: root })

  function write(file, content) {
    const destination = path.join(root, file)
    mkdirSync(path.dirname(destination), { recursive: true })
    writeFileSync(destination, content)
  }

  return {
    write,
    configure: (conventions) =>
      write(
        ".marlens-verifications.json",
        JSON.stringify({
          vueTemplateRoots: conventions,
        })
      ),
    audit: (...files) =>
      runVerification(root, { OMP_VERIFIER_CHANGED_PATHS: JSON.stringify(files) }),
  }
}

test("when a refresh button is a sibling of the list, identifies both roots on their original SFC lines", (t) => {
  const { write, audit } = projectFor(t)
  write(filesList, `<!-- Attachment files -->\n\n${siblingRoots.replaceAll("\n", "\r\n")}`)

  const result = audit(filesList)

  assert.equal(result.status, "FAIL")
  assert.equal(
    result.evidence,
    `Multiple compiled root groups: ${filesList}:4 <button>, ${filesList}:6 <AttachmentList>.`
  )
})

test("when the list contains the refresh action, accepts the component without checking unrelated unselected failures", (t) => {
  const { write, audit } = projectFor(t)
  write(filesList, correctedList)
  write("src/components/UntouchedFilesList.vue", siblingRoots)

  const result = audit(filesList)

  assert.equal(result.status, "PASS", result.evidence)
})

test("when conditional branches are mutually exclusive, counts only one branch and ignores comments and whitespace", (t) => {
  const { write, audit } = projectFor(t)
  write(
    filesList,
    `<template>
  <!-- before the branches -->
  <p v-if="isLoading">Loading</p>
  <!-- between alternatives -->
  <p v-else-if="error">Cannot load the list</p>
  <AttachmentList v-else />
</template>
`
  )

  const result = audit(filesList)

  assert.equal(result.status, "PASS", result.evidence)
})

test("when a transparent if branch contains simultaneous siblings, reports the branch's nodes without counting its alternative", (t) => {
  const { write, audit } = projectFor(t)
  write(
    filesList,
    `<template>
  <template v-if="hasAttachments">
    <button>Refresh Attachments</button>
    <AttachmentList />
  </template>
  <p v-else>No attachments</p>
</template>
`
  )

  const result = audit(filesList)

  assert.equal(result.status, "FAIL")
  assert.equal(
    result.evidence,
    `Multiple compiled root groups: ${filesList}:3 <button>, ${filesList}:4 <AttachmentList>.`
  )
})

test("when a text group starts with formatting whitespace, attributes it to its first substantive line", (t) => {
  const { write, audit } = projectFor(t)
  write(
    filesList,
    `<template><AttachmentList />
  {{ statusMessage }}
</template>
`
  )

  const result = audit(filesList)

  assert.equal(result.status, "FAIL")
  assert.equal(
    result.evidence,
    `Multiple compiled root groups: ${filesList}:1 <AttachmentList>, ${filesList}:2 interpolation.`
  )
})

test("when the router registers a page, honors its declared exception while retaining the component convention", (t) => {
  const { write, configure, audit } = projectFor(t)
  const page = "src/views/AttachmentsPage.vue"
  write(
    "src/router.ts",
    `import { createRouter, createMemoryHistory } from "vue-router"
import AttachmentsPage from "./views/AttachmentsPage.vue"
export default createRouter({ history: createMemoryHistory(), routes: [{ path: "/attachments", component: AttachmentsPage }] })
`
  )
  write(page, siblingRoots)
  write("src/pages/UnroutedWidget.vue", siblingRoots)
  configure({ pagePaths: [page] })

  const pageResult = audit(page)
  const reusableResult = audit("src/pages/UnroutedWidget.vue")

  assert.equal(pageResult.status, "PASS", pageResult.evidence)
  assert.equal(reusableResult.status, "FAIL")
  assert.match(reusableResult.evidence, /src\/pages\/UnroutedWidget\.vue:2 <button>/u)
})

test("when a multi-root Page has no verified classification, reports ambiguity rather than guessing", (t) => {
  const { write, audit } = projectFor(t)
  const page = "src/views/AttachmentsPage.vue"
  write(page, siblingRoots)

  const result = audit(page)

  assert.equal(result.status, "BLOCKED")
  assert.equal(
    result.evidence,
    `Ambiguous page classification (no declared page or component match): ${page}:2 <button>, ${page}:4 <AttachmentList>.`
  )
})

test("when a component is misnamed like a page, still rejects its declared reusable roots", (t) => {
  const { write, configure, audit } = projectFor(t)
  const page = "src/views/AttachmentsPage.vue"
  write(page, siblingRoots)
  configure({ componentPaths: ["src/views/*.vue"] })

  const result = audit(page)

  assert.equal(result.status, "FAIL")
  assert.match(result.evidence, /Multiple compiled root groups:/u)
})

test("when both conventions classify the same multi-root file, reports the conflicting matches", (t) => {
  const { write, configure, audit } = projectFor(t)
  const page = "src/views/AttachmentsPage.vue"
  write(page, siblingRoots)
  configure({ pagePaths: [page], componentPaths: ["src/views/*.vue"] })

  const result = audit(page)

  assert.equal(result.status, "BLOCKED")
  assert.match(result.evidence, /matches both pagePaths and componentPaths/u)
})

test("when a project declares file-based routing, accepts its multi-root route with no Page suffix", (t) => {
  const { write, configure, audit } = projectFor(t)
  const page = "src/routes/attachments/[recordId].vue"
  write(page, siblingRoots)
  configure({ pagePaths: ["src/routes/**/*.vue"] })

  const result = audit(page)

  assert.equal(result.status, "PASS", result.evidence)
})

test("when compilation cannot determine roots, reports a blocked template with its actual SFC line", (t) => {
  const { write, audit } = projectFor(t)
  write(
    filesList,
    `<!-- an invalid orphaned else -->

<template>
  <AttachmentList v-else />
</template>
`
  )

  const result = audit(filesList)

  assert.equal(result.status, "BLOCKED")
  assert.match(
    result.evidence,
    /AttachmentFilesList\.vue: line 4: v-else\/v-else-if has no adjacent v-if/u
  )
})

test("when the template uses a preprocessor, does not guess its compiled roots", (t) => {
  const { write, audit } = projectFor(t)
  write(
    filesList,
    '<template lang="pug">\nbutton Refresh Attachments\nAttachmentList\n</template>\n'
  )

  const result = audit(filesList)

  assert.equal(result.status, "BLOCKED")
  assert.match(result.evidence, /line 1: the check needs an inline Vue HTML template/u)
})

test("when only a deleted SFC and non-Vue paths are selected, produces no template verdict", (t) => {
  const { write, audit } = projectFor(t)
  write("notes.txt", siblingRoots)

  const result = audit(filesList, "notes.txt")

  assert.equal(result.status, "N/A")
})
