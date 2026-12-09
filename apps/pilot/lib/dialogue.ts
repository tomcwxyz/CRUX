export const contributionKinds=["question","evidence_request","challenge"] as const;
export const dispositions=["clarification","evidence","disagree","corrected","investigating"] as const;
export type Kind=typeof contributionKinds[number];
export type Disposition=typeof dispositions[number];
export const kindLabels:Record<Kind,string>={question:"Question",evidence_request:"Evidence request",challenge:"Challenge"};
export const dispositionLabels:Record<Disposition,string>={clarification:"Clarification",evidence:"Evidence supplied",disagree:"Creator disagrees",corrected:"Creator reports a correction",investigating:"Investigating"};
export type Reply={id:string;response:string;disposition:Disposition;revision:number|null;created_at:string;moderation?:string};
export type Contribution={id:string;publication_version:number;target_fingerprint:string;kind:Kind;contribution:string;author_label:string;created_at:string;moderation?:string;replies:Reply[]};
export const validId=(v:unknown):v is string=>typeof v==="string"&&/^[a-f0-9]{32}$/.test(v);
export const validVersion=(v:unknown):v is number=>typeof v==="number"&&Number.isInteger(v)&&v>0&&v<=999999999;
export const validHash=(v:unknown):v is string=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const validText=(v:unknown):v is string=>typeof v==="string"&&v.trim().length>=10&&v.length<=4000;
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
export function parseContribution(v:unknown){
 if(!obj(v)||!validId(v.id)||!validVersion(v.version)||!validHash(v.fingerprint)||!contributionKinds.includes(v.kind as Kind)||!validText(v.text)||typeof v.author!=="string"||v.author.length>200||v.confirmPublic!==true)throw new Error("Complete the contribution and confirm it may be published after moderation.");
 return {id:v.id,version:v.version,fingerprint:v.fingerprint,kind:v.kind as Kind,text:v.text.trim(),author:v.author.trim(),challenge:v.challenge};
}
export function parseReply(v:unknown){
 if(!obj(v)||!validId(v.id)||!validId(v.contributionId)||!validHash(v.key)||!dispositions.includes(v.disposition as Disposition)||!validText(v.text)||!(v.revision===null||validVersion(v.revision))||v.confirmPublic!==true||(v.disposition==="corrected"&&v.revision===null))throw new Error("Complete the reply and confirm publication. Corrections must identify a revision.");
 return {id:v.id,contributionId:v.contributionId,key:v.key,disposition:v.disposition as Disposition,text:v.text.trim(),revision:v.revision as number|null};
}
// A creator response does not resolve an independent challenge by itself.
export function outstanding(items:Contribution[]){return items.filter(x=>x.kind==="challenge").length;}
