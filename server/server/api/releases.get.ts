import type { Release } from '../../shared/types/release';

/** The shape of the GitHub API's release object, cut down to what the website reads. */
type GithubRelease = {
  tag_name: string;
  name: string | null;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  html_url: string;
  assets: { name: string; browser_download_url: string; size: number; download_count: number }[];
};

/**
 * GET /api/releases — the Android app's releases, newest first.
 *
 * The website's download button and release list read this. Cached for five minutes, so a busy
 * homepage never spends the (unauthenticated) GitHub API allowance. `GITHUB_TOKEN` is optional;
 * without it GitHub allows 60 requests an hour, which the cache keeps us well under.
 */
export default defineCachedEventHandler(
  async (): Promise<Release[]> => {
    const { githubRepo } = useRuntimeConfig().public;
    const token = process.env.GITHUB_TOKEN;

    let releases: GithubRelease[];
    try {
      releases = await $fetch<GithubRelease[]>(
        `https://api.github.com/repos/${githubRepo}/releases?per_page=10`,
        {
          headers: {
            accept: 'application/vnd.github+json',
            'user-agent': 'sober-spend-website',
            'x-github-api-version': '2022-11-28',
            ...(token ? { authorization: `Bearer ${token}` } : {}),
          },
          timeout: 8000,
        },
      );
    } catch (error) {
      // The GitHub API being down should not take the site down: the page falls back to the
      // stable `/releases/latest/download/…` address for its download button.
      console.error('[releases] Could not read GitHub releases', error);
      return [];
    }

    return releases
      .filter((release) => !release.draft)
      .map((release) => {
        const apk = release.assets.find((asset) => asset.name.endsWith('.apk')) ?? null;
        return {
          tag: release.tag_name,
          version: release.tag_name.replace(/^v/, ''),
          name: release.name ?? release.tag_name,
          publishedAt: release.published_at ?? '',
          url: release.html_url,
          apkUrl: apk?.browser_download_url ?? null,
          apkSize: apk?.size ?? null,
          downloads: apk?.download_count ?? 0,
          prerelease: release.prerelease,
        };
      });
  },
  { maxAge: 60 * 5, name: 'releases', getKey: () => 'latest' },
);
