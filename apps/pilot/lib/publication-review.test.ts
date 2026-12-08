import {describe,it,expect} from "vitest";
import {redactBundle} from "@crux/formats";
import {makeSimpleAIUseRecord} from "./simple-ai-use";
import {sameDisclosure} from "./publication-review";
describe("publication preview freshness",()=>{
 it("blocks stale selection and allows unchanged disclosure with a different snapshot timestamp",()=>{
  const record=redactBundle(makeSimpleAIUseRecord({name:"Synthetic",description:"AI helps research",organisation:"Test",role:"assist",control:"person",consequential:false,peopleAffected:""}),"public");
  const reviewed=JSON.stringify(record);
  expect(sameDisclosure(reviewed,{...record,generated_at:"2026-01-01T00:00:00Z"})).toBe(true);
  expect(sameDisclosure(reviewed,{...record,claims:[]})).toBe(false);
  expect(sameDisclosure("",record)).toBe(false);
 });
});