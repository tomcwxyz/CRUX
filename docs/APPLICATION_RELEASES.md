# Application release connections
A software declaration has a permanent publication ID. Owners authorise a production reporting connection for each deployment surface. Report successful production deployments, not preview deployments, pull requests or unverified builds. Releases are metadata-only public events: release reference, full commit SHA, deployment timestamp. A producer is not authorised to revise a declaration, submit reviewed evidence, or mark a release reviewed. The token is shown once and stored hashed. Disable a connection to stop new reports; history remains visible. Withdrawal hides the public history.

On the application declaration, open Application releases and create a connection. Store its ID as CRUX_RELEASE_CONNECTION_ID and token as CRUX_RELEASE_TOKEN in the deployment workflow's secret store. Call the reusable GitHub workflow below only after independently confirming the deployment reached production successfully. Do not place a token in browser code. For Vercel, use the actual READY production deployment's ID, commit SHA and deployment time; a push to main alone does not establish a successful deployment.

```yaml
jobs:
  report:
    uses: tomcwxyz/CRUX/.github/workflows/report-production-release.yml@main
    with:
      connection_id: ${{ vars.CRUX_RELEASE_CONNECTION_ID }}
      release_ref: ${{ needs.deploy.outputs.deployment_id }}
      commit_sha: ${{ needs.deploy.outputs.commit_sha }}
      deployed_at: ${{ needs.deploy.outputs.deployed_at }}
    secrets:
      release_token: ${{ secrets.CRUX_RELEASE_TOKEN }}
    needs: deploy
```
The caller's deploy job is illustrative and must supply the real verified values. In production pin the reusable workflow to a reviewed commit. For other CI platforms POST to https://crux.good-ship.co.uk/api/releases/ingest using Authorization: Bearer TOKEN and JSON:
```json
{"connection_id":"CONNECTION_ID","release":{"release_ref":"deployment-id","commit_sha":"FULL_40_CHARACTER_SHA","deployed_at":"2026-12-10T12:00:00Z"}}
```
Identical retries are idempotent; altered replays conflict. Only the owner can record a public review against the exact current declaration version and fingerprint. If substantive claims change, revise the existing record before reviewing. Reviews do not certify runtime behaviour or completeness. No automatic diffing or model inference is performed by this release. Public history is paginated, and prior reviews and disabled connections remain visible. Separate deployments from the same monorepo can use different publication IDs and tokens.
