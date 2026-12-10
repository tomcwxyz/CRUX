import {boundedJson} from "../../../lib/publication-input";
import {validRecordId,validManagementKey} from "../../../lib/published-records";
import {connectRelease,disableRelease,reviewRelease,releaseFeed} from "../../../lib/release-store";
export const runtime="nodejs";export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function GET(req:Request){const q=new URL(req.url).searchParams,id=q.get("id")||"",offset=Number(q.get("offset")||0);if(!validRecordId(id)||!Number.isInteger(offset)||offset<0||offset>100000)return reply({error:"Invalid reference."},400);try{const data=await releaseFeed(id,offset);return data?reply(data):reply({error:"Software declaration unavailable."},404);}catch{return reply({error:"Release history unavailable."},503);}}
export async function POST(req:Request){let b:Record<string,unknown>;try{const v=await boundedJson(req);if(!v||typeof v!=="object"||Array.isArray(v))throw new Error("Invalid request.");b=v as Record<string,unknown>;if(typeof b.id!=="string"||!validRecordId(b.id)||typeof b.key!=="string"||!validManagementKey(b.key)||b.confirmPublic!==true)throw new Error("Management key and explicit public confirmation required.");
 if(b.action==="connect"){if(typeof b.label!=="string"||!b.label.trim()||b.label.length>120)throw new Error("Choose a public deployment label.");}
 else if(b.action==="disable"){if(typeof b.connection_id!=="string"||!validRecordId(b.connection_id))throw new Error("Invalid connection.");}
 else if(b.action==="review"){if(typeof b.release_id!=="string"||!validRecordId(b.release_id)||!Number.isInteger(b.version)||Number(b.version)<1||Number(b.version)>999999999||typeof b.fingerprint!=="string"||!/^[a-f0-9]{64}$/.test(b.fingerprint)||typeof b.note!=="string"||!b.note.trim()||b.note.length>1500)throw new Error("Confirm the exact current declaration and describe the review.");}
 else throw new Error("Unknown action.");
 }catch(e){return reply({error:e instanceof Error?e.message:"Invalid request."},400);}
 try{const id=b.id as string,key=b.key as string;if(b.action==="connect"){const c=await connectRelease(id,key,(b.label as string).trim());return c?reply(c,201):reply({error:"Software declaration or credentials unavailable."},404);}if(b.action==="disable")return await disableRelease(id,key,b.connection_id as string)?reply({ok:true}):reply({error:"Connection unavailable."},404);
 return await reviewRelease(id,key,b.release_id as string,Number(b.version),b.fingerprint as string,(b.note as string).trim())?reply({ok:true}):reply({error:"Release, current declaration or credentials unavailable; refresh and review."},404);
 }catch{return reply({error:"Could not manage release connection."},503);}
}
