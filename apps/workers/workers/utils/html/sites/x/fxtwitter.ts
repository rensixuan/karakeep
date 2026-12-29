import logger from "@karakeep/shared/logger";

import { fetchWithProxy } from "../../../../../network";
import type { MetadataPage, MetadataRules } from "../../extractMetadata";
import {
  extractXMetadata,
  fxApiResponseSchema,
  getPrimaryStatus,
  renderXContentHtml,
} from "./render";
import type { ExtractedXMetadata, FxApiResponse } from "./render";
import { extractXStatusId } from "./url";

interface FxTwitterFetchResult {
  fetched: boolean;
  payload?: FxApiResponse;
  metadata?: ExtractedXMetadata;
}

const FXTWITTER_CACHE_TTL_MS = 60 * 1000;
const FXTWITTER_TIMEOUT_MS = 10 * 1000;
const FXTWITTER_USER_AGENT = "Karakeep/1.0 (+https://karakeep.app)";

interface CacheEntry {
  expiresAt: number;
  promise: Promise<FxTwitterFetchResult>;
}

const fxTwitterCache = new Map<string, CacheEntry>();

function purgeExpiredCacheEntries(now: number): void {
  for (const [key, entry] of fxTwitterCache.entries()) {
    if (entry.expiresAt <= now) {
      fxTwitterCache.delete(key);
    }
  }
}

export function clearFxTwitterCache(): void {
  fxTwitterCache.clear();
}

function getConfiguredApiBaseUrl(): string | null {
  const raw = process.env.CRAWLER_X_FXTWITTER_API_URL?.trim();
  if (!raw) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return raw.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

async function fetchFxEndpoint(
  endpointUrl: string,
): Promise<FxApiResponse | null> {
  let response;
  try {
    response = await fetchWithProxy(endpointUrl, {
      headers: {
        accept: "application/json",
        "user-agent": FXTWITTER_USER_AGENT,
      },
      signal: AbortSignal.timeout(FXTWITTER_TIMEOUT_MS),
    });
  } catch (error) {
    logger.warn(`[X/FxTwitter] Request failed for ${endpointUrl}: ${error}`);
    return null;
  }

  if (!response.ok) {
    logger.warn(
      `[X/FxTwitter] Request returned HTTP ${response.status} for ${endpointUrl}`,
    );
    return null;
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    logger.warn(
      `[X/FxTwitter] Failed to parse JSON from ${endpointUrl}: ${error}`,
    );
    return null;
  }

  const parsed = fxApiResponseSchema.safeParse(body);
  if (!parsed.success) {
    logger.warn(
      `[X/FxTwitter] Response schema validation failed for ${endpointUrl}`,
      parsed.error,
    );
    return null;
  }

  if (parsed.data.code !== 200 || !getPrimaryStatus(parsed.data)) {
    logger.warn(
      `[X/FxTwitter] API returned code ${parsed.data.code} (${parsed.data.message ?? "no status"}) for ${endpointUrl}`,
    );
    return null;
  }

  return parsed.data;
}

/**
 * Fetches an X/Twitter status (preferring `/2/conversation/{id}` to capture
 * both ancestor thread posts and downstream author self-replies, falling back
 * to `/2/thread/{id}` and then `/2/status/{id}`). Cached per subprocess so
 * `metadata()` and `provideContent()` share one upstream request.
 */
async function fetchFxTwitterData(url: string): Promise<FxTwitterFetchResult> {
  const apiBaseUrl = getConfiguredApiBaseUrl();
  if (!apiBaseUrl) {
    return { fetched: false };
  }

  const statusId = extractXStatusId(url);
  if (!statusId) {
    return { fetched: false };
  }

  const cacheKey = `${apiBaseUrl}|${statusId}`;
  const now = Date.now();
  purgeExpiredCacheEntries(now);

  const cached = fxTwitterCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.promise;
  }

  const promise = (async (): Promise<FxTwitterFetchResult> => {
    const endpoints = [
      `${apiBaseUrl}/2/conversation/${statusId}`,
      `${apiBaseUrl}/2/thread/${statusId}`,
      `${apiBaseUrl}/2/status/${statusId}`,
    ];
    let payload: FxApiResponse | null = null;
    for (const endpoint of endpoints) {
      payload = await fetchFxEndpoint(endpoint);
      if (payload) {
        break;
      }
    }
    if (!payload) {
      return { fetched: false };
    }
    const metadata = extractXMetadata(payload);
    if (!metadata) {
      return { fetched: false };
    }
    return {
      fetched: true,
      payload,
      metadata,
    };
  })();

  fxTwitterCache.set(cacheKey, {
    promise,
    expiresAt: now + FXTWITTER_CACHE_TTL_MS,
  });

  return promise;
}

const fromMetadata =
  (read: (meta: ExtractedXMetadata) => string | undefined) =>
  async ({ url }: MetadataPage) => {
    const { metadata } = await fetchFxTwitterData(url);
    return metadata ? read(metadata) : undefined;
  };

const fallbackDomImage =
  (read: (page: MetadataPage) => string | undefined) =>
  async (page: MetadataPage) => {
    const { fetched } = await fetchFxTwitterData(page.url);
    return fetched ? undefined : read(page);
  };

export const xMetadataRules: MetadataRules = {
  title: [fromMetadata((m) => m.title)],
  description: [fromMetadata((m) => m.description)],
  author: [fromMetadata((m) => m.author)],
  publisher: [fromMetadata((m) => m.publisher)],
  datePublished: [fromMetadata((m) => m.datePublished)],
  // The post's own media from FxTwitter first; when FxTwitter succeeded with no
  // post media, avoid falling back to login-wall or avatar og:image tags.
  image: [
    fromMetadata((m) => m.image),
    fallbackDomImage(({ $ }) => $("video[poster]").attr("poster")),
    fallbackDomImage(({ $ }) =>
      $('[data-testid="tweetPhoto"] img').attr("src"),
    ),
    fallbackDomImage(({ $ }) =>
      $('[data-testid="card.layoutLarge.media"] img').attr("src"),
    ),
    fallbackDomImage(({ metaTags }) =>
      metaTags.get("og:image")?.replace(/_200x200\.jpg$/, "_400x400.jpg"),
    ),
  ],
};

export async function getXPostContent(url: string): Promise<string | null> {
  const { payload } = await fetchFxTwitterData(url);
  if (!payload) {
    return null;
  }
  return renderXContentHtml(payload);
}
