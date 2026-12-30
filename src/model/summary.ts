// How a test runner says it went, for when its exit code is lost: `npm test | tail` ends with the
// code of `tail`. Only totals that can't be mistaken; what may be a part of one says nothing.
import type { Check } from "./types"

/** Totals come last. */
const MAX_LENGTH = 20_000
const MAX_LINE = 500
const COLOUR = /\u001b\[[\d;]*m/g

interface Runner {
  /** The checks that are surely this one's. */
  name: RegExp
  /** The lines with a total. When two of a kind say different things, neither counts. */
  totals: readonly RegExp[]
  failed: RegExp
  /** What each total says when all went well. None when a total is not enough to know. */
  passed?: RegExp
  /** Written before anything else that may go wrong: seen, nothing after it was left out. */
  since?: RegExp
}

const RUNNERS: readonly Runner[] = [
  // Vitest writes what else went wrong between its totals or after them; Jest, before.
  { name: /\bvitest\b/, totals: [/^ Test Files  /, /^ {6}Tests  /], failed: /\b[1-9]\d* failed\b/, passed: /\b[1-9]\d* passed\b/ },
  { name: /\bjest\b/, totals: [/^Test Suites: /, /^Tests: /], failed: /\b[1-9]\d* failed\b/, passed: /\b[1-9]\d* passed\b/, since: /^PASS / },
  { name: /\bpytest\b/, totals: [/^(?:=+ )?\d+ [a-z]+\b.* in [\d.]+s\b/], failed: /\b[1-9]\d* (?:failed|errors?)\b/, passed: /\b[1-9]\d* passed\b/, since: /\[100%\]$/ },
  { name: /\bruff\b/, totals: [/^(?:All checks passed!$|Found \d+ errors?(?:\.$| \())/], failed: /^Found [1-9]\d* errors?(?:\.$| \(\d+ fixed, [1-9]\d* remaining\))/, passed: /^All/ },
  { name: /\bmypy\b/, totals: [/^(?:Success: no issues found in |Found \d+ errors? in )/], failed: /^Found/, passed: /^Success/ },
  { name: /\btsc\b/, totals: [/^\S.*(?:\(\d+,\d+\): |:\d+:\d+ - )error TS\d+: /], failed: /error/ },
  // One for each part of the project: any of them will do.
  { name: /^cargo\b/, totals: [/^test result: FAILED\./], failed: /FAILED/ },
  { name: /^go\b/, totals: [/^(?:--- FAIL: |FAIL\t)/], failed: /FAIL/ },
  { name: /\bmocha\b/, totals: [/^ +\d+ failing$/], failed: /[1-9]/ },
  // `node --test` is no name of its own.
  { name: /(?!)/, totals: [/^(?:ℹ|#) fail \d+$/], failed: /[1-9]/ },
]

/** Something went wrong that the totals don't count. */
const TROUBLE = /^ *Errors  +[1-9]|\bcoverage\b.*\b(?:threshold|not (?:met|reached))|^(?:npm )?err(?:or)?\b|^Unhandled /i

/** Which tool `name` says it is, and so which total is its own. -1 when it doesn't. */
export const runnerOf = (name: string): number => RUNNERS.findIndex((runner) => runner.name.test(name))

/**
 * `name`: the check it is wanted for. `cut`: lines may have been left out. A script's name doesn't
 * say what else it does, so of one it is only known that it failed.
 */
export function summaryOf(output: string, name: string, cut = false): Exclude<Check["result"], "ran"> | undefined {
  const lines = output.slice(-MAX_LENGTH).replace(COLOUR, "").split("\n").map((line) => line.slice(0, MAX_LINE).trimEnd())
  const own = RUNNERS[runnerOf(name)]
  const said = (total: RegExp) => lines.filter((line) => total.test(line))
  for (const { totals, failed } of own ? [own] : RUNNERS)
    if (totals.some((total) => said(total).length > 0 && said(total).every((line) => failed.test(line)))) return "failed"
  if (!own?.passed || cut || lines.some((line) => TROUBLE.test(line))) return undefined
  const { totals, failed, passed, since } = own
  if (since && !lines.some((line) => since.test(line))) return undefined
  return totals.every((total) => said(total).length > 0 && said(total).every((line) => passed.test(line) && !failed.test(line))) ? "ok" : undefined
}
