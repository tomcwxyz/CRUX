import {boundedJson} from "../../../../lib/publication-input";
import {validId,validHash,parseReply} from "../../../../lib/dialogue";
import {ownsPublication,readDialogue,submitReply} from "../../../../lib/dialogue-store";
export const runtime="nodejs";export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request){
 let input:Record<string,unknown>;try{const v=await boundedJson(request);if(!v||typeof v!=="object"||Array.isArray(v))throw new Error();input=v as Record<string,unknown>;}catch{return reply({error:"Invalid request."},400);}
 if(!validId(input.id)||!validHash(input.key))return reply({error:"Valid management key required."},400);
 try{
 if(input.action==="list"){if(!await ownsPublication(input.id,input.key))return reply({error:"Record or key invalid."},404);return reply({items:await readDialogue(input.id,true)});}
 if(input.action!=="reply")return reply({error:"Unknown action."},400);
 let parsed:ReturnType<typeof parseReply>;try{parsed=parseReply(input);}catch(e){return reply({error:e instanceof Error?e.message:"Invalid reply."},400);}
 const id=await submitReply(parsed);return id?reply({id,status:"pending"},201):reply({error:"Reply not accepted. Check key, record version and pending replies."},409);
 }catch{return reply({error:"Dialogue unavailable."},503);}
}
