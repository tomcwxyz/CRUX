import { createElement, Fragment, type ReactNode } from "react";
import { isElement, isSlot, type RNode } from "../lib/record-view/tree";

const ATTRS: Record<string, string> = { class: "className", for: "htmlFor", tabindex: "tabIndex" };

/** Render a record-view tree as React, filling named slots with app controls. */
export function renderRecordNode(node: RNode, slots: Record<string, ReactNode> = {}, key?: number | string): ReactNode {
  if (node === null || node === undefined || node === false) return null;
  if (typeof node === "string" || typeof node === "number") return node;
  if (Array.isArray(node)) return node.map((child, index) => renderRecordNode(child, slots, index));
  if (isSlot(node)) return slots[node.slot] !== undefined ? createElement(Fragment, { key }, slots[node.slot]) : null;
  if (!isElement(node)) return null;
  const props: Record<string, unknown> = { key };
  for (const [name, value] of Object.entries(node.attrs)) {
    if (value === undefined || value === null || value === false) continue;
    props[ATTRS[name] ?? name] = value === true ? true : value;
  }
  const children = node.children.map((child, index) => renderRecordNode(child, slots, index));
  return createElement(node.tag, props, ...children);
}

/** <RecordView tree={recordView(model, ...)} slots={{ after: <Actions/> }} /> */
export function RecordView({ tree, slots }: { tree: RNode; slots?: Record<string, ReactNode> }) {
  return <>{renderRecordNode(tree, slots ?? {})}</>;
}
