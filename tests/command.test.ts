import { expect, test } from "vitest"
import { describeRequest, describeTool } from "../src/model/action"
import { checksOf, commandName as name } from "../src/model/command"

const SECRET = "EXAMPLE-not-a-real-key"

test("a command is its program and, for those known to have one, what it is asked to do", () => {
  const names = {
    "npm test": "npm test",
    "npm run build -- --watch": "npm run build",
    "npm --prefix web test": "npm",
    "npx vitest run a.test.ts": "npx vitest",
    "git commit -m 'x'": "git commit",
    "/usr/bin/git status": "git status",
    "node dev/check.mjs --only plan": "node check.mjs",
    "python3 -m pytest -q": "python3 pytest",
    "./gradlew test": "gradlew test",
    "cd web && npm test": "npm test",
    "cd web; export A=1; npm test": "npm test",
    "# look first\nnpm test": "npm test",
    "timeout 60 npm test": "npm test",
    "uv run pytest -x": "uv run pytest",
    "npm run test:e2e": "npm run test:e2e",
    "git -C web status": "git status",
    "cat > a.ts <<'EOF'\nconst a = 1\nEOF\nnpm test": "cat",
    "ls -la /home": "ls",
    "cd web": "cd",
  }
  for (const [command, expected] of Object.entries(names)) expect(name(command), command).toBe(expected)
})

test("nothing that may carry a secret is part of the name", () => {
  const commands = [
    `curl -H 'Authorization: Bearer ${SECRET}' https://example.com`,
    `PGPASSWORD=${SECRET} psql -h db`,
    `PASS="a ${SECRET}" psql`,
    `PASS="a\n${SECRET}" psql`,
    `TOKEN=$(echo ${SECRET} x) npm test`,
    `TOKEN=$(echo $(echo ${SECRET}) ${SECRET}) npm test`,
    `TOKEN=\`echo ${SECRET} x\` npm test`,
    `export TOKEN=${SECRET}`,
    `echo ${SECRET} | docker login --password-stdin`,
    `mysql -p${SECRET}`,
    `docker login -p ${SECRET}`,
    `npm config set //registry.example.com/:_authToken=${SECRET}`,
    `git clone https://user:${SECRET}@example.com/a.git`,
    `gh ${SECRET}`,
    `vault login ${SECRET}`,
    `node ${SECRET}`,
    `"${SECRET} x"`,
    `cat <<EOF\n${SECRET}\nEOF`,
    `'unfinished ${SECRET}`,
    `env TOKEN=${SECRET} npm test`,
    `FOO=\\ ${SECRET} npm test`,
    `echo \${A:-x ${SECRET} y} | npm test`,
    `cd "$(echo "a ${SECRET} b")" && npm test`,
  ]
  for (const command of commands) expect(name(command), command).not.toContain(SECRET)
  expect(name(commands[1]!)).toBe("psql")
  expect(name(commands[3]!)).toBe("psql")
  expect(name(commands[4]!)).toBe("npm test")
  expect(name(commands[19]!)).toBe("npm test")
})

test("what can't be told is left unsaid", () => {
  for (const command of ["", "   ", "$CMD x", "if true; then npm test; fi", "for a in b; do x; done", "(npm test)", "{ npm test; }", "'open"]) expect(name(command), command).toBe("")
})

test("an endless command is not read whole", () => {
  const start = performance.now()
  name(`${"(".repeat(200_000)}${"a ".repeat(2_000_000)}`)
  expect(performance.now() - start).toBeLessThan(200)
})

test("the action and what waits for permission say no more than that", () => {
  expect(describeTool("shell", { command: `curl -H "X: ${SECRET}" https://example.com` })).toEqual({ kind: "run", detail: "curl" })
  expect(describeTool("shell", { command: `$X ${SECRET}` })).toEqual({ kind: "run" })
  expect(describeRequest("shell", `rm -rf ${SECRET}`)).toBe("shell rm")
  expect(describeRequest("webfetch", `https://user:${SECRET}@example.com/a?token=${SECRET}`)).toBe("webfetch example.com")
  expect(describeRequest("anything", `https://example.com/?token=${SECRET}`)).toBe("anything example.com")
  expect(describeRequest("read", "sample.env")).toBe("read sample.env")
  expect(describeRequest("edit", undefined)).toBe("edit")
})

const checks = (command: string, exit?: number) => checksOf(command, exit).map(({ name, result }) => `${name}: ${result}`)

test("a check is told by its name", () => {
  for (const command of ["npm test", "npm run lint", "npm run typecheck", "npx vitest run", "cargo clippy", "go vet ./...", "python -m pytest", "pytest -q", "tsc --noEmit", "make build", "node dev/check.mjs", "npm run test:e2e"]) expect(checks(command, 0), command).toHaveLength(1)
  for (const command of ["ls", "cat a.test.ts", "git status", "git check-ignore x", "test -f a", "npm install", "curl https://example.com/test", "echo test", "node server.js", "$X test"]) expect(checks(command, 0), command).toEqual([])
})

test("it went well or badly only when the exit code says so of it", () => {
  expect(checks("npm test", 0)).toEqual(["npm test: ok"])
  expect(checks("npm test", 1)).toEqual(["npm test: failed"])
  expect(checks("npm test")).toEqual(["npm test: ran"])
  expect(checks("cd web && npm test 2>&1", 1)).toEqual(["npm test: failed"])
  expect(checks("npm run lint; npm test", 0)).toEqual(["npm run lint: ran", "npm test: ok"])
  expect(checks("cat > a.ts <<'EOF'\nnpm run lint\nEOF\nnpm test", 1)).toEqual(["npm test: failed"])
})

test("several in a row share one exit code", () => {
  expect(checks("npm run lint && npm test", 0)).toEqual(["npm run lint: ok", "npm test: ok"])
  // One of the two failed, and the second may not even have run.
  expect(checks("npm run lint && npm test", 1)).toEqual(["npm run lint && npm test: failed"])
  expect(checks("npm test && git push", 0)).toEqual(["npm test: ok"])
  expect(checks("npm test && git push", 1)).toEqual(["npm test: ran"])
  expect(checks("git pull && npm test", 1)).toEqual([])
})

test("a check whose exit code is lost only ran, and one that may not have run is not told", () => {
  expect(checks("npm test 2>&1 | tail -5", 0)).toEqual(["npm test: ran"])
  expect(checks("cd web && npm test | tail -5", 0)).toEqual(["npm test: ran"])
  expect(checks("cd web && npm test | tail -5", 1)).toEqual([])
  expect(checks("npm test || true", 0)).toEqual(["npm test: ran"])
  expect(checks("npm test &", 0)).toEqual(["npm test: ran"])
  expect(checks("npm test; echo done", 0)).toEqual(["npm test: ran"])
  expect(checks("ls || npm test", 0)).toEqual([])
  expect(checks("ls && npm test; echo done", 0)).toEqual([])
  for (const command of ["! npm test", "if npm test; then x; fi", "(npm test)"]) expect(checks(command, 0), command).toEqual([])
})
