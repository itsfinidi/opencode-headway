// A made-up model for dev/check.mjs: it follows the script named in the last message of the user
// ("HW:plan"), one step per finished tool call. An answer marked `hold` waits for `release()`.
import { createServer } from "node:http"
import { demo } from "./demo.mjs"

const [P, N, D] = ["pending", "in_progress", "completed"]
export const TASKS = ["Revisar el acceso actual", "Crear la conexión con Google", "Guardar la sesión", "Añadir el botón de entrada", "Escribir y pasar las pruebas", "Actualizar la guía"]
const list = (...states) => ["todowrite", { todos: states.map((status, i) => ({ content: TASKS[i] ?? `Tarea número ${i + 1}`, status })) }]
const test = ["shell", { command: "npm test", description: "Pasar las pruebas" }]
const child = (script, description) => ["subagent", { agent: "general", description, prompt: `HW:${script}` }]
const HOLD = { hold: true }

/** Tool calls; a last `HOLD` keeps the final answer waiting, `{ fail: true }` makes it an error. */
export const SCRIPTS = {
  plan: [list(N, P, P, P, P, P), test, list(D, N, P, P, P, P), child("child", "Probar el acceso con una cuenta nueva"), test, list(D, D, D, D, N, P), test, list(D, D, D, D, D, D)],
  child: [["shell", { command: "npm run child", description: "x" }], ["read", { path: "sample.env" }], ["shell", { command: "npm run child", description: "x" }]],
  simple: [HOLD],
  pause: [list(D, N, P, P)],
  more: [list(D, D, N, P), test],
  fail: [list(D, N, P), { fail: true }],
  long: [["todowrite", { todos: Array.from({ length: 60 }, (_, i) => ({ content: `${"Tarea larga con mucho texto y saltos\n".repeat(i === 2 ? 8 : 1)} ${i + 1}`, status: i < 2 ? D : i === 2 ? N : P })) }], test],
  agents: [list(D, N, P), child("sleeper", "Mirar qué librerías sirven")],
  sleeper: [["shell", { command: "npm run child", description: "x" }]],
  empty: [["todowrite", { todos: [] }]],
  facts: [
    list(N, P, P, P), ["shell", { command: "printf 1 > uno.js; printf 2 > dos.js", description: "x" }], ["shell", { command: "TOKEN=EXAMPLE-KEY npm test", description: "x" }],
    list(D, N, P, P), ["shell", { command: "npm test 2>&1 | tail -3", description: "x" }], ["write", { path: "tres.js", content: "3\n" }],
    list(D, D, N, P), ["write", { path: "tres.js", content: "4\n" }], ["shell", { command: "make check", description: "x" }],
    list(D, D, D, N), ["write", { path: "tres.js", content: "5\n" }],
    list(D, D, D, D), HOLD,
  ],
  effects: [list(N, P, P), test, list(D, N, P), test, list(D, D, D), HOLD],
  away: [list(N, P), test, list(D, D)],
  nested: [list(N, P), child("middle", "Mirar cómo se entra")],
  middle: [child("asker", "Leer los ajustes")],
  asker: [["read", { path: "sample.env" }]],
}

/** The next step of the pictures' conversation (dev/demo.mjs), with what the model says before it. */
function pictured({ messages = [], tools = [] }) {
  if (tools.length === 0) return undefined
  const done = messages.filter((message) => message.role === "tool").length
  for (const { prompt, child: errand, childTitle, tasks, said } of Object.values(demo)) {
    const asked = messages.filter((message) => message.role === "user").map(text)
    if (asked.some((each) => each.includes(errand))) return { call: SCRIPTS.child[done], said: "" }
    if (!asked.some((each) => each.includes(prompt))) continue
    const plan = (at) => ["todowrite", { todos: tasks.map((content, i) => ({ content, status: i < at ? D : i === at ? N : P })) }]
    // Files for what is seen to happen during each task.
    const files = [[], ["google.js"], ["session.js", "store.js"], ["button.js"], ["access.test.js"], ["guide.md"]]
    const steps = tasks.flatMap((_, at) => [[plan(at), said[at]], ...files[at].map((path) => [["write", { path, content: "\n" }], ""]), ...(at === 4 ? [[["subagent", { agent: "general", description: childTitle, prompt: errand }], ""]] : []), [test, ""]])
    const [call, says] = [...steps, [plan(tasks.length), ""]][done] ?? [undefined, said.at(-1)]
    return { call, said: says }
  }
  return undefined
}

const text = (message) => (typeof message?.content === "string" ? message.content : (message?.content ?? []).map((part) => part.text ?? "").join(" "))

/** What a compaction wants back: the headings of the format it asks for. */
const summary = ({ messages = [] }) => (/<template>/.test(text(messages.at(-1))) ? "## Objective\n- Seguir con el plan.\n\n## Work State\n### Active\n- El plan.\n\n## Next Move\n1. Seguir." : undefined)

/** Where the conversation is in its script. */
function next({ messages = [], tools = [] }) {
  const at = messages.findLastIndex((message) => message.role === "user" && /HW:\w+/.test(text(message)))
  if (at < 0 || tools.length === 0) return undefined
  const steps = SCRIPTS[/HW:(\w+)/.exec(text(messages[at]))[1]] ?? []
  return steps[messages.slice(at).filter((message) => message.role === "tool").length]
}

export async function startProvider(port) {
  const requests = []
  const held = []
  let id = 0
  const server = createServer(async (request, response) => {
    const chunks = []
    for await (const part of request) chunks.push(part)
    let body = {}
    try {
      body = JSON.parse(Buffer.concat(chunks).toString())
    } catch {}
    requests.push(body)
    const shown = pictured(body)
    const step = shown?.call ?? next(body)
    if (step?.fail) {
      response.writeHead(400, { "content-type": "application/json" })
      return response.end(JSON.stringify({ error: { message: "made-up failure", type: "invalid_request_error" } }))
    }
    if (step?.hold) await new Promise((resolve) => held.push(resolve))
    // Headway's own list has its tasks under another name than OpenCode's.
    const field = Object.keys(body.tools?.find((each) => each.function.name === "todowrite")?.function.parameters?.properties ?? { todos: 1 })[0]
    const args = step?.[1]?.todos ? { [field]: step[1].todos } : step?.[1]
    const call = Array.isArray(step) ? { index: 0, id: `call_${++id}`, type: "function", function: { name: step[0], arguments: JSON.stringify(args) } } : undefined
    response.writeHead(200, { "content-type": "text/event-stream" })
    const send = (delta, finish) => response.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", created: 1, model: "echo", choices: [{ index: 0, delta, finish_reason: finish }], usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } })}\n\n`)
    send({ role: "assistant", content: shown ? shown.said : call ? "Sigo con el plan." : (summary(body) ?? "Listo."), ...(call ? { tool_calls: [call] } : {}) }, null)
    send({}, call ? "tool_calls" : "stop")
    response.end("data: [DONE]\n\n")
  })
  await new Promise((resolve, reject) => server.once("error", reject).listen(port, "127.0.0.1", resolve))
  return { requests, release: () => held.splice(0).forEach((resolve) => resolve()), close: () => (server.closeAllConnections(), new Promise((resolve) => server.close(resolve))) }
}
