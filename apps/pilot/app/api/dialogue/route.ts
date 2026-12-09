import {moderationConfigured} from "../../../lib/moderation-access";
import {boundedJson} from "../../../lib/publication-input";
import {openConfigured,verifyChallenge,rateIdentity,challengeDigest} from "../../../lib/publication-access";
import {reservePublicRequest,getPublication} from "../../../lib/published-records";
import {parseContribution,validId} from "../../../lib/dialogue";
import {readDialogue,submitContribution} from "../../../lib/dialogue-store";
export const runtime="nodejs";export const dynamic="force-dynamic";
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(request:Request){const id=new URL(request.url).searchParams.get("id");if(!validId(id))return reply({error:"Invalid record."},400);try{if(!await getPublication(id))return reply({error:"Record unavailable."},404);return reply({items:await readDialogue(id),enabled:openConfigured()&&moderationConfigured()});}catch{return reply({error:"Dialogue unavailable."},503);}}
export async function POST(request:Request){
 if(!openConfigured()||!moderationConfigured())return reply({error:"Hosted contributions are not enabled."},503);
 let input:ReturnType<typeof parseContribution>;try{input=parseContribution(await boundedJson(request));}catch(e){return reply({error:e instanceof Error?e.message:"Invalid contribution."},400);}
 try{if(!await verifyChallenge(input.challenge,"dialogue"))return reply({error:"Complete the security check again."},403);
 if(!await reservePublicRequest(rateIdentity(request),"dialogue",challengeDigest(input.challenge as string)))return reply({error:"Contribution limit reached."},429);
 const id=await submitContribution(input);return id?reply({id,status:"pending"},201):reply({error:"Exact record unavailable."},404);
 }catch{return reply({error:"Could not submit contribution."},503);}
}
