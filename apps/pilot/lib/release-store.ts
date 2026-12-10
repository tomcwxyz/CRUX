import {randomBytes,createHash} from "node:crypto";
import {publicationDb,validRecordId,validManagementKey} from "./published-records";
import {isDeclaration,parseDeclaration} from "./declaration";
import type {ApplicationRelease,ReleaseReport,ReleaseFeed,ReleaseReview} from "./release-connection";
const hash=(s:string)=>createHash("sha256").update(s).digest("hex"),uid=()=>randomBytes(16).toString("hex"),iso=(v:unknown)=>new Date(v as string).toISOString();
export async function connectRelease(id:string,key:string,label:string){
 if(!validRecordId(id)||!validManagementKey(key))return null;
 return publicationDb().begin(async sql=>{
 const p=await sql`select id from crux_publications where id=${id} and management_hash=${hash(key)} and withdrawn_at is null for update`;if(!p.length)return null;
 const rows=await sql`select payload from crux_publication_versions where publication_id=${id} order by version desc limit 1`;if(!rows.length)return null;const record=JSON.parse(String(rows[0]!.payload));if(!isDeclaration(record)||parseDeclaration(record).subject.kind!=="software")return null;
 const count=await sql`select count(*)::int as count from crux_release_connections where publication_id=${id}`;if(Number(count[0]?.count)>=10)throw new Error("Connection limit reached.");
 const connectionId=uid(),token=randomBytes(32).toString("hex");await sql`insert into crux_release_connections(id,publication_id,label,token_hash) values (${connectionId},${id},${label},${hash(token)})`;return {id:connectionId,token};
 });
}
export async function disableRelease(id:string,key:string,connection:string){
 if(!validRecordId(id)||!validManagementKey(key)||!validRecordId(connection))return false;
 const rows=await publicationDb()`update crux_release_connections c set disabled_at=coalesce(c.disabled_at,now()) from crux_publications p where c.id=${connection} and p.id=${id} and c.publication_id=p.id and p.management_hash=${hash(key)} and p.withdrawn_at is null returning c.id`;return rows.length===1;
}
export async function ingestRelease(connection:string,token:string,report:ReleaseReport){
 if(!validRecordId(connection)||!validManagementKey(token))return "missing";
 return publicationDb().begin(async sql=>{
 const parents=await sql`select p.id from crux_publications p join crux_release_connections c on c.publication_id=p.id where c.id=${connection} and c.token_hash=${hash(token)} and p.withdrawn_at is null for update of p`;if(!parents.length)return "missing";
 const c=await sql`select id from crux_release_connections where id=${connection} and token_hash=${hash(token)} and disabled_at is null for update`;if(!c.length)return "missing";
 const previous=await sql`select commit_sha,deployed_at from crux_application_releases where connection_id=${connection} and release_ref=${report.release_ref}`;
 if(previous.length)return previous[0]!.commit_sha===report.commit_sha&&iso(previous[0]!.deployed_at)===report.deployed_at?"duplicate":"conflict";
 const count=await sql`select count(*)::int as count from crux_application_releases where connection_id=${connection}`;if(Number(count[0]?.count)>=10000)return "limit";
 await sql`insert into crux_application_releases(id,connection_id,release_ref,commit_sha,deployed_at) values (${uid()},${connection},${report.release_ref},${report.commit_sha},${report.deployed_at})`;return "created";
 });
}
export async function reviewRelease(id:string,key:string,release:string,version:number,fingerprint:string,note:string){
 if(!validRecordId(id)||!validManagementKey(key)||!validRecordId(release))return false;
 return publicationDb().begin(async sql=>{
 const owners=await sql`select id from crux_publications where id=${id} and management_hash=${hash(key)} and withdrawn_at is null for update`;if(!owners.length)return false;
 const latest=await sql`select version,fingerprint from crux_publication_versions where publication_id=${id} order by version desc limit 1`;if(Number(latest[0]?.version)!==version||latest[0]?.fingerprint!==fingerprint)return false;
 const rows=await sql`select r.id from crux_application_releases r join crux_release_connections c on c.id=r.connection_id where r.id=${release} and c.publication_id=${id}`;if(!rows.length)return false;
 const existing=await sql`select note from crux_release_reviews where release_id=${release} and publication_version=${version}`;if(existing.length)return existing[0]!.note===note;
 await sql`insert into crux_release_reviews(release_id,publication_id,publication_version,target_fingerprint,note) values (${release},${id},${version},${fingerprint},${note})`;return true;
 });
}
export async function releaseFeed(id:string,offset=0):Promise<ReleaseFeed|null>{
 if(!validRecordId(id))return null;
 const db=publicationDb();const records=await db`select v.version,v.fingerprint,v.payload from crux_publication_versions v join crux_publications p on p.id=v.publication_id where p.id=${id} and p.withdrawn_at is null order by v.version desc limit 1`;const row=records[0];if(!row)return null;
 const payload:unknown=JSON.parse(String(row.payload));if(!isDeclaration(payload)||parseDeclaration(payload).subject.kind!=="software")return null;
 const version=Number(row.version);
 const connections=await db`select c.id,c.label,c.created_at,c.disabled_at,(select count(*)::int from crux_application_releases r where r.connection_id=c.id and not exists(select 1 from crux_release_reviews v where v.release_id=r.id)) as pending_count,(select r.id from crux_application_releases r where r.connection_id=c.id order by r.deployed_at desc,r.received_at desc,r.id limit 1) as latest_id from crux_release_connections c where c.publication_id=${id} order by c.created_at,c.id`;
 const recent=await db`select r.* from crux_application_releases r join crux_release_connections c on c.id=r.connection_id where c.publication_id=${id} order by r.deployed_at desc,r.received_at desc,r.id limit 101 offset ${offset}`;
 const ids=[...new Set([...recent.slice(0,100).map(x=>String(x.id)),...connections.map(x=>x.latest_id?String(x.latest_id):"").filter(Boolean)])];
 const all=ids.length?await db`select r.* from crux_application_releases r join crux_release_connections c on c.id=r.connection_id where c.publication_id=${id} and r.id in ${db(ids)}`:[];
 const reviews=ids.length?await db`select release_id,publication_version,target_fingerprint,note,reviewed_at from crux_release_reviews where publication_id=${id} and release_id in ${db(ids)} order by publication_version desc`:[];
 const mapped=new Map<string,ApplicationRelease>(all.map(r=>[String(r.id),{id:String(r.id),connection_id:String(r.connection_id),release_ref:String(r.release_ref),commit_sha:String(r.commit_sha),deployed_at:iso(r.deployed_at),received_at:iso(r.received_at),reviews:reviews.filter(v=>v.release_id===r.id).map(v=>({publication_version:Number(v.publication_version),target_fingerprint:String(v.target_fingerprint),note:String(v.note),reviewed_at:iso(v.reviewed_at)}) as ReleaseReview)}]));
 return {publication_id:id,current_version:version,current_fingerprint:String(row.fingerprint),connections:connections.map(c=>({id:String(c.id),label:String(c.label),created_at:iso(c.created_at),disabled_at:c.disabled_at?iso(c.disabled_at):null,pending_count:Number(c.pending_count),latest:mapped.get(String(c.latest_id))??null})),items:recent.slice(0,100).flatMap(r=>{const x=mapped.get(String(r.id));return x?[x]:[];}),next_offset:recent.length>100?offset+100:null};
}
