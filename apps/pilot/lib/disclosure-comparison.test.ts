import { describe,it,expect } from "vitest";
import { compareDisclosures } from "./disclosure-comparison";
describe("disclosure comparison",()=>{
 const original={disclosure_level:"public",claims:[{id:"a",statement:"Old"},{id:"b",statement:"Removed"}]};
 it("reports additions, changes and removals",()=>{
  const changes=compareDisclosures(original,{disclosure_level:"public",claims:[{id:"a",statement:"New"},{id:"c",statement:"Added"}]});
  expect(changes.map(c=>c.kind)).toEqual(["changed","removed","added"]);
 });
 it("ignores object key order and rejects mixed disclosure levels",()=>{
  expect(compareDisclosures(original,{disclosure_level:"public",claims:[{statement:"Old",id:"a"},{statement:"Removed",id:"b"}]})).toEqual([]);
  expect(()=>compareDisclosures(original,{...original,disclosure_level:"internal"})).toThrow();
 });
});
