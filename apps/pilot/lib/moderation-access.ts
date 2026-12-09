import {createHmac,createHash,timingSafeEqual} from "node:crypto";
import {githubAppConfigured} from "./github-app";
export const MODERATOR_COOKIE="crux_moderator_session";
export const MODERATOR_INTENT_COOKIE="crux_moderator_intent";
const moderatorId=()=>process.env.CRUX_MODERATOR_GITHUB_ID?.trim()||"";
export const githubModerationConfigured=()=>githubAppConfigured()&&/^[1-9][0-9]*$/.test(moderatorId())&&Boolean(process.env.GITHUB_CONNECTION_SECRET&&process.env.GITHUB_CONNECTION_SECRET.length>=32);
export const moderationConfigured=()=>Boolean(process.env.CRUX_MODERATION_KEY&&process.env.CRUX_MODERATION_KEY.length>=32)||githubModerationConfigured();
const same=(a:string,b:string)=>{const x=createHash("sha256").update(a).digest(),y=createHash("sha256").update(b).digest();return timingSafeEqual(x,y);};
export const isModeratorGithubId=(id:unknown)=>githubModerationConfigured()&&typeof id==="number"&&Number.isSafeInteger(id)&&String(id)===moderatorId();
const sign=(body:string,secret:string)=>createHmac("sha256",secret).update("crux-moderator-v1:"+body).digest("base64url");
export function issueModeratorSession(id:number,now=Date.now()){
 if(!isModeratorGithubId(id))throw new Error("Not a configured moderator.");
 const body=Buffer.from(JSON.stringify({id,expires:now+60*60*1000})).toString("base64url");
 return body+"."+sign(body,process.env.GITHUB_CONNECTION_SECRET!);
}
export function validModeratorSession(value:string|undefined,now=Date.now()){
 if(!githubModerationConfigured()||!value||value.length>2048)return false;
 const parts=value.split(".");if(parts.length!==2||!parts[0]||!parts[1])return false;
 const [body,signature]=parts as [string,string];if(!same(signature,sign(body,process.env.GITHUB_CONNECTION_SECRET!)))return false;
 try{const v=JSON.parse(Buffer.from(body,"base64url").toString("utf8"));return isModeratorGithubId(v.id)&&Number.isSafeInteger(v.expires)&&v.expires>now&&v.expires<=now+60*60*1000;}catch{return false;}
}
export function moderationKeyValid(request:Request){
 const key=process.env.CRUX_MODERATION_KEY;
 return Boolean(key&&key.length>=32&&same(request.headers.get("authorization")??"","Bearer "+key));
}
export function sameOriginPost(request:Request){
 const origin=request.headers.get("origin");if(!origin)return false;
 try{return origin===new URL(request.url).origin&&request.headers.get("sec-fetch-site")!=="cross-site";}catch{return false;}
}
export async function getVerifiedGithubUserId(token:string){
 const response=await fetch("https://api.github.com/user",{headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","User-Agent":"CRUX moderation","X-GitHub-Api-Version":"2026-03-10"},cache:"no-store",signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new Error("GitHub identity unavailable.");
 const data=await response.json();if(typeof data.id!=="number"||!Number.isSafeInteger(data.id))throw new Error("Invalid GitHub identity.");return data.id as number;
}
