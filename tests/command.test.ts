import { expect, test } from "vitest"
import { describeRequest, describeTool } from "../src/model/action"
import { commandName as name, split } from "../src/model/command"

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
