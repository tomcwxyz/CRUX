import {randomBytes,createHash} from "node:crypto";
import {publicationDb,validRecordId,validManagementKey} from "./published-records";
import {isDeclaration,parseDeclaration} from "./declaration";
import type {CheckConfig,CheckReport,Commitment} from "./commitments";
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
const iso=(v:unknown)=>new Date(v as string).toISOString();
export async function createCommitment(id:string,key:string,version:number,fingerprint:string,config:CheckConfig){
 if(!validRecordId(id)||!validManagementKey(key))return null;
 return publicationDb().begin(async sql=>{
 const owner=await sql`select id from crux_publications where id=${id} and management_hash=${hash(key)} and withdrawn_at is null for update`;if(!owner.length)return null;
 const rows=await sql`select payload from crux_publication_versions where publication_id=${id} and version=${version} and fingerprint=${fingerprint}`;if(!rows.length)return null;
 const d:unknown=JSON.parse(String(rows[0]!.payload));if(!isDeclaration(d)||!parseDeclaration(d).detail?.safeguards.some(s=>s.id===config.claim_id))return null;
 const count=await sql`select count(*)::int as count from crux_commitments where publication_id=${id} and publication_version=${version}`;if(Number(count[0]?.count)>=30)throw new Error("Commitment limit reached.");
 const checkId=randomBytes(16).toString("hex"),token=randomBytes(32).toString("hex");
 await sql`insert into crux_commitments(id,publication_id,publication_version,target_fingerprint,claim_id,type,label,interval_hours,token_hash) values (${checkId},${id},${version},${fingerprint},${config.claim_id},${config.type},${config.label},${config.interval_hours},${hash(token)})`;
 return {id:checkId,token};
 });
}
export async function disableCommitment(id:string,key:string,checkId:string){
 if(!validRecordId(id)||!validManagementKey(key)||!validRecordId(checkId))return false;
 const rows=await publicationDb()`update crux_commitments c set disabled_at=coalesce(c.disabled_at,now()) from crux_publications p where c.id=${checkId} and c.publication_id=p.id and p.id=${id} and p.management_hash=${hash(key)} and p.withdrawn_at is null returning c.id`;return rows.length===1;
}
export async function ingestReport(id:string,token:string,report:CheckReport){
 if(!validRecordId(id)||!validManagementKey(token))return "missing";
 return publicationDb().begin(async sql=>{
 // Lock parent before commitment, consistently with owner writes and withdrawal.
 const parents=await sql`select p.id from crux_publications p join crux_commitments c on c.publication_id=p.id where c.id=${id} and c.token_hash=${hash(token)} and p.withdrawn_at is null for update of p`;if(!parents.length)return "missing";
 const checks=await sql`select c.id,c.created_at from crux_commitments c where c.id=${id} and c.token_hash=${hash(token)} and c.disabled_at is null for update`;if(!checks.length)return "missing";
 if(Date.parse(report.window_end)<Date.parse(iso(checks[0]!.created_at)))return "invalid_window";
 const previous=await sql`select window_start,window_end,total,matched,unknown from crux_commitment_reports where commitment_id=${id} and report_id=${report.report_id}`;
 if(previous.length){const a=previous[0]!;return iso(a.window_start)===report.window_start&&iso(a.window_end)===report.window_end&&Number(a.total)===report.total&&Number(a.matched)===report.matched&&Number(a.unknown)===report.unknown?"duplicate":"conflict";}
 const count=await sql`select count(*)::integer as count from crux_commitment_reports where commitment_id=${id}`;if(Number(count[0]?.count)>=10000)return "limit";
 // Overlapping windows are rejected to avoid double-counting and ambiguous coverage.
 const overlap=await sql`select 1 from crux_commitment_reports where commitment_id=${id} and window_start<${report.window_end}::timestamptz and window_end>${report.window_start}::timestamptz limit 1`;if(overlap.length)return "overlap";
 await sql`insert into crux_commitment_reports(commitment_id,report_id,window_start,window_end,total,matched,unknown) values (${id},${report.report_id},${report.window_start},${report.window_end},${report.total},${report.matched},${report.unknown})`;return "created";
 });
}
export async function commitmentsFor(id:string,version:number):Promise<Commitment[]>{
 if(!validRecordId(id))return [];
 const rows=await publicationDb()`select c.id,c.publication_id,c.publication_version,c.target_fingerprint,c.claim_id,c.type,c.label,c.interval_hours,c.created_at,c.disabled_at,r.report_id,r.window_start,r.window_end,r.total,r.matched,r.unknown,r.received_at,(select count(*)::int from crux_commitment_reports e where e.commitment_id=c.id and e.total>e.matched+e.unknown) as exception_count from crux_commitments c join crux_publications p on p.id=c.publication_id join crux_publication_versions v on v.publication_id=c.publication_id and v.version=c.publication_version and v.fingerprint=c.target_fingerprint left join lateral (select * from crux_commitment_reports where commitment_id=c.id order by window_end desc limit 1) r on true where p.id=${id} and p.withdrawn_at is null and c.publication_version=${version} order by c.created_at,c.id`;
 return rows.map(r=>({id:String(r.id),publication_id:String(r.publication_id),publication_version:Number(r.publication_version),target_fingerprint:String(r.target_fingerprint),claim_id:String(r.claim_id),type:r.type as Commitment["type"],label:String(r.label),interval_hours:Number(r.interval_hours),created_at:iso(r.created_at),disabled_at:r.disabled_at?iso(r.disabled_at):null,last_received_at:r.received_at?iso(r.received_at):null,exception_count:Number(r.exception_count),latest:r.report_id?{report_id:String(r.report_id),window_start:iso(r.window_start),window_end:iso(r.window_end),total:Number(r.total),matched:Number(r.matched),unknown:Number(r.unknown)}:null}));
}
export async function reportHistory(id:string,version:number,checkId:string,offset:number){
 const rows=await publicationDb()`select r.report_id,r.window_start,r.window_end,r.total,r.matched,r.unknown,r.received_at from crux_commitment_reports r join crux_commitments c on c.id=r.commitment_id join crux_publications p on p.id=c.publication_id where p.id=${id} and p.withdrawn_at is null and c.publication_version=${version} and c.id=${checkId} order by r.window_end desc,r.report_id limit 101 offset ${offset}`;
 return {items:rows.slice(0,100).map(r=>({...r,window_start:iso(r.window_start),window_end:iso(r.window_end),received_at:iso(r.received_at)})),next_offset:rows.length>100?offset+100:null};
}
