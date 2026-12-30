// How a test runner says it went, for when its exit code is lost: `npm test | tail` ends with the
// code of `tail`. Only totals that can't be mistaken; what may be a part of one says nothing.
import type { Check } from "./types"

/** Totals come last. */
const MAX_LENGTH = 20_000
const COLOUR = /\u001b\[[\d;]*m/g

interface Runner {
  /** The checks that are surely this one's. */
  name: RegExp
  failed: RegExp
  /** All of them must be there: a runner that says it in two lines may have lost one on the way. None when it has no total. */
  passed: readonly RegExp[]
}

const RUNNERS: readonly Runner[] = [
  {
    name: /\b(?:vitest|jest)\b/,
    failed: /^\s*(?:Test Files|Test Suites:|Tests:?)\s+(?:.*\D)?[1-9]\d* failed\b/m,
    passed: [/^\s*(?:Test Files|Test Suites:)\s+(?:.*\D)?[1-9]\d* passed\b/m, /^\s*Tests:?\s+(?:.*\D)?[1-9]\d* passed\b/m],
  },
  {
    name: /\bpytest\b/,
    failed: /^[=\s]*(?:\d+ \w+, )*[1-9]\d* (?:failed|errors?)\b.* in [\d.]+s\b/m,
    passed: [/^[=\s]*(?:\d+ \w+, )*[1-9]\d* passed\b.* in [\d.]+s\b/m],
  },
  { name: /\bruff\b/, failed: /^Found [1-9]\d* errors?\b(?! in )/m, passed: [/^All checks passed!$/m] },
  { name: /\bmypy\b/, failed: /^Found [1-9]\d* errors? in /m, passed: [/^Success: no issues found in /m] },
  { name: /\btsc\b/, failed: /\berror TS\d+: /, passed: [] },
  { name: /^cargo\b/, failed: /^test result: FAILED\./m, passed: [] },
  { name: /^go\b/, failed: /^--- FAIL: |^FAIL\t/m, passed: [] },
  { name: /\bmocha\b/, failed: /^\s+[1-9]\d* failing$/m, passed: [] },
  // `node --test` is no name of its own.
  { name: /(?!)/, failed: /^(?:ℹ|#) fail [1-9]/m, passed: [/^(?:ℹ|#) pass [1-9]/m, /^(?:ℹ|#) fail 0$/m] },
]

/** Whether `name` says which tool it is, and so which total is its own. */
export const hasOwnTotal = (name: string) => RUNNERS.some((runner) => runner.name.test(name))

/** `name`: the check it is wanted for. */
export function summaryOf(output: string, name = ""): Exclude<Check["result"], "ran"> | undefined {
  const text = output.slice(-MAX_LENGTH).replace(COLOUR, "")
  const runners = hasOwnTotal(name) ? RUNNERS.filter((runner) => runner.name.test(name)) : RUNNERS
  if (runners.some(({ failed }) => failed.test(text))) return "failed"
  return runners.some(({ passed }) => passed.length > 0 && passed.every((each) => each.test(text))) ? "ok" : undefined
}
