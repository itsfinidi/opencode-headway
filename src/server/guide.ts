// Helps the agent keep a plan. OpenCode has the list but leaves it off, and models seldom use it unprompted.
import { guard } from "../guard"
import { parseList } from "../model/history"
import type { ContextEvent, ServerContext } from "./context"

const TOOL = "todowrite"
const CLAUDE_CODE = "claudeCodeInstructions"

export const INSTRUCTION = `# Working plan
The user follows your work through a live plan. When a request needs 3 or more steps, your first tool call must be todowrite with the whole plan and the first step in_progress. Call it again each time a step finishes, before you start the next one, and once more when everything is done. Do not batch several finished steps into one update. For simple questions or one-step changes, do not use it.`

const DESCRIPTION = `Create and update a todo list for the current session. The user sees it as your working plan.

- Send the full list on every call; it replaces the previous one.
- Mark items in_progress when you start them and completed as soon as they're actually done.
- Only call it when the list changes.`

// Not `todos`, as in OpenCode's own: from that field Desktop draws a label over the composer and the
// terminal a list in the sidebar, which would say the same as Headway.
const INPUT = {
  type: "object",
  additionalProperties: false,
  required: ["tasks"],
  properties: {
    tasks: {
      type: "array",
      description: "The updated todo list",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["content", "status"],
        properties: {
          content: { type: "string", description: "Brief description of the task" },
          status: { type: "string", enum: ["pending", "in_progress", "completed", "cancelled"], description: "Current status of the task" },
        },
      },
    },
  },
}

/** Sessions remembered as somebody's subagent or not. */
const MAX_KNOWN = 200

/** Adds the list when OpenCode's is off, and asks the agent to use it. Nothing with `guide: false`. */
export async function startGuide(ctx: ServerContext): Promise<void> {
  if (ctx.options.guide === false) return
  await ctx.tool.transform((editor) => {
    if (editor.get(TOOL)) return
    editor.add({
      name: TOOL,
      description: DESCRIPTION,
      options: { codemode: false },
      input: INPUT,
      async execute(input, { sessionID, agent, messageID, id }) {
        await ctx.permission.assert({ sessionID, agent, source: { type: "tool", messageID, id }, action: TOOL, resources: ["*"], save: ["*"] })
        const { tasks, rest = { hidden: 0, done: 0 } } = parseList(input)
        return { content: tasks.length === 0 ? "Todos cleared" : `${tasks.filter((task) => task.status === "completed").length + rest.done}/${tasks.length + rest.hidden} completed` }
      },
    })
  })

  const own = new Map<string, boolean>()
  const isOwn = async (sessionID: string) => {
    const known = own.get(sessionID)
    if (known !== undefined) return known
    const answer = (await ctx.session.get({ sessionID })).parentID === undefined
    if (own.size >= MAX_KNOWN) own.delete(own.keys().next().value!)
    own.set(sessionID, answer)
    return answer
  }
  // The last two reuse the conversation's cache, which only works with the same text.
  for (const kind of ["context", "generate", "compaction"] as const)
    await ctx.session.hook(kind, (event) =>
      guard(
        "server.instruction",
        async () => {
          if (event.tools?.[TOOL] && (await isOwn(event.sessionID))) instruct(event)
        },
        undefined,
      ),
    )
}

function instruct({ system, options }: ContextEvent): void {
  system.push({ type: "text", text: INSTRUCTION })
  // For Claude Code, OpenCode copies the system text here before any plugin's turn, and sends only the copy.
  const copied = options?.[CLAUDE_CODE]
  if (typeof copied === "string") options[CLAUDE_CODE] = copied === "" ? INSTRUCTION : `${copied}\n\n${INSTRUCTION}`
}
