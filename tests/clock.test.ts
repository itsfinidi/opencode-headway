import { expect, test } from "vitest"
import { toLocal, withProblems } from "../src/client/clock"
import type { Snapshot } from "../src/rpc"

const snapshot = { state: "working", tasks: [], waits: [], now: 5000, agents: [{ id: "a", startedAt: 1000 }, { id: "b", startedAt: 2000, endedAt: 3000 }] } as unknown as Snapshot

test("with a server whose clock is two minutes behind, a subagent has been at work for the same time", () => {
  const { agents } = toLocal(snapshot, 125_000)
  expect(agents[0]).toEqual({ id: "a", startedAt: 121_000 })
  expect(agents[1]).toEqual({ id: "b", startedAt: 122_000, endedAt: 123_000 })
})

test("without the server's time nothing is moved, and it never reaches what is drawn", () => {
  const { now: _, ...older } = snapshot
  expect(toLocal(older as Snapshot, 9)).toEqual(older)
  expect(toLocal(snapshot, 5000)).not.toHaveProperty("now")
})

test("what fails in the app is told after what fails in the server", () => {
  const progress = { state: "none", problems: ["server.guide · Error"] } as unknown as Snapshot
  expect(withProblems(progress, ["strip.render · TypeError"]).problems).toEqual(["server.guide · Error", "strip.render · TypeError"])
  expect(withProblems(progress, [])).toBe(progress)
})
