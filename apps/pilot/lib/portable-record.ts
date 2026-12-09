import type { CruxDisclosureBundle } from "@crux/formats";
import { recordDocument } from "./portable-presentation";

export const sha256 = async (text: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))), b=>b.toString(16).padStart(2,"0")).join("");

/** The downloadable and hosted record: the same view as the app, offline and self-contained. */
export async function portableRecord(record: CruxDisclosureBundle) {
  const json = JSON.stringify(record, null, 2);
  const hash = await sha256(json);
  const title = record.ai_uses.map(u=>u.name).join(" / ") || "AI use record";
  return { html: recordDocument(record, hash, json, title), json, hash };
}
