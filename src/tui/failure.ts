import type { Answer } from "../client/feed"
import { Headway } from "../rpc"

/** What a failed call means: that server lacks Headway, or anything else, which may pass. */
export function toFailure(error: unknown): Extract<Answer, { ok: false }> {
  // The client may give the server's answer itself or keep it as the cause of its own error.
  for (let each = error, depth = 0; typeof each === "object" && each !== null && depth < 4; each = (each as { cause?: unknown }).cause, depth++) {
    const { type, message } = each as { type?: unknown; message?: unknown }
    if (type === "rpc.unavailable" || (typeof message === "string" && message.includes(`RPC is unavailable: ${Headway.id}`))) return { ok: false, missing: true }
  }
  return { ok: false, missing: false }
}
