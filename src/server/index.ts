// Headway in OpenCode's server: helps the agent keep a plan, and works out for the apps how it is going.
import { failing, guard, guardAsync } from "../guard"
import { buildProgress } from "../model/progress"
import { Headway, type Snapshot } from "../rpc"
import type { ServerContext } from "./context"
import { createFacts } from "./facts"
import { startGuide } from "./guide"
import { startWatch } from "./watch"

export default {
  id: "opencode-headway",
  async setup(ctx: ServerContext): Promise<() => void> {
    await guard("server.guide", () => startGuide(ctx), Promise.resolve())
    const facts = createFacts(ctx)
    const registration = await ctx.rpc.register(Headway, {
      async snapshot(input) {
        try {
          const progress = buildProgress(await facts.read((input as { sessionID: string }).sessionID))
          const problems = failing()
          return { ...progress, ...(problems.length > 0 ? { problems } : {}), now: Date.now() } satisfies Snapshot
        } catch {
          // The reason may quote the session: the apps only need to know that it failed.
          throw new Error("unavailable")
        }
      },
    })
    const watch = startWatch(ctx, {
      changed: (sessionID) => guardAsync("server.emit", () => registration.events.emit("updated", { sessionID })),
      touch: facts.touch,
      born: facts.born,
      forget: facts.forget,
      remember: (sessionID) => guardAsync("server.remember", () => facts.remember(sessionID)),
      missed: facts.missed,
      above: facts.above,
    })
    return () => watch.close()
  },
}
