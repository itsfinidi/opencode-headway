import { expect, test } from "vitest"
import { guard, guardAsync, problems } from "../src/guard"

/** Lets every pending promise callback run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

/** Runs `body` and gives back every rejection nobody handled meanwhile. */
async function unhandledDuring(body: () => Promise<void>): Promise<unknown[]> {
  const unhandled: unknown[] = []
  const listen = (reason: unknown) => unhandled.push(reason)
  process.on("unhandledRejection", listen)
  try {
    await body()
    await settle()
    await settle()
  } finally {
    process.off("unhandledRejection", listen)
  }
  return unhandled
}

test("guard returns what the function returns", () => {
  expect(guard("guard.ok", () => 42, 0)).toBe(42)
  expect(problems().has("guard.ok")).toBe(false)
})

test("guard swallows and records", () => {
  const result = guard(
    "guard.throws",
    (): number => {
      throw new TypeError("Timeline is gone")
    },
    -1,
  )
  expect(result).toBe(-1)
  expect(problems().get("guard.throws")).toBe("TypeError: failed")
})

test("guard keeps only the error's name: its text may quote a task or a message", () => {
  guard("guard.server", () => {
    throw new Error("GET /api/session/x: Sample question the user typed")
  }, undefined)
  expect(problems().get("guard.server")).toBe("Error: failed")
})

test("guard records what is thrown even when it is not an Error, or cannot be read", () => {
  guard("guard.string", () => {
    throw "plain text"
  }, undefined)
  expect(problems().get("guard.string")).toBe("string: failed")
  const unreadable = {
    get name() {
      throw new Error("no")
    },
  }
  Object.setPrototypeOf(unreadable, Error.prototype)
  expect(() =>
    guard("guard.unreadable", () => {
      throw unreadable
    }, undefined),
  ).not.toThrow()
  expect(problems().has("guard.unreadable")).toBe(true)
  const named = new Error("x")
  named.name = "Sample question\nwith text"
  guard("guard.named", () => {
    throw named
  }, undefined)
  expect(problems().get("guard.named")).toBe("Error: failed")
})

test("guard catches a function that returns a promise", async () => {
  let result: unknown
  const unhandled = await unhandledDuring(async () => {
    result = await guard("guard.async", async (): Promise<number> => {
      throw new RangeError("later")
    }, Promise.resolve(-1))
  })
  expect(unhandled).toEqual([])
  expect(result).toBe(-1)
  expect(problems().get("guard.async")).toBe("RangeError: failed")
})

test("guardAsync never rejects", async () => {
  const unhandled = await unhandledDuring(async () => {
    expect(guardAsync("async.rejects", () => Promise.reject(new Error("server down")))).toBeUndefined()
    expect(() =>
      guardAsync("async.throws", () => {
        throw new TypeError("thrown at once")
      }),
    ).not.toThrow()
    guardAsync("async.ok", async () => "fine")
  })
  expect(unhandled).toEqual([])
  expect(problems().get("async.rejects")).toBe("Error: failed")
  expect(problems().get("async.throws")).toBe("TypeError: failed")
  expect(problems().has("async.ok")).toBe(false)
})

test("a part that works again is no longer a problem", async () => {
  let broken = true
  const part = () => guard("guard.heals", () => { if (broken) throw new TypeError("x") }, undefined)
  part()
  expect(problems().get("guard.heals")).toBe("TypeError: failed")
  broken = false
  part()
  expect(problems().has("guard.heals")).toBe(false)
  await guard("guard.heals.async", () => Promise.reject(new Error("x")), Promise.resolve())
  expect(problems().has("guard.heals.async")).toBe(true)
  await guard("guard.heals.async", () => Promise.resolve(), Promise.resolve())
  expect(problems().has("guard.heals.async")).toBe(false)
  guardAsync("guard.heals.later", () => Promise.reject(new Error("x")))
  await new Promise((resolve) => setTimeout(resolve))
  expect(problems().has("guard.heals.later")).toBe(true)
  guardAsync("guard.heals.later", () => Promise.resolve())
  await new Promise((resolve) => setTimeout(resolve))
  expect(problems().has("guard.heals.later")).toBe(false)
})
