import {randomBytes,createHash} from "node:crypto";
import {publicationDb,validRecordId,validManagementKey} from "./published-records";
import {isDeclaration,parseDeclaration} from "./declaration";
import type {EvidenceInput,EvidenceEntry} from "./living-record";
export async function appendEvidence(id:string,key:string,version:number,fingerprint:string,input:EvidenceInput){
 if(!validRecordId(id)||!validManagementKey(key))return null;
 return publicationDb().begin(async sql=>{
  const owners=await sql`select id from crux_publications where id=${id} and management_hash=${createHash("sha256").update(key).digest("hex")} and withdrawn_at is null for update`;
  if(!owners.length)return null;
  const rows=await sql`select payload,fingerprint from crux_publication_versions where publication_id=${id} and version=${version} and fingerprint=${fingerprint}`;
  if(!rows.length)return null;
  const record:unknown=JSON.parse(String(rows[0]!.payload));
  if(input.claim_id!=="declaration"&&(!isDeclaration(record)||!parseDeclaration(record).detail?.safeguards.some(s=>s.id===input.claim_id)))return null;
  const count=await sql`select count(*)::integer as count from crux_living_evidence where publication_id=${id} and publication_version=${version}`;
  if(Number(count[0]?.count)>=1000)throw new Error("Evidence limit reached for this version.");
  const entryId=randomBytes(16).toString("hex");
  await sql`insert into crux_living_evidence(id,publication_id,publication_version,target_fingerprint,claim_id,kind,finding,summary,source,observed_at,limitations) values (${entryId},${id},${version},${fingerprint},${input.claim_id},${input.kind},${input.finding},${input.summary},${input.source},${input.observed_at},${input.limitations})`;
  return {id:entryId};
 });
}
export async function evidenceFor(id:string,version:number):Promise<EvidenceEntry[]>{
 if(!validRecordId(id))return [];
 const rows=await publicationDb()`select e.* from crux_living_evidence e join crux_publications p on p.id=e.publication_id join crux_publication_versions v on v.publication_id=e.publication_id and v.version=e.publication_version and v.fingerprint=e.target_fingerprint where p.id=${id} and p.withdrawn_at is null and e.publication_version=${version} order by e.observed_at desc,e.created_at desc,e.id limit 1000`;
 return rows.map(r=>({...r,publication_version:Number(r.publication_version),observed_at:new Date(r.observed_at as string).toISOString(),created_at:new Date(r.created_at as string).toISOString(),submitted_by:"record_owner"})) as unknown as EvidenceEntry[];
}
