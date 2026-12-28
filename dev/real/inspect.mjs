// Reads and drives OpenCode Desktop through its inspect socket.
import { existsSync } from "node:fs"
import { createConnection } from "node:net"

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * A JSON-RPC 2.0 client for `--inspect-socket` (protocol "rune-inspect"): one request at a
 * time, one JSON line each way.
 */
export async function connectInspector(path, { timeout = 60_000 } = {}) {
  for (let waited = 0; !existsSync(path); waited += 200) {
    if (waited > timeout) throw new Error(`No inspect socket at ${path}`)
    await sleep(200)
  }
  let socket
  const waiting = new Map()
  let next = 1
  /** The app closes a connection nobody has used for a minute: the next request opens another. */
  async function connected() {
    if (socket) return socket
    const fresh = createConnection(path)
    await new Promise((resolve, reject) => {
      fresh.once("connect", resolve)
      fresh.once("error", reject)
    })
    let buffer = ""
    fresh.setEncoding("utf8")
    fresh.on("data", (chunk) => {
      buffer += chunk
      for (let end = buffer.indexOf("\n"); end >= 0; end = buffer.indexOf("\n")) {
        const line = buffer.slice(0, end)
        buffer = buffer.slice(end + 1)
        if (!line.trim()) continue
        const message = JSON.parse(line)
        waiting.get(message.id)?.resolve(message)
      }
    })
    fresh.on("error", () => {})
    const lost = () => {
      if (socket !== fresh) return
      socket = undefined
      for (const each of waiting.values()) each.reject(new Error("the app closed the inspect connection"))
    }
    fresh.on("end", lost)
    fresh.on("close", lost)
    return (socket = fresh)
  }
  await connected()
  let chain = Promise.resolve()
  async function call(method, params = {}) {
    const id = next++
    const to = await connected()
    const message = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("no answer")), 30_000)
      waiting.set(id, { resolve, reject, timer })
      to.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n")
    }).catch((error) => {
      throw new Error(`inspect ${method}: ${error.message}`)
    }).finally(() => {
      clearTimeout(waiting.get(id)?.timer)
      waiting.delete(id)
    })
    if (message.error) {
      const error = new Error(`inspect ${method}: ${message.error.message}`)
      error.code = message.error.code
      throw error
    }
    return message.result
  }
  const inspector = {
    /** Calls are queued: the socket answers one at a time. */
    call: (method, params) => (chain = chain.then(() => call(method, params), () => call(method, params))),
    /** Every element of the window, with path, key, role, rect [x, y, w, h], text, help, fill, focus. */
    async elements() {
      const result = await inspector.call("tree", {})
      return result.tree.elements
    },
    async revision() {
      return (await inspector.call("windows", {})).windows[0]?.revision ?? 0
    },
    /**
     * click, focus, contextMenu, scrollIntoView… on the element with `key` (unique key). The app
     * refuses an action while its tree has changes not drawn yet: wait a frame and try again.
     */
    async action(key, action) {
      for (let attempt = 0; ; attempt++) {
        try {
          return await inspector.call("action", { revision: await inspector.revision(), key, action })
        } catch (error) {
          if (attempt >= 20 || !/stale tree revision/.test(error.message)) throw error
          await sleep(100)
        }
      }
    },
    input: (events) => inspector.call("input", { events }),
    key: (name) => inspector.call("input", { event: { type: "key", name } }),
    scheme: (scheme) => inspector.call("window.appearance", { scheme }),
    snap: (path) => inspector.call("snap", { path }),
    close: () => socket?.destroy(),
  }
  return inspector
}
