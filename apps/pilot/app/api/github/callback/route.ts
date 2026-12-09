import {MODERATOR_COOKIE,MODERATOR_INTENT_COOKIE,getVerifiedGithubUserId,isModeratorGithubId,issueModeratorSession} from "../../../../lib/moderation-access";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  GITHUB_CONNECTION_COOKIE,
  GITHUB_OAUTH_STATE_COOKIE,
  connectionCookieOptions,
  encodeGithubConnection,
  exchangeGithubOauthCode,
  getGithubAppConfig,
  githubInstallUrl,
  listUserGithubInstallations,
  listUserInstallationRepositoryAccess,
} from "../../../../lib/github-app";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GitHub connections now return to the same AI-use workbench.
const redirectToWorkbench = (origin: string, state: string) =>
  NextResponse.redirect(new URL(`/author?github=${state}#connect`, origin));

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(GITHUB_OAUTH_STATE_COOKIE)?.value;
  const moderationIntent=cookieStore.get(MODERATOR_INTENT_COOKIE)?.value;
  cookieStore.delete(MODERATOR_INTENT_COOKIE);
  cookieStore.delete(GITHUB_OAUTH_STATE_COOKIE);
  const moderate=Boolean(state&&state===moderationIntent&&state===expectedState);
  const redirect=(status:string)=>moderate?NextResponse.redirect(new URL("/moderate?github="+status,origin)):redirectToWorkbench(origin,status);

  // A cancelled authorisation is different from an expired or mismatched state.
  // Never process an OAuth code unless its browser-bound state is verified.
  if (!state || !expectedState || state !== expectedState) {
    return redirect("invalid-state");
  }
  if (url.searchParams.get("error") === "access_denied") {
    return redirect("denied");
  }
  if (!code) {
    return redirect("error");
  }

  try {
    const config = getGithubAppConfig();
    // Re-authorisation must not keep stale repository access if it fails.
    if(moderate)cookieStore.delete(MODERATOR_COOKIE);else cookieStore.delete(GITHUB_CONNECTION_COOKIE);
    const userToken = await exchangeGithubOauthCode({
      code,
      redirectUri: `${origin}/api/github/callback`,
      config,
    });
    if(moderate){const id=await getVerifiedGithubUserId(userToken);if(!isModeratorGithubId(id))return redirect("denied");cookieStore.set(MODERATOR_COOKIE,issueModeratorSession(id),{...connectionCookieOptions(),maxAge:60*60});return redirect("connected");}
    const installations = await listUserGithubInstallations(userToken);
    const verifiedInstallations = installations
      .filter((installation) => String(installation.app_id) === String(config.appId));

    if (verifiedInstallations.length === 0) {
      return NextResponse.redirect(githubInstallUrl(config));
    }

    const installationRepositories = await Promise.all(
      verifiedInstallations.map(async (installation) => {
        const access = await listUserInstallationRepositoryAccess(
          userToken,
          installation.id,
        );
        return {
          id: installation.id,
          repository_ids: access.repository_ids,
          write_repository_ids: access.write_repository_ids,
        };
      }),
    );

    const scopedInstallations = installationRepositories.filter(
      (installation) => installation.repository_ids.length > 0,
    );

    if (scopedInstallations.length === 0) {
      return redirect("no-repositories");
    }

    cookieStore.set(
      GITHUB_CONNECTION_COOKIE,
      encodeGithubConnection({
        version: 1,
        installations: scopedInstallations,
        expires_at: Date.now() + 60 * 60 * 1000,
      }, config.connectionSecret),
      {
        ...connectionCookieOptions(),
        maxAge: 60 * 60,
      },
    );

    return redirect("connected");
  } catch {
    return redirect("error");
  }
}
