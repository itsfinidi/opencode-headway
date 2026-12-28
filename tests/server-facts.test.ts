import { expect, test } from "vitest"
import { buildProgress } from "../src/model/progress"
import type { ServerContext } from "../src/server/context"
import { createFacts } from "../src/server/facts"

// Messages as OpenCode 2.6 keeps them (packages/schema/src/session-message.ts).
const user = (id: string, at: number) => ({ type: "user", id, text: "x", time: { created: at } })
const idle = (id: string, at: number, outcome = "succeeded") => ({ type: "idle", id, outcome, time: { created: at } })
const call = (name: string, input: unknown, at: number, status = "completed") => ({
  type: "tool", id: `call_${at}`, name, state: { status, input, content: [], metadata: {} }, time: { created: at, ran: at, ...(status === "completed" ? { completed: at } : {}) },
})
const said = (id: string, at: number, ...content: unknown[]) => ({ type: "assistant", id, agent: "build", content: [{ type: "text", text: "Sigo." }, ...content], time: { created: at } })
const list = (...tasks: string[]) => ({ todos: tasks.map((task) => ({ content: task.split(":")[0], status: task.split(":")[1] })) })

type Session = { id: string; title?: string; agent?: string; parentID?: string; revert?: { messageID?: string }; time: { created: number; busy?: number; idle?: number } }
function world() {
  const sessions: Record<string, Session> = { root: { id: "root", title: "Acceso", time: { created: 0, busy: 1 } } }
  const messages: Record<string, unknown[]> = { root: [] }
  const permissions: Record<string, unknown[]> = {}
  const forms: Record<string, unknown[]> = {}
  const reads: string[] = []
  const listed: unknown[] = []
  const ctx = {
    session: {
      get: async ({ sessionID }: { sessionID: string }) => sessions[sessionID],
      context: async ({ sessionID }: { sessionID: string }) => (reads.push(sessionID), messages[sessionID] ?? []),
      list: async (input: { parentID: string }) => (listed.push(input), { data: Object.values(sessions).filter((each) => each.parentID === input.parentID), cursor: {} }),
      form: { list: async ({ sessionID }: { sessionID: string }) => forms[sessionID] ?? [] },
    },
    permission: { list: async ({ sessionID }: { sessionID: string }) => permissions[sessionID] ?? [] },
  } as unknown as ServerContext
  return { sessions, messages, permissions, forms, reads, listed, facts: createFacts(ctx) }
}

test("the plan, the user's messages and what the agent does now", async () => {
  const { facts, messages } = world()
  messages.root = [user("m1", 5), said("m2", 10, call("todowrite", list("A:in_progress", "B:pending"), 12)), said("m3", 20, call("shell", { command: "npm test" }, 21, "running"))]
  expect(await facts.read("root")).toEqual({
    title: "Acceso",
    running: true,
    updates: [{ id: "call_12", at: 12, tasks: [{ text: "A", status: "in_progress" }, { text: "B", status: "pending" }] }],
    prompts: [{ at: 5, first: true }],
    idles: [],
    action: { kind: "run", detail: "npm test" },
    agents: [],
    waits: [],
  })
})

test("a call that failed or has not finished is no plan, nor an action when it writes the list", async () => {
  const { facts, messages } = world()
  messages.root = [said("m1", 1, call("todowrite", list("A:pending"), 2, "error"), call("todowrite", list("A:pending"), 3, "running"))]
  const read = await facts.read("root")
  expect(read.updates).toEqual([])
  expect(read.action).toBeUndefined()
})

test("working or not comes from the session's own times", async () => {
  const { facts, sessions } = world()
  sessions.root!.time = { created: 0, busy: 5, idle: 9 }
  expect((await facts.read("root")).running).toBe(false)
  sessions.root!.time = { created: 0, busy: 15, idle: 9 }
  expect((await facts.read("root")).running).toBe(true)
  sessions.root!.time = { created: 0 }
  expect((await facts.read("root")).running).toBe(false)
})

test("only the first message since the session went idle is marked as first", async () => {
  const { facts, messages } = world()
  messages.root = [user("m1", 1), user("m2", 2), idle("m3", 3, "failed"), user("m4", 4)]
  const read = await facts.read("root")
  expect(read.prompts).toEqual([{ at: 1, first: true }, { at: 2, first: false }, { at: 4, first: true }])
  expect(read.idles).toEqual([{ at: 3, outcome: "failed" }])
})

test("a compaction halfway through keeps the plan and its times", async () => {
  const { facts, messages } = world()
  messages.root = [user("m1", 1), said("m2", 10, call("todowrite", list("A:in_progress", "B:pending"), 12))]
  await facts.read("root")
  messages.root = [{ type: "compaction", id: "m3", status: "completed", reason: "auto", time: { created: 20 } }, said("m4", 30, call("todowrite", list("A:completed", "B:in_progress"), 32))]
  const progress = buildProgress(await facts.read("root"))
  expect(progress).toMatchObject({ state: "working", done: 1, total: 2 })
  expect(progress.tasks[0]!.ms).toBe(20)
})

test("after a revert is committed what it removed is forgotten", async () => {
  const { facts, messages } = world()
  messages.root = [user("m1", 1), said("m2", 10, call("todowrite", list("A:in_progress"), 12))]
  await facts.read("root")
  messages.root = [user("m1", 1)]
  facts.forget("root")
  expect((await facts.read("root")).updates).toEqual([])
})

test("a staged revert leaves out everything from its message on", async () => {
  const { facts, messages, sessions } = world()
  messages.root = [user("m1", 1), said("m2", 10, call("todowrite", list("A:in_progress"), 12)), user("m3", 20), said("m4", 30, call("todowrite", list("A:completed"), 32))]
  sessions.root!.revert = { messageID: "m3" }
  const read = await facts.read("root")
  expect(read.updates).toHaveLength(1)
  expect(read.prompts).toHaveLength(1)
})

test("a staged revert to any message, or to one from before a compaction, is followed", async () => {
  const { facts, messages, sessions } = world()
  messages.root = [user("m1", 1), { type: "skill", id: "m2", time: { created: 5 } }, said("m3", 10, call("todowrite", list("A:in_progress"), 12))]
  sessions.root!.revert = { messageID: "m2" }
  expect(await facts.read("root")).toMatchObject({ updates: [], prompts: [{ at: 1 }] })
  sessions.root!.revert = { messageID: "long-gone" }
  expect(await facts.read("root")).toMatchObject({ updates: [], prompts: [] })
})

test("a subagent woken by a report starts a stretch; a change of model does not", async () => {
  const { facts, messages, sessions } = world()
  sessions.kid = { id: "kid", title: "x", agent: "general", parentID: "root", time: { created: 1, busy: 20 } }
  messages.kid = [user("k1", 2), idle("k2", 4), { type: "model-switched", id: "k3", time: { created: 10 } }, { type: "synthetic", id: "k4", time: { created: 20 } }]
  expect((await facts.read("root")).agents[0]!.runs).toEqual([{ from: 2, to: 4 }, { from: 20 }])
})

test("subagents: who they are, their stretches of work and what they do", async () => {
  const { facts, messages, sessions } = world()
  sessions.kid = { id: "kid", title: "Mirar librerías", agent: "general", parentID: "root", time: { created: 10, busy: 10 } }
  sessions.old = { id: "old", title: "Otro", parentID: "root", time: { created: 2, busy: 6, idle: 8 } }
  messages.kid = [user("k1", 11), said("k2", 12, call("webfetch", { url: "https://example.com/x" }, 13, "running"))]
  messages.old = [user("o1", 2), idle("o2", 4), user("o3", 6), idle("o4", 8)]
  expect((await facts.read("root")).agents).toEqual([
    { id: "kid", name: "general", text: "Mirar librerías", running: true, runs: [{ from: 11 }], action: { kind: "web", detail: "example.com" } },
    { id: "old", name: "subagent", text: "Otro", running: false, runs: [{ from: 2, to: 4 }, { from: 6, to: 8 }] },
  ])
})

test("a subagent that stopped without a mark ends at its last message", async () => {
  const { facts, messages, sessions } = world()
  sessions.kid = { id: "kid", title: "x", agent: "general", parentID: "root", time: { created: 10, busy: 10, idle: 30 } }
  messages.kid = [user("k1", 11), said("k2", 25)]
  expect((await facts.read("root")).agents[0]!.runs).toEqual([{ from: 11, to: 25 }])
})

test("a subagent's messages are read again only after something happened to it", async () => {
  const { facts, sessions, reads, listed } = world()
  sessions.kid = { id: "kid", title: "x", parentID: "root", time: { created: 10, busy: 10 } }
  await facts.read("root")
  await facts.read("root")
  expect(reads.filter((id) => id === "kid")).toHaveLength(1)
  expect(facts.parentOf("kid")).toBe("root")
  facts.touch("kid")
  await facts.read("root")
  expect(reads.filter((id) => id === "kid")).toHaveLength(2)
  expect(listed[0]).toEqual({ parentID: "root", limit: 20, order: "desc" })
})

test("what waits for the user: permissions and questions, the subagents' too", async () => {
  const { facts, sessions, permissions, forms } = world()
  sessions.kid = { id: "kid", title: "x", parentID: "root", time: { created: 10, busy: 10 } }
  permissions.kid = [{ id: "p1", sessionID: "kid", action: "read", resources: ["sample.env", "b"] }]
  forms.root = [{ id: "f1", sessionID: "root", title: "¿Qué base de datos?", fields: [] }]
  expect((await facts.read("root")).waits).toEqual([
    { sessionID: "root", kind: "question", what: "¿Qué base de datos?" },
    { sessionID: "kid", kind: "permission", what: "read sample.env" },
  ])
})

test("only the 50 sessions read last are remembered", async () => {
  const { facts, messages, sessions } = world()
  messages.root = [said("m2", 10, call("todowrite", list("A:in_progress"), 12))]
  await facts.read("root")
  messages.root = []
  for (let i = 0; i < 49; i++) {
    sessions[`s${i}`] = { id: `s${i}`, time: { created: 0 } }
    await facts.read(`s${i}`)
  }
  expect((await facts.read("root")).updates).toHaveLength(1)
  for (let i = 0; i < 50; i++) await facts.read(`s${i % 49}`)
  sessions.more = { id: "more", time: { created: 0 } }
  await facts.read("more")
  expect((await facts.read("root")).updates).toEqual([])
})
