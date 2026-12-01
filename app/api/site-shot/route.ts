import { unstable_cache } from "next/cache";
import { getGitHubSession } from "@/lib/auth";
import { getPublicRepositoryHomepage } from "@/lib/github";
import { captureSite } from "@/lib/site-shot";

export const runtime = "nodejs";
export const maxDuration = 45;

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

// The pictured page is public, so one capture per address serves every document for a week.
const getCachedShot = unstable_cache(
  async (url: string) => (await captureSite(url)).toString("base64"),
  ["githubprint-site-shot-v1"],
  { revalidate: 60 * 60 * 24 * 7 },
);

/** Pictures the site linked from one of the signed-in owner's public repositories. */
export async function GET(request: Request) {
  const session = await getGitHubSession();
  if (!session) return new Response(null, { status: 401, headers: privateHeaders });
  const repo = new URL(request.url).searchParams.get("repo") ?? "";
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo) || repo === "." || repo === "..")
    return new Response(null, { status: 400, headers: privateHeaders });
  try {
    const homepage = await getPublicRepositoryHomepage(
      session.user.login,
      repo,
      session.accessToken,
    );
    if (!homepage) return new Response(null, { status: 404, headers: privateHeaders });
    const image = Buffer.from(await getCachedShot(homepage), "base64");
    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, max-age=86400",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return new Response(null, { status: 404, headers: privateHeaders });
  }
}
