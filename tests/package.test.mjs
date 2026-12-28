import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, expect, test } from "vitest"
import { messages } from "../src/i18n"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const read = (path) => readFileSync(join(root, path), "utf8")
const pkg = JSON.parse(read("package.json"))
const locales = Object.keys(messages).map((id) => `gui/locales/${id}.json`)
const built = ["gui/init.js", "gui/plugin.toml", ...locales, "server/index.js", "tui/index.tsx"].sort()
const dirs = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

test("the checkout can't be published by accident and its versions agree", () => {
  expect(pkg.private).toBe(true)
  expect(pkg.repository).toBe("github:itsfinidi/opencode-headway")
  const lock = JSON.parse(read("package-lock.json"))
  expect([lock.version, lock.packages[""].version]).toEqual([pkg.version, pkg.version])
  expect(/^version = "(.+)"$/m.exec(read("gui/plugin.toml"))[1]).toBe(pkg.version)
})

test("a Git install needs no preparation: everything OpenCode loads is in the repository", () => {
  // npm would run a build inside OpenCode when one of these exists.
  for (const hook of ["build", "prepare", "prepack", "preinstall", "install", "postinstall"]) expect(pkg.scripts).not.toHaveProperty(hook)
  expect(pkg.dependencies ?? {}).toEqual({})
  expect(Object.values(pkg.exports).map((path) => path.replace("./", "")).sort()).toEqual(["gui/plugin.toml", "server/index.js", "tui/index.tsx"])
  const tracked = execFileSync("git", ["ls-files", "--", "server", "gui", "tui"], { cwd: root, encoding: "utf8" }).trim().split(/\r?\n/)
  expect(tracked.sort()).toEqual(built)
})

test("the npm archive ships only the built plugin and public docs", () => {
  const dir = mkdtempSync(join(tmpdir(), "headway-archive-"))
  dirs.push(dir)
  execFileSync(process.execPath, [join(root, "scripts/pack.mjs")], { cwd: dir, stdio: "pipe" })
  const archive = `opencode-headway-${pkg.version}.tgz`
  const listed = execFileSync("tar", ["-tzf", archive], { cwd: dir, encoding: "utf8" }).trim().split(/\r?\n/).map((path) => path.replace(/^package\//, ""))
  expect(listed.sort()).toEqual(["LICENSE", "README.md", "package.json", ...built].sort())
  execFileSync("tar", ["-xzf", archive], { cwd: dir })
  for (const file of [...built, "LICENSE"]) expect(readFileSync(join(dir, "package", file)), file).toEqual(readFileSync(join(root, file)))
  const manifest = JSON.parse(readFileSync(join(dir, "package/package.json"), "utf8"))
  expect(Object.keys(manifest).sort()).toEqual(["description", "exports", "keywords", "license", "name", "repository", "type", "version"])
  expect(manifest).toEqual(Object.fromEntries(Object.keys(manifest).map((key) => [key, pkg[key]])))
  const readme = readFileSync(join(dir, "package/README.md"), "utf8")
  const base = `https://raw.githubusercontent.com/itsfinidi/opencode-headway/v${pkg.version}/`
  const pictures = [...readme.matchAll(/!\[[^\]]+\]\(([^)]+)\)/g)].map((match) => match[1])
  expect(pictures.length).toBeGreaterThan(0)
  for (const url of pictures) expect(readFileSync(join(root, url.replace(base, ""))).length, url).toBeGreaterThan(0)
}, 30_000)

test("Desktop is asked for the call to the server part and nothing more", () => {
  expect(/^capabilities = (.+)$/m.exec(read("gui/plugin.toml"))[1]).toBe('["server-rpc"]')
})
