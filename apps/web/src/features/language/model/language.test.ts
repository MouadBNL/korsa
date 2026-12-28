import { describe, expect, it } from "vite-plus/test";
import { chooseLanguage } from "./language.ts";

describe("chooseLanguage", () => {
  it.each<[string, readonly string[], string]>([
    ["French", ["fr"], "fr"],
    ["French as spoken in Morocco", ["fr-MA", "en-US"], "fr"],
    ["English before French", ["en-GB", "fr-FR"], "en"],
    ["Arabic, then French", ["ar-MA", "fr-FR", "en"], "fr"],
    ["neither English nor French", ["de-DE", "es"], "en"],
    ["a language whose code only starts like French", ["frr"], "en"],
    ["nothing", [], "en"],
  ])("follows a browser set to %s", (_case, browser, language) => {
    expect(chooseLanguage(null, browser)).toBe(language);
  });

  it("keeps a remembered choice over the browser's language", () => {
    expect(chooseLanguage("en", ["fr-FR"])).toBe("en");
    expect(chooseLanguage("fr", ["en-US"])).toBe("fr");
  });

  it("ignores a stored value it does not know", () => {
    expect(chooseLanguage("klingon", ["fr-FR"])).toBe("fr");
  });
});
