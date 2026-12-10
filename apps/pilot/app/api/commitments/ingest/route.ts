import {boundedJson} from "../../../../lib/publication-input";
import {validRecordId,validManagementKey} from "../../../../lib/published-records";
import {parseReport} from "../../../../lib/commitments";
import {ingestReport} from "../../../../lib/commitment-store";
export const runtime="nodejs";export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function POST(req:Request){
 const token=(req.headers.get("authorization")||"").replace(/^Bearer /,"");if(!validManagementKey(token))return reply({error:"Invalid producer credentials."},401);
 let id:string,report:ReturnType<typeof parseReport>;try{const b=await boundedJson(req);if(!b||typeof b!=="object"||Array.isArray(b))throw new Error("Invalid report.");const o=b as Record<string,unknown>;if(Object.keys(o).length!==2||typeof o.commitment_id!=="string"||!validRecordId(o.commitment_id))throw new Error("Invalid commitment.");id=o.commitment_id;report=parseReport(o.report);}catch(e){return reply({error:e instanceof Error?e.message:"Invalid report."},400);}
 try{const result=await ingestReport(id,token,report);return result==="created"?reply({ok:true},201):result==="duplicate"?reply({ok:true,duplicate:true}):result==="missing"?reply({error:"Commitment unavailable."},404):result==="limit"?reply({error:"Report limit reached."},429):reply({error:result},409);}catch{return reply({error:"Reporting unavailable."},503);}
}
