import {randomBytes,createHash} from "node:crypto";
import {publicationDb} from "./published-records";
import type {Contribution,Reply,parseContribution,parseReply} from "./dialogue";
const digest=(v:string)=>createHash("sha256").update(v).digest("hex");
const id=()=>randomBytes(16).toString("hex");
export async function submitContribution(input:ReturnType<typeof parseContribution>){
 const rows=await publicationDb()`insert into crux_dialogue(id,publication_id,publication_version,target_fingerprint,kind,contribution,author_label)
 select ${id()},p.id,v.version,v.fingerprint,${input.kind},${input.text},${input.author}
 from crux_publications p join crux_publication_versions v on v.publication_id=p.id
 where p.id=${input.id} and p.withdrawn_at is null and v.version=${input.version} and v.fingerprint=${input.fingerprint} returning id`;
 return rows[0]?.id as string|undefined;
}
export async function ownsPublication(publicationId:string,key:string){
 const rows=await publicationDb()`select id from crux_publications where id=${publicationId} and management_hash=${digest(key)} and withdrawn_at is null`;
 return rows.length===1;
}
export async function submitReply(input:ReturnType<typeof parseReply>){
 const rows=await publicationDb()`insert into crux_dialogue_replies(id,dialogue_id,response,disposition,revision)
 select ${id()},d.id,${input.text},${input.disposition},${input.revision}
 from crux_dialogue d join crux_publications p on p.id=d.publication_id
 where d.id=${input.contributionId} and p.id=${input.id} and p.management_hash=${digest(input.key)} and p.withdrawn_at is null and d.moderation='approved'
 and (${input.revision}::integer is null or exists(select 1 from crux_publication_versions v where v.publication_id=p.id and v.version=${input.revision} and v.version>d.publication_version))
 and not exists(select 1 from crux_dialogue_replies r where r.dialogue_id=d.id and r.moderation='pending')
 on conflict do nothing returning id`;
 return rows[0]?.id as string|undefined;
}
export async function readDialogue(publicationId:string,owner=false):Promise<Contribution[]>{
 // Owners may see approved contributions and their own pending replies, never private unreviewed allegations.
 const rows=await publicationDb()`select d.id,d.publication_version,d.target_fingerprint,d.kind,d.contribution,d.author_label,d.created_at,
 coalesce((select json_agg(json_build_object('id',r.id,'response',r.response,'disposition',r.disposition,'revision',r.revision,'created_at',r.created_at,'moderation',r.moderation) order by r.created_at,r.id)
 from crux_dialogue_replies r where r.dialogue_id=d.id and (r.moderation='approved' or (${owner} and r.moderation in ('pending','rejected')))),'[]'::json) as replies
 from crux_dialogue d join crux_publications p on p.id=d.publication_id
 where p.id=${publicationId} and p.withdrawn_at is null and d.moderation='approved' order by d.created_at,d.id limit 200`;
 return rows.map(r=>({...r,created_at:new Date(r.created_at as string).toISOString(),replies:(r.replies as Reply[]).map(x=>({...x,created_at:new Date(x.created_at).toISOString()}))})) as unknown as Contribution[];
}
export async function countChallenges(publicationId:string){
 const rows=await publicationDb()`select count(*)::integer as count from crux_dialogue d join crux_publications p on p.id=d.publication_id where p.id=${publicationId} and p.withdrawn_at is null and d.moderation='approved' and d.kind='challenge'`;
 return Number(rows[0]?.count??0);
}
export async function moderationQueue(publicationId:string|null=null){
 const contributions=await publicationDb()`select d.id,d.publication_id,d.publication_version,d.kind,d.contribution,d.author_label,d.created_at,d.moderation from crux_dialogue d join crux_publications p on p.id=d.publication_id where (d.moderation='pending' or (${publicationId}::text is not null and d.moderation='approved')) and (${publicationId}::text is null or d.publication_id=${publicationId}) and p.withdrawn_at is null order by d.created_at limit 100`;
 const replies=await publicationDb()`select r.id,d.publication_id,d.publication_version,d.contribution,r.response,r.disposition,r.revision,r.created_at,r.moderation from crux_dialogue_replies r join crux_dialogue d on d.id=r.dialogue_id join crux_publications p on p.id=d.publication_id where (r.moderation='pending' or (${publicationId}::text is not null and r.moderation='approved')) and (${publicationId}::text is null or d.publication_id=${publicationId}) and d.moderation='approved' and p.withdrawn_at is null order by r.created_at limit 100`;
 const reports=await publicationDb()`select id::text,publication_id,reason,created_at from crux_publication_reports where reviewed_at is null and (${publicationId}::text is null or publication_id=${publicationId}) order by created_at limit 100`;
 return {contributions,replies,reports};
}
export async function moderate(type:"contribution"|"reply",itemId:string,status:"approved"|"rejected"|"hidden"){
 const db=publicationDb();
 const rows=type==="contribution"?await db`update crux_dialogue set moderation=${status},moderated_at=now() where id=${itemId} and ((moderation='pending' and ${status} in ('approved','rejected')) or (moderation='approved' and ${status}='hidden')) returning id`:await db`update crux_dialogue_replies set moderation=${status},moderated_at=now() where id=${itemId} and ((moderation='pending' and ${status} in ('approved','rejected')) or (moderation='approved' and ${status}='hidden')) returning id`;
 return rows.length===1;
}

export async function reviewReport(id:string){const rows=await publicationDb()`update crux_publication_reports set reviewed_at=now() where id=${id}::bigint and reviewed_at is null returning id`;return rows.length===1;}

/** Only approved public activity is counted. This never returns contribution text or pending submissions. */
export async function publicActivity(ids:string[]){
 const rows=await publicationDb()`select p.id,count(d.id)::integer as contributions,count(d.id) filter(where d.kind='challenge')::integer as challenges,count(d.id) filter(where not exists(select 1 from crux_dialogue_replies r where r.dialogue_id=d.id and r.moderation='approved'))::integer as unanswered,max(d.moderated_at) as last_approved_at from crux_publications p left join crux_dialogue d on d.publication_id=p.id and d.moderation='approved' where p.id=any(${ids}::text[]) and p.withdrawn_at is null group by p.id`;
 return rows.map(row=>({id:String(row.id),contributions:Number(row.contributions),challenges:Number(row.challenges),unanswered:Number(row.unanswered),last_approved_at:row.last_approved_at?new Date(row.last_approved_at as string).toISOString():null}));
}
