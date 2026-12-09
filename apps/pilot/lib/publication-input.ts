import type { CruxDisclosureBundle } from "@crux/formats";
import { sha256 } from "./portable-record";
export const MAX_PUBLICATION_BYTES=512*1024;
export async function boundedJson(request:Request):Promise<unknown>{
 const reader=request.body?.getReader();if(!reader)throw new Error("Missing request body.");
 const decoder=new TextDecoder("utf-8",{fatal:true});let size=0,body="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_PUBLICATION_BYTES){await reader.cancel();throw new Error("Publication exceeds 512 KiB.");}body+=decoder.decode(value,{stream:true});}return JSON.parse(body+decoder.decode());}finally{reader.releaseLock();}
}
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const strings=(x:unknown)=>Array.isArray(x)&&x.every(v=>typeof v==="string");
const collections=["organisations","ai_uses","systems","system_versions","claims","evidence","claim_evidence_links","evaluation_definitions","evaluation_runs","evaluation_cases","observations","trace_views"] as const;
/** Pilot input boundary: reject working bundles, malformed renderer fields and nonpublic nested entries.
 * Full schema validation of projected disclosures remains a separate formats-package task.
 */
export function publicInput(value:unknown):CruxDisclosureBundle{
 if(!object(value)||value.format!=="crux-disclosure/0.1"||value.source_format!=="crux-bundle/0.1"||value.disclosure_level!=="public"||typeof value.generated_at!=="string"||!Number.isFinite(Date.parse(value.generated_at)))throw new Error("A public CRUX disclosure is required.");
 if(Object.keys(value).some(k=>!["format","source_format","disclosure_level","generated_at",...collections].includes(k)))throw new Error("Unexpected disclosure fields.");
 for(const key of collections)if(!Array.isArray(value[key])||!(value[key] as unknown[]).every(object))throw new Error("Invalid "+key);
 // Reject internal-only and unknown fields on projected entities, rather than accepting a disguised working record.
 const allowedFields:Record<string,string[]>={
 organisations:"id name website jurisdiction organisation_type description transparency_contact".split(" "),
 ai_uses:"id organisation_ref name status people_affected consequential system_refs public_summary".split(" "),
 systems:"id name description ai_use_refs influence agency status current_version_ref".split(" "),
 system_versions:"id system_ref version effective_from effective_to supersedes change_summary process components data_sources human_roles decisions actions risks safeguards published_at".split(" "),
 claims:"id type statement applies_to status review_after".split(" "),
 evidence:"id kind title summary source targets freshness result limitations external_refs".split(" "),
 claim_evidence_links:"claim_ref evidence_ref relationship".split(" ")
 };
 for(const [key,fields] of Object.entries(allowedFields))for(const entry of value[key] as Record<string,unknown>[])if(Object.keys(entry).some(k=>!fields.includes(k)))throw new Error("Unexpected fields in "+key);
 const r=value as unknown as CruxDisclosureBundle;
 if(!r.ai_uses.length||!r.organisations.length||r.evaluation_definitions.length||r.evaluation_runs.length)throw new Error("Invalid public collections.");
 for(const a of [...r.organisations,...r.ai_uses])if(typeof a.name!=="string")throw new Error("Missing name.");
 for(const a of r.ai_uses)if(a.public_summary!==undefined&&typeof a.public_summary!=="string")throw new Error("Invalid summary.");
 for(const c of r.claims)if(typeof c.statement!=="string")throw new Error("Invalid declaration.");
 for(const e of r.evidence)if(typeof e.summary!=="string"||typeof e.kind!=="string"||!strings(e.limitations))throw new Error("Invalid evidence.");
 for(const v of r.system_versions){
  for(const k of ["components","human_roles","decisions","data_sources","actions","risks","safeguards"] as const)if(!Array.isArray(v[k])||!v[k].every(object))throw new Error("Invalid system version.");
  for(const h of v.human_roles)if(!strings(h.responsibilities))throw new Error("Invalid human responsibilities.");
 }
 const check=(node:unknown,depth=0):void=>{if(depth>40)throw new Error("Disclosure nesting is too deep.");if(Array.isArray(node)){for(const item of node)check(item,depth+1);}else if(object(node)){if("disclosure" in node&&node.disclosure!=="public")throw new Error("Nonpublic content cannot be published.");for(const item of Object.values(node))check(item,depth+1);}};
 check(r);return r;
}
export async function checkReviewedFingerprint(record:CruxDisclosureBundle,fingerprint:unknown){
 if(typeof fingerprint!=="string"||fingerprint!==await sha256(JSON.stringify(record,null,2)))throw new Error("Reviewed fingerprint does not match submitted record.");
}
