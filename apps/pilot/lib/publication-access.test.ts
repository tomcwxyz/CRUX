import {afterEach,describe,expect,it,vi} from "vitest";
import {openConfigured,verifyChallenge,invitationValid,rateIdentity} from "./publication-access";
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("open publishing protection",()=>{
 function configure(){vi.stubEnv("CRUX_PUBLICATION_OPEN","true");vi.stubEnv("CRUX_TURNSTILE_SITE_KEY","site");vi.stubEnv("CRUX_TURNSTILE_SECRET_KEY","secret");vi.stubEnv("CRUX_PUBLICATION_RATE_SECRET","r".repeat(32));}
 it("fails closed without all configuration",()=>{configure();vi.stubEnv("CRUX_TURNSTILE_SECRET_KEY","");expect(openConfigured()).toBe(false);});
 it("checks action and hostname",async()=>{configure();vi.stubEnv("CRUX_PUBLICATION_HOSTNAMES","crux.good-ship.co.uk");const f=vi.fn();vi.stubGlobal("fetch",f);f.mockResolvedValueOnce(Response.json({success:true,action:"report",hostname:"crux.good-ship.co.uk"}));expect(await verifyChallenge("token","publish")).toBe(false);f.mockResolvedValueOnce(Response.json({success:true,action:"publish",hostname:"wrong.example"}));expect(await verifyChallenge("token","publish")).toBe(false);f.mockResolvedValueOnce(Response.json({success:true,action:"publish",hostname:"crux.good-ship.co.uk"}));expect(await verifyChallenge("token","publish")).toBe(true);});
 it("hashes rather than storing visitor IPs",()=>{configure();const request=new Request("https://example.test",{headers:{"x-vercel-forwarded-for":"192.0.2.1"}});expect(rateIdentity(request)).toMatch(/^[a-f0-9]{64}$/);expect(rateIdentity(request)).not.toContain("192.0.2.1");expect(invitationValid(request)).toBe(false);});
});
