// Headway in OpenCode's server: helps the agent keep a plan.
import type { ServerContext } from "./context"
import { startGuide } from "./guide"

export default {
  id: "opencode-headway",
  async setup(ctx: ServerContext) {
    await startGuide(ctx)
  },
}
