import postgres from "postgres";
import { randomBytes, createHash } from "node:crypto";
import { portableRecord } from "./portable-record";
import { portableEmbed } from "./portable-embed";
import {isDeclaration,declarationDocument,declarationFragment,type Declaration} from "./declaration";
import {sha256} from "./portable-record";
import type { CruxDisclosureBundle } from "@crux/formats";

let connection: ReturnType<typeof postgres> | undefined;
const publicationUrl = () => process.env.CRUX_PUBLICATION_DATABASE_URL || process.env.DATABASE_URL;
export const publicationConfigured = () => Boolean(publicationUrl());
export const publicationDb = () => {
 const url=publicationUrl();
 if (!url) throw new Error("Hosted publishing is not configured.");
 return connection ??= postgres(url,{max:2,prepare:false});
};
const digest=(s:string)=>createHash("sha256").update(s).digest("hex");
export const validRecordId=(s:string)=>/^[a-f0-9]{32}$/.test(s);
export const validManagementKey=(s:string)=>/^[a-f0-9]{64}$/.test(s);
type PublicRecord=CruxDisclosureBundle|Declaration;
async function renderPublication(record:PublicRecord){
 if(record.disclosure_level!=="public")throw new Error("Only reviewed public records may be published.");
 if(isDeclaration(record)){const json=JSON.stringify(record,null,2),hash=await sha256(json);return {full:{json,hash,html:declarationDocument(record,hash)},embed:{fragment:declarationFragment(record)}};}
 return {full:await portableRecord(record),embed:await portableEmbed(record)};
}
export async function createPublication(record:PublicRecord) {
 const {full,embed}=await renderPublication(record);
 const id=randomBytes(16).toString("hex"),key=randomBytes(32).toString("hex");
 await publicationDb().begin(async sql=>{
  await sql`insert into crux_publications (id, management_hash) values (${id},${digest(key)})`;
  await sql`insert into crux_publication_versions (publication_id,version,payload,full_html,embed_html,fingerprint) values (${id},1,${full.json},${full.html},${embed.fragment},${full.hash})`;
 });
 return {id,key,version:1,fingerprint:full.hash};
}
export async function getPublication(id:string,version?:number){
 if(!validRecordId(id))return null;
 const rows=await publicationDb()`select v.version,v.payload,v.full_html,v.embed_html,v.fingerprint,v.created_at from crux_publication_versions v join crux_publications p on p.id=v.publication_id where p.id=${id} and p.withdrawn_at is null and (${version??null}::integer is null or v.version=${version??null}) order by v.version desc limit 1`;
 return rows[0]??null;
}
export async function withdrawPublication(id:string,key:string){
 if(!validRecordId(id)||!validManagementKey(key))return false;
 const rows=await publicationDb()`update crux_publications set withdrawn_at=now() where id=${id} and management_hash=${digest(key)} and withdrawn_at is null returning id`;
 return rows.length===1;
}

export async function appendPublication(id:string,key:string,record:PublicRecord){
 if(!validRecordId(id)||!validManagementKey(key)||record.disclosure_level!=="public")return null;
 const {full,embed}=await renderPublication(record);
 return publicationDb().begin(async sql=>{
  const owned=await sql`select id from crux_publications where id=${id} and management_hash=${digest(key)} and withdrawn_at is null for update`;
  if(!owned.length)return null;
  const latest=await sql`select version,payload from crux_publication_versions where publication_id=${id} order by version desc limit 1`;
  const previous=latest[0];if(!previous)return null;
  const prior:unknown=JSON.parse(String(previous.payload));
  if(isDeclaration(prior)!==isDeclaration(record))return null;
  if(isDeclaration(prior)&&isDeclaration(record)&&prior.subject.id!==record.subject.id)return null;
  const version=Number(previous.version)+1;
  await sql`insert into crux_publication_versions (publication_id,version,payload,full_html,embed_html,fingerprint) values (${id},${version},${full.json},${full.html},${embed.fragment},${full.hash})`;
  return {id,version,fingerprint:full.hash};
 });
}

/** Atomic counters shared by all serverless instances. No raw IP addresses are persisted. */
export async function reservePublicRequest(identity:string,action:"publish"|"report"|"dialogue",tokenHash:string){
 return publicationDb().begin(async sql=>{
  const day=new Date().toISOString().slice(0,10);
  const hour=new Date().toISOString().slice(0,13);
  const limits=[{key:action+":global:"+day,max:action==="publish"?100:200},{key:action+":ip:"+identity+":"+hour,max:action==="publish"?5:10}];
  // Reserve token once even during overlapping verification requests.
  const used=await sql`insert into crux_publication_challenges (digest) values (${tokenHash}) on conflict do nothing returning digest`;
  if(!used.length)return false;
  for(const {key,max} of limits){
   const rows=await sql`insert into crux_publication_limits (bucket,attempts) values (${key},1) on conflict (bucket) do update set attempts=crux_publication_limits.attempts+1 where crux_publication_limits.attempts < ${max} returning attempts`;
   if(!rows.length)return false;
  }
  await sql`delete from crux_publication_challenges where created_at < now() - interval '1 day'`;
  await sql`delete from crux_publication_limits where created_at < now() - interval '2 days'`;
  return true;
 });
}
export async function reportPublication(id:string,reason:string){
 if(!validRecordId(id))return false;
 const rows=await publicationDb()`insert into crux_publication_reports (publication_id,reason) select id,${reason} from crux_publications where id=${id} and withdrawn_at is null returning id`;
 return rows.length===1;
}

export async function publicationHistory(id:string){if(!validRecordId(id))return [];const rows=await publicationDb()`select v.version,v.fingerprint,v.created_at from crux_publication_versions v join crux_publications p on p.id=v.publication_id where p.id=${id} and p.withdrawn_at is null order by v.version desc`;return rows.map(v=>({version:Number(v.version),fingerprint:String(v.fingerprint),created_at:new Date(v.created_at as string).toISOString()}));}
