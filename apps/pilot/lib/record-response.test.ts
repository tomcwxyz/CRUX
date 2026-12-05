import { describe, expect, it } from "vitest";
import { makeResponse, responseText } from "./record-response";
describe("CRUX response", () => {
  const digest = "a".repeat(64);
  const item = {id:"q1",kind:"question" as const,target_ref:"claim:one",text:" What supports this? "};
  it("binds the response to the exact disclosure fingerprint",()=>{
    const response=makeResponse(digest,"",[item]);
    expect(response.target.sha256).toBe(digest);
    expect(response.author).toBeNull();
    expect(response.items[0]?.text).toBe("What supports this?");
    expect(responseText(response)).toContain("claim:one");
    expect(responseText(response)).toContain(digest);
    expect(responseText(response)).toContain("Unsigned");
  });
  it("rejects invalid fingerprints and empty contributions",()=>{
    expect(()=>makeResponse("invalid","",[item])).toThrow();
    expect(()=>makeResponse(digest,"",[])).toThrow();
    expect(()=>makeResponse(digest,"",[{...item,text:" "}])).toThrow();
  });
});
