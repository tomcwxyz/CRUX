import { getPublication, publicationConfigured } from "../../../../lib/published-records";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; sandbox"};
const missing=()=>new Response("Record not available.",{status:404,headers});
export async function GET(_request:Request,{params}:{params:Promise<{id:string;view?:string[]}>}){
 const {id,view=[]}=await params;
 let version:number|undefined;
 let mode="html";
 if(view[0]==="v"){
 if(!/^[1-9][0-9]{0,8}$/.test(view[1]??""))return missing();
 version=Number(view[1]); mode=view[2]??"html";if(view.length>3)return missing();
 }else{mode=view[0]??"html";if(view.length>1)return missing();}
 if(!["html","embed","json"].includes(mode)||!publicationConfigured())return missing();
 try{
 const row=await getPublication(id,version);if(!row)return missing();
 const body=mode==="json"?String(row.payload):mode==="embed"?'<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CRUX disclosure</title></head><body>'+String(row.embed_html)+'</body></html>':String(row.full_html);
 return new Response(body,{headers:{...headers,"Content-Type":mode==="json"?"application/json; charset=utf-8":"text/html; charset=utf-8","X-CRUX-Version":String(row.version),"X-CRUX-Fingerprint":String(row.fingerprint),...(mode==="json"?{"Access-Control-Allow-Origin":"*"}:{})}});
 }catch{return new Response("Publication storage unavailable.",{status:503,headers});}
}
