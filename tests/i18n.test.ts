import { expect, test } from "vitest"
import { messages } from "../src/i18n"
import { createT, languageFrom } from "../src/locale"

const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort()

test("Spanish has English's keys, with the same holes and no empty text", () => {
  expect(Object.keys(messages.es).sort()).toEqual(Object.keys(messages.en).sort())
  for (const [key, text] of Object.entries(messages.en)) {
    expect(holes(messages.es[key]!), key).toEqual(holes(text))
    expect(text.trim() && messages.es[key]!.trim(), key).not.toBe("")
  }
})

test("the terminal's language is the first one the system sets, English when it is another", () => {
  expect(languageFrom({ LANG: "es_ES.UTF-8" })).toBe("es")
  expect(languageFrom({ LC_ALL: "C", LANG: "es_ES" })).toBe("en")
  expect(languageFrom({ LC_ALL: "", LC_MESSAGES: "es_MX", LANG: "en_US" })).toBe("es")
  expect(languageFrom({ LANG: "fr_FR" })).toBe("en")
  expect(languageFrom({})).toBe("en")
})

test("texts take their plural form and their values, and an unknown key is shown as it is", () => {
  const t = createT("es")
  expect(t("waits", { count: 1 })).toBe("Te espera 1")
  expect(t("waits", { count: 3 })).toBe("Te esperan 3")
  expect(t("no.such.key")).toBe("no.such.key")
})
