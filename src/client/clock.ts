// The server's times by this computer's clock.
import type { Progress } from "../model/types"
import type { Snapshot } from "../rpc"

/** Moves the subagents' times by what the two clocks differ. The other times are lengths already. */
export function toLocal({ now, ...progress }: Snapshot, here: number): Progress {
  const shift = here - now
  if (!Number.isFinite(shift)) return progress
  return { ...progress, agents: progress.agents.map((agent) => ({ ...agent, startedAt: agent.startedAt + shift, ...(agent.endedAt === undefined ? {} : { endedAt: agent.endedAt + shift }) })) }
}
