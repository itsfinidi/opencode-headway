// What a shell command may say on the screen: the program and what it is asked to do. Its other
// words may carry a password or a key, so only words known to be harmless are ever taken.

/** Longer commands are read up to here. */
const MAX_LENGTH = 100_000

/** Programs whose first word says what they do. */
const VERBS: ReadonlySet<string> = new Set(
  "npm pnpm yarn bun bunx npx pnpx git gh docker podman kubectl helm cargo rustup go make just task mvn gradle gradlew mvnw dotnet pip pip3 uv uvx poetry pipenv hatch tox nox deno composer bundle rake mix swift flutter dart terraform ansible systemctl brew apt pacman dnf turbo nx".split(" "),
)
/** Verbs that say what to do with the word after them. */
const RUNNERS: ReadonlySet<string> = new Set(["run", "exec", "dlx", "compose"])
/** Programs that run the file they are given. */
const INTERPRETERS: ReadonlySet<string> = new Set("node bun deno tsx ts-node python python3 ruby php perl sh bash zsh".split(" "))
/** They only prepare the ground for the command that matters. */
const SETUP: ReadonlySet<string> = new Set(["cd", "pushd", "export", "unset", "set", "source", "."])
/** They run the command that follows them. */
const WRAPPERS: ReadonlySet<string> = new Set(["env", "time", "timeout", "command", "exec", "nohup"])
const KEYWORDS: ReadonlySet<string> = new Set(["if", "then", "else", "elif", "fi", "for", "while", "until", "do", "done", "case", "esac", "select", "function"])

const PROGRAM = /^[A-Za-z_][\w.+-]{0,29}$/
/** `test`, `test:e2e`: letters first, so that no key looks like one. */
const VERB = /^(?=.{2,30}$)[a-z]+(?:[:_-][a-z][a-z0-9]{0,11})*$/
const SCRIPT = /^[\w.-]{1,40}\.(?:[cm]?[jt]sx?|py|rb|php|pl|sh)$/
const ASSIGNMENT = /^[A-Za-z_]\w*\+?=/

/** What joins a command to the one before it. */
export type Joint = "" | "&&" | "||" | "|" | "&" | ";"
export interface Part {
  joint: Joint
  words: string[]
}

/** The commands of a line, with their words as written. What is quoted, nested or in a here-document is never split. */
export function split(command: string): Part[] {
  const text = command.slice(0, MAX_LENGTH)
  const parts: Part[] = []
  let part: Part = { joint: "", words: [] }
  let word = ""
  /** What closes each thing that is open. */
  const open: string[] = []
  const documents: string[] = []
  const endWord = () => {
    if (word !== "") part.words.push(word)
    word = ""
  }
  const endPart = (joint: Joint) => {
    endWord()
    if (part.words.length > 0) parts.push(part)
    // An empty line, or a line that goes on after `&&`, changes nothing.
    else if (joint === ";") return
    part = { joint, words: [] }
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!
    const next = text[i + 1]
    const inside = open.at(-1)
    if (inside === "'") {
      if (char === "'") open.pop()
      word += char
    } else if (char === "\\") {
      // At the end of a line it joins it to the next one.
      if (next !== "\n") word += char + (next ?? "")
      i++
    } else if (char === inside) {
      open.pop()
      word += char
    } else if (char === "$" && (next === "(" || next === "{")) {
      open.push(next === "(" ? ")" : "}")
      word += char + next
      i++
    } else if (char === "`" || (inside !== '"' && (char === '"' || char === "'" || char === "("))) {
      open.push(char === "(" ? ")" : char)
      word += char
    } else if (inside !== undefined) word += char
    else if (char === "\n") {
      endPart(";")
      for (const end of documents.splice(0)) i = after(text, i, end)
    } else if (/\s/.test(char)) endWord()
    else if (char === "#" && word === "") i = lineEnd(text, i) - 1
    else if (char === "<" && next === "<" && text[i + 2] !== "<") {
      const [all, end] = /^<<-?\s*["']?([^\s"';&|<>]*)["']?/.exec(text.slice(i, i + 100))!
      endWord()
      documents.push(end!)
      i += all.length - 1
    } else if (char === ";") endPart(";")
    // `2>&1` and `&>file` join nothing.
    else if (char === "&" && next !== "&" && (word.endsWith(">") || word.endsWith("<") || next === ">")) word += char
    else if (char === "&" || char === "|") {
      const twice = next === char
      endPart((twice ? char + char : char) as Joint)
      if (twice || next === "&") i++
    } else word += char
  }
  // What is never closed can't be told apart.
  endPart(";")
  // `npm test &` leaves it running: what follows, even nothing, does not wait for it.
  if (part.joint === "&") parts.push(part)
  return parts
}

const lineEnd = (text: string, from: number) => {
  const end = text.indexOf("\n", from)
  return end === -1 ? text.length : end
}

/** Where the here-document that starts after `at` ends. */
function after(text: string, at: number, end: string): number {
  for (let from = at + 1; from < text.length; ) {
    const to = lineEnd(text, from)
    if (text.slice(from, to).trim() === end) return to
    from = to + 1
  }
  return text.length
}

/** The words of a command without what goes before its program. */
function bare(words: readonly string[]): string[] {
  const rest = [...words]
  for (;;) {
    while (ASSIGNMENT.test(rest[0] ?? "")) rest.shift()
    if (!WRAPPERS.has(rest[0] ?? "") || rest.length === 1 || rest[1]!.startsWith("-")) return rest
    if (rest.shift() === "timeout" && /^[\d.]+[smhd]?$/.test(rest[0]!)) rest.shift()
  }
}

const last = (path: string) => path.split(/[\\/]/).at(-1)!

/** Whether it only prepares the ground for the next one. */
export const isSetup = ({ words }: Part) => {
  const rest = bare(words)
  return rest.length === 0 || SETUP.has(rest[0]!)
}

/** One command's name, or "" when it can't be told. */
export function partName({ words }: Part): string {
  const [first = "", ...rest] = bare(words)
  const program = last(first)
  if (first === ".") return ""
  if (!PROGRAM.test(program) || KEYWORDS.has(program)) return ""
  if (program === "git" && rest[0] === "-C") rest.splice(0, 2)
  const said = [program]
  const [verb = "", object = ""] = rest
  if (INTERPRETERS.has(program) && SCRIPT.test(last(verb))) said.push(last(verb))
  else if (/^python3?$/.test(program) && verb === "-m" && VERB.test(object)) said.push(object)
  else if (VERBS.has(program) && VERB.test(verb)) {
    said.push(verb)
    if (RUNNERS.has(verb) && VERB.test(object)) said.push(object)
    else if (RUNNERS.has(verb) && SCRIPT.test(last(object))) said.push(last(object))
  }
  return said.join(" ")
}

/** A command as it may be shown: `npm test`, `git commit`, `curl`. "" when it can't be told. */
export function commandName(command: string): string {
  const parts = split(command)
  const main = parts.find((part) => !isSetup(part)) ?? parts.find(({ words }) => bare(words).length > 0)
  return main ? partName(main) : ""
}
