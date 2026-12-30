// Nothing may throw or reject into the app. Every callback the app calls goes through `guard`
// or `guardAsync`: a failure gives the fallback and is kept, by part, until that part works again.

/** An error name that is a plain identifier; anything else is recorded as "Error". */
const NAME = /^[A-Za-z_$][A-Za-z0-9_$]{0,39}$/

const recorded = new Map<string, string>()

/** What does not work now, by part: the last error of each, until it works again. Never message text. */
export function problems(): ReadonlyMap<string, string> {
  return new Map(recorded)
}

/** The same to be read by a person: `strip.render · TypeError`. */
export const failing = (): string[] => [...recorded].map(([name, error]) => `${name} · ${error.split(":")[0]}`)

/**
 * Runs `fn`; when it throws, records the error under `name` and returns `fallback`. Never throws.
 * When `fn` returns a promise, a rejection is recorded too and the promise gives `fallback`.
 */
export function guard<T>(name: string, fn: () => T, fallback: T): T {
  try {
    const result = fn()
    if (!isThenable(result)) {
      recorded.delete(name)
      return result
    }
    return result.then((value) => {
      recorded.delete(name)
      return value
    }, (error: unknown) => {
      record(name, error)
      return fallback
    }) as T
  } catch (error) {
    record(name, error)
    return fallback
  }
}

/** Starts `fn` and does not wait for it. A throw or a rejection is recorded under `name`. Never throws or rejects. */
export function guardAsync(name: string, fn: () => unknown): void {
  try {
    const result = fn()
    if (isThenable(result)) result.then(() => void recorded.delete(name), (error: unknown) => record(name, error))
    else recorded.delete(name)
  } catch (error) {
    record(name, error)
  }
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  try {
    return (typeof value === "object" || typeof value === "function") && value !== null && typeof (value as { then?: unknown }).then === "function"
  } catch {
    return false
  }
}

function record(name: string, error: unknown): void {
  try {
    recorded.set(name, describe(error))
  } catch {
    // Even the record must not throw. A part that fails this way still gave its fallback.
  }
}

/** Only the error's name: its text may quote a task or a message. */
function describe(error: unknown): string {
  try {
    if (error instanceof Error) {
      const name = error.name
      return `${typeof name === "string" && NAME.test(name) ? name : "Error"}: failed`
    }
    return `${typeof error}: failed`
  } catch {
    return "unreadable: failed"
  }
}
