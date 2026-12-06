import type { DiscoveryCandidate, DiscoveryReport } from "@crux/schemas";

/** Technical summary only. Never infer organisational intent, human authority or affected people. */
export function discoveryPrefill(report: DiscoveryReport, candidate: DiscoveryCandidate) {
  const signals = report.signals.filter(s => candidate.signal_refs.includes(s.id));
  const calls = signals.filter(s => s.kind === "model_call" && s.scope_hint !== "shared");
  const paths = [...new Set(calls.flatMap(s => s.evidence.map(e => e.path).filter((p): p is string => Boolean(p))))];
  const technologies = [...new Set(calls.map(s=>s.technology || s.label))];
  const hints = [...new Set(calls.map(s=>s.workflow_hint).filter(Boolean))];
  const purpose = calls.length
    ? "AI is used in the " + (hints.length ? hints.join(", ") : candidate.name) + " workflow via " + technologies.join(", ") + ". Describe what this contributes to the work and why it is used."
    : "";
  const models = signals.filter(s=>s.kind==="provider_configuration" && s.scope_hint==="use" && s.label.startsWith("Configured model: ")).map(s=>({name:s.label.slice("Configured model: ".length),sources:s.evidence.map(e=>({path:e.path,line:e.line}))}));
  return { purpose, paths, technologies, models };
}
