import { expect, test } from "vitest"
import { summaryOf } from "../src/model/summary"

const VITEST = " Test Files  2 passed (2)\n      Tests  9 passed | 1 skipped (10)\n   Duration  404ms"
const JEST = "PASS a.test.js\nTest Suites: 2 passed, 2 total\nTests:       5 passed, 5 total"
const PYTEST = "..... [100%]\n===== 12 passed, 1 skipped, 2 warnings in 0.34s ====="

test("a tool's own total says it went well", () => {
  const ok: [string, string][] = [
    ["npx vitest", VITEST],
    ["npx vitest", "\u001b[2m Test Files \u001b[22m \u001b[1m\u001b[32m3 passed\u001b[39m\u001b[22m (3)\n\u001b[2m      Tests \u001b[22m \u001b[32m9 passed\u001b[39m (9)"],
    ["npx jest", JEST],
    ["uv run pytest", PYTEST],
    ["pytest", ".... [100%]\n12 passed in 65.20s (0:01:05)"],
    ["uv run ruff", "All checks passed!"],
    ["mypy", "Success: no issues found in 12 source files"],
  ]
  for (const [name, output] of ok) expect(summaryOf(output, name), output).toBe("ok")
})

test("a total with something failed says so, whoever ran it", () => {
  const failed: [string, string][] = [
    ["npx vitest", " Test Files  1 failed | 21 passed (22)\n      Tests  2 failed | 239 passed (241)"],
    ["npm test", " Test Files  1 failed | 21 passed (22)\n      Tests  239 passed (239)"],
    ["npm test", "      Tests  2 failed | 239 passed (241)"],
    ["npm test", "Test Suites: 1 failed, 1 total\nTests:       1 failed, 4 passed, 5 total"],
    ["pytest", "FAILED tests/test_a.py::test_b\n1 failed, 11 passed in 0.52s"],
    ["make test", "=== 3 passed, 1 error in 0.52s ==="],
    ["npm test", "# pass 3\n# fail 1"],
    ["cargo test", "test result: ok. 3 passed; 0 failed;\ntest result: FAILED. 1 passed; 2 failed;"],
    ["go test", "--- FAIL: TestA (0.00s)\nFAIL\texample.com/a\t0.01s"],
    ["npx tsc", "src/a.ts(3,1): error TS2322: Type 'string' is not assignable"],
    ["npm run typecheck", "src/a.ts(3,1): error TS2322: Type 'string' is not assignable"],
    ["npm test", "  4 passing (12ms)\n  1 failing"],
    ["ruff", "a.py:1:1: F401 unused\nFound 3 errors.\n[*] 2 fixable"],
    ["mypy", "a.py:3: error: x\nFound 2 errors in 1 file (checked 12 source files)"],
  ]
  for (const [name, output] of failed) expect(summaryOf(output, name), output).toBe("failed")
})

test("nobody knows what else a script does: that its tests pass does not mean it went well", () => {
  for (const name of ["npm test", "make check", "npm run test:e2e"]) for (const output of [VITEST, JEST, PYTEST]) expect(summaryOf(output, name)).toBeUndefined()
})

test("tests that pass are not enough when something else went wrong, or may have and was left out", () => {
  const unsure: [string, string][] = [
    ["npx vitest", " Test Files  2 passed (2)\n      Tests  9 passed (9)\n     Errors  1 error"],
    ["npx vitest", `${VITEST}\nERROR: Coverage for lines (50%) does not meet global threshold (80%)`],
    ["npx vitest", "      Tests  239 passed (239)"],
    ["npx jest", 'Jest: "global" coverage threshold for lines (80%) not met: 50%\n\nTest Suites: 2 passed, 2 total\nTests:       5 passed, 5 total'],
    ["npx jest", "Test Suites: 2 passed, 2 total\nTests:       5 passed, 5 total"],
    ["pytest", "FAIL Required test coverage of 80% not reached. Total coverage: 50.00%\n12 passed in 0.34s"],
    ["pytest", "12 passed in 0.34s"],
    ["node test.js", "ℹ pass 4\nℹ fail 0\nℹ cancelled 1"],
    ["ruff", "Found 3 errors (3 fixed, 0 remaining)."],
    ["cargo test", "test result: ok. 3 passed; 0 failed;"],
    ["mypy", "All checks passed!"],
    ["pytest", ""],
    ["npm test", "I ran it: 1 failed attempt in the log"],
    ["npx vitest", " Test Files  no tests\n      Tests  no tests"],
  ]
  for (const [name, output] of unsure) expect(summaryOf(output, name), output).toBeUndefined()
})

test("with lines taken out only a failure can be told", () => {
  expect(summaryOf(VITEST, "npx vitest", true)).toBeUndefined()
  expect(summaryOf("      Tests  2 failed | 239 passed (241)", "npx vitest", true)).toBe("failed")
})

test("two totals that disagree say nothing, and a long output is not slow to read", () => {
  expect(summaryOf("1 failed, 2 passed in 1.0s\n.. [100%]\n3 passed in 1.0s", "pytest")).toBeUndefined()
  const start = performance.now()
  for (const each of ["\n", " ", "1 a, ", "=", "9"]) summaryOf(each.repeat(20_000), "npm test")
  expect(performance.now() - start).toBeLessThan(100)
})
