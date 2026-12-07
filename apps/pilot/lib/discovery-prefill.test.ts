import {describe,it,expect} from "vitest";
import {discoverAIFromSourceSnapshot,suggestAIUseCandidates} from "@crux/core";
import {discoveryPrefill} from "./discovery-prefill";
describe("discovery context",()=>{
 it("finds scoped configured models without copying prompt content",()=>{
  const report=discoverAIFromSourceSnapshot({provider:"test",label:"example",files:[
   {path:"server/soundings/ask/orchestrator.py",content:'import anthropic\nclient.messages.create(model="claude-sonnet-4-6", messages=[{"content":"PRIVATE_PROMPT_SENTINEL"}])'},
   {path:"server/classify/worker.py",content:'import openai\nclient.responses.create(model="gpt-5.6", input="PRIVATE_INPUT_SENTINEL")'}
  ]});
  const candidates=suggestAIUseCandidates(report);
  const ask=candidates.find(c=>c.observed.workflow_hints.includes("ask"))!;
  const suggestion=discoveryPrefill(report,ask);
  expect(suggestion.models.map(m=>m.name)).toEqual(["claude-sonnet-4-6"]);
  expect(suggestion.paths).toContain("server/soundings/ask/orchestrator.py");
  expect(JSON.stringify(report)).not.toContain("PRIVATE_PROMPT_SENTINEL");
  expect(JSON.stringify(report)).not.toContain("PRIVATE_INPUT_SENTINEL");
 });
});
