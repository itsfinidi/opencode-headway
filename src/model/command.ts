// What a shell command may say on the screen: the program and what it is asked to do. Its other
// words may carry a password or a key, so only words known to be harmless are ever taken.

import { runnerOf } from "./summary"
import type { Check } from "./types"

/** Longer commands are read up to here. */
const MAX_LENGTH = 100_000
/** A line with more commands than this is not worth following to its end. */
const MAX_PARTS = 200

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
const VERB = /^(?=.{2,30}$)(?:e2e|[a-z]+)(?:[:_-][a-z][a-z0-9]{0,11})*$/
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
  if (open.length > 0 || documents.length > 0 || parts.length > MAX_PARTS) whole = false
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

/** Names that say something is being checked. */
const CHECK = /(?:^|[ :_.-])(?:tests?|checks?|lint|typecheck|build|verify|vet|clippy|tsc|vitest|jest|mocha|ava|pytest|unittest|eslint|biome|oxlint|stylelint|ruff|mypy|pyright|flake8|pylint|playwright|cypress|phpunit|phpstan|pest|rspec|rubocop|shellcheck|ctest|e2e|spec)(?:$|[ :_.-])/
/** `test -f x` asks about a file, and `git check-ignore` about a path. */
const NO_CHECK = /^(?:test|git)(?: |$)/
/** Asked for this, a tool checks nothing. */
const ASIDE: ReadonlySet<string> = new Set(["--version", "-V", "--help", "-h", "--init", "--dry-run", "--collect-only", "--co", "--list", "--list-tests", "--listTests", "--no-run", "--showConfig", "--show-config", "install", "codegen", "show-report",
  // It goes well too when there is no such script.
  "--if-present",
])
/** The same, for one tool only: `pytest -v` does check. */
const ASIDE_OF: readonly [RegExp, ReadonlySet<string>][] = [
  [/\btsc$/, new Set(["-v"])],
  [/\bvitest$/, new Set(["list", "init"])],
  [/\bruff$/, new Set(["clean", "rule", "config", "linter", "server", "version"])],
]

const checkName = (part: Part) => {
  const name = partName(part)
  if (!CHECK.test(name) || NO_CHECK.test(name) || part.words.some((word) => ASIDE.has(word))) return undefined
  if (ASIDE_OF.some(([tool, words]) => tool.test(name) && part.words.some((word) => words.has(word)))) return undefined
  // It rewrites the files, unless it is told only to look.
  if (/\bruff$/.test(name) && part.words.includes("format") && !part.words.some((word) => word === "--check" || word === "--diff")) return undefined
  return name
}

const OPENS: ReadonlySet<string> = new Set(["if", "for", "while", "until", "case", "select", "function", "{"])
/** They go before another command of the same block. */
const LEADS: ReadonlySet<string> = new Set(["do", "then", "else"])
const CLOSES: ReadonlySet<string> = new Set(["fi", "done", "esac", "}"])

/** Which parts are in an `if`, a loop or a function: they may run many times or never. */
function blocks(parts: readonly Part[]): boolean[] {
  let depth = 0
  return parts.map(({ words }) => {
    // `do if x`
    const at = words.findIndex((word) => !LEADS.has(word))
    const first = words[at] ?? ""
    const inside = depth > 0
    if (CLOSES.has(first)) depth = Math.max(0, depth - 1)
    // `f() {`, and what follows in the same line.
    else if (OPENS.has(first) || words.slice(0, 3).includes("{")) depth++
    return inside || depth > 0
  })
}

const NESTED = /\$\(|`/
const firstWord = ({ words }: Part) => bare(words)[0] ?? ""
const stopsOnError = ({ words }: Part) => words[0] === "set" && words.some((word) => /^-[a-z]*e/.test(word) || word === "errexit")
/** What a shell writes when there is no such folder. */
const NO_FOLDER = /(?:^|[\s:])cd: |^Set-Location: /m

/** 124 is `timeout`'s, and from 128 on something else stopped it. */
const wasStopped = (exit: number) => exit === 124 || exit >= 128
/** The command was not found or could not be started. */
const neverRan = (exit: number) => exit >= 125 && exit <= 127

/**
 * The checks a finished command made. Its exit code, when known, speaks only for the commands after
 * the last `;`, joined by nothing but `&&`; of any other it is only said that it ran, if it surely did.
 */
export function checksOf(command: string, exit?: number, output?: string): Check[] {
  const { parts, whole } = split(command)
  if (!whole) {
    // Past the first one it may be a piece of a text.
    const name = parts[0] && checkName(parts[0])
    return name === undefined ? [] : [{ name, result: "ran" }]
  }
  const block = blocks(parts)
  const fine = exit === 0
  /** Whether it can't have failed. Of `cd` it is known by what was written. */
  const harmless = (part: Part) => {
    const first = firstWord(part)
    if (first === "cd") return moved && !part.words.some((word) => word.includes(">"))
    return ["", "set", "export", "unset", "echo", "true"].includes(first) && !part.words.some((word) => NESTED.test(word))
  }
  // Other shells say it in the user's language, in one line and with nothing after it. A check that fails says more.
  const moved = output !== undefined && !NO_FOLDER.test(output) && output.trim().includes("\n")

  /** For each: whether nothing before its `;` can have ended the whole command. */
  const reachable: boolean[] = []
  let strict = false
  let open = true
  for (const [i, part] of parts.entries()) {
    // Within a line the joints decide, not this.
    reachable.push([";", "&", ""].includes(part.joint) ? open : reachable[i - 1]!)
    if (stopsOnError(part)) strict = true
    // `exit 1` is not what ended one that went well. It may come after a `then`.
    const exits = part.words.findIndex((word) => word === "exit" || word === "return")
    if ((exits !== -1 && !(fine && /^[1-9]/.test(part.words[exits + 1] ?? ""))) || ["eval", "trap"].includes(firstWord(part))) open = false
    if (strict && !fine && !harmless(part)) open = false
  }

  const start = Math.max(0, parts.findLastIndex(({ joint }) => joint === ";" || joint === "&"))
  const final = parts.slice(start)
  const straight = final.every(({ joint }, i) => i === 0 || joint === "&&")
  const spoken = exit !== undefined && straight && reachable[start] === true && !block[start]
  const main = final.filter((part) => !isSetup(part))
  // Of several in a row, one that failed can only be told when all of them are checks.
  const blamed = spoken && !fine && main.every((part) => checkName(part) !== undefined) && final.every((part) => !isSetup(part) || harmless(part))

  return parts.flatMap((part, i): Check[] => {
    const name = checkName(part)
    if (name === undefined || block[i] || !reachable[i]) return []
    if (spoken && i >= start) {
      if (fine) return [{ name, result: "ok" }]
      if (neverRan(exit)) return []
      if (blamed) {
        if (part !== main[0]) return []
        return wasStopped(exit) ? [{ name, result: "ran" }] : [{ name: main.map(checkName).join(" && "), result: "failed" }]
      }
    }
    // From the last `;` before it to where it is, or to the end of its line.
    const from = parts.findLastIndex(({ joint }, at) => at <= i && (joint === ";" || joint === "&" || at === 0))
    const before = parts.slice(from, i + 1)
    if (before.some(({ joint }, at) => at > 0 && joint === "||")) return []
    // After `a &&` it ran when all went well in the end, or when `a` can't have failed.
    const sure = before.every(({ joint }, at) => at === 0 || joint === "|") || (fine && from === start && final.every(({ joint }) => joint !== "||")) || before.every((each, at) => at === before.length - 1 || before[at + 1]!.joint === "|" || harmless(each))
    return sure ? [{ name, result: "ran" }] : []
  })
}

/** They write nothing that looks like a total. */
const SILENT: ReadonlySet<string> = new Set(" cd pushd popd export unset set source . rm mkdir touch cp mv ln chmod sleep wait true false exit test [ ls pwd wc date which stat du kill pkill".split(" "))
const READERS: ReadonlySet<string> = new Set(["cat", "sed", "head", "tail", "grep", "rg", "awk"])
/** What a file with an old total may be called. */
const OLD_OUTPUT = /\.(?:log|txt|out)\b|\/tmp\/|\*|\$/
/** Whether what it writes goes to a file. */
const isToFile = ({ words }: Part) => words.some((word) => /^(?:1|&)?>/.test(word) && !/^1?>&2/.test(word))

/** Whether nothing it writes can be taken for a tool's total. Those start their line: no search or `git diff` gives one so. */
function hasNoTotal(part: Part): boolean {
  const said = bare(part.words)
  // What `uv run` runs is what counts.
  const words = said[0] === "uv" && said[1] === "run" ? said.slice(2) : said
  const first = last(words[0] ?? "")
  if (words.some((word) => NESTED.test(word))) return false
  if (SILENT.has(first) || isToFile(part)) return true
  const has = (word: RegExp) => words.some((each) => word.test(each))
  if (first === "echo" || first === "printf") return !has(/pass|fail|error/i)
  // With these it writes a file or a message as it is.
  if (first === "git") return !has(/^cat-file$|^--(?:format|pretty)|^[^-].*:/)
  if (first === "sed" && has(/^-i/)) return true
  if (/^(?:grep|rg)$/.test(first) && has(/^-[a-zA-Z]*[nrRclH]/)) return true
  if (READERS.has(first)) return !has(OLD_OUTPUT)
  // Asked for something else, as in `ruff format`.
  if (runnerOf(first) !== -1) return true
  // A few lines of its own, most often to change a file.
  return INTERPRETERS.has(first) && words.slice(1, 3).some((word) => /^-[ce]?$/.test(word)) && !has(/subprocess|exec|spawn|system/)
}

/** Tools whose totals are not read, and are like no other's. */
const NO_TOTAL = /\b(?:eslint|biome|oxlint|stylelint|shellcheck|pyright|flake8|pylint|rubocop)$/
/** After a `|` they let the end through whole. */
const ENDS: ReadonlySet<string> = new Set(["tail", "cat", "tee", "cut"])
/** These leave lines out. */
const FILTERS: ReadonlySet<string> = new Set(["head", "grep", "egrep", "rg", "sed", "awk", "tr", "sort", "uniq", "less"])

/** The checks whose total may be in what a command wrote, when it can be told from any other's. `cut`: lines may be missing. */
export function totalsIn(command: string): { name: string; cut: boolean }[] {
  const { parts, whole } = split(command)
  if (!whole || blocks(parts).includes(true)) return []
  const found: { name: string; cut: boolean }[] = []
  /** Whose the end of a pipe is. */
  let owner: { cut: boolean } | undefined
  for (const part of parts) {
    const name = checkName(part)
    const first = last(firstWord(part))
    if (part.joint === "|") {
      if (name !== undefined || (!ENDS.has(first) && !FILTERS.has(first))) return []
      if (owner && FILTERS.has(first)) owner.cut = true
    } else if (name !== undefined) {
      if (isToFile(part)) return []
      const check = { name, cut: false }
      found.push(check)
      owner = check
    } else if (hasNoTotal(part)) owner = undefined
    else return []
  }
  if (found.length < 2) return found
  // With several, only those with a total like no other's. A script may run any of them inside.
  const runners = found.map(({ name }) => runnerOf(name))
  if (found.some(({ name }, i) => runners[i] === -1 && !NO_TOTAL.test(name))) return []
  return found.filter((_, i) => runners[i] !== -1 && runners.indexOf(runners[i]!) === runners.lastIndexOf(runners[i]!))
}
