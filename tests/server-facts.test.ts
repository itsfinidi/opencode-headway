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
  // OpenCode tells of every new message; one added to a list in place has to be told by the test.
  const messages: Record<string, unknown[]> = new Proxy({ root: [] } as Record<string, unknown[]>, {
    set: (all, id: string, now: unknown[]) => ((all[id] = now), facts.touch(id), true),
  })
  const permissions: Record<string, unknown[]> = {}
  const forms: Record<string, unknown[]> = {}
  const reads: string[] = []
  const listed: unknown[] = []
  const broken = new Set<string>()
  const held = new Map<string, Promise<void>>()
  const ctx = {
    session: {
      get: async ({ sessionID }: { sessionID: string }) => {
        if (!sessions[sessionID]) throw new Error("not found")
        return sessions[sessionID]
      },
      context: async ({ sessionID }: { sessionID: string }) => {
        reads.push(sessionID)
        if (broken.delete(sessionID)) throw new Error("no answer")
        const now = [...(messages[sessionID] ?? [])]
        const wait = held.get(sessionID)
        held.delete(sessionID)
        await wait
        return now
      },
      list: async (input: { parentID: string }) => (listed.push(input), { data: Object.values(sessions).filter((each) => each.parentID === input.parentID), cursor: {} }),
      form: { list: async ({ sessionID }: { sessionID: string }) => forms[sessionID] ?? [] },
    },
    permission: { list: async ({ sessionID }: { sessionID: string }) => permissions[sessionID] ?? [] },
  } as unknown as ServerContext
  /** The next read of this session's messages fails. */
  const fail = (id: string) => void broken.add(id)
  /** The next one is answered, with what there was, when the function it gives is called. */
  const hold = (id: string) => {
    let release = () => {}
    held.set(id, new Promise((resolve) => (release = resolve)))
    return release
  }
  const facts = createFacts(ctx)
  return { sessions, messages, permissions, forms, reads, listed, fail, hold, facts }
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
    deeds: [{ kind: "run", at: 21, checks: [] }],
  })
})

test("what was done during a task comes with it, the subagents' part too", async () => {
  const { facts, messages, sessions } = world()
  const run = (command: string, at: number) => { const each = call("shell", { command }, at); Object.assign(each.state, { metadata: { exit: 0, status: "completed" } }); return each }
  messages.root = [user("m1", 5), said("m2", 10, call("todowrite", list("A:in_progress", "B:pending"), 12)), said("m3", 20, call("write", { path: "/work/a.ts" }, 21)), said("m4", 30, run("npm test", 31)), said("m5", 40, call("todowrite", list("A:completed", "B:in_progress"), 41))]
  sessions.kid = { id: "kid", title: "x", parentID: "root", time: { created: 22, busy: 22, idle: 29 } }
  messages.kid = [said("k1", 23, call("write", { path: "/work/b.ts" }, 24))]
  const [a, b] = buildProgress(await facts.read("root")).tasks
  expect(a!.facts).toEqual({ files: 2, checks: [{ name: "npm test", result: "ok" }], agents: true })
  expect(b).not.toHaveProperty("facts")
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

test("a plan that ends while nobody looks survives the compaction that follows", async () => {
  const { facts, messages, sessions } = world()
  messages.root = [user("m1", 1), said("m2", 10, call("todowrite", list("A:in_progress"), 12))]
  await facts.read("root")
  messages.root.push(said("m3", 20, call("todowrite", list("A:completed"), 22)), idle("m4", 25))
  sessions.root!.time = { created: 0, busy: 1, idle: 25 }
  await facts.remember("root")
  messages.root = [{ type: "compaction", id: "m5", status: "completed", reason: "auto", time: { created: 30 } }]
  expect(buildProgress(await facts.read("root"))).toMatchObject({ state: "done", done: 1, total: 1 })
})

test("a message sent while the agent works on a subagent's report goes on with the plan", async () => {
  const { facts, messages, sessions } = world()
  messages.root = [user("m1", 1), said("m2", 10, call("todowrite", list("A:in_progress"), 12)), idle("m3", 15), { type: "synthetic", id: "m4", time: { created: 20 } }, said("m5", 21), user("m6", 25)]
  sessions.root!.time = { created: 0, busy: 20, idle: 15 }
  expect(buildProgress(await facts.read("root")).state).toBe("working")
})

test("a command of the user's own, which wakes nobody, does not make an old plan the current one", async () => {
  const { facts, messages, sessions } = world()
  messages.root = [user("m1", 1), said("m2", 10, call("todowrite", list("A:in_progress"), 12)), idle("m3", 15), { type: "synthetic", id: "m4", time: { created: 20 } }, user("m5", 25)]
  sessions.root!.time = { created: 0, busy: 25, idle: 15 }
  expect(buildProgress(await facts.read("root")).state).toBe("previous")
})

test("what only a late answer knows is kept, without undoing anything newer", async () => {
  const { facts, messages, hold } = world()
  await facts.read("root")
  messages.root = [user("m1", 1), said("m2", 10, call("todowrite", list("A:completed"), 12))]
  const release = hold("root")
  const late = facts.remember("root")
  messages.root = [{ type: "compaction", id: "m3", status: "completed", reason: "auto", time: { created: 20 } }]
  await facts.read("root")
  release()
  await late
  expect((await facts.read("root")).updates).toHaveLength(1)
})

test("subagents nobody has asked about do not take the place of sessions", async () => {
  const { facts, messages, sessions } = world()
  messages.root = [said("m1", 1, call("todowrite", list("A:in_progress"), 2))]
  await facts.remember("root")
  for (let i = 0; i < 60; i++) {
    sessions[`k${i}`] = { id: `k${i}`, parentID: "elsewhere", time: { created: 0 } }
    await facts.remember(`k${i}`)
  }
  messages.root = []
  expect((await facts.read("root")).updates).toHaveLength(1)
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
  expect(facts.above("kid")).toEqual(["root"])
  facts.touch("kid")
  await facts.read("root")
  expect(reads.filter((id) => id === "kid")).toHaveLength(2)
  expect(listed[0]).toEqual({ parentID: "root", limit: 20, order: "desc" })
})

test("the session's own messages are read again only after something happened to it, not to a subagent", async () => {
  const { facts, sessions, reads } = world()
  sessions.kid = { id: "kid", title: "x", parentID: "root", time: { created: 10, busy: 10 } }
  await facts.read("root")
  facts.touch("kid")
  await facts.read("root")
  expect(reads.filter((id) => id === "root")).toHaveLength(1)
  facts.touch("root")
  await facts.read("root")
  expect(reads.filter((id) => id === "root")).toHaveLength(2)
})

test("a change that comes while the session is being read is read next time", async () => {
  const { facts, messages, hold } = world()
  const release = hold("root")
  const early = facts.read("root")
  await new Promise((resolve) => setTimeout(resolve))
  messages.root = [said("m1", 1, call("todowrite", list("A:in_progress"), 2))]
  release()
  expect((await early).updates).toEqual([])
  expect((await facts.read("root")).updates).toHaveLength(1)
})

test("a subagent without subagents is not asked for them again until it has one", async () => {
  const { facts, sessions, listed } = world()
  for (let i = 0; i < 5; i++) sessions[`k${i}`] = { id: `k${i}`, parentID: "root", time: { created: i } }
  await facts.read("root")
  expect(listed).toHaveLength(6)
  await facts.read("root")
  expect(listed).toHaveLength(7)
  sessions.grandkid = { id: "grandkid", parentID: "k1", time: { created: 9 } }
  facts.born("k1")
  expect((await facts.read("root")).agents.map(({ id }) => id)).toContain("grandkid")
  facts.missed()
  listed.length = 0
  await facts.read("root")
  expect(listed).toHaveLength(7)
})

test("two reads at once get the same news of a subagent", async () => {
  const { facts, messages, sessions } = world()
  sessions.kid = { id: "kid", title: "x", parentID: "root", time: { created: 10, busy: 10 } }
  messages.kid = [user("k1", 11), said("k2", 12, call("read", { path: "a.ts" }, 13, "running"))]
  await facts.read("root")
  messages.kid = [user("k1", 11), said("k2", 12, call("shell", { command: "npm test" }, 14, "running"))]
  facts.touch("kid")
  const both = await Promise.all([facts.read("root"), facts.read("root")])
  for (const { agents } of both) expect(agents[0]!.action).toEqual({ kind: "run", detail: "npm test" })
})

test("a subagent that could not be read is read again", async () => {
  const { facts, messages, sessions, fail } = world()
  sessions.kid = { id: "kid", title: "x", parentID: "root", time: { created: 10, busy: 10 } }
  messages.kid = [user("k1", 11), said("k2", 12, call("read", { path: "a.ts" }, 13, "running"))]
  fail("kid")
  await expect(facts.read("root")).rejects.toThrow()
  expect((await facts.read("root")).agents[0]).toMatchObject({ runs: [{ from: 11 }], action: { kind: "read" } })
})

test("an answer that comes late does not undo a newer one", async () => {
  const { facts, messages, hold } = world()
  messages.root = [said("m1", 1, call("todowrite", list("A:in_progress"), 2))]
  const release = hold("root")
  const late = facts.read("root")
  // It has already asked for the messages.
  await new Promise((resolve) => setTimeout(resolve))
  messages.root = [said("m1", 1, call("todowrite", list("A:in_progress"), 2)), said("m2", 3, call("todowrite", list("A:completed"), 4), call("shell", { command: "npm test" }, 5, "running"))]
  await facts.read("root")
  release()
  expect((await late).action).toEqual({ kind: "run", detail: "npm test" })
})

test("a subagent's own subagent counts: it works, and what it waits for is shown", async () => {
  const { facts, messages, sessions, permissions } = world()
  messages.root = [user("m1", 1), said("m2", 10, call("todowrite", list("A:in_progress"), 12)), idle("m3", 40)]
  sessions.root!.time = { created: 0, busy: 1, idle: 40 }
  sessions.kid = { id: "kid", title: "x", parentID: "root", time: { created: 20, busy: 20, idle: 30 } }
  sessions.grandkid = { id: "grandkid", title: "y", parentID: "kid", time: { created: 25, busy: 25 } }
  messages.kid = [user("k1", 20), idle("k2", 30)]
  messages.grandkid = [user("g1", 25)]
  permissions.grandkid = [{ id: "p", action: "read", resources: ["sample.env"] }]
  const read = await facts.read("root")
  expect(read.waits).toEqual([{ sessionID: "grandkid", kind: "permission", what: "read sample.env" }])
  expect(buildProgress(read)).toMatchObject({ state: "waiting-agents", agents: [{ id: "grandkid", status: "waiting" }, { id: "kid", status: "done" }] })
  expect(facts.above("grandkid")).toEqual(["root"])
})

test("with more than 20 subagents, those at work are never left out", async () => {
  const { facts, sessions } = world()
  for (let i = 0; i < 15; i++) {
    sessions[`k${i}`] = { id: `k${i}`, parentID: "root", time: { created: 100 + i, busy: 100, idle: 200 } }
    sessions[`g${i}`] = { id: `g${i}`, parentID: `k${i}`, time: { created: 10 + i, busy: 10, ...(i === 0 ? {} : { idle: 20 }) } }
  }
  const { agents } = await facts.read("root")
  expect(agents).toHaveLength(20)
  expect(agents[0]!.id).toBe("g0")
})

test("after a gap in the events everything is read again", async () => {
  const { facts, sessions, reads } = world()
  sessions.kid = { id: "kid", title: "x", parentID: "root", time: { created: 10, busy: 10 } }
  await facts.read("root")
  expect(facts.missed()).toEqual(["root"])
  await facts.read("root")
  expect(reads.filter((id) => id === "kid")).toHaveLength(2)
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

test("asking for sessions that don't exist forgets none that do", async () => {
  const { facts, messages } = world()
  messages.root = [said("m2", 10, call("todowrite", list("A:in_progress"), 12))]
  await facts.read("root")
  messages.root = []
  for (let i = 0; i < 60; i++) await expect(facts.read(`gone${i}`)).rejects.toThrow()
  expect((await facts.read("root")).updates).toHaveLength(1)
})

test("a long title or name is cut", async () => {
  const { facts, sessions } = world()
  sessions.root!.title = "x".repeat(10_000)
  sessions.kid = { id: "kid", title: "y".repeat(10_000), agent: "z\n".repeat(10_000), parentID: "root", time: { created: 1 } }
  const { title, agents } = await facts.read("root")
  expect([title.length, agents[0]!.text.length, agents[0]!.name.length]).toEqual([200, 200, 60])
})

test("what waits says which command or site, not its keys", async () => {
  const { facts, permissions } = world()
  permissions.root = [{ action: "shell", resources: ["curl -H 'X: EXAMPLE' https://example.com"] }, { action: "webfetch", resources: ["https://example.com/?key=EXAMPLE"] }]
  expect((await facts.read("root")).waits.map((wait) => wait.what)).toEqual(["shell curl", "webfetch example.com"])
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
