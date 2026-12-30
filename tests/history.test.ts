import { expect, test } from "vitest"
import { buildPlan, parseList } from "../src/model/history"
import type { PlanUpdate, TaskStatus } from "../src/model/types"

/** One finished `todowrite` call: `u(5, "A:completed", "B:pending")`. */
const u = (at: number, ...tasks: string[]): PlanUpdate => ({
  id: `msg_${at}`,
  at,
  tasks: tasks.map((task) => {
    const [text, status] = task.split(":")
    return { text: text!, status: status as TaskStatus }
  }),
})
const plan = (updates: PlanUpdate[], stops: number[] = []) => {
  const built = buildPlan(updates, stops)
  if (!built) throw new Error("no plan")
  return built
}

test("no plan before the first list, nor after an emptied one", () => {
  expect(buildPlan([], [])).toBeUndefined()
  expect(buildPlan([u(1, "A:pending"), u(2)], [])).toBeUndefined()
})

test("a task's time goes from the call that starts it to the one that finishes it", () => {
  const { tasks, startedAt, updatedAt } = plan([u(0, "A:in_progress", "B:pending"), u(50, "A:completed", "B:in_progress")])
  expect(tasks[0]).toMatchObject({ start: 0, end: 50, ms: 50 })
  expect(tasks[1]).toMatchObject({ start: 50 })
  expect(tasks[1]!.ms).toBeUndefined()
  expect([startedAt, updatedAt]).toEqual([0, 50])
})

test("a task never seen in progress has no time", () => {
  expect(plan([u(0, "A:in_progress", "B:pending"), u(9, "A:completed", "B:completed")]).tasks[1]!.ms).toBeUndefined()
})

test("a reworded task in the same place keeps its start", () => {
  expect(plan([u(0, "A:in_progress", "B:pending"), u(9, "A bis:completed", "B:pending")]).tasks[0]!.ms).toBe(9)
})

test("tasks are matched by text when one is inserted", () => {
  expect(plan([u(0, "A:in_progress"), u(5, "X:pending", "A:completed")]).tasks[1]!.ms).toBe(5)
})

test("a list with no text in common is a new plan, whatever its length", () => {
  const same = plan([u(0, "A:completed", "B:completed"), u(9, "X:in_progress", "Y:pending")])
  expect(same.startedAt).toBe(9)
  expect(same.tasks[0]).toMatchObject({ start: 9 })
  expect(plan([u(0, "A:in_progress"), u(9, "X:in_progress", "Y:pending")]).startedAt).toBe(9)
})

test("a plan written after an emptied one starts again", () => {
  expect(plan([u(0, "A:in_progress"), u(3), u(9, "A:in_progress")]).startedAt).toBe(9)
})

test("a task the work stopped in the middle of has no time", () => {
  expect(plan([u(0, "A:in_progress"), u(90, "A:completed")], [40]).tasks[0]!.ms).toBeUndefined()
  expect(plan([u(0, "A:in_progress"), u(30, "A:completed")], [40]).tasks[0]!.ms).toBe(30)
})

test("a reopened task counts from when it is taken up again", () => {
  expect(plan([u(0, "A:in_progress"), u(5, "A:completed"), u(8, "A:in_progress"), u(10, "A:completed")]).tasks[0]!.ms).toBe(2)
})

test("two tasks with the same text do not share their times", () => {
  const { tasks } = plan([u(0, "A:in_progress", "A:pending"), u(4, "A:completed", "A:in_progress")])
  expect(tasks[0]!.ms).toBe(4)
  expect(tasks[1]!.start).toBe(4)
})

test("a finished task keeps its time in later calls", () => {
  expect(plan([u(0, "A:in_progress"), u(5, "A:completed"), u(20, "A:completed")]).tasks[0]!.ms).toBe(5)
})

const parseTasks = (input: unknown) => parseList(input).tasks

test("a list too long to show keeps its first 200 tasks and counts the others", () => {
  const tasks = Array.from({ length: 205 }, (_, i) => ({ content: `T${i}`, status: i === 200 ? "completed" : i === 201 ? "cancelled" : i === 202 ? "in_progress" : "pending" }))
  const list = parseList({ tasks })
  expect(list.tasks).toHaveLength(200)
  expect(list.rest).toEqual({ hidden: 5, done: 1, active: 1, total: 4 })
  expect(parseList({ tasks: tasks.slice(0, 200) }).rest).toBeUndefined()
})

test("a task's text is one line of 500 characters at most, without what can't be seen", () => {
  expect(parseTasks({ tasks: [{ content: "a\n\u202eb", status: "pending" }, { content: "\u200b" }] })).toEqual([{ text: "a b", status: "pending" }])
  expect(parseTasks({ tasks: [{ content: "x".repeat(10_000) }] })[0]!.text).toHaveLength(500)
})

test("a malformed list never throws and keeps what is usable", () => {
  expect(parseTasks("x")).toEqual([])
  expect(parseTasks(undefined)).toEqual([])
  expect(parseTasks({ todos: "A" })).toEqual([])
  // Headway's own list, and OpenCode's or one from before Headway had its own field.
  for (const key of ["tasks", "todos"]) expect(parseTasks({ [key]: [{ content: "A", status: "completed" }] })).toEqual([{ text: "A", status: "completed" }])
  expect(parseTasks({ todos: [null, { content: "" }, { content: "  " }, { content: 3 }, { content: "A", status: "raro" }] })).toEqual([{ text: "A", status: "pending" }])
})
