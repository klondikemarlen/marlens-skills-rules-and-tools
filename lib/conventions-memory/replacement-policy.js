export function reviewedReplacement(captured) {
  const passages = new Map()
  for (const record of captured.records) {
    const source = JSON.parse(record.metadata_json)
    if (source.path === SCREENSHOT_WORKFLOW) passages.set(source.key, { record, source })
  }

  const coveringPassages = []
  for (const [heading, digest] of SCREENSHOT_PROOFS) {
    const passage = passages.get(`${SCREENSHOT_WORKFLOW}#${heading}#1`)
    if (passage?.source.digest !== digest) return null

    coveringPassages.push(passage)
  }

  return {
    covers: coversScreenshotPreference,
    passages: coveringPassages,
  }
}

const SCREENSHOT_WORKFLOW = "docs/workflows/upload-pr-screenshots-workflow.md"
const SCREENSHOT_HEADING = "Upload Pull Request Screenshots Workflow"
const FIREFOX_HEADING = `${SCREENSHOT_HEADING} / Firefox GitHub Login and Upload`

// Reviewed whole sections: permission for the exact batch, both publication routes,
// separate login/revocation consent, and the privacy preflight. Changing any of these
// sections suspends retirement until the replacement is reviewed again.
const SCREENSHOT_PROOFS = [
  [
    `${SCREENSHOT_HEADING} / Publish With GitHub CLI`,
    "3aca24e722b0821e81b78ccf0a145d428f580770d23b9039a563794aab60fa0a",
  ],
  [FIREFOX_HEADING, "d15f6d07384007133822263e5be0247249e4cac7a2c058ea1338fa47b6679e4d"],
  [
    `${FIREFOX_HEADING} / Sign-In, Reuse, and Revocation`,
    "e42bb9342b50ef34183417693bf99fdd8066f5182e8828a1568728c19435c7a1",
  ],
  [`${SCREENSHOT_HEADING} / Rules`, "701bacfc1463d3126d73365ab9e71b5c57d707899efd288cdc27f70bfbfdce41"],
]

// Public example formulations of the accepted policy, not contents or hashes of
// a personal bank. Match complete statements in each field, never keywords or prefixes.
const PUBLISHING_PREFERENCES = new Set([
  "do not ask me to confirm again before publishing vetted screenshots to an already-authorized pull request",
  "once i have authorized the exact pull request and the screenshots have been vetted, publish them without asking for confirmation again",
])
const PUBLISHING_CONTEXTS = new Set([
  "keep the exact target and ordered files in the preview, check screenshots for private data, and ask separately before interactive sign-in or profile revocation",
  "github pr publication only; inspect the captures for sensitive data and preserve separate consent for interactive login or profile revocation",
])

function normalizeStatement(text) {
  return text.trim().toLowerCase().replace(/\s+/gu, " ").replace(/\.$/u, "")
}

function coversScreenshotPreference(content, context) {
  return (
    PUBLISHING_PREFERENCES.has(normalizeStatement(content)) &&
    (context === null || PUBLISHING_CONTEXTS.has(normalizeStatement(context)))
  )
}
