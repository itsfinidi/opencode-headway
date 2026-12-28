import { expect, test } from "vitest"
import { messages } from "../src/i18n"
import { createT, languageFrom } from "../src/locale"

const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort()

const others = Object.entries(messages).filter(([lang]) => lang !== "en")

test.each(others)("%s has English's keys, with the same holes and no empty or untranslated text", (_lang, texts) => {
  expect(Object.keys(texts).sort()).toEqual(Object.keys(messages.en).sort())
  for (const [key, text] of Object.entries(messages.en)) {
    expect(holes(texts[key]!), key).toEqual(holes(text))
    expect(texts[key]!.trim(), key).not.toBe("")
    // "3/6" and a name are the same everywhere.
    if (/\p{L}{3}/u.test(text.replace(/\{\{\w+\}\}/g, "")) && key !== "title") expect(texts[key], key).not.toBe(text)
  }
})

test("the interface is in nine languages, each with the plugin's name on its command", () => {
  expect(Object.keys(messages).sort()).toEqual(["br", "de", "en", "es", "fr", "it", "ja", "ko", "zh"])
  for (const texts of Object.values(messages)) expect(texts["command.toggle"]).toMatch(/^Headway ?[:：]/)
})

test("the terminal's language is the first one the system sets, English when it is another", () => {
  expect(languageFrom({ LANG: "es_ES.UTF-8" })).toBe("es")
  expect(languageFrom({ LC_ALL: "C", LANG: "es_ES" })).toBe("en")
  expect(languageFrom({ LC_ALL: "", LC_MESSAGES: "es_MX", LANG: "en_US" })).toBe("es")
  expect(languageFrom({ LANG: "fr_FR" })).toBe("fr")
  expect(languageFrom({ LANG: "pt_PT.UTF-8" })).toBe("br")
  expect(languageFrom({ LANG: "zh_TW" })).toBe("zh")
  for (const LANG of ["br_FR", "nl_NL", "C.UTF-8", "constructor"]) expect(languageFrom({ LANG }), LANG).toBe("en")
  expect(languageFrom({})).toBe("en")
})

test("texts take their plural form and their values, and an unknown key is shown as it is", () => {
  const t = createT("es")
  expect(t("waits", { count: 1 })).toBe("Te espera 1")
  expect(t("waits", { count: 3 })).toBe("Te esperan 3")
  expect(t("no.such.key")).toBe("no.such.key")
})
