#!/usr/bin/env python3
"""Read the deployment actually serving a production domain; report metadata only."""
import datetime
import json
import os
import re
import urllib.parse
import urllib.request

def request(url, token, data=None):
    headers = {"Authorization": "Bearer " + token, "Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, headers=headers, data=json.dumps(data).encode() if data is not None else None)
    with urllib.request.urlopen(req, timeout=30) as response:
        return json.load(response)

def release_from_deployment(d, project_id):
    # Vercel returns projectId or a project object, depending on API response.
    actual_project = d.get("projectId") or (d.get("project") or {}).get("id")
    if actual_project != project_id:
        raise ValueError("Deployment does not belong to the configured project.")
    if d.get("target") != "production" or d.get("readyState") != "READY" or d.get("aliasError"):
        raise ValueError("Production domain does not resolve to a successful production deployment.")
    sha = (d.get("gitSource") or {}).get("sha") or (d.get("meta") or {}).get("githubCommitSha")
    if not isinstance(sha, str) or not re.fullmatch(r"[a-fA-F0-9]{40}", sha):
        raise ValueError("Exact Git commit unavailable.")
    ready = d.get("ready")
    if not isinstance(ready, (int, float)) or isinstance(ready, bool) or ready <= 0:
        raise ValueError("Production readiness timestamp unavailable.")
    ref = d.get("id")
    if not isinstance(ref, str) or not re.fullmatch(r"[a-zA-Z0-9_.:-]{1,120}", ref):
        raise ValueError("Deployment ID unavailable.")
    return {"release_ref":ref,"commit_sha":sha.lower(),"deployed_at":datetime.datetime.fromtimestamp(ready / 1000,datetime.timezone.utc).isoformat().replace("+00:00","Z")}

def main():
    domain = os.environ["VERCEL_PRODUCTION_DOMAIN"].strip()
    if not re.fullmatch(r"[A-Za-z0-9.-]{1,253}",domain) or "." not in domain:
        raise ValueError("Provide a bare production hostname.")
    team = os.environ["VERCEL_TEAM_ID"]
    project = os.environ["VERCEL_PROJECT_ID"]
    query = urllib.parse.urlencode({"teamId":team,"withGitRepoInfo":"true"})
    url = "https://api.vercel.com/v13/deployments/" + urllib.parse.quote(domain, safe="") + "?" + query
    d = request(url, os.environ["VERCEL_READ_TOKEN"])
    release = release_from_deployment(d,project)
    result = request("https://crux.good-ship.co.uk/api/releases/ingest",os.environ["CRUX_RELEASE_TOKEN"],{"connection_id":os.environ["CRUX_RELEASE_CONNECTION_ID"],"release":release})
    if result.get("ok") is not True:
        raise ValueError("CRUX did not accept the release.")
    print("CRUX accepted production release:",release["release_ref"],"(already reported)" if result.get("duplicate") else "")

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        # Avoid dumping response bodies, credentials, private deployment metadata or headers.
        print("Release reporting failed:",type(e).__name__)
        raise SystemExit(1)
