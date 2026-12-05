export const responseKinds = ["question", "challenge", "correction", "evidence request"] as const;
export type ResponseKind = typeof responseKinds[number];
export type ResponseItem = { id: string; kind: ResponseKind; target_ref: string | null; text: string };
export type RecordResponse = {
  format: "crux-response/0.1";
  id: string;
  created_at: string;
  target: { format: "crux-disclosure/0.1"; sha256: string };
  author: string | null;
  items: ResponseItem[];
};
export function makeResponse(digest: string, author: string, items: ResponseItem[]): RecordResponse {
  if (!/^[a-f0-9]{64}$/.test(digest)) throw new Error("A valid record fingerprint is required.");
  if (!items.length || items.length > 100 || items.some(i => !i.text.trim() || i.text.length > 4000 || !responseKinds.includes(i.kind))) throw new Error("Add 1–100 valid response items.");
  return {format:"crux-response/0.1",id:crypto.randomUUID(),created_at:new Date().toISOString(),target:{format:"crux-disclosure/0.1",sha256:digest},author:author.trim() || null,items:items.map(i=>({...i,text:i.text.trim()}))};
}
export function responseText(r: RecordResponse): string {
  return ["CRUX Response", "Response ID: "+r.id, "Created: "+r.created_at, "Author (self-declared): "+(r.author ?? "Not supplied"), "Target SHA-256: "+r.target.sha256, "Unsigned response; this does not establish identity or truth.", ...r.items.map((i,n)=> (n+1)+". "+i.kind+" — "+(i.target_ref ?? "Whole record")+"\n"+i.text)].join("\n\n");
}
