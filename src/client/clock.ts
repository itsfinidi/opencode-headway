// What the server answers, as this app has it: its times by this computer's clock, and what fails here.
import type { Progress } from "../model/types"
import type { Snapshot } from "../rpc"

/** Adds the parts that don't work in this app to the server's. */
export function withProblems(progress: Progress, own: readonly string[]): Progress {
  return own.length === 0 ? progress : { ...progress, problems: [...(progress.problems ?? []), ...own] }
}

/** Moves the subagents' times by what the two clocks differ. The other times are lengths already. */
export function toLocal({ now, ...progress }: Snapshot, here: number): Progress {
  const shift = here - now
  if (!Number.isFinite(shift)) return progress
  return { ...progress, agents: progress.agents.map((agent) => ({ ...agent, startedAt: agent.startedAt + shift, ...(agent.endedAt === undefined ? {} : { endedAt: agent.endedAt + shift }) })) }
}
