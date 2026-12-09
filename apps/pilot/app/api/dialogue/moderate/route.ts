import {cookies} from "next/headers";
import {MODERATOR_COOKIE,moderationConfigured,moderationKeyValid,validModeratorSession,sameOriginPost,githubModerationConfigured} from "../../../../lib/moderation-access";
import {boundedJson} from "../../../../lib/publication-input";
import {validId} from "../../../../lib/dialogue";
import {moderationQueue,moderate,reviewReport} from "../../../../lib/dialogue-store";
export const runtime="nodejs";export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(){const jar=await cookies();return reply({configured:moderationConfigured(),github:githubModerationConfigured(),connected:validModeratorSession(jar.get(MODERATOR_COOKIE)?.value)});}
export async function DELETE(request:Request){if(!sameOriginPost(request))return reply({error:"Invalid origin."},403);const jar=await cookies();jar.delete(MODERATOR_COOKIE);return reply({ok:true});}
export async function POST(request:Request){
 if(!moderationConfigured())return reply({error:"Moderation is not configured."},503);
 if(!moderationKeyValid(request)){if(!sameOriginPost(request))return reply({error:"Invalid origin."},403);const jar=await cookies();if(!validModeratorSession(jar.get(MODERATOR_COOKIE)?.value))return reply({error:"Unauthorised."},401); }
 try{const v=await boundedJson(request) as Record<string,unknown>;if(v?.action==="list"){if(v.publicationId!==undefined&&v.publicationId!==null&&!validId(v.publicationId))return reply({error:"Invalid record ID."},400);return reply(await moderationQueue(typeof v.publicationId==="string"?v.publicationId:null));}
 if(v?.action==="reviewReport"){if(typeof v.id!=="string"||! /^[1-9][0-9]{0,17}$/.test(v.id))return reply({error:"Invalid report ID."},400);return await reviewReport(v.id)?reply({ok:true}):reply({error:"Report unavailable."},409);}
 if(v?.action!=="moderate"||!validId(v.id)||(v.type!=="contribution"&&v.type!=="reply")||(v.status!=="approved"&&v.status!=="rejected"&&v.status!=="hidden"))return reply({error:"Invalid moderation action."},400);
 return await moderate(v.type,v.id,v.status)?reply({ok:true}):reply({error:"Item or transition unavailable."},409);
 }catch{return reply({error:"Moderation unavailable."},503);}
}
