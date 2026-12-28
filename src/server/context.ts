// What the server part uses of OpenCode's plugin context (2.6.6 or later), and nothing else.
export interface ToolCall {
  sessionID: string
  agent: string
  messageID: string
  id: string
}

export interface ToolSpec {
  name: string
  description: string
  options: { codemode: boolean }
  input: object
  execute(input: unknown, call: ToolCall): Promise<{ content: string }>
}

/** A request to the model, before it is sent. */
export interface ContextEvent {
  sessionID: string
  system: { type: "text"; text: string }[]
  tools: Record<string, unknown>
}

export interface SessionInfo {
  id: string
  title?: string
  parentID?: string
  agent?: string
  revert?: { messageID?: string }
}

export interface ServerContext {
  options: Readonly<Record<string, unknown>>
  tool: { transform(edit: (editor: { get(id: string): unknown; add(tool: ToolSpec): void }) => void): Promise<unknown> }
  permission: {
    assert(input: { sessionID: string; agent: string; source: { type: "tool"; messageID: string; id: string }; action: string; resources: string[]; save: string[] }): Promise<void>
  }
  session: {
    get(input: { sessionID: string }): Promise<SessionInfo>
    hook(name: "context", fn: (event: ContextEvent) => void | Promise<void>): Promise<unknown>
  }
}
