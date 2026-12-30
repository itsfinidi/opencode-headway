import { expect, test } from "vitest"
import type { FeedState } from "../src/client/feed"
import { createMoments, FAREWELL, FILL, GLOW } from "../src/client/moments"
import type { Progress, TaskStatus } from "../src/model/types"
import { progress } from "./fixtures/progress"

const plan = (states: string, more: Partial<Progress> = {}): Progress => {
  const names: Record<string, TaskStatus> = { x: "completed", ">": "in_progress", ".": "pending", "-": "cancelled" }
  const tasks = [...states].map((each, i) => ({ text: `T${i}`, status: names[each]! }))
  const done = tasks.filter((task) => task.status === "completed").length
  return progress({ tasks, done, total: tasks.length, state: done === tasks.length ? "done" : "working", current: tasks.findIndex((task) => task.status === "in_progress"), ...more })
}
const ready = (progress: Progress, sessionID = "a"): FeedState => ({ status: "ready", sessionID, progress, stale: false })

/** A clock moved by hand, which runs what is due on the way. */
function world() {
  let now = 1_000_000
  let frames = 0
  let state: FeedState = { status: "idle" }
  const timers = new Set<{ at: number; fn: () => void; fired: boolean }>()
  const moments = createMoments({
    now: () => now,
    onFrame: () => void frames++,
    delay(seconds, fn) {
      const timer = { at: now + seconds * 1000, fn, fired: false }
      timers.add(timer)
      return { cancel: () => (expect(timer.fired).toBe(false), void timers.delete(timer)) }
    },
  })
  return {
    moments, timers, frames: () => frames,
    see: (next: FeedState) => moments.see((state = next)),
    look: () => moments.look(state),
    jump: (ms: number) => (now += ms),
    pass(ms: number) {
      const end = now + ms
      for (;;) {
        const next = [...timers].filter((timer) => timer.at <= end).sort((a, b) => a.at - b.at)[0]
        if (!next) break
        now = Math.max(now, next.at)
        timers.delete(next)
        next.fired = true
        next.fn()
      }
      now = end
    },
  }
}

test("a task that finishes while it is looked at fills its segment, glows and lets the next one show, in under a second", () => {
  const w = world()
  w.see(ready(plan(">..")))
  expect(w.look()).toEqual({ presence: 1 })
  w.see(ready(plan("x>.")))
  expect(w.look()).toEqual({ presence: 1, burst: { finished: [0], text: "T0", fill: 0, glow: 0 } })
  w.pass(FILL / 2)
  const half = w.look().burst!
  expect(half.fill).toBeGreaterThan(0.4)
  expect(half.fill).toBeLessThan(1)
  w.pass(FILL / 2 + 1)
  expect(w.look().burst).toMatchObject({ fill: 1 })
  expect(w.look().burst!.glow).toBeGreaterThan(0.9)
  w.pass(GLOW)
  expect(FILL + GLOW).toBeLessThan(1000)
  expect(w.look()).toEqual({ presence: 1 })
  w.pass(40)
  // The last frame drew it still, and nothing goes on.
  expect(w.frames()).toBeGreaterThan(15)
  expect(w.timers.size).toBe(0)
})

test("what was finished before it was looked at is not celebrated", () => {
  const w = world()
  w.see(ready(plan("xx>")))
  expect(w.look()).toEqual({ presence: 1 })
  w.see({ status: "loading", sessionID: "b" })
  w.see(ready(plan("xxx."), "b"))
  expect(w.look()).toEqual({ presence: 1 })
  // Another plan, or the same one read again.
  w.see(ready(progress({ tasks: [{ text: "Other", status: "completed" }, { text: "More", status: "pending" }] }), "b"))
  w.see(ready(progress({ tasks: [{ text: "Other", status: "completed" }, { text: "More", status: "pending" }] }), "b"))
  expect(w.look()).toEqual({ presence: 1 })
  expect(w.timers.size).toBe(0)
})

test("tasks are followed by their text when the agent changes the list, and several may finish at once", () => {
  const w = world()
  w.see(ready(plan("x>.")))
  const tasks = [{ text: "New", status: "in_progress" as const }, { text: "T0", status: "completed" as const }, { text: "T1", status: "completed" as const }, { text: "T2", status: "completed" as const }]
  w.see(ready(progress({ tasks, done: 3, total: 4, current: 0 })))
  expect(w.look().burst).toMatchObject({ finished: [2, 3], text: "T2" })
})

test("a finished plan stays for four seconds, fades and leaves", () => {
  const w = world()
  w.see(ready(plan("x>")))
  w.see(ready(plan("xx")))
  expect(w.look()).toMatchObject({ presence: 1, burst: { finished: [1] } })
  w.pass(1500)
  expect(w.look()).toEqual({ presence: 1 })
  const frames = w.frames()
  w.pass(FAREWELL - 1500 - 400)
  // Nothing is drawn again while nothing moves.
  expect(w.frames() - frames).toBeLessThanOrEqual(1)
  w.pass(250)
  expect(w.look().presence).toBeGreaterThan(0)
  expect(w.look().presence).toBeLessThan(1)
  // Reading the same plan again doesn't keep it.
  w.see(ready(plan("xx")))
  w.pass(200)
  expect(w.look()).toEqual({ presence: 0 })
  w.see(ready(plan("xx")))
  expect(w.look()).toEqual({ presence: 0 })
  expect(w.timers.size).toBe(0)
})

test("a plan already finished when its session is opened has no strip", () => {
  const w = world()
  w.see({ status: "loading", sessionID: "a" })
  w.see(ready(plan("xx")))
  expect(w.look()).toEqual({ presence: 0 })
})

test("more work after the end brings the strip back at once, with its effects", () => {
  const w = world()
  w.see(ready(plan("x>")))
  w.see(ready(plan("xx")))
  w.pass(2000)
  w.see(ready(plan("xx>.")))
  expect(w.look()).toEqual({ presence: 1 })
  w.see(ready(plan("xxx>")))
  w.pass(FILL + 1)
  expect(w.look().burst).toMatchObject({ finished: [2], fill: 1 })
  w.pass(5000)
  expect(w.look()).toEqual({ presence: 1 })
})

test("paused, failed and previous plans stay; without a strip there is nothing", () => {
  const w = world()
  for (const state of ["paused", "failed", "previous"] as const) {
    w.see(ready(plan("x>", { state })))
    w.pass(60_000)
    expect(w.look(), state).toEqual({ presence: 1 })
  }
  w.see(ready(plan("xx", { strip: false })))
  expect(w.look()).toEqual({ presence: 0 })
  w.see({ status: "missing", sessionID: "a" })
  expect(w.look()).toEqual({ presence: 0 })
})

test("a list that changes while its task glows doesn't light another one", () => {
  const w = world()
  w.see(ready(plan(">..")))
  w.see(ready(plan("x>.")))
  w.see(ready(progress({ tasks: [{ text: "New", status: "in_progress" }, { text: "T0", status: "completed" }], done: 1, total: 2, current: 0 })))
  expect(w.look()).toEqual({ presence: 1 })
})

test("another session takes nothing from the one before, and a closed one stays still", () => {
  const w = world()
  w.see(ready(plan(">.")))
  w.see(ready(plan("x>")))
  w.see({ status: "loading", sessionID: "b" })
  w.see(ready(plan(">."), "b"))
  expect(w.look()).toEqual({ presence: 1 })
  w.see(ready(plan("x>"), "b"))
  const frames = w.frames()
  w.moments.close()
  w.pass(5000)
  expect(w.frames()).toBe(frames)
})

test("a clock that goes back ends the effects instead of holding them", () => {
  const w = world()
  w.see(ready(plan("x>")))
  w.see(ready(plan("xx")))
  w.jump(-3_600_000)
  expect(w.look()).toEqual({ presence: 0 })
})
