import {describe,it,expect} from "vitest";
import {redactBundle} from "@crux/formats";
import {makeSimpleAIUseRecord} from "./simple-ai-use";
import {publicInput,boundedJson,checkReviewedFingerprint,MAX_PUBLICATION_BYTES} from "./publication-input";
import {sha256} from "./portable-record";
const fixture=()=>makeSimpleAIUseRecord({name:"Test",description:"Drafting text",organisation:"Synthetic",role:"assist",control:"person",consequential:false,peopleAffected:"",models:"PRIVATE_SENTINEL"});
describe("publication boundary",()=>{
 it("accepts an explicitly projected public record",async()=>{
 const record=redactBundle(fixture(),"public");
 expect(publicInput(record)).toEqual(record);
 expect(JSON.stringify(record)).not.toContain("PRIVATE_SENTINEL");
 await checkReviewedFingerprint(record,await sha256(JSON.stringify(record,null,2)));
 await expect(checkReviewedFingerprint(record,"0".repeat(64))).rejects.toThrow();
 });
 it("rejects private bundles, private projections and malformed fields",()=>{
 expect(()=>publicInput(fixture())).toThrow();
 expect(()=>publicInput(redactBundle(fixture(),"internal"))).toThrow();
 const record=redactBundle(fixture(),"public");
 expect(()=>publicInput({...record,unexpected:"private"})).toThrow();
 expect(()=>publicInput({...record,ai_uses:record.ai_uses.map(a=>({...a,purpose:"PRIVATE_SENTINEL"}))})).toThrow();
 expect(()=>publicInput({...record,claims:[{statement:"Test",disclosure:"internal"}]})).toThrow();
 expect(()=>publicInput({...record,evidence:[{summary:"Test",kind:"other",limitations:42}]})).toThrow();
 });
 it("rejects oversized requests",async()=>{
 await expect(boundedJson(new Request("https://example.test",{method:"POST",body:JSON.stringify("x".repeat(MAX_PUBLICATION_BYTES))}))).rejects.toThrow("512 KiB");
 });
});
