// What was seen to happen during each finished task. Facts, never a judgement: whether the task is
// well done is for the reader to say.
import type { Check, Deed, Plan, Task, TaskFacts } from "./types"

/** More checks than this make a line nobody reads. */
const MAX_CHECKS = 3

/**
 * The tasks with what happened during each. Only finished ones, seen in hand and alone: with two in
 * hand at once there is no telling whose it was. `partial`: something may be missing from `deeds`.
 */
export function withFacts(tasks: readonly Task[], deeds: readonly Deed[], partial = false, shared: Plan["shared"] = []): Task[] {
  const ordered = deeds.toSorted((a, b) => a.at - b.at)
  return tasks.map((task) => {
    const { status, start, end } = task
    if (status !== "completed" || start === undefined || end === undefined) return task
    if (tasks.some((other) => other !== task && other.start !== undefined && other.start < end && (other.end ?? Infinity) > start)) return task
    if (shared.some(({ from, to }) => from < end && to > start)) return task
    const facts = factsOf(ordered.filter(({ at }) => at > start && at <= end), ordered, partial)
    return facts ? { ...task, facts } : task
  })
}

function factsOf(own: readonly Deed[], all: readonly Deed[], partial: boolean): TaskFacts | undefined {
  const told = own.filter((deed) => deed.kind === "change" || deed.checks.length > 0)
  if (told.length === 0) return undefined
  const checks = new Map<string, Check>()
  for (const deed of told)
    if (deed.kind === "run")
      for (const check of deed.checks) {
        // The last time counts, and takes its place in the order.
        checks.delete(check.name)
        checks.set(check.name, check)
      }
  const changes = told.filter((deed) => deed.kind === "change")
  const facts: TaskFacts = { files: count(changes.flatMap((deed) => deed.files)), checks: choose([...checks.values()]) }
  if (told.some((deed) => deed.agent)) facts.agents = true
  const last = changes.at(-1)?.at
  // Nothing is said of what came after when it is not known what did.
  if (last === undefined || partial || changes.some((deed) => deed.at === last && deed.loose)) return facts
  const after = all.filter((deed) => deed.kind === "run" && deed.at >= last)
  if (checks.size === 0) {
    if (after.length === 0) facts.untried = true
  } else if (!after.some((deed) => deed.kind === "run" && deed.checks.length > 0)) facts.stale = true
  return facts
}

/** Those that failed, which must not be missed, and the latest. */
function choose(checks: readonly Check[]): Check[] {
  if (checks.length <= MAX_CHECKS) return [...checks]
  const failed = checks.filter((check) => check.result === "failed").slice(-MAX_CHECKS)
  const others = checks.filter((check) => check.result !== "failed").slice(failed.length - MAX_CHECKS)
  return checks.filter((check) => failed.includes(check) || (failed.length < MAX_CHECKS && others.includes(check)))
}

/** How many files these are. The same one may come with its whole path or from the project's folder. */
function count(files: readonly string[]): number {
  const paths = new Set(files.map((file) => file.replaceAll("\\", "/").replace(/^\.\//, "")))
  const whole = [...paths].filter((path) => /^(?:\/|[a-z]:\/)/i.test(path))
  const short = [...paths].filter((path) => !whole.includes(path))
  return short.length + whole.filter((path) => !short.some((each) => path.endsWith(`/${each}`))).length
}
