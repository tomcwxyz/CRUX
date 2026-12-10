import {getPublication,validRecordId,validManagementKey} from "../../../lib/published-records";
import {boundedJson} from "../../../lib/publication-input";
import {parseConfig,commitmentState} from "../../../lib/commitments";
import {createCommitment,disableCommitment,commitmentsFor,reportHistory} from "../../../lib/commitment-store";
export const runtime="nodejs";export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function GET(req:Request){const q=new URL(req.url).searchParams,id=q.get("id")||"",raw=q.get("version"),check=q.get("check"),offset=Number(q.get("offset")||0);
 if(!validRecordId(id)||(raw!==null&&!/^[1-9][0-9]{0,8}$/.test(raw))||(check!==null&&!validRecordId(check))||!Number.isInteger(offset)||offset<0||offset>10000)return reply({error:"Invalid record reference."},400);
 try{const row=await getPublication(id,raw?Number(raw):undefined);if(!row)return reply({error:"Record unavailable."},404);const version=Number(row.version),items=await commitmentsFor(id,version);
 if(check){if(!items.some(c=>c.id===check))return reply({error:"Check unavailable."},404);return reply({publication_id:id,publication_version:version,check_id:check,...await reportHistory(id,version,check,offset)});}
 return reply({publication_id:id,publication_version:version,target_fingerprint:String(row.fingerprint),items:items.map(c=>({...c,state:commitmentState(c)}))});
 }catch{return reply({error:"Commitments unavailable."},503);}
}
export async function POST(req:Request){let b:Record<string,unknown>;try{const v=await boundedJson(req);if(!v||typeof v!=="object"||Array.isArray(v))throw new Error("Invalid request.");b=v as Record<string,unknown>;if(typeof b.id!=="string"||!validRecordId(b.id)||typeof b.key!=="string"||!validManagementKey(b.key)||b.confirmPublic!==true)throw new Error("Management key and explicit public confirmation required.");
 if(b.action==="disable"){if(typeof b.checkId!=="string"||!validRecordId(b.checkId))throw new Error("Invalid check.");}
 else if(b.action!=="create"||!Number.isInteger(b.version)||Number(b.version)<1||Number(b.version)>999999999||typeof b.fingerprint!=="string"||!/^[a-f0-9]{64}$/.test(b.fingerprint))throw new Error("Invalid declaration version.");
 }catch(e){return reply({error:e instanceof Error?e.message:"Invalid request."},400);}
 try{if(b.action==="disable"){return await disableCommitment(b.id as string,b.key as string,b.checkId as string)?reply({ok:true}):reply({error:"Not found."},404);}
 let config;try{config=parseConfig(b.config);}catch(e){return reply({error:e instanceof Error?e.message:"Invalid configuration."},400);}
 const result=await createCommitment(b.id as string,b.key as string,Number(b.version),b.fingerprint as string,config);return result?reply(result,201):reply({error:"Record, safeguard or credentials unavailable."},404);
 }catch{return reply({error:"Could not manage commitment."},503);}
}
