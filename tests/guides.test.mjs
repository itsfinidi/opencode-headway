import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { expect, test } from "vitest"
import { messages } from "../src/i18n"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
// Whether the package's version has a tag. False: the guides install what is on `main` and name no
// version. Set it to true on the branch of the first release.
const released = false
// Guide → the interface its reader sees and its pictures. OpenCode has no European Portuguese
// interface, so that guide quotes and shows the Brazilian one.
const guides = { "": "en", es: "es", fr: "fr", de: "de", it: "it", pt: "br", br: "br", zh: "zh", ja: "ja", ko: "ko" }
const views = ["hero-dark", "hero-light", "strip", "plan", "waiting", "done", "terminal"]
const file = (code) => (code ? `README.${code}.md` : "README.md")
const text = (code) => readFileSync(join(root, file(code)), "utf8")
const english = text("")

const fences = (guide) => [...guide.matchAll(/^ *```[a-z]*\n([\s\S]*?)^ *```/gm)].map((match) => match[1])
const targets = (guide) => [...guide.matchAll(/\]\(([^)\s]+)\)|(?:href|src|srcset)="([^"]+)"/g)].map((match) => match[1] ?? match[2])
const shape = (guide) => guide.split("\n").map((line) => /^(?:#+ |\s*- |\s*\d+\. |\s*\||\s*```|<[^>]*>)/.exec(line)?.[0].replace(/ alt="[^"]*"/, "").replace(/screenshots\/\w+\//, "") ?? (line.trim() ? "p" : ""))
const header = (guide) => guide.slice(0, guide.indexOf("\n---\n")).split("\n").filter((line) => !line.startsWith('<p align="center"><strong>'))

test.each(Object.keys(guides))("guide %s has the shape, the header, the commands and the links of the English one", (code) => {
  const guide = text(code)
  expect(shape(guide)).toEqual(shape(english))
  expect(header(guide)).toEqual(header(english))
  expect(fences(guide)).toEqual(fences(english))
  // Each guide shows its own pictures; everything else points to the same places.
  expect(targets(guide).map((target) => target.replace(`docs/screenshots/${guides[code]}/`, "docs/screenshots/en/"))).toEqual(targets(english))
  // The commands, files and options named in the text, in any order.
  const named = (each) => [...each.matchAll(/`([^`\n]+)`/g)].map((match) => match[1]).sort()
  expect(named(guide)).toEqual(named(english))
})

test.each(Object.keys(guides))("guide %s links only to files that exist, with every picture of its language", (code) => {
  const local = targets(text(code)).filter((target) => !/^(https?:|#)/.test(target))
  for (const target of local) expect(existsSync(join(root, target)), `${file(code)}: ${target}`).toBe(true)
  expect(local.filter((target) => target.startsWith("docs/")).sort()).toEqual(views.map((view) => `docs/screenshots/${guides[code]}/${view}.png`).sort())
})

test.each(Object.entries(guides))("guide %s quotes the interface as its reader sees it (%s)", (code, locale) => {
  for (const key of ["command.toggle", "state.paused", "state.failed", "state.previous", "section.next", "section.done"]) expect(text(code), key).toContain(`**${messages[locale][key]}**`)
})

test.each(Object.keys(guides))("guide %s installs what there is", (code) => {
  const guide = text(code)
  const heading = guide.match(/^## .*$/m)[0]
  if (released) {
    expect(heading).toMatch(new RegExp(` · v${version.replaceAll(".", "\\.")}$`))
    expect(guide).toContain(`opencode plugin add github:itsfinidi/opencode-headway#v${version}\n`)
    expect(guide).toContain(`/archive/refs/tags/v${version}.zip`)
    expect(guide).toContain(`git clone --branch v${version} https://github.com/itsfinidi/opencode-headway.git`)
  } else {
    expect(guide).toMatch(/^opencode plugin add github:itsfinidi\/opencode-headway$/m)
    expect(guide).not.toMatch(/\bv\d+\.\d+\.\d+\b/)
  }
})

test("the changelog opens with the version of the package", () => {
  const heading = readFileSync(join(root, "CHANGELOG.md"), "utf8").match(/^## .*$/m)[0]
  expect(heading.startsWith(released ? `## [${version}](https://github.com/itsfinidi/opencode-headway/releases/tag/v${version}) — ` : `## ${version} — `)).toBe(true)
})
