import { describe, it, expect } from "vitest";
import { makeResponse } from "./record-response";
import { parseResponse, makeReply } from "./response-reply";
describe("response dialogue",()=>{
 const digest="a".repeat(64), responseDigest="b".repeat(64);
 const response=makeResponse(digest,"Reviewer",[{id:"q1",kind:"challenge",target_ref:"claim:one",text:"Please explain."}]);
 const item={contribution_id:"q1",status:"investigating" as const,explanation:"Checking evidence."};
 it("binds imported responses to the original disclosure",()=>{
  expect(parseResponse(response,digest,["claim:one"])).toEqual(response);
  expect(()=>parseResponse(response,responseDigest,["claim:one"])).toThrow();
  expect(()=>parseResponse(response,digest,[])).toThrow();
 });
 it("binds replies to both disclosure and response",()=>{
  const result=makeReply(response,responseDigest,"Owner",[item],"c".repeat(64));
  expect(result.target.disclosure_sha256).toBe(digest);
  expect(result.target.response_sha256).toBe(responseDigest);
  expect(result.revised_disclosure_sha256).toBe("c".repeat(64));
  expect(()=>makeReply(response,responseDigest,"",[], "")).toThrow();
  expect(()=>makeReply(response,responseDigest,"",[{...item,explanation:" "}],"")).toThrow();
  expect(()=>makeReply(response,responseDigest,"",[item],digest)).toThrow();
 });
});
