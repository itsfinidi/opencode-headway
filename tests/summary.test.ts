import { expect, test } from "vitest"
import { summaryOf } from "../src/model/summary"

test("the total of a test runner says how it went", () => {
  const ok = {
    vitest: " Test Files  22 passed (22)\n      Tests  234 passed | 1 skipped (235)\n   Duration  404ms",
    "vitest in colour": "\u001b[2m Test Files \u001b[22m \u001b[1m\u001b[32m3 passed\u001b[39m\u001b[22m (3)\n\u001b[2m      Tests \u001b[22m \u001b[32m9 passed\u001b[39m (9)",
    jest: "Test Suites: 2 passed, 2 total\nTests:       5 passed, 5 total",
    pytest: "..... [100%]\n===== 12 passed, 1 skipped, 2 warnings in 0.34s =====",
    "pytest -q": "12 passed in 3.10s",
    ruff: "All checks passed!",
    mypy: "Success: no issues found in 12 source files",
    "node --test": "ℹ tests 4\nℹ pass 4\nℹ fail 0\nℹ cancelled 0",
  }
  for (const [name, output] of Object.entries(ok)) expect(summaryOf(output), name).toBe("ok")
  const failed = {
    vitest: " Test Files  1 failed | 21 passed (22)\n      Tests  2 failed | 239 passed (241)",
    "a file that did not load": " Test Files  1 failed | 21 passed (22)\n      Tests  239 passed (239)",
    "only its tests": "      Tests  2 failed | 239 passed (241)",
    jest: "Test Suites: 1 failed, 1 total\nTests:       1 failed, 4 passed, 5 total",
    pytest: "FAILED tests/test_a.py::test_b\n1 failed, 11 passed in 0.52s",
    "pytest with errors": "=== 3 passed, 1 error in 0.52s ===",
    "node --test": "# pass 3\n# fail 1",
    cargo: "test result: ok. 3 passed; 0 failed;\ntest result: FAILED. 1 passed; 2 failed;",
    ruff: "a.py:1:1: F401 unused\nFound 3 errors.\n[*] 2 fixable",
    mypy: "a.py:3: error: x\nFound 2 errors in 1 file (checked 12 source files)",
    go: "--- FAIL: TestA (0.00s)\nFAIL\texample.com/a\t0.01s",
    tsc: "src/a.ts(3,1): error TS2322: Type 'string' is not assignable",
    mocha: "  4 passing (12ms)\n  1 failing",
  }
  for (const [name, output] of Object.entries(failed)) expect(summaryOf(output), name).toBe("failed")
})

test("what may be only a part of the total, or no total at all, says nothing", () => {
  for (const output of [
    "",
    // A file that did not load would be in the line that is missing.
    "      Tests  239 passed (239)",
    "ℹ pass 4",
    "test result: ok. 3 passed; 0 failed;",
    "ok  \texample.com/a\t0.01s",
    "  4 passing (12ms)",
    "all 12 tests passed",
    "I ran it: 1 failed attempt in the log",
    " Test Files  no tests\n      Tests  no tests",
  ]) expect(summaryOf(output), output).toBeUndefined()
})

test("a tool named in the check is only told by its own total", () => {
  const output = "All checks passed!\n1 failed, 11 passed in 0.52s"
  expect(summaryOf(output, "uv run ruff")).toBe("ok")
  expect(summaryOf(output, "python pytest")).toBe("failed")
  expect(summaryOf(output, "uv run mypy")).toBeUndefined()
  expect(summaryOf(output, "npm test")).toBe("failed")
})
