import { describe, expect, it } from "vitest";
import { redactBundle } from "@crux/formats";
import { makeSimpleAIUseRecord } from "../lib/simple-ai-use";
import { appendManualEvidenceWithSource } from "../lib/manual-evidence";
import { portableRecord } from "../lib/portable-record";
import { readDisclosure } from "../lib/read-disclosure";

describe("everyday writing public export", () => {
  it("includes explicitly shared model and evidence, without leaking private material", async () => {
    const draft = makeSimpleAIUseRecord({name:"Blog creation",description:"AI assists research and editing",organisation:"Example",role:"assist",control:"person",consequential:false,peopleAffected:""});
    const model = draft.system_versions[0]!.components[0]!;
    model.model_identifier = {status:"known",value:"GPT 6.2"};
    const first = appendManualEvidenceWithSource(draft,draft.claims[0]!.id,{summary:"Voice transcriptions and document outlines exist",kind:"other",relationship:"qualifies",disclosure:"internal",limitations:["Underlying material is not shared."]}).bundle;
    const working = appendManualEvidenceWithSource(first,first.claims[0]!.id,{summary:"PRIVATE_SENTINEL",kind:"other",relationship:"inconclusive",disclosure:"internal",sourceUri:"https://example.org/private-sentinel"}).bundle;
    const initial = await portableRecord(redactBundle(working,"public"));
    expect(initial.html).not.toContain("GPT 6.2");
    expect(initial.html).not.toContain("Voice transcriptions");
    working.system_versions[0]!.components[0]!.disclosure="public";
    working.evidence[0]!.disclosure="public";
    const exported = await portableRecord(redactBundle(working,"public"));
    const visible = exported.html.split('<section><h2>Provenance</h2>')[0]!;
    expect(visible).toContain("GPT 6.2");
    expect(visible).toContain("Voice transcriptions and document outlines exist");
    expect(visible).toContain("Underlying material is not shared.");
    expect(visible).toContain("Person responsible");
    expect(visible).not.toContain("claim:primary");
    expect(exported.html).not.toContain("PRIVATE_SENTINEL");
    expect(exported.html).not.toContain("private-sentinel");
    const reopened = await readDisclosure(new File([exported.html],"record.html",{type:"text/html"}));
    expect(reopened.digest).toBe(exported.hash);
    expect(reopened.expected).toBe(exported.hash);
    expect(reopened.record).toEqual(JSON.parse(exported.json));
  });
});
