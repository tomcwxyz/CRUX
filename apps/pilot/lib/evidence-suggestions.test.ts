import {describe,it,expect} from "vitest";
import {evidenceSuggestions} from "./evidence-suggestions";
describe("evidence suggestions",()=>{
 it("suggests existing writing artefacts",()=>expect(evidenceSuggestions("Blogs and website content",false).join(" ")).toContain("revision history"));
 it("adds deeper scrutiny only for consequential use",()=>{
  expect(evidenceSuggestions("Funding assessment",true)).toHaveLength(evidenceSuggestions("Funding assessment",false).length+1);
 });
 it("provides useful generic examples",()=>expect(evidenceSuggestions("Other use",false).length).toBeGreaterThan(0));
});
