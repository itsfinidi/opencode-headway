import { afterEach, beforeEach, expect, test, vi } from "vitest"
import type { ServerContext, ServerEvent } from "../src/server/context"
import plugin from "../src/server/index"

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

function world({ brokenTools = false } = {}) {
  const emitted: unknown[] = []
  let snapshot: (input: unknown) => Promise<object> = async () => ({})
  let push: (event: ServerEvent) => void = () => {}
  let signal: AbortSignal | undefined
  let down = false
  const ctx = {
    options: {},
    location: { directory: "/work" },
    tool: { transform: async () => { if (brokenTools) throw new Error("no") } },
    permission: { list: async () => [] },
    rpc: { register: async (_: unknown, methods: Record<string, typeof snapshot>) => ((snapshot = methods.snapshot!), { events: { emit: async (name: string, data: object) => void emitted.push([name, data]) } }) },
    event: { async *subscribe(options: { signal: AbortSignal }) { signal = options.signal; for (;;) yield await new Promise<ServerEvent>((resolve) => (push = resolve)) } },
    session: {
      hook: async () => {},
      get: async () => { if (down) throw new Error("the user's text"); return { id: "root", title: "Acceso", time: { created: 0, busy: 1 } } },
      context: async () => [{ type: "assistant", id: "m1", time: { created: 1 }, content: [{ type: "tool", id: "c", name: "todowrite", time: { created: 2, completed: 3 }, state: { status: "completed", input: { todos: [{ content: "A", status: "in_progress" }] } } }] }],
      list: async () => ({ data: [] }),
      form: { list: async () => [] },
    },
  } as unknown as ServerContext
  return { ctx, emitted, snapshot: (input: unknown) => snapshot(input), push: (event: ServerEvent) => push(event), signal: () => signal, breakDown: () => (down = true) }
}

test("the snapshot is the session's progress, as plain data", async () => {
  const w = world()
  await plugin.setup(w.ctx)
  const answer = await w.snapshot({ sessionID: "root" })
  expect(answer).toMatchObject({ state: "working", strip: true, title: "Acceso", done: 0, total: 1 })
  expect(answer).not.toHaveProperty("problems")
  expect(JSON.parse(JSON.stringify(answer))).toEqual(answer)
})

test("a session that can't be read answers without quoting anything of it", async () => {
  const w = world()
  await plugin.setup(w.ctx)
  w.breakDown()
  await expect(w.snapshot({ sessionID: "root" })).rejects.toThrow(/^unavailable$/)
  await expect(w.snapshot({})).rejects.toThrow(/^unavailable$/)
})

test("a change is announced to the apps until the part is unloaded", async () => {
  const w = world()
  const stop = await plugin.setup(w.ctx)
  w.push({ type: "session.tool.called", data: { sessionID: "root" }, location: { directory: "/work" } })
  await vi.advanceTimersByTimeAsync(150)
  expect(w.emitted).toEqual([["updated", { sessionID: "root" }]])
  stop()
  expect(w.signal()!.aborted).toBe(true)
})

test("if the agent can't be helped, the progress is still served", async () => {
  const w = world({ brokenTools: true })
  await plugin.setup(w.ctx)
  const answer = await w.snapshot({ sessionID: "root" })
  expect(answer).toMatchObject({ total: 1 })
  // Which part and what kind of error, never its text.
  expect(answer).toMatchObject({ problems: ["server.guide · Error"] })
})
