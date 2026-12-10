import {boundedJson} from "../../../lib/publication-input";
import {getPublication,validRecordId,validManagementKey} from "../../../lib/published-records";
import {appendEvidence,evidenceFor} from "../../../lib/evidence-store";
import {safeguardChanges} from "../../../lib/safeguard-history";
import {parseEvidence} from "../../../lib/living-record";
export const runtime="nodejs";export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Access-Control-Allow-Origin":"*"}});
export async function GET(request:Request){
 const url=new URL(request.url),id=url.searchParams.get("id")||"",raw=url.searchParams.get("version");
 if(!validRecordId(id)||(raw!==null&&!/^[1-9][0-9]{0,8}$/.test(raw)))return reply({error:"Invalid record reference."},400);
 try{const row=await getPublication(id,raw?Number(raw):undefined);if(!row)return reply({error:"Record unavailable."},404);return reply({format:"crux-evidence-history/0.1",publication_id:id,publication_version:Number(row.version),target_fingerprint:String(row.fingerprint),published_at:new Date(row.created_at as string).toISOString(),changes:await safeguardChanges(id,Number(row.version),JSON.parse(String(row.payload))),items:await evidenceFor(id,Number(row.version))});}catch{return reply({error:"Evidence unavailable."},503);}
}
export async function POST(request:Request){
 let input:Record<string,unknown>,entry:ReturnType<typeof parseEvidence>;
 try{const v=await boundedJson(request);if(!v||typeof v!=="object"||Array.isArray(v))throw new Error("Invalid request.");input=v as Record<string,unknown>;
 if(typeof input.id!=="string"||!validRecordId(input.id)||typeof input.key!=="string"||!validManagementKey(input.key)||!Number.isInteger(input.version)||Number(input.version)<1||Number(input.version)>999999999||typeof input.fingerprint!=="string"||!/^[a-f0-9]{64}$/.test(input.fingerprint)||input.confirmPublic!==true)throw new Error("Confirm the exact public evidence and record version.");
 entry=parseEvidence(input.entry);
 }catch(e){return reply({error:e instanceof Error?e.message:"Invalid evidence."},400);}
 try{const result=await appendEvidence(input.id as string,input.key as string,Number(input.version),input.fingerprint as string,entry);return result?reply(result,201):reply({error:"Record, safeguard or management credentials unavailable."},404);}catch{return reply({error:"Could not append evidence (storage unavailable or limit reached)."},503);}
}
