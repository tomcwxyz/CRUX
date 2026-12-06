import { timingSafeEqual, createHash } from "node:crypto";
import { publicationConfigured, createPublication, appendPublication, withdrawPublication } from "../../../lib/published-records";
import { boundedJson, publicInput, checkReviewedFingerprint } from "../../../lib/publication-input";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const enabled=()=>publicationConfigured()&&Boolean(process.env.CRUX_PUBLICATION_PILOT_KEY && process.env.CRUX_PUBLICATION_PILOT_KEY.length>=32);
const hash=(s:string)=>createHash("sha256").update(s).digest();
const authorised=(request:Request)=>{const secret=process.env.CRUX_PUBLICATION_PILOT_KEY;return Boolean(secret&&timingSafeEqual(hash(request.headers.get("authorization")??""),hash("Bearer "+secret)));};
export async function GET(){return reply({enabled:enabled()});}
export async function POST(request:Request){
 if(!enabled())return reply({error:"Hosted publishing is not enabled."},503);
 if(!authorised(request))return reply({error:"A valid publishing invitation key is required."},401);
 let input:Record<string,unknown>;
 try{
 const value=await boundedJson(request);
 if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Invalid request.");
 input=value as Record<string,unknown>;
 if(input.confirmPublic!==true)throw new Error("Explicit publication confirmation required.");
 const record=publicInput(input.record);
 await checkReviewedFingerprint(record,input.fingerprint);
 try{
 const result=input.id===undefined?await createPublication(record):typeof input.id==="string"&&typeof input.key==="string"?await appendPublication(input.id,input.key,record):null;
 return result?reply(result,201):reply({error:"Record not found or management key invalid."},404);
 }catch{return reply({error:"Publication storage unavailable."},503);}
 }catch(e){return reply({error:e instanceof Error?e.message:"Invalid disclosure."},400);}
}
export async function DELETE(request:Request){
 if(!publicationConfigured())return reply({error:"Publication storage unavailable."},503);
 try{
 const input=await boundedJson(request) as {id?:unknown;key?:unknown};
 if(typeof input?.id!=="string"||typeof input?.key!=="string")return reply({error:"Management credentials required."},400);
 return await withdrawPublication(input.id,input.key)?reply({withdrawn:true}):reply({error:"Record not found or management key invalid."},404);
 }catch{return reply({error:"Could not withdraw record."},400);}
}
