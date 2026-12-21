import { afterAll, describe, expect, test, vi } from "vitest";
import { addMessages, getLocale, locales, missingKeys, registerLocale, setLocale, t } from "@/i18n";
import { pt as messagesPt } from "@/i18n/pt";
import { en as messagesEn } from "@/i18n/en";

/**
 * The keys are captured when the module loads, so the tests that add messages,
 * for fallback or plugins, cannot skew the comparison between dictionaries.
 */
const missingInPortuguese = missingKeys("pt");

afterAll(() => {
  setLocale("pt");
});

describe("dictionary coverage", () => {
  test("no English key is missing from Portuguese", () => {
    expect(missingInPortuguese).toEqual([]);
  });

  test("no Portuguese key exists beyond the English ones", () => {
    const extra = Object.keys(messagesPt).filter((k) => !(k in messagesEn));
    expect(extra).toEqual([]);
  });

  test("no message is empty", () => {
    const vuote = [...Object.entries(messagesPt), ...Object.entries(messagesEn)]
      .filter(([, value]) => String(value).trim() === "")
      .map(([key]) => key);
    expect(vuote).toEqual([]);
  });

  test("parameter placeholders match across the two languages", () => {
    const placeholders = (s: string): string[] => (s.match(/\{\w+\}/g) ?? []).sort();
    const diverse: string[] = [];
    for (const [key, valuePt] of Object.entries(messagesPt)) {
      const valueEn = (messagesEn as Record<string, string>)[key];
      if (valueEn === undefined) continue;
      const a = placeholders(valuePt);
      const b = placeholders(valueEn);
      if (a.join(",") !== b.join(",")) diverse.push(key);
    }
    expect(diverse).toEqual([]);
  });

  test("missingKeys answers for every declared locale", () => {
    for (const locale of locales()) {
      expect(Array.isArray(missingKeys(locale))).toBe(true);
    }
    expect(missingKeys("en")).toEqual([]);
  });
});

describe("translation", () => {
  test("interpolates the parameters", () => {
    expect(t("validate.nodeLabel", { name: "C13" })).toBe("Nó C13");
    expect(t("validate.duplicateCavity", { owner: "C13", cavity: 4 })).toBe("C13: a via 4 está duplicada");
  });

  test("leaves the placeholder untouched when the parameter was not passed", () => {
    expect(t("validate.nodeLabel")).toBe("Nó {name}");
    expect(t("validate.nodeLabel", { altro: "x" })).toBe("Nó {name}");
  });

  test("returns the key itself when the message does not exist", () => {
    // in development a missing key is reported; the noise is not wanted here
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(t("chiave.che.non.esiste")).toBe("chiave.che.non.esiste");
    warn.mockRestore();
  });

  test("switches locale and switches back", () => {
    expect(getLocale()).toBe("pt");
    expect(t("topbar.new")).toBe("Novo");

    setLocale("en");
    expect(getLocale()).toBe("en");
    expect(t("topbar.new")).toBe("New");

    setLocale("pt");
    expect(t("topbar.new")).toBe("Novo");
  });

  test("an unknown locale is ignored", () => {
    // a code no plugin would register: "de" is a real language and another test
    // adds it, which would make this one depend on the order they run in
    setLocale("zz");
    expect(getLocale()).toBe("pt");
  });
});

describe("falling back to English", () => {
  test("a key missing from the active locale falls back to English", () => {
    addMessages("en", { "test.onlyEnglish": "Only in English {n}" });
    setLocale("pt");

    expect(t("test.onlyEnglish", { n: 3 })).toBe("Only in English 3");
    // while the translated keys stay in Portuguese
    expect(t("topbar.save")).toBe("Salvar");

    setLocale("en");
    expect(t("test.onlyEnglish", { n: 3 })).toBe("Only in English 3");
    setLocale("pt");
  });

  test("addMessages overwrites an existing message in the given locale", () => {
    addMessages("en", { "test.pluginKey": "From plugin" });
    addMessages("pt", { "test.pluginKey": "Do plugin" });

    expect(t("test.pluginKey")).toBe("Do plugin");
    setLocale("en");
    expect(t("test.pluginKey")).toBe("From plugin");
    setLocale("pt");
  });
});

describe("languages added at runtime", () => {
  test("a registered locale joins the list and can be selected", () => {
    expect(locales()).not.toContain("de");

    registerLocale("de", "Deutsch", { "topbar.save": "Speichern" });

    expect(locales()).toContain("de");
    setLocale("de");
    expect(getLocale()).toBe("de");
    expect(t("topbar.save")).toBe("Speichern");
    setLocale("pt");
  });

  test("what the new locale does not translate falls back to English", () => {
    registerLocale("nb", "Norsk", { "topbar.save": "Lagre" });
    setLocale("nb");

    expect(t("topbar.save")).toBe("Lagre");
    // untranslated: the information has to survive, in some language
    expect(t("topbar.open")).toBe(messagesEn["topbar.open"]);
    setLocale("pt");
  });

  test("registering the same locale again adds to it instead of replacing it", () => {
    registerLocale("sv", "Svenska", { "topbar.save": "Spara" });
    registerLocale("sv", "Svenska", { "topbar.open": "Öppna…" });
    setLocale("sv");

    expect(t("topbar.save")).toBe("Spara");
    expect(t("topbar.open")).toBe("Öppna…");
    setLocale("pt");
  });

  test("missingKeys reports what a partial language still owes", () => {
    registerLocale("da", "Dansk", { "topbar.save": "Gem" });
    const missing = missingKeys("da");

    expect(missing).not.toContain("topbar.save");
    expect(missing.length).toBeGreaterThan(300);
  });
});
