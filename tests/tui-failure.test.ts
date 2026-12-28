import { expect, test } from "vitest"
import { toFailure } from "../src/tui/failure"

test("only a server without Headway counts as missing", () => {
  const missing = { type: "rpc.unavailable", message: "RPC is unavailable: headway" }
  for (const error of [missing, new Error("x", { cause: missing }), new Error("RPC is unavailable: headway")]) expect(toFailure(error)).toEqual({ ok: false, missing: true })
  for (const error of [new Error("fetch failed"), { type: "rpc.internal" }, "x", null, undefined]) expect(toFailure(error)).toEqual({ ok: false, missing: false })
})
