import { createHmac, createHash, timingSafeEqual } from "node:crypto";
export const invitationConfigured=()=>Boolean(process.env.CRUX_PUBLICATION_PILOT_KEY && process.env.CRUX_PUBLICATION_PILOT_KEY.length>=32);
export const openConfigured=()=>Boolean(process.env.CRUX_PUBLICATION_OPEN==="true" && process.env.CRUX_TURNSTILE_SITE_KEY && process.env.CRUX_TURNSTILE_SECRET_KEY && process.env.CRUX_PUBLICATION_RATE_SECRET && process.env.CRUX_PUBLICATION_RATE_SECRET.length>=32);
export function invitationValid(request:Request){
 const secret=process.env.CRUX_PUBLICATION_PILOT_KEY;
 const digest=(s:string)=>createHash("sha256").update(s).digest();
 return invitationConfigured()&&Boolean(secret&&timingSafeEqual(digest(request.headers.get("authorization")??""),digest("Bearer "+secret)));
}
export function rateIdentity(request:Request){
 const secret=process.env.CRUX_PUBLICATION_RATE_SECRET;
 if(!secret||secret.length<32)throw new Error("Rate protection is not configured.");
 // Vercel overwrites this header at its edge. Missing values share a conservative bucket.
 const ip=request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()||"unknown";
 return createHmac("sha256",secret).update(ip).digest("hex");
}
export async function verifyChallenge(token:unknown,action:"publish"|"report"|"dialogue"){
 if(!openConfigured()||typeof token!=="string"||!token||token.length>2048)return false;
 try{
  const response=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body:new URLSearchParams({secret:process.env.CRUX_TURNSTILE_SECRET_KEY!,response:token}),signal:AbortSignal.timeout(8000),cache:"no-store"});
  if(!response.ok)return false;
  const result=await response.json();
  const allowed=(process.env.CRUX_PUBLICATION_HOSTNAMES||"crux.good-ship.co.uk").split(",").map(x=>x.trim());
  return result.success===true&&result.action===action&&allowed.includes(result.hostname);
 }catch{return false;}
}
export const challengeDigest=(token:string)=>createHash("sha256").update(token).digest("hex");
