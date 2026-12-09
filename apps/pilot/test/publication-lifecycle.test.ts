import {beforeEach,afterEach,describe,expect,it,vi} from "vitest";
import {redactBundle} from "@crux/formats";
import {makeSimpleAIUseRecord} from "../lib/simple-ai-use";
import {portableRecord} from "../lib/portable-record";
import {portableEmbed} from "../lib/portable-embed";
import type {CruxDisclosureBundle} from "@crux/formats";
const state=vi.hoisted(()=>({rows:[] as Array<{version:number;payload:string;full_html:string;embed_html:string;fingerprint:string}>,withdrawn:false,id:"a".repeat(32),key:"b".repeat(64)}));
vi.mock("../lib/published-records",()=>({
 publicationConfigured:()=>true,
 reservePublicRequest:async()=>true,
 createPublication:async(record:CruxDisclosureBundle)=>{
  const full=await portableRecord(record),embed=await portableEmbed(record);
  state.rows.push({version:1,payload:full.json,full_html:full.html,embed_html:embed.fragment,fingerprint:full.hash});
  return {id:state.id,key:state.key,version:1,fingerprint:full.hash};
 },
 appendPublication:async(id:string,key:string,record:CruxDisclosureBundle)=>{
  if(id!==state.id||key!==state.key||state.withdrawn)return null;
  const full=await portableRecord(record),embed=await portableEmbed(record),version=state.rows.length+1;
  state.rows.push({version,payload:full.json,full_html:full.html,embed_html:embed.fragment,fingerprint:full.hash});
  return {id,version,fingerprint:full.hash};
 },
 getPublication:async(id:string,version?:number)=>id!==state.id||state.withdrawn?null:version===undefined?state.rows.at(-1):state.rows.find(r=>r.version===version),
 withdrawPublication:async(id:string,key:string)=>{if(id!==state.id||key!==state.key||state.withdrawn)return false;state.withdrawn=true;return true;}
}));
vi.mock("../lib/dialogue-store",()=>({countChallenges:async()=>0}));
import {GET as status,POST,DELETE} from "../app/api/publications/route";
import {GET as read} from "../app/r/[id]/[[...view]]/route";
const invitation="synthetic-test-invitation-".repeat(2);
const fixture=()=>redactBundle(makeSimpleAIUseRecord({name:"Synthetic lifecycle",description:"AI supports research",organisation:"Synthetic",role:"assist",control:"person",consequential:false,peopleAffected:"",models:"PRIVATE_SENTINEL"}),"public");
const request=(method:string,data:unknown,authorised=true)=>new Request("https://example.test/api/publications",{method,headers:{"content-type":"application/json",...(authorised?{authorization:"Bearer "+invitation}:{})},body:JSON.stringify(data)});
const get=(view:string[]=[])=>read(new Request("https://example.test"),{params:Promise.resolve({id:state.id,view})});
describe("hosted publication lifecycle (in-memory storage adapter)",()=>{
 beforeEach(()=>{state.rows=[];state.withdrawn=false;vi.stubEnv("CRUX_PUBLICATION_PILOT_KEY",invitation);vi.stubEnv("CRUX_PUBLICATION_OPEN","false");});
 afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
 it("accepts open publication only with a valid challenge",async()=>{
  vi.stubEnv("CRUX_PUBLICATION_OPEN","true");vi.stubEnv("CRUX_TURNSTILE_SITE_KEY","site");vi.stubEnv("CRUX_TURNSTILE_SECRET_KEY","secret");vi.stubEnv("CRUX_PUBLICATION_RATE_SECRET","r".repeat(32));vi.stubEnv("CRUX_PUBLICATION_HOSTNAMES","crux.good-ship.co.uk");
  const record=fixture(),{hash}=await portableRecord(record);const input={record,fingerprint:hash,confirmPublic:true};
  expect(await (await status()).json()).toEqual({enabled:true,mode:"open",siteKey:"site"});
  expect((await POST(request("POST",input,false))).status).toBe(403);
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({success:true,action:"publish",hostname:"crux.good-ship.co.uk"})));
  expect((await POST(request("POST",{...input,challenge:"test-token"},false))).status).toBe(201);
 });
 it("requires invitation, confirmation and an exact reviewed fingerprint; serves all versions and withdraws them",async()=>{
  const record=fixture(),{hash}=await portableRecord(record);
  const input={record,fingerprint:hash,confirmPublic:true};
  expect(await (await status()).json()).toEqual({enabled:true});
  expect((await POST(request("POST",input,false))).status).toBe(401);
  expect((await POST(request("POST",{...input,confirmPublic:false}))).status).toBe(400);
  expect((await POST(request("POST",{...input,fingerprint:"0".repeat(64)}))).status).toBe(400);
  expect(state.rows).toHaveLength(0);
  const created=await POST(request("POST",input));
  expect(created.status).toBe(201);
  const p=await created.json();
  expect(p.version).toBe(1);
  const first=await get();
  expect(first.status).toBe(200);
  expect(first.headers.get("x-crux-fingerprint")).toBe(hash);
  expect(await first.text()).toContain("Public explanation");
  const json=await get(["json"]);
  expect(await json.json()).toEqual(record);
  expect(await (await get(["embed"])).text()).not.toContain("PRIVATE_SENTINEL");
  expect((await POST(request("POST",{...input,id:p.id,key:"0".repeat(64)}))).status).toBe(404);
  const changed={...record,ai_uses:record.ai_uses.map(u=>({...u,name:"Synthetic revision"}))};
  const next=await portableRecord(changed);
  const revised=await POST(request("POST",{record:changed,fingerprint:next.hash,confirmPublic:true,id:p.id,key:p.key}));
  expect(revised.status).toBe(201);
  expect((await revised.json()).version).toBe(2);
  expect(await (await get()).text()).toContain("Synthetic revision");
  expect(await (await get(["v","1"])).text()).not.toContain("Synthetic revision");
  expect((await DELETE(request("DELETE",{id:p.id,key:"wrong"}))).status).toBe(404);
  expect((await DELETE(request("DELETE",{id:p.id,key:p.key}))).status).toBe(200);
  for(const view of [[],["json"],["embed"],["v","1"],["v","2","json"]])expect((await get(view)).status).toBe(404);
 });
});