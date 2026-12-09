import {beforeEach,afterEach,describe,it,expect,vi} from "vitest";
const state=vi.hoisted(()=>({reserve:vi.fn(),submit:vi.fn()}));
vi.mock("../lib/published-records",()=>({reservePublicRequest:state.reserve,getPublication:async()=>({})}));
vi.mock("../lib/dialogue-store",()=>({readDialogue:async()=>[],submitContribution:state.submit}));
import {POST} from "../app/api/dialogue/route";
const id="a".repeat(32),fingerprint="b".repeat(64);
const input={id,version:1,fingerprint,kind:"challenge",text:"Please explain the evidence.",author:"",confirmPublic:true,challenge:"synthetic-token"};
const request=(value:unknown)=>new Request("https://crux.good-ship.co.uk/api/dialogue",{method:"POST",body:JSON.stringify(value)});
describe("anonymous dialogue submission",()=>{
 beforeEach(()=>{vi.stubEnv("CRUX_PUBLICATION_OPEN","true");vi.stubEnv("CRUX_TURNSTILE_SITE_KEY","site");vi.stubEnv("CRUX_TURNSTILE_SECRET_KEY","secret");vi.stubEnv("CRUX_PUBLICATION_RATE_SECRET","r".repeat(32));vi.stubEnv("CRUX_MODERATION_KEY","m".repeat(32));vi.stubEnv("CRUX_PUBLICATION_HOSTNAMES","crux.good-ship.co.uk");state.reserve.mockReset().mockResolvedValue(true);state.submit.mockReset().mockResolvedValue(id);});
 afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
 it("fails closed without moderation",async()=>{vi.stubEnv("CRUX_MODERATION_KEY","");expect((await POST(request(input))).status).toBe(503);expect(state.submit).not.toHaveBeenCalled();});
 it("requires a verified dialogue token, then rate protection",async()=>{vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(Response.json({success:true,action:"publish",hostname:"crux.good-ship.co.uk"}))));expect((await POST(request(input))).status).toBe(403);expect(state.submit).not.toHaveBeenCalled();vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(Response.json({success:true,action:"dialogue",hostname:"crux.good-ship.co.uk"}))));state.reserve.mockResolvedValueOnce(false);expect((await POST(request(input))).status).toBe(429);expect((await POST(request(input))).status).toBe(201);expect(state.submit).toHaveBeenCalledTimes(1);});
 it("rejects malformed submissions and missing target versions",async()=>{expect((await POST(request({...input,confirmPublic:false}))).status).toBe(400);vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(Response.json({success:true,action:"dialogue",hostname:"crux.good-ship.co.uk"}))));state.submit.mockResolvedValue(undefined);expect((await POST(request(input))).status).toBe(404);});
});
