import {describe,it,expect} from "vitest";
import {parsePortableBundle,redactBundle} from "@crux/formats";
import fundingJson from "../../../examples/funding-review/crux.json";
import {portableRecord} from "./portable-record";
import {portableEmbed} from "./portable-embed";
describe("shared process-first portable presentation",()=>{
 it("preserves the disclosed process and handoff across full and compact forms",async()=>{
  const bundle=parsePortableBundle(fundingJson as unknown);
  const record=redactBundle(bundle,"public");
  const full=await portableRecord(record),embed=await portableEmbed(record);
  for(const html of [full.html,embed.fragment]){
   expect(html).toContain("The process at a glance");
   expect(html).toContain("How the work happens");
   expect(html).toContain("AI stops here");
   expect(html).toContain("Who decides or acts");
   expect(html).toContain("How do we know?");
   expect(html).toContain("What the organisation declares");
   expect(html).toContain("What the visible evidence says");
   expect(html).toContain("What still needs an answer");
   expect(html.indexOf("How the work happens")).toBeLessThan(html.indexOf("SAYS"));
   expect(html).not.toContain(bundle.ai_uses[0]!.purpose);
   expect(html).not.toContain("<script");
  }
  expect(full.hash).toBe(embed.hash);
  expect(full.json).toBe(embed.json);
 });
});