import { expect, test } from "vitest"
import { buildProgress } from "../src/model/progress"
import type { AgentFacts, Facts, PlanUpdate, TaskStatus } from "../src/model/types"

const u = (at: number, ...tasks: string[]): PlanUpdate => ({
  id: `msg_${at}`,
  at,
  tasks: tasks.map((task) => ({ text: task.split(":")[0]!, status: task.split(":")[1] as TaskStatus })),
})
/** A session where the user asked at 0 and the agent wrote a plan at 10. */
const facts = (more: Partial<Facts> = {}): Facts => ({
  title: "Acceso con Google",
  running: true,
  updates: [u(10, "A:completed", "B:in_progress", "C:pending")],
  prompts: [{ at: 0, first: true }],
  idles: [],
  agents: [],
  waits: [],
  deeds: [],
  ...more,
})
const agent = (more: Partial<AgentFacts> = {}): AgentFacts => ({ id: "ses_child", name: "general", text: "Mirar librerías", running: true, runs: [{ from: 12 }], ...more })
const idle = (at: number, outcome: "succeeded" | "failed" | "interrupted" = "succeeded") => ({ at, outcome })

test("no plan: nothing over the composer, but the agents at work are known", () => {
  const progress = buildProgress(facts({ updates: [], agents: [agent()] }))
  expect(progress).toMatchObject({ state: "none", strip: false, title: "Acceso con Google", tasks: [], done: 0, total: 0 })
  expect(progress.agents).toHaveLength(1)
})

test("a list the agent emptied is no plan", () => {
  expect(buildProgress(facts({ updates: [u(10, "A:pending"), u(20)] }))).toMatchObject({ state: "none", strip: false })
})

test("working: the current task, the count and the action", () => {
  expect(buildProgress(facts({ action: { kind: "run", detail: "npm test" } }))).toMatchObject({
    state: "working", strip: true, done: 1, total: 3, current: 1, action: { kind: "run", detail: "npm test" },
  })
})

test("with nothing in progress the current task is the next pending one", () => {
  expect(buildProgress(facts({ updates: [u(10, "A:completed", "B:pending", "C:pending")] })).current).toBe(1)
})

test("cancelled tasks are left out of the count", () => {
  expect(buildProgress(facts({ updates: [u(10, "A:completed", "B:cancelled", "C:in_progress")] }))).toMatchObject({ done: 1, total: 2, current: 2 })
})

test("the turn ended with agents at work: waiting for them, without an action", () => {
  const progress = buildProgress(facts({ running: false, idles: [idle(20)], agents: [agent()], action: { kind: "run" } }))
  expect(progress).toMatchObject({ state: "waiting-agents", strip: true })
  expect(progress.action).toBeUndefined()
})

test("stopped with tasks left: paused, also when the user interrupted", () => {
  expect(buildProgress(facts({ running: false, idles: [idle(20)] }))).toMatchObject({ state: "paused", strip: true })
  expect(buildProgress(facts({ running: false, idles: [idle(20, "interrupted")] }))).toMatchObject({ state: "paused", strip: true })
})

test("stopped by an error: failed", () => {
  expect(buildProgress(facts({ running: false, idles: [idle(20, "failed")] }))).toMatchObject({ state: "failed", strip: true })
})

test("an earlier error does not count once the work goes on", () => {
  expect(buildProgress(facts({ idles: [idle(5, "failed")] })).state).toBe("working")
})

test("a new message with an unfinished plan: the previous plan, until the agent updates it", () => {
  const asked = { idles: [idle(20)], prompts: [{ at: 0, first: true }, { at: 30, first: true }] }
  const progress = buildProgress(facts({ ...asked, action: { kind: "read" } }))
  expect(progress).toMatchObject({ state: "previous", strip: true, done: 1, total: 3 })
  expect(progress.action).toBeUndefined()
  const updates = [u(10, "A:completed", "B:in_progress", "C:pending"), u(40, "A:completed", "B:completed", "C:in_progress")]
  expect(buildProgress(facts({ ...asked, updates })).state).toBe("working")
})

test("a turn that ends without touching the previous plan hides it", () => {
  expect(buildProgress(facts({ running: false, idles: [idle(20), idle(40)], prompts: [{ at: 0, first: true }, { at: 30, first: true }] }))).toMatchObject({ state: "paused", strip: false })
})

test("a message sent while the agent works does not make the plan a previous one", () => {
  expect(buildProgress(facts({ prompts: [{ at: 0, first: true }, { at: 30, first: false }] })).state).toBe("working")
})

test("a message sent while only an agent works does not either", () => {
  const prompts = [{ at: 0, first: true }, { at: 30, first: true }]
  expect(buildProgress(facts({ prompts, idles: [idle(20)], agents: [agent()] })).state).toBe("working")
  // The agent had finished before the message: everything had stopped.
  expect(buildProgress(facts({ prompts, idles: [idle(20)], agents: [agent({ running: false, runs: [{ from: 12, to: 25 }] })] })).state).toBe("previous")
})

test("done: the total time, and it stays until the next message", () => {
  const updates = [u(10, "A:in_progress", "B:pending"), u(70, "A:completed", "B:completed")]
  const done = buildProgress(facts({ updates, running: false, idles: [idle(80)] }))
  expect(done).toMatchObject({ state: "done", strip: true, done: 2, total: 2, ms: 60 })
  expect(done.current).toBeUndefined()
  expect(buildProgress(facts({ updates, idles: [idle(80)], prompts: [{ at: 0, first: true }, { at: 90, first: true }] }))).toMatchObject({ state: "done", strip: false })
})

test("times leave out work that stopped halfway, but not a turn that ended with agents at work", () => {
  const updates = [u(10, "A:in_progress"), u(70, "A:completed")]
  const stopped = buildProgress(facts({ updates, idles: [idle(30)] }))
  expect(stopped.ms).toBeUndefined()
  expect(stopped.tasks[0]!.ms).toBeUndefined()
  const waited = buildProgress(facts({ updates, idles: [idle(30)], agents: [agent({ running: false, runs: [{ from: 12, to: 50 }] })] }))
  expect(waited.ms).toBe(60)
  expect(waited.tasks[0]!.ms).toBe(60)
})

test("every task cancelled: done, with nothing to show over the composer", () => {
  expect(buildProgress(facts({ updates: [u(10, "A:cancelled")] }))).toMatchObject({ state: "done", strip: false, done: 0, total: 0 })
})

test("agents: at work, waiting for you or done, with their last run's times", () => {
  const { agents, waits } = buildProgress(
    facts({
      agents: [
        agent({ id: "a", action: { kind: "web" } }),
        agent({ id: "b", action: { kind: "read" } }),
        agent({ id: "c", running: false, runs: [{ from: 1, to: 2 }, { from: 12, to: 20 }] }),
      ],
      waits: [{ sessionID: "b", kind: "permission", what: "read sample.env" }],
    }),
  )
  expect(agents[0]).toEqual({ id: "a", name: "general", text: "Mirar librerías", status: "running", startedAt: 12, action: { kind: "web" } })
  expect(agents[1]).toMatchObject({ id: "b", status: "waiting", waitsFor: "read sample.env" })
  expect(agents[2]).toEqual({ id: "c", name: "general", text: "Mirar librerías", status: "done", startedAt: 12, endedAt: 20 })
  expect(waits).toHaveLength(1)
})

test("tasks that don't fit still count: a plan is not done while one of them is left", () => {
  const rest = { hidden: 3, done: 1, active: 0, total: 2 }
  const progress = buildProgress(facts({ updates: [{ ...u(10, "A:completed"), rest }] }))
  expect(progress).toMatchObject({ state: "working", done: 2, total: 3, more: 3 })
  expect(progress.current).toBeUndefined()
  expect(buildProgress(facts({ updates: [{ ...u(10, "A:completed"), rest: { ...rest, done: 2 } }] })).state).toBe("done")
  expect(buildProgress(facts())).not.toHaveProperty("more")
})

test("a task in progress that doesn't fit is not taken for the first one pending", () => {
  const rest = { hidden: 1, done: 0, active: 1, total: 1 }
  expect(buildProgress(facts({ updates: [{ ...u(10, "A:completed", "B:pending"), rest }] })).current).toBeUndefined()
  expect(buildProgress(facts({ updates: [{ ...u(10, "A:in_progress"), rest }] })).current).toBe(0)
})

test("what happened while two tasks were in hand is nobody's, even if one starts again or goes away", () => {
  const deeds = [{ kind: "change" as const, at: 15, files: ["a.ts"] }]
  const first = (...updates: ReturnType<typeof u>[]) => buildProgress(facts({ updates, deeds })).tasks.find((task) => task.text === "B")!.facts
  expect(first(u(10, "A:in_progress", "B:in_progress"), u(20, "A:completed", "B:completed"))).toBeUndefined()
  expect(first(u(10, "A:in_progress", "B:in_progress"), u(20, "A:completed", "B:completed"), u(30, "A:in_progress", "B:completed"))).toBeUndefined()
  expect(first(u(10, "A:in_progress", "B:in_progress"), u(20, "B:completed"))).toBeUndefined()
  expect(first({ ...u(10, "B:in_progress"), rest: { hidden: 1, done: 0, active: 1, total: 1 } }, u(20, "B:completed"))).toBeUndefined()
  expect(first(u(10, "A:pending", "B:in_progress"), u(20, "A:in_progress", "B:completed"), u(30, "A:completed", "B:completed"))).toMatchObject({ files: 1 })
})
