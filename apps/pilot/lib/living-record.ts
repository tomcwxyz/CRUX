import type {CruxDisclosureBundle} from "@crux/formats";
import {publicInput} from "./publication-input";
export const actors=["human","ai","collaboration","unknown"] as const;
export type Actor=typeof actors[number];
export type ProcessStep={name:string;actor:Actor;description:string};
export type Safeguard={id:string;claim:string;review_days:number|null};
export type RecordDetail={process:ProcessStep[];consequential:"yes"|"no"|"unknown";affected:string;authority:string;tools:string;safeguards:Safeguard[];related:{publication_id:string;version:number;relationship:"follows"|"instance_of"}[];disclosure:CruxDisclosureBundle|null};
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const exact=(x:Record<string,unknown>,keys:string[])=>Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const str=(x:unknown,n:number,min=0):x is string=>typeof x==="string"&&x.length<=n&&x.trim().length>=min;
export const emptyDetail=():RecordDetail=>({process:[],consequential:"unknown",affected:"",authority:"",tools:"",safeguards:[],related:[],disclosure:null});
export function parseDetail(x:unknown):RecordDetail{
 if(!obj(x)||!exact(x,["process","consequential","affected","authority","tools","safeguards","related","disclosure"]))throw new Error("Invalid record detail.");
 if(!Array.isArray(x.process)||x.process.length>30||!x.process.every(s=>obj(s)&&exact(s,["name","actor","description"])&&str(s.name,150,1)&&actors.includes(s.actor as Actor)&&str(s.description,1500)))throw new Error("Complete process steps.");
 if(!["yes","no","unknown"].includes(String(x.consequential))||!str(x.affected,2000)||!str(x.authority,2000)||!str(x.tools,2000))throw new Error("Invalid responsibility detail.");
 if(x.consequential==="yes"&&(!x.affected.trim()||!x.authority.trim()))throw new Error("Describe affected people and who has decision authority.");
 if(!Array.isArray(x.safeguards)||x.safeguards.length>30||!x.safeguards.every(s=>obj(s)&&exact(s,["id","claim","review_days"])&&typeof s.id==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(s.id)&&s.id!=="declaration"&&str(s.claim,1500,1)&&(s.review_days===null||(Number.isInteger(s.review_days)&&Number(s.review_days)>=1&&Number(s.review_days)<=3650))))throw new Error("Complete each safeguard and its optional review interval.");
 if(new Set(x.safeguards.map(s=>s.id)).size!==x.safeguards.length)throw new Error("Duplicate safeguard identifiers.");
 if(!Array.isArray(x.related)||x.related.length>10||!x.related.every(s=>obj(s)&&exact(s,["publication_id","version","relationship"])&&typeof s.publication_id==="string"&&/^[a-f0-9]{32}$/.test(s.publication_id)&&Number.isInteger(s.version)&&Number(s.version)>0&&Number(s.version)<=999999999&&["follows","instance_of"].includes(String(s.relationship))))throw new Error("Invalid related record.");
 if(x.disclosure!==null)publicInput(x.disclosure);
 return x as unknown as RecordDetail;
}
export const sourceKinds=["document","repository","runtime","attestation","other"] as const;
export const findings=["supports","contradicts","inconclusive"] as const;
export type EvidenceInput={claim_id:string;kind:typeof sourceKinds[number];finding:typeof findings[number];summary:string;source:string;observed_at:string;limitations:string};
export type EvidenceEntry=EvidenceInput&{id:string;publication_id:string;publication_version:number;target_fingerprint:string;created_at:string;submitted_by:"record_owner"};
export function parseEvidence(x:unknown,now=Date.now()):EvidenceInput{
 if(!obj(x)||!exact(x,["claim_id","kind","finding","summary","source","observed_at","limitations"])||typeof x.claim_id!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(x.claim_id)||!sourceKinds.includes(x.kind as EvidenceInput["kind"])||!findings.includes(x.finding as EvidenceInput["finding"])||!str(x.summary,2000,10)||!str(x.source,1000,1)||!str(x.limitations,1500)||!str(x.observed_at,40)||!Number.isFinite(Date.parse(x.observed_at))||Date.parse(x.observed_at)>now+300000)throw new Error("Provide a source, observation date and a description of the evidence.");
 return x as unknown as EvidenceInput;
}
export function claimState(claim:Safeguard,entries:EvidenceEntry[],now=Date.now(),publishedAt?:string){
 const items=entries.filter(e=>e.claim_id===claim.id);
 const latest=items.reduce<EvidenceEntry|undefined>((a,b)=>!a||Date.parse(b.observed_at)>Date.parse(a.observed_at)?b:a,undefined);
 const baseline=latest?.observed_at??publishedAt;
 const due=baseline&&claim.review_days!==null&&Number.isFinite(Date.parse(baseline))?Date.parse(baseline)+claim.review_days*86400000:null;
 const stale=due!==null&&now>due;
 return {count:items.length,contradiction:items.some(e=>e.finding==="contradicts"),stale,due_at:due===null?null:new Date(due).toISOString(),latest:latest?.observed_at??null};
}

export type SafeguardChange={id:string;kind:"removed"|"changed"|"added";before:Safeguard|null;after:Safeguard|null};
/** Compare declared safeguards, not actual practice. Stable IDs identify retained claims. */
export function compareSafeguards(before:Safeguard[],after:Safeguard[]):SafeguardChange[]{
 const changes:SafeguardChange[]=[];
 for(const old of before){const next=after.find(s=>s.id===old.id);if(!next)changes.push({id:old.id,kind:"removed",before:old,after:null});else if(next.claim!==old.claim||next.review_days!==old.review_days)changes.push({id:old.id,kind:"changed",before:old,after:next});}
 for(const next of after)if(!before.some(s=>s.id===next.id))changes.push({id:next.id,kind:"added",before:null,after:next});
 return changes;
}
