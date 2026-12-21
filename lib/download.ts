// Triggers a browser file-save, proxying cross-origin URLs if needed

/**
 * Issue #1572: strips path separators and anything outside a conservative
 * whitelist so a filename like "../../evil.exe" can never traverse a
 * directory or confuse a download dialog — it collapses to a harmless
 * literal string ("....evil.exe"), not a path. Shared by the client-side
 * triggerDownload below and the server's /api/download proxy
 * (app/api/download/route.ts) so both agree on what's safe, instead of
 * each keeping its own copy that could silently drift.
 */
export function sanitiseFilename(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9 ._\-()]/g, "").trim();
  return cleaned || "clip.mp4";
}

function isSameOrigin(url: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    const { origin } = new URL(url, window.location.href);
    return origin === window.location.origin;
  } catch {
    return false;
  }
}

/** `filename` must already be sanitised and have its final extension. */
function buildProxyUrl(remoteUrl: string, filename: string): string {
  const params = new URLSearchParams({ url: remoteUrl, filename });
  return `/api/download?${params.toString()}`;
}

export function triggerDownload(url: string, filename: string): void {
  if (!url) return;
  // Sanitise first, then append the extension — a traversal sequence must
  // never survive into either the proxy URL's filename param or a.download.
  const safeFilename = sanitiseFilename(filename);
  const safeFilenameWithExt = safeFilename.endsWith(".mp4") ? safeFilename : `${safeFilename}.mp4`;
  const href = isSameOrigin(url) ? url : buildProxyUrl(url, safeFilenameWithExt);
  const a = document.createElement("a");
  a.href = href;
  a.download = safeFilenameWithExt;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
