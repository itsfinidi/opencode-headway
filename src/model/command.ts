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
/** Others a line may go on with. Any other word in that place may be a piece of something misread. */
const KNOWN: ReadonlySet<string> = new Set([
  ...VERBS,
  ...INTERPRETERS,
  ..."awk bat bc cat chmod chown clang cmake column convert cp curl cut date dd df diff dig du echo eslint expr fd file find gcc gofmt grep gunzip gzip head hyperfine jest join jq kill less ln ls lsof mktemp mkdir mocha mv mypy mysql mysqldump nc nl openssl oxlint paste ping pgrep pkill playwright prettier printf ps psql pwd pyright pytest read readlink realpath redis-cli rg rm rmdir rsync ruff scp sed seq sha256sum shellcheck sleep sort sqlite3 ssh stat strings stylelint sudo tac tail tar tee test touch tr tree tsc umask uniq unzip vault vim vitest wait watch wc wget which whoami xargs xxd yq zip".split(" "),
])
/** They only prepare the ground for the command that matters. */
const SETUP: ReadonlySet<string> = new Set(["cd", "pushd", "export", "unset", "set", "source", "."])
/** They run the command that follows them. */
const WRAPPERS: ReadonlySet<string> = new Set(["env", "time", "timeout", "command", "exec", "nohup"])
export const KEYWORDS: ReadonlySet<string> = new Set(["if", "then", "else", "elif", "fi", "for", "while", "until", "do", "done", "case", "esac", "select", "function"])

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
export interface Line {
  parts: Part[]
  /** Whether everything that was opened was closed: if not, what looks like a command may be a piece of a text. */
  whole: boolean
}

/** What opens inside something else, by what closes it. `$'` is the quote where a backslash counts. */
type Open = "'" | "$'" | '"' | "`" | ")" | "))" | "}"

/** The commands of a line, with their words as written. What is quoted, nested or in a here-document is never split. */
export function split(command: string): Line {
  const text = command.slice(0, MAX_LENGTH)
  let whole = text.length === command.length
  const parts: Part[] = []
  let part: Part = { joint: "", words: [] }
  let word = ""
  const open: Open[] = []
  const documents: { end: string; tabs: boolean }[] = []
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
    const take = (length: number) => {
      word += text.slice(i, i + length)
      i += length - 1
    }
    if (inside === "'") {
      if (char === "'") open.pop()
      take(1)
    } else if (char === "\\") {
      // `"C:\\a\\"` ends there for PowerShell and goes on for the others.
      if (inside === '"' && next === '"' && /["\s=][A-Za-z]:\\[^"]*$|^"?[A-Za-z]:\\[^"]*$/.test(word.slice(-300))) whole = false
      // At the end of a line it joins it to the next one.
      if (next === "\n") i++
      else take(2)
    } else if (inside === "$'") {
      if (char === "'") open.pop()
      take(1)
    } else if (inside === "))" ? text.startsWith("))", i) : char === inside) {
      open.pop()
      take(inside!.length)
    } else if (text.startsWith("$((", i)) {
      open.push("))")
      take(3)
    } else if (char === "$" && (next === "(" || next === "{")) {
      open.push(next === "(" ? ")" : "}")
      take(2)
    } else if (char === "$" && next === "'" && inside !== '"') {
      open.push("$'")
      take(2)
    } else if (char === "`") {
      open.push("`")
      take(1)
    } else if (inside !== '"' && (char === '"' || char === "'" || char === "(")) {
      open.push(char === "(" ? ")" : char)
      take(1)
    } else if ((inside === undefined || inside === ")" || inside === "`") && text.startsWith("<<", i)) {
      if (text[i + 2] === "<") {
        i += 2
        if (inside === undefined) endWord()
        continue
      }
      const found = /^<<(-?)[ \t]*(?:'([^'\n]+)'|"([^"\n]+)"|((?:\\?[\w.+-])+))/.exec(text.slice(i, i + 200))
      if (found) documents.push({ end: found[2] ?? found[3] ?? found[4]!.replaceAll("\\", ""), tabs: found[1] === "-" })
      else whole = false
      if (inside === undefined) endWord()
      i += (found?.[0].length ?? 2) - 1
    } else if (char === "\n" && (inside === undefined || inside === ")" || inside === "`")) {
      if (inside === undefined) endPart(";")
      else word += char
      for (const document of documents.splice(0)) {
        const end = after(text, i, document)
        if (end === undefined) whole = false
        i = end ?? text.length
      }
    } else if (inside !== undefined) take(1)
    else if (/\s/.test(char)) endWord()
    else if (char === "#" && word === "") i = lineEnd(text, i) - 1
    else if (char === ";") endPart(";")
    // `2>&1` and `&>file` join nothing.
    else if (char === "&" && next !== "&" && (word.endsWith(">") || word.endsWith("<") || next === ">")) take(1)
    else if (char === "&" || char === "|") {
      const twice = next === char
      endPart((twice ? char + char : char) as Joint)
      if (twice || next === "&") i++
    } else take(1)
  }
  if (open.length > 0 || documents.length > 0) whole = false
  endPart(";")
  // `npm test &` leaves it running: what follows, even nothing, does not wait for it.
  if (part.joint === "&") parts.push(part)
  return { parts, whole }
}

const lineEnd = (text: string, from: number) => {
  const end = text.indexOf("\n", from)
  return end === -1 ? text.length : end
}

/** Where the here-document that starts after `at` ends, if it does. */
function after(text: string, at: number, { end, tabs }: { end: string; tabs: boolean }): number | undefined {
  for (let from = at + 1; from < text.length; ) {
    const to = lineEnd(text, from)
    const line = text.slice(from, to)
    // The end of its line is still to be read: it ends the command too.
    if ((tabs ? line.replace(/^\t+/, "") : line) === end) return to - 1
    from = to + 1
  }
  return undefined
}

/** The words of a command without what goes before its program. */
export function bare(words: readonly string[]): string[] {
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
  const { parts, whole } = split(command)
  const main = parts.find((part) => !isSetup(part)) ?? parts.find(({ words }) => bare(words).length > 0)
  if (!main) return ""
  // The very first word is a program for sure. One further on is only when all before it was read well.
  const [program] = bare(main.words)
  const first = main === parts[0] && program === main.words[0]
  return first || (whole && KNOWN.has(last(program!))) ? partName(main) : ""
}
