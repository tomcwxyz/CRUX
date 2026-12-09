import {openConfigured,verifyChallenge,rateIdentity,challengeDigest} from "../../../../lib/publication-access";
import {reservePublicRequest,reportPublication,validRecordId} from "../../../../lib/published-records";
import {boundedJson} from "../../../../lib/publication-input";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:Request){
 if(!openConfigured())return Response.json({error:"Online reporting is not enabled."},{status:503});
 try{const input=await boundedJson(request) as {id?:unknown;reason?:unknown;challenge?:unknown};
 if(typeof input?.id!=="string"||!validRecordId(input.id)||typeof input.reason!=="string"||input.reason.trim().length<10||input.reason.length>1000)return Response.json({error:"Provide a valid record ID and a reason of 10–1000 characters."},{status:400});
 if(!await verifyChallenge(input.challenge,"report"))return Response.json({error:"Complete the security check again."},{status:403});
 if(!await reservePublicRequest(rateIdentity(request),"report",challengeDigest(input.challenge as string)))return Response.json({error:"Reporting limit reached. Try again later."},{status:429});
 return await reportPublication(input.id,input.reason.trim())?Response.json({received:true},{status:201}):Response.json({error:"Record not available."},{status:404});
 }catch{return Response.json({error:"Report could not be submitted."},{status:503});}
}
