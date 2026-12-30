import { expect, test } from "vitest"
import type { Message } from "../src/server/context"
import { deedsOf } from "../src/server/deeds"

const tool = (name: string, at: number, state: object) => ({ type: "tool", id: `c${at}`, name, time: { created: at - 1, ran: at, completed: at + 5 }, state: { status: "completed", input: {}, ...state } })
const said = (content: unknown[], snapshot?: object) => ({ type: "assistant", id: "m", time: { created: 1 }, content, ...(snapshot ? { snapshot } : {}) }) as unknown as Message
const shell = (at: number, command: string, metadata: object = { exit: 0, status: "completed" }) => tool("shell", at, { input: { command }, metadata })

test("a command, with how it ended", () => {
  expect(deedsOf(said([shell(10, "npm test"), shell(12, "ls")]))).toEqual([
    { kind: "run", at: 10, checks: [{ name: "npm test", result: "ok" }] },
    { kind: "run", at: 12, checks: [] },
  ])
  expect(deedsOf(said([shell(10, "npm test", { exit: 1, status: "completed" })]))).toMatchObject([{ checks: [{ result: "failed" }] }])
  // Left running, or stopped.
  for (const metadata of [{ status: "running", shellID: "x" }, { status: "timeout", exit: 124 }, {}]) expect(deedsOf(said([shell(10, "npm test", metadata)]))[0]).toMatchObject({ checks: [{ result: "ran" }] })
})

test("a command that never ran or has not finished is nothing yet", () => {
  expect(deedsOf(said([tool("shell", 10, { status: "error", input: { command: "npm test" } }), tool("shell", 11, { status: "running", input: { command: "npm test" } })]))).toEqual([])
})

test("the files a step changed are OpenCode's own count of them", () => {
  const edit = tool("edit", 10, { input: { path: "/work/a.ts" }, metadata: { files: [{ file: "a.ts" }] } })
  expect(deedsOf(said([edit], { start: "x", end: "y", files: ["a.ts", "b.ts"] }))).toEqual([{ kind: "change", at: 10, files: ["a.ts", "b.ts"] }])
})

test("without that count, they are the ones it edited", () => {
  const patch = tool("patch", 10, { metadata: { files: [{ file: "a.ts" }, { file: "b.ts" }] } })
  expect(deedsOf(said([patch, tool("write", 11, { input: { path: "/work/c.ts" }, metadata: {} }), tool("edit", 12, { status: "error", input: { path: "d.ts" } })]))).toEqual([
    { kind: "change", at: 11, files: ["a.ts", "b.ts", "/work/c.ts"] },
  ])
})

test("a command that changes files: after them when it is a check, at once when it is not", () => {
  const files = { files: ["a.ts"] }
  expect(deedsOf(said([shell(10, "sed -i s/a/b/ a.ts && npm test")], files))).toMatchObject([{ kind: "change", at: 1 }, { kind: "run", at: 10 }])
  expect(deedsOf(said([shell(10, "sed -i s/a/b/ a.ts")], files))).toMatchObject([{ kind: "change", at: 10 }, { kind: "run", at: 10 }])
})

test("looking is not running, but a tool nobody knows may be", () => {
  for (const name of ["read", "glob", "grep", "todowrite", "webfetch", "websearch", "skill", "question", "subagent"]) expect(deedsOf(said([tool(name, 10, {})])), name).toEqual([])
  expect(deedsOf(said([tool("execute", 10, {})]))).toEqual([{ kind: "run", at: 10, checks: [] }])
})

test("a command of the user's own counts, and anything malformed does not", () => {
  expect(deedsOf({ type: "shell", id: "m", time: { created: 5 }, command: "npm test", status: "exited", exit: 0 } as unknown as Message)).toEqual([{ kind: "run", at: 5, checks: [{ name: "npm test", result: "ok" }] }])
  expect(deedsOf({ type: "user", id: "m", time: { created: 5 } })).toEqual([])
  expect(deedsOf(said([tool("shell", 10, { input: null }), tool("edit", 11, { input: { path: 3 }, metadata: { files: [null, { file: 4 }] } })], { files: "x" }))).toEqual([{ kind: "run", at: 10, checks: [] }])
})

test("when the exit code is another command's, the runner's own total is read", () => {
  const cut = (command: string, text: string, exit = 0) => deedsOf(said([tool("shell", 10, { input: { command }, metadata: { exit, status: "completed" }, content: [{ type: "text", text }] })]))[0]
  expect(cut("npm test 2>&1 | tail -5", " Test Files  2 passed (2)\n      Tests  9 passed (9)")).toMatchObject({ checks: [{ name: "npm test", result: "ok" }] })
  expect(cut("npm test 2>&1 | tail -5", "      Tests  1 failed | 8 passed (9)")).toMatchObject({ checks: [{ result: "failed" }] })
  expect(cut("npm test 2>&1 | tail -5", "x")).toMatchObject({ checks: [{ result: "ran" }] })
  // Whose total it is can't be told.
  expect(cut("npm test | tail -5; npm run e2e | tail -5", "      Tests  1 failed | 8 passed (9)")).toMatchObject({ checks: [{ result: "ran" }, { result: "ran" }] })
  expect(cut("npm run lint && npm test | tail -5", "      Tests  1 failed | 8 passed (9)", 0)).toMatchObject({ checks: [{ name: "npm run lint", result: "ran" }] })
  // Unless each has its own.
  const both = "All checks passed!\n1 failed, 11 passed in 0.52s"
  expect(cut("uv run ruff check . | tail -3; uv run pytest | tail -3", both)).toMatchObject({ checks: [{ name: "uv run ruff", result: "ok" }, { name: "uv run pytest", result: "failed" }] })
  expect(cut("uv run pytest a | tail -3; uv run pytest b | tail -3", both)).toMatchObject({ checks: [{ result: "ran" }, { result: "ran" }] })
  // That there is a total also says that it ran.
  expect(cut("ls && npm test | tail -5", "      Tests  1 failed | 8 passed (9)")).toMatchObject({ checks: [{ name: "npm test", result: "failed" }] })
  // The exit code goes first when it is the check's own.
  expect(cut("npm test", "      Tests  1 failed | 8 passed (9)")).toMatchObject({ checks: [{ result: "ok" }] })
})
