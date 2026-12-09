/**
 * A tiny, framework-free description of markup.
 *
 * The record presentation is written once as a tree of these nodes and then
 * rendered two ways: to React inside the app (see components/record-view.tsx)
 * and to an escaped HTML string for exports, hosted pages and embeds. That is
 * what keeps every view of a record identical.
 */
export type RAttrs = Record<string, string | number | boolean | undefined | null>;
export type RElement = { tag: string; attrs: RAttrs; children: RNode[] };
/** A named hole the app can fill with interactive controls. Ignored in HTML output. */
export type RSlot = { slot: string };
export type RNode = string | number | null | undefined | false | RElement | RSlot | RNode[];

export function h(tag: string, attrs: RAttrs | null = null, ...children: RNode[]): RElement {
  return { tag, attrs: attrs ?? {}, children };
}
export const slot = (name: string): RSlot => ({ slot: name });

export const isElement = (node: RNode): node is RElement => typeof node === "object" && node !== null && !Array.isArray(node) && "tag" in node;
export const isSlot = (node: RNode): node is RSlot => typeof node === "object" && node !== null && !Array.isArray(node) && "slot" in node;

export const escapeHTML = (value: unknown) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

const VOID = new Set(["br", "hr", "img", "input", "meta", "link"]);
const SAFE_TAG = /^[a-z][a-z0-9-]*$/;
const SAFE_ATTR = /^[a-z][a-z0-9-:]*$/;

/** Render to HTML. All text and attribute values are escaped; slots render nothing. */
export function toHTML(node: RNode): string {
  if (node === null || node === undefined || node === false) return "";
  if (typeof node === "string" || typeof node === "number") return escapeHTML(node);
  if (Array.isArray(node)) return node.map(toHTML).join("");
  if (isSlot(node)) return "";
  if (!SAFE_TAG.test(node.tag)) throw new Error("Unsafe tag in record view: " + node.tag);
  let attrs = "";
  for (const [name, value] of Object.entries(node.attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (!SAFE_ATTR.test(name) || name.startsWith("on")) throw new Error("Unsafe attribute in record view: " + name);
    attrs += value === true ? " " + name : " " + name + '="' + escapeHTML(value) + '"';
  }
  if (VOID.has(node.tag)) return "<" + node.tag + attrs + ">";
  return "<" + node.tag + attrs + ">" + node.children.map(toHTML).join("") + "</" + node.tag + ">";
}
