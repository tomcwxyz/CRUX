"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { buildObservationPatchProposal, buildObservationPlan, createDiscoveryDeclaration, discoveryConnectors, suggestAIUseCandidates } from "@crux/core";
import { DiscoveryReportSchema, type DiscoveryQuestion } from "@crux/schemas";
import { portableBundleFromDiscoveryDeclaration, type CruxPortableBundle } from "@crux/formats";
import { actionControlLabel, actionControlOptions } from "../lib/labels";
import { savePendingReviewRecord, takePendingConnection } from "../lib/connection-handoff";
import { buildReaderModel } from "../lib/reader-model";
import { discoveryPrefill } from "../lib/discovery-prefill";
import { SimpleUseCard } from "./simple-use-card";
import openRecsJson from "../../../examples/discovery/open-recs.json";

type Stage = "connect" | "discover" | "confirm" | "observe";

type PatchReadiness =
  | {
      status: "ready";
      title: string;
      branch_name: string;
      checked_ref: string;
      changes: Array<{ path: string; mode: "create" | "update"; purpose: string }>;
    }
  | { status: "blocked"; reason: string }
  | { status: "error"; reason: string };

type PullRequestState =
  | {
      status: "created";
      pull_request_number: number;
      pull_request_url: string;
      branch: string;
      base_sha: string;
    }
  | {
      status: "existing_review";
      pull_request_number: number;
      pull_request_url: string;
      branch: string;
    }
  | { status: "blocked"; code: string; reason: string }
  | { status: "error"; reason: string };

const questionCopy: Record<DiscoveryQuestion, string> = {
  purpose: "What is this AI use for?",
  people_affected: "Who can be affected by it?",
  authority: "Who decides what happens next?",
  challenge_route: "How can someone question or challenge a consequential outcome?",
  action_limits: "What is the AI allowed to cause or do?",
};

const sources = discoveryConnectors;


const styles = `
.discovery{overflow:hidden}.steps{display:grid;grid-template-columns:repeat(4,1fr);border-bottom:1px solid var(--line)}.step{padding:14px 16px;border-right:1px solid var(--line);background:rgba(255,255,255,.16)}.step:last-child{border-right:0}.step.on{background:var(--chalk);box-shadow:inset 0 -3px 0 var(--rust)}.step span{display:block;font-size:9px;font-weight:900;letter-spacing:.13em;text-transform:uppercase;color:var(--muted)}.step strong{display:block;font-family:Georgia,'Times New Roman',serif;font-size:17px;font-weight:400;margin-top:4px}.disc-canvas{padding:clamp(22px,4vw,46px);background:rgba(255,253,248,.72)}.disc-head{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(250px,.75fr);gap:28px;align-items:start}.disc-head h2{font-family:Georgia,'Times New Roman',serif;font-size:clamp(36px,5vw,60px);font-weight:400;line-height:1;letter-spacing:-.04em;margin:5px 0 12px}.disc-head p{color:var(--muted);font-size:15px;line-height:1.55;margin:0}.principle{border-left:3px solid var(--rust);padding-left:14px;color:var(--muted);font-size:13px;line-height:1.5}.source-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:24px}.source-card{border:1px solid var(--line);border-radius:18px;padding:18px;background:rgba(255,255,255,.36);text-align:left}.source-card strong{display:block;font-family:Georgia,'Times New Roman',serif;font-size:21px;font-weight:400}.source-card span{display:block;color:var(--muted);font-size:12px;line-height:1.45;margin-top:6px}.source-card.active{border:2px solid rgba(64,88,74,.45);background:rgba(64,88,74,.04)}.connect-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:18px;padding:14px 16px;border:1px solid var(--line);border-radius:16px;background:var(--chalk)}.connected{display:flex;gap:9px;align-items:center}.dot{width:9px;height:9px;border-radius:50%;background:var(--moss)}.found{margin-top:23px;display:flex;justify-content:space-between;gap:14px;align-items:end}.found h3{font-family:Georgia,'Times New Roman',serif;font-size:26px;font-weight:400;margin:3px 0}.candidate-list{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.candidate-pill{border:1px solid var(--line);border-radius:999px;padding:9px 12px;background:rgba(255,255,255,.34);cursor:pointer;text-align:left}.candidate-pill.on{background:var(--moss);border-color:var(--moss);color:var(--chalk)}.candidate-pill strong{font-size:12px}.candidate-pill small{display:block;font-size:9px;opacity:.72;margin-top:2px;text-transform:uppercase;letter-spacing:.08em}.candidate{margin-top:14px;border:1px solid var(--line);border-radius:22px;background:var(--chalk);overflow:hidden}.candidate-top{padding:22px 22px 18px;display:flex;justify-content:space-between;gap:16px;align-items:start}.candidate h3{font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:400;margin:4px 0 6px}.eyebrow2{font-size:9px;font-weight:900;letter-spacing:.13em;text-transform:uppercase;color:var(--rust)}.confidence{font-size:10px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;padding:6px 9px;border-radius:999px;background:rgba(64,88,74,.09);color:var(--moss)}.split{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--line)}.split>div{padding:20px}.split>div+div{border-left:1px solid var(--line)}.split h4{font-family:Georgia,'Times New Roman',serif;font-size:21px;font-weight:400;margin:0 0 12px}.signal{display:flex;gap:9px;padding:10px 0;border-top:1px solid var(--line)}.signal:first-of-type{border-top:0}.mark{width:25px;height:25px;border-radius:50%;display:grid;place-items:center;flex:0 0 25px;background:rgba(64,88,74,.09);color:var(--moss);font-weight:900}.signal strong{display:block;font-size:13px}.signal small{display:block;color:var(--muted);line-height:1.35;margin-top:3px}.unknown{display:flex;gap:9px;padding:9px 0;color:var(--muted);font-size:13px;line-height:1.4}.unknown b{font-weight:900;color:var(--rust)}.choice-row{display:flex;gap:8px;flex-wrap:wrap;padding:18px 22px;border-top:1px solid var(--line);background:rgba(255,255,255,.25)}.confirm{margin-top:22px;border:1px solid rgba(168,76,50,.28);border-radius:22px;padding:22px;background:rgba(168,76,50,.035)}.confirm-grid{display:grid;grid-template-columns:1fr 1fr;gap:13px;margin-top:16px}.field{display:grid;gap:6px}.field.full{grid-column:1/-1}.field label{font-size:11px;font-weight:800}.field input,.field select,.field textarea{width:100%;border:1px solid var(--line);border-radius:13px;background:var(--chalk);padding:11px 12px;font:inherit}.field textarea{min-height:82px;resize:vertical}.why{font-size:11px;color:var(--muted);line-height:1.4}.ready{margin-top:22px;border-radius:22px;background:var(--moss);color:var(--chalk);padding:24px}.ready h3{font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:400;margin:3px 0 8px}.ready p{max-width:720px;line-height:1.55;color:rgba(255,255,255,.82)}.observe-plan{margin-top:18px;border:1px solid rgba(255,255,255,.24);border-radius:18px;padding:18px;background:rgba(255,255,255,.07)}.observe-plan h4{font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:400;margin:0 0 8px}.observe-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}.observe-box{border-top:1px solid rgba(255,255,255,.22);padding-top:11px}.observe-box strong{display:block;font-size:10px;letter-spacing:.1em;text-transform:uppercase;margin-bottom:6px}.observe-box span{display:block;font-size:12px;line-height:1.45;color:rgba(255,255,255,.76)}.patch-proposal{margin-top:14px;padding:15px;border-radius:14px;background:rgba(0,0,0,.14);font-size:12px;line-height:1.5}.patch-proposal code{display:block;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0;padding:10px;border-radius:10px;background:rgba(0,0,0,.18);font-size:11px}.patch-list{display:grid;gap:5px;margin-top:10px;color:rgba(255,255,255,.78)}.observe-action{margin-top:18px;border:1px solid rgba(255,255,255,.28);border-radius:18px;padding:20px;background:rgba(255,255,255,.1)}.observe-action h4{font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:400;margin:4px 0 8px}.observe-action p{margin:0;color:rgba(255,255,255,.82)}.observe-status{display:flex;align-items:flex-start;gap:10px;margin-top:14px;padding:12px 14px;border-radius:13px;background:rgba(0,0,0,.12);font-size:12px;line-height:1.45}.observe-status b{font-size:16px;line-height:1}.technical-toggle{margin-top:14px}.technical-toggle summary{cursor:pointer;font-size:11px;color:rgba(255,255,255,.72);text-decoration:underline;text-underline-offset:3px}.flow{display:flex;align-items:center;gap:8px;margin-top:18px;overflow-x:auto}.flow-node{min-width:145px;border:1px solid rgba(255,255,255,.3);border-radius:15px;padding:13px 15px}.flow-node span{display:block;font-size:9px;font-weight:900;letter-spacing:.12em;text-transform:uppercase;opacity:.7}.flow-node strong{display:block;font-family:Georgia,'Times New Roman',serif;font-size:17px;font-weight:400;margin-top:5px}.arrow{opacity:.6}.detail{margin-top:14px;font-size:12px;color:var(--muted)}.not-sure{margin:0 22px 18px;border-left:3px solid var(--unknown);padding:12px 14px;background:rgba(119,120,111,.07);font-size:13px;line-height:1.5;color:var(--muted)}@media(max-width:760px){.steps,.source-grid,.split,.confirm-grid,.disc-head{grid-template-columns:1fr}.step{border-right:0;border-bottom:1px solid var(--line)}.split>div+div{border-left:0;border-top:1px solid var(--line)}.field.full{grid-column:auto}}

.disc-canvas{padding:clamp(16px,3vw,28px)}.disc-head{display:block}.disc-head h2{font-size:clamp(26px,3vw,36px);letter-spacing:-.025em;line-height:1.15}.disc-head .principle{display:none}.found{margin-top:12px}.found h3{font-size:24px}.candidate{border-radius:12px;margin-top:12px}.candidate-top{padding:16px;align-items:center;flex-wrap:wrap}.candidate h3{font-size:25px}.candidate-top .detail{margin-top:4px}.confidence{border-radius:4px;letter-spacing:0;text-transform:none;font-size:11px;font-weight:500;background:transparent;border:1px solid var(--line);color:var(--muted)}.candidate-list{gap:6px}.candidate-pill{border-radius:6px;padding:9px 12px}.candidate-pill small{letter-spacing:0;text-transform:none;font-size:11px}.split>div{padding:16px;min-width:0}.split h4{font-size:19px;margin-bottom:8px}.signal .mark{background:none;border-radius:0;width:16px;flex-basis:16px}.signal>div{min-width:0;overflow-wrap:anywhere}.signal small{font-size:12px}.unknown{font-size:14px;padding:6px 0}.choice-row{padding:14px 16px;align-items:center}.confirm{margin-top:14px;border:1px solid var(--line);border-radius:12px;background:var(--chalk);padding:clamp(14px,3vw,22px)}.confirm-grid{gap:18px}.field label{font-size:13px}.field input,.field select,.field textarea{border-radius:6px}.field .why{font-size:12px;overflow-wrap:anywhere}.ready{background:var(--moss);border-radius:12px;padding:clamp(16px,3vw,24px)}.steps{grid-template-columns:repeat(4,minmax(0,1fr))}.step{padding:10px 12px}.step strong{display:none}.step span{font-size:11px;letter-spacing:0}.discovery .tech-evidence{margin-top:10px}.discovery .tech-evidence summary{font-size:13px;cursor:pointer;color:var(--muted)}
@media(max-width:760px){.steps{grid-template-columns:repeat(4,minmax(0,1fr))}.step{padding:8px 4px;text-align:center}.step span{font-size:10px}.candidate-top{gap:6px}.split>div{padding:14px}.choice-row{padding:12px 14px}}
`;

type DiscoveryOnboardingProps = {
  reportData?: unknown;
  connectionName?: string;
  connectionMeta?: string;
  initialStage?: Stage;
  showConnectorChoices?: boolean;
  githubInstallationId?: number | undefined;
  githubUserCanWrite?: boolean | undefined;
  onReviewConfirmedUse?: (bundle: CruxPortableBundle) => void;
};

export function DiscoveryOnboarding({
  reportData = openRecsJson,
  connectionName = "Open Recommendations Local",
  connectionMeta = "GitHub · scanned by Ship Check · metadata-only discovery",
  initialStage = "connect",
  showConnectorChoices = true,
  githubInstallationId,
  githubUserCanWrite = false,
  onReviewConfirmedUse,
}: DiscoveryOnboardingProps = {}) {
  const router = useRouter();
  const report = useMemo(() => DiscoveryReportSchema.parse(reportData), [reportData]);
  const candidates = useMemo(() => suggestAIUseCandidates(report), [report]);
  const firstCandidate = candidates[0];
  const [selectedCandidateId, setSelectedCandidateId] = useState(firstCandidate?.id ?? "");
  const candidate = candidates.find((item) => item.id === selectedCandidateId) ?? firstCandidate;
  const [stage, setStage] = useState<Stage>(initialStage);
  const [organisationName, setOrganisationName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [affected, setAffected] = useState("");
  const [consequential, setConsequential] = useState("");
  const [power, setPower] = useState("");
  const [actionControl, setActionControl] = useState("");
  const [decisionAuthority, setDecisionAuthority] = useState("");
  const [handoffName, setHandoffName] = useState<string | null>(null);
  const [handoffError, setHandoffError] = useState("");
  const [notSure, setNotSure] = useState(false);
  const [showPatch, setShowPatch] = useState(false);
  const [patchReadiness, setPatchReadiness] = useState<PatchReadiness | null>(null);
  const [checkingPatch, setCheckingPatch] = useState(false);
  const [creatingPullRequest, setCreatingPullRequest] = useState(false);
  const [pullRequestState, setPullRequestState] = useState<PullRequestState | null>(null);
  useEffect(() => {
    const pending = takePendingConnection();
    if (!pending) return;
    setHandoffName(pending.name || pending.description.slice(0, 80));
    setOrganisationName(pending.organisation);
    setPurpose(pending.description);
    setAffected(pending.peopleAffected);
    setConsequential(pending.consequential ? "yes" : "no");
    setPower(pending.role === "assist" ? "suggest" : pending.role === "recommend" ? "recommend" : pending.role === "decide" ? "decide" : pending.role === "act" ? "act" : "");
    setActionControl("");
    setDecisionAuthority(pending.control === "person" ? "human" : pending.control === "unsure" ? "unknown" : pending.control);
    setStage("discover");
  }, []);
  const observationPlan = useMemo(
    () => candidate ? buildObservationPlan(report, candidate) : null,
    [report, candidate],
  );
  const patchProposal = useMemo(
    () => candidate ? buildObservationPatchProposal(report, candidate) : null,
    [report, candidate],
  );
  const canConfirm =
    Boolean(organisationName.trim() && purpose.trim() && power && consequential) &&
    (power === "act" ? Boolean(actionControl) : Boolean(decisionAuthority));
  const declaration = useMemo(() => {
    if (!candidate || !canConfirm) return null;
    return createDiscoveryDeclaration({
      report,
      candidate,
      confirmation: {
        organisation_name: organisationName.trim(),
        purpose: purpose.trim(),
        people_affected: affected
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        consequential: consequential === "yes",
        power: power as "suggest" | "recommend" | "decide" | "act",
        ...(power !== "act"
          ? { decision_authority: decisionAuthority as "human" | "rule" | "ai" | "unknown" }
          : {}),
        ...(power === "act"
          ? { action_control: actionControl as "human_approval" | "rule_bounded" | "automatic_bounded" }
          : {}),
      },
    });
  }, [report, candidate, canConfirm, organisationName, purpose, affected, consequential, power, actionControl, decisionAuthority]);

  const confirmedBundle = useMemo(() => {
    if (!declaration || !candidate) return null;
    const bundle=portableBundleFromDiscoveryDeclaration(declaration);
    const models=discoveryPrefill(report,candidate).models;
    const version=bundle.system_versions[0];
    if(version) models.forEach((model,index)=>version.components.push({id:"component:configured-model-"+(index+1),kind:"model",name:"Configured model (source scan)",model_identifier:{status:"known",value:model.name},externally_provided:true,disclosure:"internal",external_refs:[]}));
    return bundle;
  }, [declaration,report,candidate]);
  const confirmedModel = useMemo(
    () => confirmedBundle ? buildReaderModel({ kind: "working", bundle: confirmedBundle }) : null,
    [confirmedBundle],
  );

  if (!candidate) return null;

  const stageIndex = { connect: 0, discover: 1, confirm: 2, observe: 3 }[stage];
  const goDiscover = () => setStage("discover");
  const suggestion = discoveryPrefill(report, candidate);
  const goConfirm = () => setStage("confirm");
  const repositoryName = (() => {
    if (report.source.external_ref) {
      try {
        const url = new URL(report.source.external_ref);
        return url.hostname === "github.com"
          ? url.pathname.replace(/^\//, "").replace(/\/$/, "")
          : "";
      } catch {
        return "";
      }
    }
    return report.source.label.split("#")[0] ?? "";
  })();
  const checkExactPatch = async () => {
    if (
      !declaration ||
      patchProposal?.generation.state !== "adapter_available" ||
      !repositoryName
    ) {
      return;
    }
    setCheckingPatch(true);
    setPatchReadiness(null);
    try {
      const response = await fetch("/api/github/observation-patch/preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          repository: repositoryName,
          ...(githubInstallationId
            ? { installation_id: githubInstallationId }
            : {}),
          adapter_id: patchProposal.generation.adapter_id,
          system_version_ref: declaration.system_version_ref,
        }),
      });
      const result = (await response.json()) as {
        ok: boolean;
        message?: string;
        patch?: PatchReadiness;
      };
      if (!response.ok || !result.ok || !result.patch) {
        throw new Error(result.message ?? "CRUX could not check the repository patch.");
      }
      setPatchReadiness(result.patch);
    } catch (error) {
      setPatchReadiness({
        status: "error",
        reason: error instanceof Error ? error.message : "CRUX could not check the repository patch.",
      });
    } finally {
      setCheckingPatch(false);
    }
  };
  const goObserve = () => {
    if (!declaration) return;
    setStage("observe");
    if (
      patchProposal?.generation.state === "adapter_available" &&
      repositoryName
    ) {
      void checkExactPatch();
    }
  };
  const createDraftPullRequest = async () => {
    if (
      !declaration ||
      !githubInstallationId ||
      !repositoryName ||
      patchReadiness?.status !== "ready" ||
      patchProposal?.generation.state !== "adapter_available"
    ) {
      return;
    }

    setCreatingPullRequest(true);
    setPullRequestState(null);
    try {
      const response = await fetch("/api/github/observation-patch/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          repository: repositoryName,
          installation_id: githubInstallationId,
          adapter_id: patchProposal.generation.adapter_id,
          system_version_ref: declaration.system_version_ref,
        }),
      });
      const result = (await response.json()) as {
        ok: boolean;
        message?: string;
        result?: PullRequestState;
      };
      if (!response.ok || !result.ok || !result.result) {
        throw new Error(result.message ?? "CRUX could not create the draft pull request.");
      }
      setPullRequestState(result.result);
    } catch (error) {
      setPullRequestState({
        status: "error",
        reason: error instanceof Error ? error.message : "CRUX could not create the draft pull request.",
      });
    } finally {
      setCreatingPullRequest(false);
    }
  };
  const reviewConfirmedUse = () => {
    if (!confirmedBundle) return;
    try {
      if (onReviewConfirmedUse) {
        // The parent reviews an exact-version record. Nothing discovered
        // silently inherits the earlier draft's evidence or observations.
        onReviewConfirmedUse(confirmedBundle);
      } else {
        savePendingReviewRecord(confirmedBundle);
        router.push("/author");
      }
      setHandoffError("");
    } catch (error) {
      setHandoffError(error instanceof Error ? error.message : "Could not transfer this draft. Download it instead.");
    }
  };

  const downloadDraft = () => {
    if (!declaration) return;
    const bundle = portableBundleFromDiscoveryDeclaration(declaration);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `crux-${candidate.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ai-use"}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const selectCandidate = (id: string) => {
    setSelectedCandidateId(id);
    setOrganisationName("");
    setPurpose("");
    setAffected("");
    setConsequential(handoffName ? consequential : "");
    setPower(handoffName ? power : "");
    setActionControl("");
    setDecisionAuthority(handoffName ? decisionAuthority : "");
    setNotSure(false);
    setShowPatch(false);
    setPatchReadiness(null);
    setPullRequestState(null);
    setStage("discover");
  };

  return (
    <section className="workbench discovery">
      <style>{styles}</style>
      {!onReviewConfirmedUse && <div className="steps">
        {[
          ["Connect", "Where AI already lives"],
          ["Discover", "CRUX notices what is there"],
          ["Confirm", "You add what code cannot know"],
          ["Observe", "Keep it connected to reality"],
        ].map(([label, copy], index) => (
          <div className={`step ${index === stageIndex ? "on" : ""}`} key={label}>
            <span>0{index + 1} · {label}</span>
            <strong>{copy}</strong>
          </div>
        ))}
      </div>}

      <div className="disc-canvas">
        {stage === "connect" && <div className="disc-head"><h2>Connect a project</h2><p>Find technical evidence of AI use.</p></div>}

        {stage === "connect" && (
          <>
            {showConnectorChoices && <div className="source-grid">
              {sources.map((source, index) => (
                <button className={`source-card ${index === 0 ? "active" : ""}`} key={source.id} type="button" onClick={source.maturity === "prototype" ? goDiscover : undefined} disabled={source.maturity !== "prototype"} aria-disabled={source.maturity !== "prototype"}>
                  <strong>{source.name}</strong><span>{source.description}</span><div className="detail">{source.maturity === "prototype" ? "Available in this pilot" : "Planned connector"}</div>
                </button>
              ))}
            </div>}
            <div className="connect-row">
              <div className="connected"><span className="dot"/><div><strong>{connectionName}</strong><div className="detail">{connectionMeta}</div></div></div>
              <button className="btn primary" type="button" onClick={goDiscover}>See what CRUX found</button>
            </div>
          </>
        )}

        {(stage === "discover" || stage === "confirm") && (
          <>
            <div className="found">
              <div>
                
                <h3>{candidates.length} possible AI {candidates.length === 1 ? "use" : "uses"}</h3>
                <div className="detail">Choose a workflow to review.</div>
              </div>
            </div>
            <div className="candidate-list" aria-label="Discovered AI uses">
              {candidates.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`candidate-pill ${item.id === candidate.id ? "on" : ""}`}
                  onClick={() => selectCandidate(item.id)}
                >
                  <strong>{item.name}</strong>
                  <small>{item.confidence} confidence</small>
                </button>
              ))}
            </div>
            <div className="candidate">
              <div className="candidate-top">
                <div><h3>{candidate.name}</h3></div>
                <span className="confidence">{candidate.confidence} confidence</span>
              </div>
              <div className="split">
                <div>
                  <h4>Technical evidence</h4>
                  {candidate.signal_refs.slice(0, 6).map((ref) => {
                    const signal = report.signals.find((item) => item.id === ref);
                    if (!signal) return null;
                    return <div className="signal" key={ref}><span className="mark">✓</span><div><strong>{signal.label}</strong><small>{signal.evidence[0]?.path ?? report.source.label}</small></div></div>;
                  })}
                </div>
                <div>
                  <h4>To confirm</h4>{suggestion.models.length>0 && <p className="detail">Configured model candidates: {suggestion.models.map(m=>m.name).join(", ")}. Runtime selection may differ. These remain private in the draft.</p>}
                  {candidate.unanswered.map((question) => <div className="unknown" key={question}><b>○</b><span>{questionCopy[question]}</span></div>)}
                  
                </div>
              </div>
              {stage === "discover" && <div className="choice-row"><button className="btn primary" type="button" onClick={goConfirm}>Review this AI use</button><button className="btn ghost" type="button" onClick={() => setNotSure(true)}>Not sure yet</button></div>}
              {stage === "discover" && notSure && <div className="not-sure" role="status">That's fine — nothing has been recorded. Unknown is a useful answer in CRUX. Come back when you know, or ask someone who works with this part of the system.</div>}
            </div>

            {stage === "confirm" && (
              <div className="confirm">
                
                <h3 style={{fontFamily:"Georgia, 'Times New Roman', serif",fontSize:24,fontWeight:400,margin:"5px 0 6px"}}>Confirm {candidate.name}</h3>
                {handoffName ? <p className="detail">We brought your description of “{handoffName}”. Check that this discovered workflow is the same use before confirming. Your earlier evidence is not automatically attached.</p> : null}
                <div className="confirm-grid">
                  <div className="field full"><label>Which organisation is using this?</label><input value={organisationName} onChange={(event)=>setOrganisationName(event.target.value)} placeholder="Organisation name"/><div className="why">A repository owner or account name is not treated as organisational identity.</div></div>
                  <div className="field full"><label>What is this AI use for?</label>{suggestion.purpose && <div className="why"><strong>Suggested technical starting point</strong><p>{suggestion.purpose}</p><p>Source: {suggestion.paths.join(", ") || "Scoped model-call signals"}</p><button className="btn ghost" type="button" onClick={()=>{if(!purpose.trim()||window.confirm("Replace your current purpose with this technical starting point?"))setPurpose(suggestion.purpose.replace(" Describe what this contributes to the work and why it is used.",""));}}>Use as starting point</button></div>}<textarea value={purpose} onChange={(event)=>setPurpose(event.target.value)} placeholder="For example: help staff extract recommendations from reports so they can review and track them."/><div className="why">Confirm the organisational purpose yourself. Technical suggestions are not verified descriptions of intent.</div></div>
                  <div className="field"><label>Who can be affected by it?</label><input value={affected} onChange={(event)=>setAffected(event.target.value)} placeholder="Comma-separated, e.g. staff, report authors"/></div>
                  <div className="field"><label>Could it materially affect a person, service, opportunity or entitlement?</label><select value={consequential} onChange={(event)=>setConsequential(event.target.value)}><option value="">Choose…</option><option value="no">No</option><option value="yes">Yes</option></select></div>
                  <div className="field"><label>What can the AI do here?</label><select value={power} onChange={(event)=>setPower(event.target.value)}><option value="">Choose…</option><option value="suggest">Suggest</option><option value="recommend">Recommend</option><option value="decide">Decide</option><option value="act">Act</option></select><div className="why">This maps plain language to CRUX influence/agency underneath.</div></div>
                  {power !== "act" && <div className="field"><label>Who decides what happens next?</label><select value={decisionAuthority} onChange={(event)=>setDecisionAuthority(event.target.value)}><option value="">Choose…</option><option value="human">A person</option><option value="rule">A set rule</option><option value="ai">AI</option><option value="unknown">Not sure yet</option></select></div>}
                  {power === "act" && <div className="field"><label>Before the AI action takes effect…</label><select value={actionControl} onChange={(event)=>setActionControl(event.target.value)}><option value="">Choose…</option>{actionControlOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>}
                </div>
                <div className="choice-row" style={{paddingLeft:0,paddingRight:0,paddingBottom:0,background:"transparent",borderTop:0}}><button className="btn primary" type="button" onClick={goObserve} disabled={!canConfirm}>Confirm this AI use</button><button className="btn ghost" type="button" onClick={()=>setStage("discover")}>Back to discovery</button></div>
              </div>
            )}
          </>
        )}

        {stage === "observe" && (
          <div className="ready">
            <div className="eyebrow2" style={{color:"rgba(255,255,255,.72)"}}>Confirmed</div>
            <h3>Keep {candidate.name} connected to what actually happens.</h3>
            <p>This is what you confirmed. Runtime checks are the next step — no connection is live until a reviewed observation hook is installed and configured.</p>
            {confirmedModel && <div style={{ marginTop: 20, marginBottom: 20 }}>
              <SimpleUseCard model={confirmedModel} note="Not connected yet. A proposed code change is not a live connection."
                actions={<>
                  <button className="btn primary" type="button" onClick={reviewConfirmedUse}>Review your explanation →</button>
                  <button className="btn" type="button" onClick={downloadDraft}>Save record</button>
                </>} />
              {handoffError ? <p role="alert" className="error-box">{handoffError}</p> : null}
            </div>}

            {observationPlan && patchProposal?.generation.state === "adapter_available" && (
              <div className="observe-action">
                <div className="eyebrow2" style={{color:"rgba(255,255,255,.7)"}}>CRUX can set this up</div>
                <h4>A small reviewable change is available.</h4>
                <p>CRUX has a tested observation hook for this exact workflow. It records {observationPlan.metadata.join(", ")}. It does not send {observationPlan.excluded_content.join(", ")}.</p>

                {checkingPatch && (
                  <div className="observe-status"><b>○</b><span>Checking the current repository before offering any change…</span></div>
                )}

                {patchReadiness?.status === "ready" && !pullRequestState && (
                  <>
                    <div className="observe-status"><b>✓</b><span>The current repository still matches the tested change. CRUX will re-check it again before writing anything.</span></div>
                    {githubInstallationId && githubUserCanWrite ? (
                      <div className="choice-row" style={{paddingLeft:0,paddingRight:0,paddingBottom:0,background:"transparent",borderTop:0}}>
                        <button className="btn" type="button" onClick={() => void createDraftPullRequest()} disabled={creatingPullRequest}>
                          {creatingPullRequest ? "Preparing review PR…" : "Create review PR"}
                        </button>
                        <span style={{fontSize:11,color:"rgba(255,255,255,.72)",alignSelf:"center"}}>One reviewable change. CRUX will not merge it.</span>
                      </div>
                    ) : githubInstallationId ? (
                      <div className="observe-status"><b>○</b><span>This GitHub connection can inspect the repository but cannot create a review branch. Reconnect GitHub with repository write access when you want CRUX to prepare the change.</span></div>
                    ) : (
                      <div className="observe-status"><b>○</b><span>The exact change is ready. Connect this repository through GitHub to let CRUX prepare it as a review PR; nothing is written from a public scan.</span></div>
                    )}
                  </>
                )}

                {pullRequestState?.status === "created" && (
                  <div className="observe-status"><b>✓</b><span>Draft PR #{pullRequestState.pull_request_number} is ready for review. <a href={pullRequestState.pull_request_url} target="_blank" rel="noreferrer" style={{color:"inherit",textDecoration:"underline"}}>Open it on GitHub</a>. CRUX has not merged it.</span></div>
                )}
                {pullRequestState?.status === "existing_review" && (
                  <div className="observe-status"><b>✓</b><span>This observation change is already under review in PR #{pullRequestState.pull_request_number}. <a href={pullRequestState.pull_request_url} target="_blank" rel="noreferrer" style={{color:"inherit",textDecoration:"underline"}}>Open the existing review</a>. CRUX did not duplicate or update it.</span></div>
                )}
                {pullRequestState?.status === "blocked" && <div className="observe-status"><b>○</b><span>CRUX did not create a PR: {pullRequestState.reason}</span></div>}
                {pullRequestState?.status === "error" && <div className="observe-status"><b>○</b><span>CRUX could not create the review PR: {pullRequestState.reason}</span></div>}
                {patchReadiness?.status === "blocked" && <div className="observe-status"><b>○</b><span>CRUX will not change this automatically because the tested source shape no longer matches: {patchReadiness.reason}</span></div>}
                {patchReadiness?.status === "error" && <div className="observe-status"><b>○</b><span>CRUX could not safely check the current repository: {patchReadiness.reason}</span></div>}

                <details className="technical-toggle" open={showPatch}>
                  <summary onClick={(event) => { event.preventDefault(); setShowPatch((value) => !value); }}>
                    {showPatch ? "Hide technical details" : "See technical details"}
                  </summary>
                  {showPatch && (
                    <div className="patch-proposal">
                      <strong>What CRUX proposes</strong>
                      <div className="patch-list">
                        <span>Add: {patchProposal.add_file.path}</span>
                        {patchProposal.target_path && <span>Edit: {patchProposal.target_path}</span>}
                        <span>Configure: {patchProposal.environment.map((item) => item.name).join(" · ")}</span>
                        {declaration && <span>Bind to: {declaration.system_version_ref}</span>}
                        {patchReadiness?.status === "ready" && <span>Checked against: {patchReadiness.checked_ref}</span>}
                      </div>
                      <code>{patchProposal.integration_snippet}</code>
                      <div className="patch-list">{patchProposal.review_checks.map((check) => <span key={check}>✓ {check}</span>)}</div>
                      <div className="detail" style={{color:"rgba(255,255,255,.68)"}}>{patchProposal.generation.reason}</div>
                    </div>
                  )}
                </details>
              </div>
            )}

            {observationPlan && patchProposal?.generation.state === "manual_review_required" && (
              <div className="observe-action">
                <div className="eyebrow2" style={{color:"rgba(255,255,255,.7)"}}>Observation point found</div>
                <h4>CRUX knows where to look, but will not guess how to edit this project.</h4>
                <p>{observationPlan.rationale} The technical proposal is available for a developer to review, but CRUX has no tested exact adapter for this code shape yet.</p>
                <details className="technical-toggle">
                  <summary>See technical proposal</summary>
                  <div className="patch-proposal">
                    <div className="patch-list">
                      <span>Add: {patchProposal.add_file.path}</span>
                      {patchProposal.target_path && <span>Edit: {patchProposal.target_path}</span>}
                    </div>
                    <code>{patchProposal.integration_snippet}</code>
                    <div className="detail" style={{color:"rgba(255,255,255,.68)"}}>{patchProposal.generation.reason}</div>
                  </div>
                </details>
              </div>
            )}

            <details className="technical-toggle">
              <summary>Download this record</summary>
              {declaration && (
                <div className="observe-plan">
                  <h4>{candidate.name}</h4>
                  <div className="observe-grid">
                    <div className="observe-box"><strong>Organisation</strong><span>{organisationName}</span></div>
                    <div className="observe-box"><strong>Purpose</strong><span>{purpose}</span></div>
                    <div className="observe-box"><strong>Affected</strong><span>{affected || "No groups recorded"}</span></div>
                    <div className="observe-box"><strong>AI can</strong><span>{power.charAt(0).toUpperCase() + power.slice(1)}{power === "act" ? ` · ${actionControlLabel(actionControl)}` : ""}</span></div>
                  </div>
                  <div className="choice-row" style={{paddingLeft:0,paddingRight:0,paddingBottom:0,background:"transparent",borderTop:0}}>
                    <button className="btn" type="button" onClick={downloadDraft}>Download portable record</button>
                  </div>
                </div>
              )}
            </details>

            <p className="detail" style={{color:"rgba(255,255,255,.72)"}}>Observed behaviour can challenge the description, but it never silently rewrites what people have declared.</p>
          </div>
        )}
      </div>
    </section>
  );
}
