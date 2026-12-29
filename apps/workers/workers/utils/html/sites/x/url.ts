const X_HOST_PATTERN = /(?:^|\.)(?:twitter\.com|x\.com)$/i;

const X_STATUS_PATH_PATTERNS = [
  /^\/[^/]+\/status(?:es)?\/(\d+)(?:\/|$)/i,
  /^\/i\/(?:web\/)?status(?:es)?\/(\d+)(?:\/|$)/i,
];

export function isXHostname(hostname: string): boolean {
  return X_HOST_PATTERN.test(hostname);
}

function extractStatusIdFromPath(pathname: string): string | null {
  for (const pattern of X_STATUS_PATH_PATTERNS) {
    const match = pathname.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return null;
}

/**
 * Extracts a numeric X/Twitter status ID from a post URL, including common
 * unauthenticated login-wall redirects (`redirect_after_login`).
 * Returns null for non-post X URLs (profiles, search, lists, home, etc.).
 */
export function extractXStatusId(rawUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }
  if (!isXHostname(parsed.hostname)) {
    return null;
  }
  const direct = extractStatusIdFromPath(parsed.pathname);
  if (direct) {
    return direct;
  }
  const redirectAfterLogin = parsed.searchParams.get("redirect_after_login");
  if (redirectAfterLogin) {
    try {
      const redirected = new URL(redirectAfterLogin, parsed.origin);
      if (isXHostname(redirected.hostname)) {
        return extractStatusIdFromPath(redirected.pathname);
      }
    } catch {
      // Ignore malformed redirect parameters.
    }
  }
  return null;
}
