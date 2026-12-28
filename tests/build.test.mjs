import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { beforeAll, expect, test } from "vitest"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const read = (path) => readFileSync(join(root, path), "utf8")
const build = () => execFileSync(process.execPath, [join(root, "scripts/build.mjs")], { cwd: root, stdio: "pipe" })
/** Every module a built file asks for at run time. */
const imported = (code) => [...code.matchAll(/^\s*(?:import|export)\b[^"'`;]*?\bfrom\s*["']([^"']+)["']/gm), ...code.matchAll(/^\s*import\s*["']([^"']+)["']/gm), ...code.matchAll(/\b(?:import|require)\(\s*["']([^"']+)["']/g)].map((match) => match[1])

beforeAll(build)

test("the server part is one file that needs nothing installed", async () => {
  const code = read("server/index.js")
  expect(code.split("\n")[0]).toMatch(/generated/i)
  expect(imported(code)).toEqual([])
  const plugin = (await import(join(root, "server/index.js"))).default
  expect(plugin).toEqual({ id: "opencode-headway", setup: expect.any(Function) })
})

const OUTPUT = ["server/index.js"]

test("building again changes nothing", () => {
  const before = OUTPUT.map(read)
  build()
  expect(OUTPUT.map(read)).toEqual(before)
})
