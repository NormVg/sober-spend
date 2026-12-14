/** A GitHub Release of the Android app, as the website shows it. */
export type Release = {
  /** The tag, e.g. `v1.2.3`. */
  tag: string;
  /** The tag without its `v`, e.g. `1.2.3` — the version inside the APK. */
  version: string;
  name: string;
  /** ISO date the release was published. */
  publishedAt: string;
  /** The release page on GitHub. */
  url: string;
  /** A direct download of the release's APK, when it has one. */
  apkUrl: string | null;
  /** The APK's size in bytes. */
  apkSize: number | null;
  /** How many times the APK has been downloaded. */
  downloads: number;
  prerelease: boolean;
};
