import { describe, expect, it } from "vite-plus/test";
import { colorScheme, parseThemePreference, themeAttribute } from "./theme.ts";

describe("parseThemePreference", () => {
  it("reads a known value", () => {
    expect(parseThemePreference("dark")).toBe("dark");
  });

  it.each([null, "", "solarized"])("falls back to system for %j", (stored) => {
    expect(parseThemePreference(stored)).toBe("system");
  });
});

describe("themeAttribute", () => {
  it("pins light and dark, and removes the attribute for system", () => {
    expect(themeAttribute("light")).toBe("light");
    expect(themeAttribute("dark")).toBe("dark");
    expect(themeAttribute("system")).toBeNull();
  });
});

describe("colorScheme", () => {
  it("follows the OS for system, and the choice otherwise", () => {
    expect(colorScheme("system", true)).toBe("dark");
    expect(colorScheme("system", false)).toBe("light");
    expect(colorScheme("light", true)).toBe("light");
    expect(colorScheme("dark", false)).toBe("dark");
  });
});
