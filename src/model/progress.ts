import { withFacts } from "./deeds"
import { buildPlan, stoppedBetween } from "./history"
import type { Agent, AgentFacts, Facts, Plan, Progress, ProgressState, Wait } from "./types"

/** What to show of a session: its plan, where it is and who is at work. */
export function buildProgress(facts: Facts): Progress {
  const { title, waits } = facts
  const agents = facts.agents.map((agent) => toAgent(agent, waits))
  // The turn may end while subagents go on: only without them has the work stopped.
  const stops = facts.idles.filter(({ at }) => !facts.agents.some((agent) => workingAt(agent, at))).map(({ at }) => at)
  const plan = buildPlan(facts.updates, stops)
  if (!plan) return { state: "none", strip: false, title, tasks: [], done: 0, total: 0, agents, waits }

  const { tasks, rest } = plan
  const total = tasks.filter((task) => task.status !== "cancelled").length + (rest?.total ?? 0)
  const done = tasks.filter((task) => task.status === "completed").length + (rest?.done ?? 0)
  const { state, strip } = stateOf(facts, plan, done === total)
  const progress: Progress = { state, strip: strip && total > 0, title, tasks: withFacts(tasks, facts.deeds, facts.partial, plan.shared), done, total, agents, waits }
  if (rest) progress.more = rest.hidden
  if (state === "done") {
    if (!stoppedBetween(stops, plan.startedAt, plan.updatedAt)) progress.ms = plan.updatedAt - plan.startedAt
    return progress
  }
  const inHand = tasks.findIndex((task) => task.status === "in_progress")
  // The one in hand may be among those that are only counted.
  const current = inHand !== -1 || rest?.active ? inHand : tasks.findIndex((task) => task.status === "pending")
  if (current !== -1) progress.current = current
  if (state === "working" && facts.action) progress.action = facts.action
  return progress
}

function stateOf(facts: Facts, plan: Plan, finished: boolean): { state: ProgressState; strip: boolean } {
  // A message sent with everything stopped starts something else, until the agent says the plan goes on.
  const asked = facts.prompts.findLast(({ at, first }) => first && !facts.agents.some((agent) => workingAt(agent, at)))
  const ours = asked === undefined || plan.updatedAt > asked.at
  if (finished) return { state: "done", strip: ours }
  const agents = facts.agents.some((agent) => agent.running)
  if (!ours) return facts.running || agents ? { state: "previous", strip: true } : { state: "paused", strip: false }
  if (facts.running) return { state: "working", strip: true }
  if (agents) return { state: "waiting-agents", strip: true }
  return { state: facts.idles.at(-1)?.outcome === "failed" ? "failed" : "paused", strip: true }
}

const workingAt = (agent: AgentFacts, at: number) => agent.runs.some(({ from, to }) => from <= at && (to === undefined || at < to))

function toAgent({ id, name, text, running, runs, action }: AgentFacts, waits: readonly Wait[]): Agent {
  const last = runs.at(-1)
  const agent: Agent = { id, name, text, status: running ? "running" : "done", startedAt: last?.from ?? 0 }
  if (!running && last?.to !== undefined) agent.endedAt = last.to
  const wait = waits.find((each) => each.sessionID === id)
  if (wait) return { ...agent, status: "waiting", waitsFor: wait.what }
  if (running && action) agent.action = action
  return agent
}
