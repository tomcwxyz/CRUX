import {describe,it,expect} from "vitest";
import {redactBundle} from "@crux/formats";
import {makeSimpleAIUseRecord} from "./simple-ai-use";
import {portableEmbed} from "./portable-embed";
describe("portable embed",()=>{
 it("contains only disclosed content and escapes markup",async()=>{
 const bundle=makeSimpleAIUseRecord({name:"Blog <script>",description:"Writing with assistance",organisation:"Example",role:"assist",control:"person",consequential:false,peopleAffected:"",models:"PRIVATE_MODEL_SENTINEL"});
 const result=await portableEmbed(redactBundle(bundle,"public"));
 expect(result.fragment).toContain("Blog &lt;script&gt;");
 expect(result.fragment).not.toContain("<script>");
 expect(result.fragment).not.toContain("PRIVATE_MODEL_SENTINEL");
 expect(result.json).not.toContain("PRIVATE_MODEL_SENTINEL");
 expect(result.fragment).toContain(result.hash);
 expect(result.fragment).toContain("<details>");
 await expect(portableEmbed(redactBundle(bundle,"internal"))).rejects.toThrow("Only public");
 });
});
