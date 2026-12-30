import { afterEach, beforeEach, expect, test, vi } from "vitest"
import { problems } from "../src/guard"
import type { ServerContext, ServerEvent } from "../src/server/context"
import { startWatch } from "../src/server/watch"

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

function world(above: Record<string, string[]> = {}) {
  let push: (event: ServerEvent) => void = () => {}
  let signal: AbortSignal | undefined
  let subscriptions = 0
  let breakNow: () => void = () => {}
  const ctx = {
    location: { directory: "/work" },
    event: {
      subscribe(options: { signal: AbortSignal }) {
        subscriptions++
        signal = options.signal
        const queue: ServerEvent[] = []
        let wake: () => void = () => {}
        let broken = false
        push = (event) => (queue.push(event), wake())
        breakNow = () => ((broken = true), wake())
        return (async function* () {
          for (;;) {
            if (broken) throw new Error("stream")
            const next = queue.shift()
            if (next) yield next
            else await new Promise<void>((resolve) => (wake = resolve))
          }
        })()
      },
    },
  } as unknown as ServerContext
  const changed: string[] = []
  const touched: string[] = []
  const forgotten: string[] = []
  const remembered: string[] = []
  const born: string[] = []
  const watch = startWatch(ctx, { changed: (id) => changed.push(id), touch: (id) => touched.push(id), forget: (id) => forgotten.push(id), remember: (id) => void remembered.push(id), above: (id) => above[id] ?? [], born: (id) => void born.push(id), missed: () => ["root"] })
  const send = async (type: string, data: Record<string, unknown> = { sessionID: "root" }, directory = "/work") => {
    push({ type, data, location: { directory } })
    await vi.advanceTimersByTimeAsync(0)
  }
  return { changed, touched, born, forgotten, remembered, watch, send, signal: () => signal!, subscriptions: () => subscriptions, breakNow: () => breakNow() }
}

test("a burst of events gives one notice, 150 ms after the first", async () => {
  const { changed, send } = world()
  for (let i = 0; i < 10; i++) {
    await send("session.tool.called")
    await vi.advanceTimersByTimeAsync(10)
  }
  expect(changed).toEqual([])
  await vi.advanceTimersByTimeAsync(60)
  expect(changed).toEqual(["root"])
  await send("session.tool.success")
  await vi.advanceTimersByTimeAsync(150)
  expect(changed).toEqual(["root", "root"])
})

test("text being written, and other folders' events, are not a change", async () => {
  const { changed, send } = world()
  await send("session.text.delta")
  await send("session.tool.input.delta")
  await send("session.tool.called", { sessionID: "other" }, "/elsewhere")
  await vi.advanceTimersByTimeAsync(500)
  expect(changed).toEqual([])
})

test("a subagent's change is its parent's too, even from another folder", async () => {
  const { changed, touched, send } = world({ kid: ["root"] })
  await send("session.tool.called", { sessionID: "kid" }, "/elsewhere")
  expect(touched).toEqual(["kid"])
  await vi.advanceTimersByTimeAsync(150)
  // Again just before the notice, for a read that came too soon. The parent has nothing new of its own.
  expect(touched).toEqual(["kid", "kid"])
  expect([...changed].sort()).toEqual(["kid", "root"])
})

test("what happens to a subagent's subagent reaches everyone above it", async () => {
  const { changed, send } = world({ kid: ["root"], grandkid: ["root", "kid"] })
  await send("permission.asked", { sessionID: "grandkid" })
  await vi.advanceTimersByTimeAsync(150)
  expect([...changed].sort()).toEqual(["grandkid", "kid", "root"])
  await send("session.created", { sessionID: "new", parentID: "kid" })
  await vi.advanceTimersByTimeAsync(150)
  expect(changed.slice(3).sort()).toEqual(["kid", "new", "root"])
})

test("a session is read before a compaction hides its messages", async () => {
  const { remembered, send } = world()
  await send("session.compaction.started")
  await send("session.compaction.started", { sessionID: "other" }, "/elsewhere")
  expect(remembered).toEqual(["root"])
})

test("it may also be compacted halfway: a session is read each time its plan is written", async () => {
  const { remembered, send } = world()
  await send("session.tool.called", { sessionID: "root", id: "c1", input: { todos: [] } })
  expect(remembered).toEqual([])
  await send("session.tool.success", { sessionID: "root", id: "c1" })
  await send("session.tool.called", { sessionID: "root", id: "c2", input: { tasks: [] } })
  await send("session.tool.failed", { sessionID: "root", id: "c2" })
  expect(remembered).toEqual(["root"])
})

test("a compaction may start and end at once: a session is also read when its turn ends", async () => {
  const { remembered, send } = world()
  await send("session.tool.called", { sessionID: "root", id: "c1", input: { command: "ls" } })
  await send("session.tool.success", { sessionID: "root", id: "c1" })
  expect(remembered).toEqual([])
  for (const end of ["succeeded", "failed", "interrupted"]) await send(`session.execution.${end}`)
  expect(remembered).toEqual(["root", "root", "root"])
})

test("a new subagent, a permission and a question count", async () => {
  const { changed, send } = world()
  await send("session.created", { sessionID: "new", parentID: "root" })
  await vi.advanceTimersByTimeAsync(150)
  expect([...changed].sort()).toEqual(["new", "root"])
  await send("form.created", { form: { id: "f", sessionID: "s2" } })
  await send("permission.asked", { id: "p", sessionID: "s3" })
  await vi.advanceTimersByTimeAsync(150)
  expect(changed.slice(2)).toEqual(["s2", "s3"])
})

test("a command of the user's own is a change", async () => {
  const { touched, send } = world()
  await send("session.shell.started")
  await send("session.shell.ended")
  expect(touched).toEqual(["root", "root"])
})

test("what comes just before a notice, and may not be stored yet, gets another", async () => {
  const { changed, touched, send } = world({ kid: ["root"] })
  await send("session.tool.called", { sessionID: "root" })
  await vi.advanceTimersByTimeAsync(140)
  await send("session.tool.called", { sessionID: "kid" })
  await vi.advanceTimersByTimeAsync(10)
  expect(changed).toEqual(["root"])
  touched.length = 0
  await vi.advanceTimersByTimeAsync(200)
  expect(touched).toContain("kid")
  expect(changed.filter((id) => id === "root")).toHaveLength(2)
  await vi.advanceTimersByTimeAsync(1000)
  expect(changed.filter((id) => id === "root")).toHaveLength(2)
})

test("a session's own change is told before anything else, even from a folder it is no longer in", async () => {
  const { touched, changed, send } = world()
  await send("session.tool.called")
  await send("session.tool.called", { sessionID: "moved" }, "/elsewhere")
  expect(touched).toEqual(["root", "moved"])
  await vi.advanceTimersByTimeAsync(150)
  expect(changed).toEqual(["root"])
})

test("a subagent born in another folder is news for everyone above it", async () => {
  const { born, changed, send } = world({ kid: ["root"] })
  await send("session.created", { sessionID: "grandkid", parentID: "kid" }, "/elsewhere")
  expect(born).toEqual(["kid"])
  await vi.advanceTimersByTimeAsync(150)
  // Once more: whoever asked in between may not have seen it.
  expect(born).toEqual(["kid", "kid"])
  expect([...changed].sort()).toEqual(["grandkid", "kid", "root"])
})

test("a committed revert and a deleted session are forgotten", async () => {
  const { forgotten, send } = world()
  await send("session.revert.committed")
  await send("session.deleted", { sessionID: "gone" })
  expect(forgotten).toEqual(["root", "gone"])
})

test("a stream that breaks is taken up again", async () => {
  const { changed, send, breakNow, subscriptions } = world()
  breakNow()
  await vi.advanceTimersByTimeAsync(1000)
  expect(subscriptions()).toBe(2)
  // What happened in between was not heard.
  await vi.advanceTimersByTimeAsync(150)
  expect(changed).toEqual(["root"])
  await send("session.tool.called", { sessionID: "other" })
  await vi.advanceTimersByTimeAsync(150)
  expect(changed).toEqual(["root", "other"])
})

test("closing stops the stream and the notices on their way", async () => {
  const { changed, send, watch, signal, breakNow, subscriptions } = world()
  await send("session.tool.called")
  watch.close()
  expect(signal().aborted).toBe(true)
  breakNow()
  await vi.advanceTimersByTimeAsync(5000)
  expect(changed).toEqual([])
  expect(subscriptions()).toBe(1)
})

test("a stream that breaks once is no problem; one that keeps breaking is", async () => {
  const { breakNow, send } = world()
  breakNow()
  await vi.advanceTimersByTimeAsync(1000)
  expect(problems().has("server.events")).toBe(false)
  for (let i = 0; i < 3; i++) {
    breakNow()
    await vi.advanceTimersByTimeAsync(1000)
  }
  expect(problems().has("server.events")).toBe(true)
  await send("session.tool.called")
  expect(problems().has("server.events")).toBe(false)
})

test("a clock that is set back does not make notices without end", async () => {
  const { changed, send } = world()
  await send("session.tool.called")
  vi.setSystemTime(Date.now() - 3_600_000)
  await vi.advanceTimersByTimeAsync(3000)
  expect(changed).toEqual(["root"])
})

test("a parent's notice also brings what its subagents did just before", async () => {
  const { touched, born, send } = world({ kid: ["root"] })
  await send("session.tool.called", { sessionID: "root" })
  await vi.advanceTimersByTimeAsync(60)
  await send("session.tool.called", { sessionID: "kid" })
  await send("session.created", { sessionID: "grandkid", parentID: "kid" })
  touched.length = born.length = 0
  await vi.advanceTimersByTimeAsync(90)
  expect(touched).toEqual(expect.arrayContaining(["root", "kid", "grandkid"]))
  expect(born).toEqual(["kid"])
})
