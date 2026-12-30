import type { ListedTask, Plan, PlanUpdate, Task, TaskStatus } from "./types"

const STATUSES: ReadonlySet<unknown> = new Set<TaskStatus>(["pending", "in_progress", "completed", "cancelled"])

/** The list in a `todowrite` call's input: OpenCode's own has it under `todos` and the one Headway adds under `tasks`. */
export function listOf(input: unknown): unknown[] | undefined {
  if (typeof input !== "object" || input === null) return undefined
  const { todos, tasks } = input as { todos?: unknown; tasks?: unknown }
  return [todos, tasks].find(Array.isArray)
}

/** The usable tasks of a `todowrite` call's input. A status OpenCode does not have counts as pending, as in its own list. */
export function parseTasks(input: unknown): ListedTask[] {
  return (listOf(input) ?? []).flatMap((todo: unknown) => {
    if (typeof todo !== "object" || todo === null) return []
    const { content, status } = todo as { content?: unknown; status?: unknown }
    if (typeof content !== "string" || content.trim() === "") return []
    return [{ text: content, status: STATUSES.has(status) ? (status as TaskStatus) : "pending" }]
  })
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
    plan = { startedAt: before && plan ? plan.startedAt : update.at, updatedAt: update.at, tasks }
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
