import { describe, expect, it } from "vite-plus/test";
import { MESSAGES } from "./messages.ts";

/** The names of the arguments a text uses. A plural's branches (`one {# note}`) are not arguments. */
function argumentsOf(text: string): string[] {
  const withoutBranches = text.replaceAll(/\b(zero|one|two|few|many|other)\s*\{|=\d+\s*\{/g, "(");
  const names = [...withoutBranches.matchAll(/\{\s*(\w+)\s*[,}]/g)].map((match) => match[1] ?? "");
  return [...new Set(names)].toSorted();
}

/** Each text of `messages`, by its path: `system.serverTime`. */
function textsOf(messages: object, prefix = ""): [path: string, text: string][] {
  return Object.entries(messages).flatMap(([key, value]: [string, unknown]) =>
    typeof value === "object" && value !== null
      ? textsOf(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, String(value)]],
  );
}

const argumentsByPath = (messages: object) =>
  Object.fromEntries(textsOf(messages).map(([path, text]) => [path, argumentsOf(text)]));

describe("the French text", () => {
  it("uses the same arguments as the English", () => {
    const french = argumentsByPath(MESSAGES.fr);
    expect(french["system.serverTime"]).toEqual(["time"]);
    expect(french).toEqual(argumentsByPath(MESSAGES.en));
  });

  it("leaves nothing blank", () => {
    const blank = textsOf(MESSAGES.fr).filter(([, text]) => text.trim() === "");
    expect(blank).toEqual([]);
  });
});
