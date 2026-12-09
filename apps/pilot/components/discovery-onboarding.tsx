"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { buildObservationPatchProposal, buildObservationPlan, createDiscoveryDeclaration, discoveryConnectors, suggestAIUseCandidates } from "@crux/core";
import { DiscoveryReportSchema, type DiscoveryQuestion } from "@crux/schemas";
import { type CruxPortableBundle } from "@crux/formats";
import { actionControlLabel, actionControlOptions } from "../lib/labels";
import { savePendingReviewRecord, takePendingConnection } from "../lib/connection-handoff";
import { buildReaderModel } from "../lib/reader-model";
import { buildDiscoveredRecord, discoveryPrefill } from "../lib/discovery-prefill";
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

  const confirmedBundle = useMemo(() => declaration && candidate ? buildDiscoveredRecord(report,candidate,declaration) : null, [declaration,report,candidate]);
  const confirmedModel = useMemo(
    () => confirmedBundle ? buildReaderModel({ kind: "working", bundle: confirmedBundle }) : null,
    [confirmedBundle],
  );

  if (!candidate) return null;

  const stageIndex = { connect: 0, discover: 1, confirm: 2, observe: 3 }[stage];
  const goDiscover = () => setStage("discover");
  const suggestion = discoveryPrefill(report, candidate);
  const goConfirm = () => { if(!purpose.trim()) setPurpose(suggestion.purpose); setStage("confirm"); };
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
    if (onReviewConfirmedUse && confirmedBundle) { reviewConfirmedUse(); return; }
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
    const bundle = confirmedBundle;
    if (!bundle) return;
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
    setConsequential("");
    setPower("");
    setActionControl("");
    setDecisionAuthority("");
    setHandoffName("");
    setNotSure(false);
    setShowPatch(false);
    setPatchReadiness(null);
    setPullRequestState(null);
    setStage("discover");
  };

  return (
    <section className="workbench discovery">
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
            {stage === "discover" && <div className="candidate">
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
            </div>}

            {stage === "confirm" && (
              <div className="confirm">
                
                <h3 style={{fontFamily:"Georgia, 'Times New Roman', serif",fontSize:24,fontWeight:400,margin:"5px 0 6px"}}>Confirm {candidate.name}</h3>
                {handoffName ? <p className="detail">We brought your description of “{handoffName}”. Check that this discovered workflow is the same use before confirming. Your earlier evidence is not automatically attached.</p> : null}
                <div className="confirm-grid">
                  <div className="field full"><label htmlFor="crux-discovery-organisation">Which organisation is using this?</label><input id="crux-discovery-organisation" value={organisationName} onChange={(event)=>setOrganisationName(event.target.value)} placeholder="Organisation name"/><div className="why">A repository owner or account name is not treated as organisational identity.</div></div>
                  <div className="field full"><label htmlFor="crux-discovery-purpose">What is this AI use for?</label><textarea id="crux-discovery-purpose" value={purpose} onChange={(event)=>setPurpose(event.target.value)} placeholder="For example: help staff extract recommendations from reports so they can review and track them."/><div className="why">Where available, the technical description is pre-filled. Edit it to confirm the intended purpose.</div></div>
                  <div className="field"><label htmlFor="crux-discovery-affected">Who can be affected by it?</label><input id="crux-discovery-affected" value={affected} onChange={(event)=>setAffected(event.target.value)} placeholder="Comma-separated, e.g. staff, report authors"/></div>
                  <div className="field"><label htmlFor="crux-discovery-impact">Could it materially affect a person, service, opportunity or entitlement?</label><select id="crux-discovery-impact" value={consequential} onChange={(event)=>setConsequential(event.target.value)}><option value="">Choose…</option><option value="no">No</option><option value="yes">Yes</option></select></div>
                  <div className="field"><label htmlFor="crux-discovery-power">What can the AI do here?</label><select id="crux-discovery-power" value={power} onChange={(event)=>setPower(event.target.value)}><option value="">Choose…</option><option value="suggest">Suggest</option><option value="recommend">Recommend</option><option value="decide">Decide</option><option value="act">Act</option></select><div className="why">This maps plain language to CRUX influence/agency underneath.</div></div>
                  {power !== "act" && <div className="field"><label htmlFor="crux-discovery-authority">Who decides what happens next?</label><select id="crux-discovery-authority" value={decisionAuthority} onChange={(event)=>setDecisionAuthority(event.target.value)}><option value="">Choose…</option><option value="human">A person</option><option value="rule">A set rule</option><option value="ai">AI</option><option value="unknown">Not sure yet</option></select></div>}
                  {power === "act" && <div className="field"><label htmlFor="crux-discovery-control">Before the AI action takes effect…</label><select id="crux-discovery-control" value={actionControl} onChange={(event)=>setActionControl(event.target.value)}><option value="">Choose…</option>{actionControlOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div>}
                </div>
                <div className="choice-row" style={{paddingLeft:0,paddingRight:0,paddingBottom:0,background:"transparent",borderTop:0}}><button className="btn primary" type="button" onClick={goObserve} disabled={!canConfirm}>Review pre-filled record</button><button className="btn ghost" type="button" onClick={()=>setStage("discover")}>Back to discovery</button></div>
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
