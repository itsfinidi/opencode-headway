// What the server part offers the apps. A plain object: the parts share it without a dependency.
import type { Progress } from "./model/types"

const SESSION = { type: "object", additionalProperties: false, required: ["sessionID"], properties: { sessionID: { type: "string" } } } as const

export const Headway = {
  id: "headway",
  methods: {
    /** The session's progress, as `Snapshot`. */
    snapshot: { input: SESSION, output: { type: "object" } },
  },
  events: {
    /** The session's progress may have changed. */
    updated: { schema: SESSION },
  },
} as const

/** `now`: the server's clock, which may not be the app's. */
export type Snapshot = Progress & { now: number }
