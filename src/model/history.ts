import { oneLine } from "./text"
import type { ListedTask, Plan, PlanUpdate, Rest, Task, TaskStatus } from "./types"

/** More than this is no plan anybody reads, and would only slow the apps down. */
const MAX_TASKS = 200
const MAX_TEXT = 500
const STATUSES: ReadonlySet<unknown> = new Set<TaskStatus>(["pending", "in_progress", "completed", "cancelled"])

/** The list in a `todowrite` call's input: OpenCode's own has it under `todos` and the one Headway adds under `tasks`. */
export function listOf(input: unknown): unknown[] | undefined {
  if (typeof input !== "object" || input === null) return undefined
  const { todos, tasks } = input as { todos?: unknown; tasks?: unknown }
  return [todos, tasks].find(Array.isArray)
}

/**
 * The usable tasks of a `todowrite` call's input: the first ones and how many follow. A status
 * OpenCode does not have counts as pending, as in its own list.
 */
export function parseList(input: unknown): { tasks: ListedTask[]; rest?: Rest } {
  const tasks: ListedTask[] = []
  const rest: Rest = { hidden: 0, done: 0, active: 0, total: 0 }
  for (const todo of listOf(input) ?? []) {
    if (typeof todo !== "object" || todo === null) continue
    const { content, status } = todo as { content?: unknown; status?: unknown }
    const text = typeof content === "string" ? oneLine(content.slice(0, MAX_TEXT * 4), MAX_TEXT) : ""
    if (text === "") continue
    const known = STATUSES.has(status) ? (status as TaskStatus) : "pending"
    if (tasks.length < MAX_TASKS) tasks.push({ text, status: known })
    else {
      rest.hidden++
      if (known !== "cancelled") rest.total++
      if (known === "completed") rest.done++
      if (known === "in_progress") rest.active++
    }
  }
  return rest.hidden > 0 ? { tasks, rest } : { tasks }
}

/**
 * The plan the agent is on, with its times, from every list it wrote (oldest first). A list that
 * shares no text with the one before is a new plan. `stops`: when the work stopped altogether.
 */
export function buildPlan(updates: readonly PlanUpdate[], stops: readonly number[]): Plan | undefined {
  let plan: Plan | undefined
  for (const update of updates) {
    if (update.tasks.length === 0) {
      plan = undefined
      continue
    }
    const before = plan && match(plan.tasks, update.tasks)
    const tasks = update.tasks.map((task, index) => advance(before?.[index], task, update.at, stops))
    // Kept apart from the tasks: one may start again, or be taken off the list.
    const inHand = plan ? plan.tasks.filter((task) => task.status === "in_progress").length + (plan.rest?.active ?? 0) : 0
    const shared = !plan || !before ? [] : inHand > 1 ? [...plan.shared, { from: plan.updatedAt, to: update.at }] : plan.shared
    plan = { shared, startedAt: before && plan ? plan.startedAt : update.at, updatedAt: update.at, tasks, ...(update.rest ? { rest: update.rest } : {}) }
  }
  return plan
}

/**
 * For each new task, the one it was before: by its text first, then, when both lists are as long,
 * by its place. Undefined when no text matches.
 */
function match(old: readonly Task[], next: readonly ListedTask[]): (Task | undefined)[] | undefined {
  const free = new Set(old)
  const found = next.map((task) => {
    for (const each of free)
      if (each.text === task.text) {
        free.delete(each)
        return each
      }
    return undefined
  })
  if (found.every((each) => each === undefined)) return undefined
  if (old.length !== next.length) return found
  return found.map((each, index) => each ?? (free.has(old[index]!) ? old[index] : undefined))
}

function advance(before: Task | undefined, { text, status }: ListedTask, at: number, stops: readonly number[]): Task {
  if (status === "pending") return { text, status }
  if (status === "in_progress") return { text, status, start: before?.status === "in_progress" ? (before.start ?? at) : at }
  if (before?.status === status) return { ...before, text }
  const start = before?.status === "in_progress" ? before.start : undefined
  if (start === undefined) return { text, status, end: at }
  return { text, status, start, end: at, ...(stoppedBetween(stops, start, at) ? {} : { ms: at - start }) }
}

export const stoppedBetween = (stops: readonly number[], from: number, to: number) => stops.some((stop) => stop > from && stop < to)
