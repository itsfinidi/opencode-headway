import { expect, test } from "vitest"
import { createFeed, type Answer, type Target } from "../src/client/feed"
import type { Progress } from "../src/model/types"

const progress = (title: string) => ({ title }) as unknown as Progress
const A: Target = { sessionID: "a", directory: "/work" }
const B: Target = { sessionID: "b", directory: "/work" }

/** A server whose answers come when the test says, and a clock the test moves. */
function world() {
  const asked: { target: Target; answer: (value: Answer) => void; fail: () => void }[] = []
  const timers: { seconds: number; fn: () => void; off: boolean; fired?: boolean; cut?: boolean }[] = []
  const feed = createFeed({
    snapshot: (target) => new Promise((resolve, reject) => asked.push({ target, answer: resolve, fail: () => reject(new Error("x")) })),
    delay: (seconds, fn) => {
      const timer: (typeof timers)[number] = { seconds, fn, off: false }
      timers.push(timer)
      return { cancel: () => void (timer.fired ? (timer.cut = true) : (timer.off = true)) }
    },
  })
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
  return {
    feed, asked, timers,
    ok: async (index: number, title = "x") => (asked[index]!.answer({ ok: true, progress: progress(title) }), await settle()),
    no: async (index: number, missing = false) => (asked[index]!.answer({ ok: false, missing }), await settle()),
    fail: async (index: number) => (asked[index]!.fail(), await settle()),
    tick: async () => { const timer = timers.findLast((each) => !each.off)!; timer.off = timer.fired = true; timer.fn(); await settle() },
  }
}

test("nothing open, nothing asked", () => {
  const { feed, asked } = world()
  expect(feed.state()).toEqual({ status: "idle" })
  feed.changed("a")
  feed.reconnected()
  expect(asked).toEqual([])
})

test("an open session is read and its changes followed", async () => {
  const { feed, asked, ok } = world()
  let changes = 0
  feed.onChange(() => changes++)
  feed.open(A)
  expect(feed.state()).toEqual({ status: "loading", sessionID: "a" })
  await ok(0, "one")
  expect(feed.state()).toEqual({ status: "ready", sessionID: "a", progress: { title: "one" }, stale: false })
  feed.changed("b")
  expect(asked).toHaveLength(1)
  feed.changed("a")
  await ok(1, "two")
  expect(feed.state()).toMatchObject({ progress: { title: "two" } })
  expect(changes).toBe(3)
})

test("a late answer for the session before is never shown", async () => {
  const { feed, ok } = world()
  feed.open(A)
  feed.open(B)
  await ok(0, "A's plan")
  expect(feed.state()).toEqual({ status: "loading", sessionID: "b" })
  await ok(1, "B's plan")
  expect(feed.state()).toMatchObject({ sessionID: "b", progress: { title: "B's plan" } })
})

test("changes during a read give exactly one more", async () => {
  const { feed, asked, ok } = world()
  feed.open(A)
  feed.changed("a")
  feed.changed("a")
  expect(asked).toHaveLength(1)
  await ok(0)
  expect(asked).toHaveLength(2)
  await ok(1)
  expect(asked).toHaveLength(2)
})

test("a server without Headway is not asked again until something may have changed", async () => {
  const { feed, asked, timers, no, ok, tick } = world()
  feed.open(A)
  await no(0, true)
  expect(feed.state()).toEqual({ status: "missing", sessionID: "a" })
  // It may still be loading: a few more tries, and no more.
  for (const index of [1, 2, 3]) {
    await tick()
    await no(index, true)
  }
  expect(timers.map(({ seconds }) => seconds)).toEqual([1, 2, 4])
  expect(asked).toHaveLength(4)
  // Only Headway sends this: it has been loaded since.
  feed.changed("a")
  await ok(4)
  expect(feed.state()).toMatchObject({ status: "ready" })
})

test("a session opened while Headway was still loading is shown as soon as it answers", async () => {
  const { feed, timers, no, ok, tick } = world()
  feed.open(A)
  await no(0, true)
  await tick()
  await ok(1, "one")
  expect(feed.state()).toMatchObject({ status: "ready", progress: { title: "one" } })
  expect(timers).toHaveLength(1)
})

test("a passing failure keeps the last progress, marked, and tries again more slowly each time", async () => {
  const { feed, timers, ok, no, fail, tick } = world()
  feed.open(A)
  await ok(0, "one")
  feed.changed("a")
  await fail(1)
  expect(feed.state()).toMatchObject({ status: "ready", progress: { title: "one" }, stale: true })
  for (let i = 2; i < 8; i++) {
    await tick()
    await no(i)
  }
  expect(timers.map((timer) => timer.seconds)).toEqual([1, 2, 4, 8, 16, 30, 30])
  await tick()
  await ok(8, "two")
  expect(feed.state()).toMatchObject({ progress: { title: "two" }, stale: false })
})

test("while a retry waits, a change or a new connection asks at once, and the retry is dropped", async () => {
  const { feed, asked, timers, no, ok } = world()
  feed.open(A)
  await no(0)
  expect(feed.state()).toEqual({ status: "loading", sessionID: "a" })
  feed.changed("a")
  expect(asked).toHaveLength(2)
  expect(timers[0]!.off).toBe(true)
  await ok(1)
  expect(feed.state()).toMatchObject({ status: "ready" })
})

test("a new connection doesn't wait for an answer the old one may never give", async () => {
  const { feed, asked, ok } = world()
  feed.open(A)
  feed.reconnected()
  expect(asked).toHaveLength(2)
  await ok(1, "new")
  await ok(0, "old")
  expect(feed.state()).toMatchObject({ status: "ready", progress: { title: "new" } })
  expect(asked).toHaveLength(2)
})

test("opening the same session again does nothing; the same one in another folder does", async () => {
  const { feed, asked, ok } = world()
  feed.open(A)
  await ok(0)
  feed.open({ ...A })
  expect(asked).toHaveLength(1)
  feed.open({ ...A, directory: "/moved" })
  expect(asked).toHaveLength(2)
})

test("closing one, or for good, stops everything", async () => {
  const { feed, asked, ok, no, timers } = world()
  feed.open(A)
  feed.open(undefined)
  expect(feed.state()).toEqual({ status: "idle" })
  await ok(0)
  expect(feed.state()).toEqual({ status: "idle" })
  feed.open(B)
  await no(1)
  feed.close()
  expect(timers[0]!.off).toBe(true)
  feed.open(A)
  feed.changed("b")
  expect(asked).toHaveLength(2)
  expect(feed.state()).toEqual({ status: "idle" })
})

test("a listener that throws does not keep the others from hearing", async () => {
  const { feed, ok } = world()
  let heard = 0
  feed.onChange(() => { throw new Error("x") })
  const off = feed.onChange(() => heard++)
  feed.open(A)
  await ok(0)
  expect(heard).toBe(2)
  off()
  feed.open(undefined)
  expect(heard).toBe(2)
})

test("a change heard while asking a server that did not have Headway yet is not lost", async () => {
  const { feed, asked, no, ok } = world()
  feed.open(A)
  feed.changed("a")
  await no(0, true)
  expect(asked).toHaveLength(2)
  await ok(1, "one")
  expect(feed.state()).toMatchObject({ status: "ready", progress: { title: "one" } })
})

test("a retry never cancels the timer it runs in: Desktop would drop what it has just asked", async () => {
  const { feed, asked, timers, no, ok, tick } = world()
  feed.open(A)
  await no(0)
  await tick()
  expect(asked).toHaveLength(2)
  // Nor does anything that comes while the answer is on its way.
  feed.changed("a")
  feed.reconnected()
  await ok(2, "one")
  feed.open(B)
  expect(timers.map(({ cut }) => cut)).toEqual([undefined])
})
