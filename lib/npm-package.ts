import "server-only";

export type NpmPackageFacts = {
  name: string;
  version: string | null;
  monthlyDownloads: number | null;
};

/**
 * Returns facts only when the published package's repository field points at this GitHub repository.
 */
export async function fetchNpmPackageFacts(
  packageJsonText: string | null | undefined,
  repository: { owner: string; repo: string },
): Promise<NpmPackageFacts | null> {
  // 1. Parse and validate package.json
  if (!packageJsonText) return null;

  let pkg: any;
  try {
    pkg = JSON.parse(packageJsonText);
  } catch {
    return null;
  }

  if (pkg.private === true) return null;

  const name = pkg.name;
  if (typeof name !== "string") return null;
  if (name.length > 214) return null;
  if (!/^(@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/.test(name)) {
    return null;
  }

  // 2. Fetch package metadata from npm registry
  const encoded = name.replace("/", "%2F");
  let registryJson: any;
  try {
    const registryResponse = await fetch(
      `https://registry.npmjs.org/${encoded}/latest`,
      {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(2500),
      },
    );
    if (!registryResponse.ok) return null;
    registryJson = await registryResponse.json();
  } catch {
    return null;
  }

  // 3. Validate repository field matches this GitHub repository
  const repoField = registryJson.repository;
  if (!repoField) return null;

  const repoUrl = typeof repoField === "string" ? repoField : repoField.url;
  if (typeof repoUrl !== "string") return null;

  const normalizedUrl = repoUrl.toLowerCase();
  const ownerLower = repository.owner.toLowerCase();
  const repoLower = repository.repo.toLowerCase();

  const githubPattern = `github.com/${ownerLower}/${repoLower}`;
  const shorthandPattern = `github:${ownerLower}/${repoLower}`;
  const barePattern = `${ownerLower}/${repoLower}`;

  let matches = false;

  if (normalizedUrl.includes(githubPattern)) {
    const idx = normalizedUrl.indexOf(githubPattern);
    const after = normalizedUrl.slice(idx + githubPattern.length);
    if (
      after === "" ||
      after === ".git" ||
      after.startsWith("/") ||
      after.startsWith("#")
    ) {
      matches = true;
    }
  } else if (normalizedUrl === shorthandPattern || normalizedUrl === barePattern) {
    matches = true;
  }

  if (!matches) return null;

  // 4. Extract version
  const version =
    typeof registryJson.version === "string" ? registryJson.version : null;

  // 5. Fetch download stats
  let monthlyDownloads: number | null = null;
  try {
    const downloadsResponse = await fetch(
      `https://api.npmjs.org/downloads/point/last-month/${encoded}`,
      {
        cache: "no-store",
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(2500),
      },
    );
    if (downloadsResponse.ok) {
      const downloadsJson = await downloadsResponse.json();
      const downloads = downloadsJson.downloads;
      if (
        typeof downloads === "number" &&
        Number.isFinite(downloads) &&
        downloads >= 0
      ) {
        monthlyDownloads = downloads;
      }
    }
  } catch {
    // monthlyDownloads remains null
  }

  // 6. Return facts
  return { name, version, monthlyDownloads };
}
