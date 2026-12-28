// The terminal gives plugins neither its language nor its texts: both come from here. Desktop has its own.
import { messages, type Lang } from "./i18n"
import type { T } from "./phrases"

/**
 * The language of the first of `LC_ALL`, `LC_MESSAGES` and `LANG` that is set: any Portuguese is
 * `br` and any Chinese `zh`; English for one Headway lacks.
 */
export function languageFrom(env: Readonly<Record<string, string | undefined>>): Lang {
  const value = [env.LC_ALL, env.LC_MESSAGES, env.LANG].find((each) => each !== undefined && each.trim() !== "") ?? ""
  const language = value.trim().toLowerCase().split(/[_.@-]/)[0]!
  if (language === "pt") return "br"
  // `br` is OpenCode's code for Brazilian Portuguese, but in a system's locale it is Breton.
  return language !== "br" && Object.hasOwn(messages, language) ? (language as Lang) : "en"
}

/** The texts of `lang`, filled in the way Desktop's `I18n.T` does. */
export function createT(lang: Lang): T {
  const texts = messages[lang]
  return (key, args = {}) => {
    const plural = typeof args.count === "number" ? texts[`${key}.${args.count === 1 ? "one" : "other"}`] : undefined
    return (plural ?? texts[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(args[name] ?? ""))
  }
}
