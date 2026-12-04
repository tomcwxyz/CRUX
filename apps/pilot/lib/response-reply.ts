import { responseKinds, type RecordResponse, type ResponseItem } from "./record-response";
const object = (v: unknown): Record<string,unknown> => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("Invalid response object.");
  return v as Record<string,unknown>;
};
const string = (v: unknown, max: number): string => {
  if (typeof v !== "string" || !v.trim() || v.length > max) throw new Error("Invalid response field.");
  return v;
};
export function parseResponse(input: unknown, digest: string, targetRefs: string[]): RecordResponse {
  const r=object(input), target=object(r.target);
  if(r.format!=="crux-response/0.1" || target.format!=="crux-disclosure/0.1") throw new Error("Unsupported response format.");
  if(!/^[a-f0-9]{64}$/.test(digest) || target.sha256!==digest) throw new Error("This response belongs to a different disclosure. Open the exact original record.");
  if(!Array.isArray(r.items)||!r.items.length||r.items.length>100) throw new Error("Invalid contribution count.");
  const ids=new Set<string>();
  const items=r.items.map((raw):ResponseItem=>{
    const i=object(raw), id=string(i.id,200);
    if(ids.has(id))throw new Error("Duplicate contribution ID."); ids.add(id);
    const kind=responseKinds.find(k=>k===i.kind);
    if(!kind)throw new Error("Unknown contribution kind.");
    const ref=i.target_ref===null?null:string(i.target_ref,2000);
    if(ref!==null&&!targetRefs.includes(ref))throw new Error("Contribution references an unknown target.");
    return {id,kind,target_ref:ref,text:string(i.text,4000)};
  });
  const created=string(r.created_at,100);
  if(!Number.isFinite(Date.parse(created)))throw new Error("Invalid response date.");
  return {format:"crux-response/0.1",id:string(r.id,200),created_at:created,target:{format:"crux-disclosure/0.1",sha256:digest},author:r.author===null?null:string(r.author,200),items};
}
export const replyStates=["answered","accepted","disputed","investigating","unable to disclose"] as const;
export type ReplyState=typeof replyStates[number];
export type ReplyItem={contribution_id:string; status:ReplyState; explanation:string};
export function makeReply(response: RecordResponse, responseDigest:string, author:string, items:ReplyItem[], revisedDigest:string) {
  if(!/^[a-f0-9]{64}$/.test(responseDigest))throw new Error("Invalid response fingerprint.");
  if(revisedDigest && !/^[a-f0-9]{64}$/.test(revisedDigest))throw new Error("Enter a valid revised disclosure fingerprint.");
  if(revisedDigest===response.target.sha256)throw new Error("A revised disclosure must differ from the original.");
  if(items.length!==response.items.length || new Set(items.map(i=>i.contribution_id)).size!==items.length || items.some(i=>!response.items.some(r=>r.id===i.contribution_id)||!replyStates.includes(i.status)||!i.explanation.trim()||i.explanation.length>4000))throw new Error("Provide a status and explanation for every contribution.");
  return {format:"crux-reply/0.1",id:crypto.randomUUID(),created_at:new Date().toISOString(),author:author.trim()||null,target:{disclosure_sha256:response.target.sha256,response_id:response.id,response_sha256:responseDigest},revised_disclosure_sha256:revisedDigest||null,items:items.map(i=>({...i,explanation:i.explanation.trim()}))};
}
