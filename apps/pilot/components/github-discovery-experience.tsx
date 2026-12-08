"use client";

import { useEffect, useState } from "react";
import { DiscoveryReportSchema, type DiscoveryReport } from "@crux/schemas";
import { DiscoveryOnboarding } from "./discovery-onboarding";
import type { CruxPortableBundle } from "@crux/formats";

type ScanResponse = {
  ok: boolean;
  report?: unknown;
  scan?: {
    repository: string;
    private?: boolean;
    branch: string;
    tree_truncated: boolean;
    files_considered: number;
    files_read: number;
    content_chars_read: number;
    mode: string;
  };
  message?: string;
};

type GithubStatus = {
  ok: boolean;
  configured: boolean;
  connected: boolean;
  installation_count: number;
};

type ConnectedRepository = {
  installation_id: number;
  full_name: string;
  private: boolean;
  default_branch: string;
  html_url: string;
  user_can_write?: boolean;
};

const styles = `
.gh-connect{border:1px solid var(--line);border-radius:16px;background:var(--chalk);margin-bottom:18px;padding:clamp(18px,3vw,30px)}
.gh-top{display:grid;gap:20px}.gh-top h2{font:400 clamp(27px,3vw,36px)/1.15 Georgia,serif;letter-spacing:-.025em;margin:4px 0 8px}.gh-top p{color:var(--muted);line-height:1.5;margin:0}
.gh-methods{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px}.gh-method{min-width:0;border-top:1px solid var(--line);padding-top:16px;display:grid;align-content:start;gap:10px}.gh-method h3{font:400 21px/1.3 Georgia,serif;margin:0}.gh-method .method-note{font-size:13px}
.repo-row{display:grid;gap:8px}.repo-input,.repo-select{width:100%;min-width:0;border:1px solid var(--line);border-radius:8px;background:var(--chalk);padding:11px 12px;font:inherit}.repo-input:focus,.repo-select:focus{outline:2px solid var(--moss);outline-offset:2px}.repo-row .btn{justify-self:start}.connection-head{display:flex;align-items:start;justify-content:space-between;gap:8px}.connection-head small{display:block;color:var(--muted);margin-top:5px}.gh-link{border:0;background:none;text-decoration:underline;text-underline-offset:3px;color:var(--muted);font:inherit;font-size:12px;cursor:pointer;padding:4px}.gh-actions{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.gh-status{font-size:13px;line-height:1.5;color:var(--muted)}.gh-error{border-left:3px solid var(--rust);padding:8px 12px;font-size:13px;color:var(--ink);overflow-wrap:anywhere}.gh-foot{border-top:1px solid var(--line);padding-top:12px;font-size:12px;line-height:1.5;color:var(--muted)}.gh-foot summary{cursor:pointer}.gh-foot p{margin:8px 0 0}.scan-summary{padding:10px 14px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:14px;overflow-wrap:anywhere}.scan-summary small{display:block;color:var(--muted);margin-top:3px}
@media(max-width:700px){.gh-methods{grid-template-columns:1fr;gap:20px}.scan-summary{align-items:flex-start;flex-direction:column}}
`;

export function GithubDiscoveryExperience({ onReviewConfirmedUse, onBeforeGithubConnect }: { onReviewConfirmedUse?: (bundle: CruxPortableBundle) => void; onBeforeGithubConnect?: () => boolean } = {}) {
  const [repo, setRepo] = useState("");
  const [report, setReport] = useState<DiscoveryReport | null>(null);
  const [scan, setScan] = useState<ScanResponse["scan"] | null>(null);
  const [loading, setLoading] = useState(false);
  const [connectionLoading, setConnectionLoading] = useState(true);
  const [error, setError] = useState("");
  const [connectionError, setConnectionError] = useState("");
  const [connectionNotice, setConnectionNotice] = useState("");
  const [status, setStatus] = useState<GithubStatus | null>(null);
  const [repositories, setRepositories] = useState<ConnectedRepository[]>([]);
  const [selectedRepository, setSelectedRepository] = useState("");
  const [activeRepository, setActiveRepository] = useState<ConnectedRepository | null>(null);

  const loadConnection = async () => {
    setConnectionLoading(true);
    setConnectionError("");
    try {
      const statusResponse = await fetch("/api/github/status", { cache: "no-store" });
      const statusResult = (await statusResponse.json()) as GithubStatus;
      if (!statusResponse.ok || !statusResult.ok) throw new Error("CRUX could not check the GitHub connection.");
      setStatus(statusResult);

      if (statusResult.configured && statusResult.connected) {
        const repoResponse = await fetch("/api/github/repositories", { cache: "no-store" });
        const repoResult = (await repoResponse.json()) as {
          ok: boolean;
          repositories?: ConnectedRepository[];
          message?: string;
        };
        if (!repoResponse.ok || !repoResult.ok) throw new Error("Could not load repositories. " + (repoResult.message?.includes("DECODER") ? "The App private key could not be read. Contact the CRUX administrator." : "Retry or reconnect GitHub."));
        const nextRepositories = repoResult.repositories ?? [];
        setRepositories(nextRepositories);
        setSelectedRepository((current) =>
          nextRepositories.some((item) => item.full_name === current)
            ? current
            : nextRepositories[0]?.full_name ?? "",
        );
      } else {
        setRepositories([]);
        setSelectedRepository("");
      }
    } catch (cause) {
      setConnectionError(cause instanceof Error ? cause.message : "CRUX could not check the GitHub connection.");
      setRepositories([]);
      setSelectedRepository("");
    } finally {
      setConnectionLoading(false);
    }
  };

  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("github");
    const notices: Record<string, string> = {
      connected: "",
      "no-repositories": "CRUX is authorised, but no repositories are available to this GitHub account and App installation. Check the App's selected repositories and reconnect.",
      "invalid-state": "GitHub authorisation did not complete securely. Please try connecting again.",
      error: "GitHub authorisation failed. Check that the App is installed and its callback URL is configured correctly.",
      denied: "GitHub authorisation was cancelled. No repositories were connected.",
    };
    if (result && result in notices) {
      setConnectionNotice(notices[result] ?? "");
      const url = new URL(window.location.href);
      url.searchParams.delete("github");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
    void loadConnection();
  }, []);

  const scanRepo = async ({
    repository = repo,
    installationId,
  }: {
    repository?: string;
    installationId?: number;
  } = {}) => {
    setLoading(true);
    setError("");
    setReport(null);
    setScan(null);
    try {
      const endpoint = installationId || !/^https:\/\//i.test(repository.trim()) || /^https:\/\/github\.com\//i.test(repository.trim())
        ? "/api/discover/github" : "/api/discover/git";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          repo: repository,
          ...(installationId ? { installation_id: installationId } : {}),
        }),
      });
      const result = (await response.json()) as ScanResponse;
      if (!response.ok || !result.ok || !result.report) {
        throw new Error(result.message ?? "CRUX could not scan this repository.");
      }
      setReport(DiscoveryReportSchema.parse(result.report));
      setScan(result.scan ?? null);
      if (!installationId) setActiveRepository(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "CRUX could not scan this repository.");
    } finally {
      setLoading(false);
    }
  };

  const scanConnected = async () => {
    const selected = repositories.find((item) => item.full_name === selectedRepository);
    if (!selected) return;
    setActiveRepository(selected);
    await scanRepo({
      repository: selected.full_name,
      installationId: selected.installation_id,
    });
  };

  const disconnect = async () => {
    await fetch("/api/github/disconnect", { method: "POST" });
    await loadConnection();
  };



  if (report) {
    return (
      <>
        <style>{styles}</style>
        <div className="scan-summary">
          <div>
            <strong>{scan?.repository ?? report.source.label}</strong>
            <small>
              {scan
                ? `${scan.branch} · ${scan.files_read} bounded source/config files read · ${scan.private ? "private" : "public"} repository`
                : "Git repository discovery"}
              {scan?.tree_truncated ? " · Provider reported a truncated repository tree" : ""}
            </small>
          </div>
          <button className="btn ghost" type="button" onClick={() => { setReport(null); setScan(null); }}>Scan another repository</button>
        </div>
        <DiscoveryOnboarding
          key={report.source.label}
          reportData={report}
          connectionName={scan?.repository ?? report.source.label}
          connectionMeta={scan?.mode === "github-app"
            ? "GitHub App · bounded server-side repository read · deeper scanning available through Ship Check"
            : "Public Git repository · bounded hosted probe · deeper scanning available through Ship Check"}
          initialStage="discover"
          showConnectorChoices={false}
          githubInstallationId={activeRepository?.installation_id}
          githubUserCanWrite={Boolean(activeRepository?.user_can_write)}
          {...(onReviewConfirmedUse ? { onReviewConfirmedUse } : {})}
        />
      </>
    );
  }

  return (
    <section className="gh-connect">
      <style>{styles}</style>
      <div className="gh-top">
        <header><h2>Discover AI in a project</h2><p>Choose a GitHub repository or enter a public repository address.</p></header>
        <div className="gh-methods">
          <section className="gh-method">
            <div className="connection-head"><div><h3>GitHub</h3><small>{connectionLoading ? "Checking connection…" : connectionError ? "Repository access unavailable" : status?.connected ? repositories.length + " accessible repositories" : "Public and private repositories"}</small></div>
            {status?.connected && <button className="gh-link" type="button" onClick={()=>void disconnect()} disabled={loading||connectionLoading}>Disconnect</button>}</div>
            {!connectionLoading && connectionError ? <div className="gh-error" role="alert">{connectionError}<div className="gh-actions"><button className="gh-link" type="button" onClick={()=>void loadConnection()}>Retry</button></div></div> :
              !connectionLoading && status?.connected ? repositories.length ? <div className="repo-row"><label htmlFor="gh-project">Repository</label><select id="gh-project" className="repo-select" value={selectedRepository} onChange={e=>setSelectedRepository(e.target.value)} disabled={loading}>{repositories.map(item=><option key={item.installation_id+":"+item.full_name} value={item.full_name}>{item.full_name}{item.private?" · private":""}</option>)}</select><button className="btn primary" type="button" disabled={loading||!selectedRepository} onClick={()=>void scanConnected()}>Discover AI uses</button></div> : <p className="gh-status">No repositories available. Check the repositories selected in your GitHub App installation, then reconnect.</p> :
              !connectionLoading && status?.configured ? <div className="repo-row"><p className="method-note">Authorise read access to selected repositories.</p><a className="btn primary" href="/api/github/connect" onClick={e=>{if(onBeforeGithubConnect&&!onBeforeGithubConnect())e.preventDefault();}}>Connect GitHub</a></div> :
              !connectionLoading && <p className="gh-status">GitHub login is not configured. Public scans are available.</p>}
            {!connectionLoading&&!connectionError&&!status?.connected&&connectionNotice&&<p role="status" className="gh-status">{connectionNotice}</p>}
          </section>
          <section className="gh-method"><h3>Public repository</h3><p className="method-note">GitHub, GitLab, Framagit, Codeberg, Gitea or Bitbucket.</p><form className="repo-row" onSubmit={e=>{e.preventDefault();if(!loading&&repo.trim())void scanRepo();}}><label htmlFor="public-repo">Repository URL</label><input id="public-repo" className="repo-input" placeholder="https://github.com/owner/repository" value={repo} onChange={e=>setRepo(e.target.value)} disabled={loading}/><button className="btn" type="submit" disabled={loading||!repo.trim()}>Scan public repository</button></form></section>
        </div>
        {loading&&<p role="status" aria-live="polite">Scanning source and configuration files…</p>}
        {error&&<div className="gh-error" role="alert">{error}</div>}
        <details className="gh-foot"><summary>What does CRUX read?</summary><p>CRUX reads a bounded set of source and configuration files. It detects technical evidence, not organisational intent or runtime behaviour. Prompt and response content is not included in the discovery report.</p></details>
      </div>
    </section>
  );
}
