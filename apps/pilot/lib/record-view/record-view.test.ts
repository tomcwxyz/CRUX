import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { recordTokens } from "./styles";
import { h, slot, toHTML } from "./tree";

describe("shared record view", () => {
  it("keeps record colours in step with the app's design tokens", () => {
    const globals = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
    const token = (name: string) => globals.match(new RegExp("--" + name + ":\\s*(#[0-9a-f]{6})", "i"))?.[1]?.toLowerCase();
    const pairs: Array<[string, string]> = [
      ["paper", recordTokens.paper], ["paper-deep", recordTokens.paperDeep], ["surface", recordTokens.surface],
      ["ink", recordTokens.ink], ["muted", recordTokens.muted], ["says", recordTokens.says], ["shows", recordTokens.shows],
      ["happened", recordTokens.happened], ["unknown", recordTokens.unknown], ["ai", recordTokens.ai], ["ai-soft", recordTokens.aiSoft],
      ["ai-edge", recordTokens.aiEdge], ["ai-ink", recordTokens.aiInk], ["attention", recordTokens.attention],
    ];
    for (const [name, value] of pairs) expect([name, token(name)]).toEqual([name, value]);
  });

  it("escapes content, drops slots and refuses unsafe markup", () => {
    expect(toHTML(h("p", { class: 'a"b' }, "<script>", slot("x")))).toBe('<p class="a&quot;b">&lt;script&gt;</p>');
    expect(() => toHTML(h("p", { onclick: "x" }))).toThrow();
    expect(() => toHTML(h("img src=x", null))).toThrow();
  });
});
