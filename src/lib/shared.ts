/**
 * Canonical origin for absolute URLs (canonicals, og:url, sitemap entries).
 *
 * This must be the host that actually answers 200. Canonicals that point at a
 * redirecting alias are discarded by search engines, which then pick their own
 * canonical for every page.
 *
 * Set `VITE_SITE_URL` when the site moves to a custom domain; the `.vercel.app`
 * host stays as the fallback so local builds and previews keep working.
 */
function resolveSiteUrl(): string {
  const configured = (import.meta.env.VITE_SITE_URL ?? "").trim();
  const origin =
    configured === "" ? "https://vedacore-charts.vercel.app" : configured;
  return origin.replace(/\/+$/, "");
}

export const siteUrl = resolveSiteUrl();

/** This deployment's own name; "Ascendant" names the upstream library and the Lagna. */
export const siteName = "VedaCore Charts";

/** Public source of this fork (AGPL-3.0 section 13) and the upstream project it credits. */
export const forkRepoUrl = "https://github.com/Sbrg33/astro-ascendant-website";
export const upstreamUrl = "https://github.com/astro-ascendant";

export const docsRoute = "/docs";

export const gitConfig = {
  user: "astro-ascendant",
  repo: "ascendant-ts",
  branch: "main",
};

export const skillsGitConfig = {
  user: "astro-ascendant",
  repo: "skills",
  branch: "main",
};

/** The astro-ascendant release shown in the site header. */
export const libraryVersion = "7.1";

export const changelogUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/CHANGELOG.md`;
