import { expect, test } from "vitest"
import type { ContextEvent, ServerContext, ToolSpec } from "../src/server/context"
import { INSTRUCTION, startGuide } from "../src/server/guide"

/** OpenCode's side: its tools, its sessions (id → parent) and what the plugin hooked. */
async function start({ official = false, options = {}, sessions = {} as Record<string, string | undefined> } = {}) {
  const added: ToolSpec[] = []
  const hooks: ((event: ContextEvent) => unknown)[] = []
  const kinds: string[] = []
  const asked: string[] = []
  const permissions: unknown[] = []
  const ctx = {
    options,
    tool: { transform: async (edit: (editor: unknown) => void) => edit({ get: (id: string) => (official && id === "todowrite" ? {} : undefined), add: (tool: ToolSpec) => added.push(tool) }) },
    permission: { assert: async (input: unknown) => void permissions.push(input) },
    session: {
      hook: async (name: string, fn: (event: ContextEvent) => unknown) => {
        kinds.push(name)
        if (name === "context") hooks.push(fn)
      },
      get: async ({ sessionID }: { sessionID: string }) => {
        asked.push(sessionID)
        if (!(sessionID in sessions)) throw new Error("not found")
        return { id: sessionID, title: "x", parentID: sessions[sessionID] }
      },
    },
  } as unknown as ServerContext
  await startGuide(ctx)
  const request = async (sessionID: string, tools: Record<string, unknown> = { todowrite: {} }) => {
    const event: ContextEvent = { sessionID, system: [], options: {}, tools }
    for (const hook of hooks) await hook(event)
    return event.system.map((part) => part.text)
  }
  return { added, hooks, kinds, asked, permissions, request }
}

test("without OpenCode's list, one with its name and shape is added", async () => {
  const { added, permissions } = await start()
  expect(added).toHaveLength(1)
  const tool = added[0]!
  expect(tool.name).toBe("todowrite")
  expect(tool.options).toEqual({ codemode: false })
  expect(tool.input).toMatchObject({
    required: ["tasks"],
    properties: { tasks: { type: "array", items: { required: ["content", "status"], properties: { status: { enum: ["pending", "in_progress", "completed", "cancelled"] } } } } },
  })
  const result = await tool.execute({ tasks: [{ content: "A", status: "completed" }, { content: "B", status: "pending" }] }, { sessionID: "s", agent: "build", messageID: "m", id: "c" })
  expect(result).toEqual({ content: "1/2 completed" })
  // A rule that denies `todowrite` holds here as it does for OpenCode's own.
  expect(permissions).toEqual([{ sessionID: "s", agent: "build", source: { type: "tool", messageID: "m", id: "c" }, action: "todowrite", resources: ["*"], save: ["*"] }])
})

test("the list it adds has no `todos`, which is what OpenCode draws its own second bar from", async () => {
  expect(JSON.stringify((await start()).added[0]!.input)).not.toContain("todos")
})

test("OpenCode's own list is left as it is", async () => {
  expect((await start({ official: true })).added).toEqual([])
})

test("the instruction goes to a session of its own that has the tool", async () => {
  const { request } = await start({ sessions: { root: undefined } })
  expect(await request("root")).toEqual([INSTRUCTION])
  expect(await request("root", { read: {} })).toEqual([])
})

test("Claude Code, whose instructions were already copied from the system text, gets it too", async () => {
  const { hooks } = await start({ sessions: { root: undefined, child: "root" } })
  const copied = async (sessionID: string, options: Record<string, unknown>) => {
    const event: ContextEvent = { sessionID, system: [], options, tools: { todowrite: {} } }
    for (const hook of hooks) await hook(event)
    return event.options
  }
  expect(await copied("root", { claudeCodeInstructions: "SKILLS", maxTokens: 1 })).toEqual({ claudeCodeInstructions: `SKILLS\n\n${INSTRUCTION}`, maxTokens: 1 })
  expect(await copied("root", { claudeCodeInstructions: "" })).toEqual({ claudeCodeInstructions: INSTRUCTION })
  expect(await copied("child", { claudeCodeInstructions: "SKILLS" })).toEqual({ claudeCodeInstructions: "SKILLS" })
  // Any other provider has no such copy, and none is made up for it.
  expect(await copied("root", { maxTokens: 1 })).toEqual({ maxTokens: 1 })
})

test("requests that reuse the conversation's cache carry the same text", async () => {
  expect((await start()).kinds).toEqual(["context", "generate", "compaction"])
})

test("a subagent, or a session that can't be read, gets no instruction", async () => {
  const { request } = await start({ sessions: { child: "root" } })
  expect(await request("child")).toEqual([])
  expect(await request("unknown")).toEqual([])
})

test("whose session it is is asked once", async () => {
  const { request, asked } = await start({ sessions: { root: undefined } })
  await request("root")
  await request("root")
  expect(asked).toEqual(["root"])
})

test("with guide off Headway changes nothing for the agent", async () => {
  const { added, hooks } = await start({ options: { guide: false } })
  expect(added).toEqual([])
  expect(hooks).toEqual([])
})
