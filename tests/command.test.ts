import { expect, test } from "vitest"
import { describeRequest, describeTool } from "../src/model/action"
import { checksOf, commandName as name, split, totalsIn } from "../src/model/command"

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
    `TOKEN=$'a\\' ${SECRET} b' npm test`,
    `export T=$'it\\'s; ${SECRET} x'`,
    `cd "C:\\a\\"; curl -H "X: a; ${SECRET} z"`,
    `cd "C:\\a\\"; curl -H "X: a; ${SECRET} z" "C:\\b\\"`,
    `cd web && ${SECRET} x`,
    `cat <<\\EOF\na\nEOF\ncd x; ${SECRET}`,
    `cd web; cat <<EOF\n  EOF\n${SECRET} x\nEOF`,
    `git commit -m "$(cat <<'EOF'\nfix: don't\nEOF\n)"; ${SECRET} x`,
  ]
  for (const command of commands) expect(name(command), command).not.toContain(SECRET)
  expect(name(commands[1]!)).toBe("psql")
  expect(name(commands[3]!)).toBe("psql")
  expect(name(commands[4]!)).toBe("npm test")
  expect(name(commands[19]!)).toBe("npm test")
})

test("after something else, only programs that are well known are named", () => {
  expect(name("cd web && curl https://example.com")).toBe("curl")
  expect(name("cd web && ./deploy-all x")).toBe("")
  expect(name("./deploy-all x")).toBe("deploy-all")
  expect(name("cd web && 'open")).toBe("")
})

test("here-documents and here-strings end where they should", () => {
  const parts = (command: string) => split(command).parts.map((part) => part.words[0])
  expect(parts("cat <<EOF\nit's\nEOF\nls")).toEqual(["cat", "ls"])
  expect(parts("cat <<\\EOF\nit's\nEOF\nls")).toEqual(["cat", "ls"])
  expect(parts("cat <<'A B'\nx\nA B\nls")).toEqual(["cat", "ls"])
  expect(parts("cat <<-EOF\n\tx\n\tEOF\nls")).toEqual(["cat", "ls"])
  expect(parts("cat <<< y\nls")).toEqual(["cat", "ls"])
  expect(parts("echo $((1 << 2))\nls")).toEqual(["echo", "ls"])
  expect(parts("git commit -m \"$(cat <<'EOF'\nfix: don't\nEOF\n)\"\nls")).toEqual(["git", "ls"])
  for (const open of ["cat <<EOF\nx", "echo 'x", "echo \"$(x", "x".repeat(100_001)]) expect(split(open).whole, open.slice(0, 20)).toBe(false)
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
  for (const address of [`https://user:${SECRET}/x@example.com`, `https://${SECRET}/x@example.com`, ` https://example.com/?a=${SECRET}`, `example.com/?a=${SECRET}`, `example.com/${SECRET}`, SECRET]) expect(describeRequest("webfetch", address), address).not.toContain(SECRET)
  expect(describeTool("webfetch", { url: `https://user:${SECRET}/x@example.com` })).toEqual({ kind: "web" })
  expect(describeTool("webfetch", { url: "https://example.com/@someone" })).toEqual({ kind: "web", detail: "example.com" })
  expect(describeTool("webfetch", { url: "http://localhost:3000/a" })).toEqual({ kind: "web", detail: "localhost:3000" })
  expect(describeRequest("webfetch", "example.com/a")).toBe("webfetch example.com")
  expect(describeRequest("anything", `x?key=${SECRET}`)).toBe("anything x")
  expect(describeRequest("read", "sample.env")).toBe("read sample.env")
  expect(describeRequest("edit", undefined)).toBe("edit")
})

const checks = (command: string, exit?: number, output?: string) => checksOf(command, exit, output).map(({ name, result }) => `${name}: ${result}`)

test("a check is told by its name", () => {
  for (const command of ["npm test", "npm run lint", "npm run typecheck", "npx vitest run", "cargo clippy", "go vet ./...", "python -m pytest", "pytest -q", "tsc --noEmit", "make build", "node dev/check.mjs", "npm run test:e2e", "ruff format --check ."]) expect(checks(command, 0), command).toHaveLength(1)
  for (const command of ["ls", "cat a.test.ts", "git status", "git check-ignore x", "test -f a", "npm install", "curl https://example.com/test", "echo test", "node server.js", "$X test", "npx playwright install", "ruff format .", "pytest --version", "npx vitest --help", "npx eslint --init", "npx tsc -v", "npx tsc --showConfig", "pytest --co -q", "npx playwright test --list", "npx vitest list", "cargo test --no-run", "ruff clean", "npm run lint --if-present"]) expect(checks(command, 0), command).toEqual([])
})

test("it went well or badly only when the exit code says so of it", () => {
  expect(checks("npm test", 0)).toEqual(["npm test: ok"])
  expect(checks("npm test", 1)).toEqual(["npm test: failed"])
  expect(checks("npm test")).toEqual(["npm test: ran"])
  expect(checks("cd web && npm test 2>&1", 1, "> test\nboom")).toEqual(["npm test: failed"])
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
  for (const command of ["! npm test", "if npm test; then x; fi", "(npm test)", "if x; then\n  npm test\nfi", "f() {\n  npm test\n}", "for a in b; do npm test; done", "cd nope && npm test || true", "for f in x; do if [ -f a ]; then echo a; fi; npm test; done", "t() { cd a; npm test; }", "t () { cd a; npm test; }", "function t { cd a; npm test; }", "echo 'open\nnpm test"]) expect(checks(command, 0), command).toEqual([])
})

test("a check is blamed only when nothing before it can have failed", () => {
  expect(checks("cd web && npm test", 1, "bash: line 1: cd: web: No such file or directory")).toEqual([])
  expect(checks("cd web && npm test", 1, "> test\n1 failed")).toEqual(["npm test: failed"])
  // Nothing is known of what it wrote, or it is one line, as when there is no such folder in any language.
  for (const output of [undefined, "", "El sistema no puede encontrar la ruta especificada.\r\n", "Set-Location: \nLine |\n   1 |  cd nope && npm test\n     | Cannot find path"]) expect(checks("cd nope && npm test", 1, output), output).toEqual([])
  expect(checks("source .venv/bin/activate && pytest", 1)).toEqual([])
  expect(checks("A=$(cat x) && npm test", 1)).toEqual([])
  expect(checks("set -e\nnpm run lint\nnpm test", 1)).toEqual(["npm run lint: ran"])
  expect(checks("set -euo pipefail\nls\nnpm test", 1)).toEqual([])
  expect(checks("set -e\nnpm test", 1)).toEqual(["npm test: failed"])
  expect(checks("npm run lint || exit 1\nnpm test", 1)).toEqual(["npm run lint: ran"])
  for (const before of ["test -f a || exit 0", "if x; then exit 0; fi", "eval 'exit 0'", "trap 'exit 0' ERR"]) expect(checks(`${before}\nnpm test`, 0), before).toEqual([])
  expect(checks("if x; then exit 1; fi\nnpm test", 0)).toEqual(["npm test: ok"])
})

test("a check that was cut short only ran, and one that was not found did not", () => {
  expect(checks("timeout 60 npm test", 124)).toEqual(["npm test: ran"])
  expect(checks("npm test", 137)).toEqual(["npm test: ran"])
  for (const exit of [125, 126, 127]) expect(checks("tsc", exit)).toEqual([])
})

test("a command read badly says nothing of the ones after it", () => {
  const commit = "npm test && git commit -m \"$(cat <<'EOF'\nfix: don't crash\nEOF\n)\"\n./deploy.sh"
  expect(checks(commit, 0)).toEqual(["npm test: ran"])
  expect(checks("npm test <<< y\n./deploy.sh", 0)).toEqual(["npm test: ran"])
})

test("whose total may be in what a command wrote", () => {
  const totals = (command: string) => totalsIn(command).map(({ name, cut }) => `${name}${cut ? " (cut)" : ""}`)
  expect(totals("cd web && npx vitest run 2>&1 | tail -5")).toEqual(["npx vitest"])
  expect(totals("npx vitest run | grep Tests; echo done")).toEqual(["npx vitest (cut)"])
  expect(totals("npm test | tail -5")).toEqual(["npm test"])
  expect(totals("ruff check . | tail; pytest | tail")).toEqual(["ruff", "pytest"])
  for (const other of ["python3 - <<'EOF'\nx\nEOF", "git add -A", "git commit -qm x", "git diff --stat", "sed -i s/a/b/ a.ts", "cat > a.ts <<'EOF'\nx\nEOF", "sed -n 1,9p a.ts", "ls | head -3", "git diff", "git log -3", "grep -rn x *", "sed -i s/a/b/ *.ts", "uv run ruff format .", "uv run python - <<'EOF'\nx\nEOF"]) expect(totals(`${other}\npytest -q | tail -3`), other).toEqual(["pytest"])
  for (const other of ["python3 all.py", "python3 -c 'import subprocess; x'", "tail -5 old.log", "cat $LOG", "git show HEAD:a", "git log --format=%B", "grep x a.log", "echo '3 passed in 1s'", "echo \"$(cat a)\"", "./x"]) expect(totals(`${other}\npytest -q | tail -3`), other).toEqual([])
  expect(totals("npx eslint . | tail; npx vitest run | tail; uv run pytest | tail")).toEqual(["npx vitest", "uv run pytest"])
  // A script may run the same tool, and the tool's own total may have been left out.
  for (const script of ["npm test", "npm run build", "make check", "node test.js"]) expect(totals(`npx vitest run a | tail -3; ${script} | tail`), script).toEqual([])
  // Another command may have written it.
  for (const command of ["cat old.log; npx vitest | tail", "npm run lint | tail; npm -w web test | tail", "npm run lint; npm test", "pytest a; pytest b", "npx vitest > a; tail a"]) expect(totals(command), command).toEqual([])
})

test("a line with too many commands is not read whole, nor slowly", () => {
  const start = performance.now()
  for (const each of ["tsc&&", "tsc|", "tsc;"]) {
    expect(checks(each.repeat(16_000), 0), each).toEqual(["tsc: ran"])
    expect(totalsIn(each.repeat(16_000))).toEqual([])
  }
  expect(performance.now() - start).toBeLessThan(1000)
})

test("what a command wrote is not slow to look at, however long its lines", () => {
  const start = performance.now()
  for (const each of ["a", " ", "\n", "\r\n", "a\n", "cd:"]) for (const command of ["ls", "cd web && npm test", "npm test"]) checksOf(command, 1, each.repeat(200_000))
  expect(performance.now() - start).toBeLessThan(500)
})
