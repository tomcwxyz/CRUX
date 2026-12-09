import {validId} from "../../../../lib/dialogue";
import {publicActivity} from "../../../../lib/dialogue-store";
export const runtime="nodejs";export const dynamic="force-dynamic";
const reply=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(request:Request){const ids=new URL(request.url).searchParams.get("ids")?.split(",")??[];if(!ids.length||ids.length>30||!ids.every(validId))return reply({error:"Provide up to 30 valid record IDs."},400);try{return reply({items:await publicActivity([...new Set(ids)])});}catch{return reply({error:"Activity unavailable."},503);}}
