import { expect, test } from "vitest"
import { withFacts } from "../src/model/deeds"
import type { Check, Deed, Task } from "../src/model/types"

const done = (start: number, end: number, more: Partial<Task> = {}): Task => ({ text: "A", status: "completed", start, end, ...more })
const change = (at: number, ...files: string[]): Deed => ({ kind: "change", at, files })
const run = (at: number, ...checks: string[]): Deed => ({ kind: "run", at, checks: checks.map((each) => ({ name: each.split(":")[0]!, result: each.split(":")[1] as Check["result"] })) })
const facts = (deeds: Deed[], tasks = [done(10, 20)]) => withFacts(tasks, deeds)[0]!.facts

test("what happened while a task was in hand: files, each once, and the last time of each check", () => {
  expect(facts([change(5, "before.ts"), change(11, "a.ts", "b.ts"), run(12, "npm test:failed"), change(13, "b.ts", "c.ts"), run(14, "npm run lint:ok"), run(15, "npm test:ok"), change(21, "after.ts")])).toEqual({
    files: 3, checks: [{ name: "npm run lint", result: "ok" }, { name: "npm test", result: "ok" }],
  })
})

test("a file given with its folder and without it is the same", () => {
  expect(facts([change(11, "/work/src/a.ts", "C:\\work\\src\\b.ts"), change(12, "src/a.ts", "src/b.ts", "a.ts"), run(13)])!.files).toBe(3)
})

test("nothing run after the last change is said, wherever it would have been", () => {
  expect(facts([run(11), change(12, "a.ts")])).toEqual({ files: 1, checks: [], untried: true })
  // At the same time, or by a command that may have gone on after it: nobody knows.
  expect(facts([change(12, "a.ts"), run(12)])).toEqual({ files: 1, checks: [] })
  expect(facts([{ ...change(12, "a.ts"), loose: true } as Deed])).toEqual({ files: 1, checks: [] })
  expect(facts([run(11, "npm test:ok"), { ...change(12, "a.ts"), loose: true } as Deed])).not.toHaveProperty("stale")
  expect(facts([{ ...change(11, "a.ts"), loose: true } as Deed, change(12, "b.ts")])).toMatchObject({ untried: true })
  expect(facts([change(12, "a.ts"), run(13)])).toEqual({ files: 1, checks: [] })
  // Tested in a later task.
  expect(facts([change(12, "a.ts"), run(30, "npm test:ok")])).toEqual({ files: 1, checks: [] })
})

test("a check from before the last change says so, unless another came later", () => {
  expect(facts([run(11, "npm test:ok"), change(12, "a.ts"), run(13)])).toEqual({ files: 1, checks: [{ name: "npm test", result: "ok" }], stale: true })
  expect(facts([run(11, "npm test:ok"), change(12, "a.ts"), run(30, "npm test:ok")])).not.toHaveProperty("stale")
})

test("when some subagents were left out, nothing is said of what was not run", () => {
  expect(withFacts([done(10, 20)], [change(12, "a.ts")], true)[0]!.facts).toEqual({ files: 1, checks: [] })
})

test("what subagents did is told apart", () => {
  expect(facts([{ ...change(11, "a.ts"), agent: true }, run(12, "npm test:ok")])).toMatchObject({ agents: true })
  expect(facts([{ ...run(11), agent: true }, change(12, "a.ts"), run(13)])).not.toHaveProperty("agents")
})

test("of many checks the failed ones and the latest are kept", () => {
  const deeds = [run(11, "a:failed"), run(12, "b:ok"), run(13, "c:ok"), run(14, "d:ok"), run(15, "e:ok")]
  expect(facts(deeds)!.checks.map((check) => check.name)).toEqual(["a", "d", "e"])
})

test("nothing is said without files or checks, nor of tasks whose time is not known or not only theirs", () => {
  expect(facts([run(11)])).toBeUndefined()
  const deeds = [change(12, "a.ts")]
  expect(facts(deeds, [{ text: "A", status: "completed", end: 20 }])).toBeUndefined()
  expect(facts(deeds, [{ text: "A", status: "in_progress", start: 10 }])).toBeUndefined()
  expect(facts(deeds, [{ text: "A", status: "cancelled", start: 10, end: 20 }])).toBeUndefined()
  expect(facts(deeds, [done(10, 20), done(5, 11)])).toBeUndefined()
  expect(facts(deeds, [done(10, 20), { text: "B", status: "in_progress", start: 15 }])).toBeUndefined()
  // One after another they share only the moment between them.
  expect(facts(deeds, [done(10, 20), done(20, 30), done(1, 10)])).toBeDefined()
})
