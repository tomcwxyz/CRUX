import {describe,it,expect} from "vitest";
import {readLocalPublication,rememberLocalPublication,forgetLocalPublication} from "./local-publication";
describe("local publishing management",()=>{
 it("isolates saved record credentials and permits explicit forgetting",()=>{
  const values=new Map<string,string>();
  const storage={getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v);},removeItem:(k:string)=>{values.delete(k);}};
  const p={id:"a".repeat(32),key:"b".repeat(64),version:1,fingerprint:"c".repeat(64)};
  expect(readLocalPublication(storage,"first")).toBeNull();
  rememberLocalPublication(storage,"first",p);
  expect(readLocalPublication(storage,"first")).toEqual(p);
  expect(readLocalPublication(storage,"second")).toBeNull();
  forgetLocalPublication(storage,"first");
  expect(readLocalPublication(storage,"first")).toBeNull();
 });
});