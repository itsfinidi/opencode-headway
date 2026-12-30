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
  options: Record<string, unknown>
  tools: Record<string, unknown>
}

export interface SessionInfo {
  id: string
  title?: string
  parentID?: string
  agent?: string
  /** Set while a revert is staged: everything from this message on is set aside. */
  revert?: { messageID?: string }
  /** Milliseconds. It works while `busy`, its last start, is later than `idle`, its last end. */
  time: { created: number; busy?: number; idle?: number }
}

/** Any message; its other fields depend on `type`. */
export interface Message {
  type: string
  id: string
  time: { created: number }
  outcome?: unknown
  content?: unknown
  /** In the agent's messages, when the folder is under version control: the files its step changed. */
  snapshot?: { files?: unknown }
  /** In a command of the user's own. */
  command?: unknown
  status?: unknown
  exit?: unknown
  output?: { output?: unknown; truncated?: unknown } | null
}

export interface ToolPart {
  id: string
  name: string
  state: { status: string; input?: Record<string, unknown> | null; content?: unknown; metadata?: { status?: unknown; exit?: unknown; files?: unknown } }
  time: { created: number; ran?: number; completed?: number }
}

/** The tool calls of a message. */
export function toolsOf(message: Message): ToolPart[] {
  if (message.type !== "assistant" || !Array.isArray(message.content)) return []
  return (message.content as (ToolPart & { type: string })[]).filter((part) => part.type === "tool")
}

export interface ServerEvent {
  type: string
  data?: Record<string, unknown>
  location?: { directory?: string }
}

export interface Registration {
  events: { emit(name: string, data: object): Promise<void> }
}

export interface ServerContext {
  options: Readonly<Record<string, unknown>>
  location: { directory: string }
  event: { subscribe(options: { types: string[]; signal: AbortSignal }): AsyncIterable<ServerEvent> }
  rpc: { register(definition: object, methods: Record<string, (input: unknown) => Promise<object>>): Promise<Registration> }
  tool: { transform(edit: (editor: { get(id: string): unknown; add(tool: ToolSpec): void }) => void): Promise<unknown> }
  permission: {
    assert(input: { sessionID: string; agent: string; source: { type: "tool"; messageID: string; id: string }; action: string; resources: string[]; save: string[] }): Promise<void>
    list(input: { sessionID: string }): Promise<readonly { action: string; resources: readonly string[] }[]>
  }
  session: {
    get(input: { sessionID: string }): Promise<SessionInfo>
    /** The messages since the last compaction, oldest first. */
    context(input: { sessionID: string }): Promise<readonly Message[]>
    list(input: { parentID: string; limit: number; order: "asc" | "desc" }): Promise<{ data: readonly SessionInfo[] }>
    form: { list(input: { sessionID: string }): Promise<readonly { title?: string }[]> }
    hook(name: "context" | "generate" | "compaction", fn: (event: ContextEvent) => void | Promise<void>): Promise<unknown>
  }
}
