import { z } from "zod";

const fxUserSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().optional(),
    screen_name: z.string().optional(),
    url: z.string().optional(),
    avatar_url: z.string().nullish(),
  })
  .passthrough();

const fxFacetSchema = z
  .object({
    type: z.string().optional(),
    indices: z.tuple([z.number(), z.number()]),
    original: z.string().optional(),
    replacement: z.string().optional(),
    display: z.string().optional(),
  })
  .passthrough();

const fxRawTextSchema = z
  .object({
    text: z.string(),
    display_text_range: z.tuple([z.number(), z.number()]).optional(),
    facets: z.array(fxFacetSchema).optional(),
  })
  .passthrough();

const fxPhotoSchema = z
  .object({
    id: z.string().optional(),
    type: z.string().optional(),
    url: z.string(),
    altText: z.string().nullish(),
    width: z.number().optional(),
    height: z.number().optional(),
  })
  .passthrough();

const fxVideoSchema = z
  .object({
    id: z.string().optional(),
    type: z.string().optional(),
    url: z.string().optional(),
    thumbnail_url: z.string().nullish(),
    duration: z.number().optional(),
  })
  .passthrough();

const fxExternalMediaSchema = z
  .object({
    type: z.string().optional(),
    url: z.string(),
    thumbnail_url: z.string().nullish(),
  })
  .passthrough();

const fxMediaSchema = z
  .object({
    photos: z.array(fxPhotoSchema).optional(),
    videos: z.array(fxVideoSchema).optional(),
    external: fxExternalMediaSchema.nullish(),
  })
  .passthrough();

const fxCardSchema = z
  .object({
    url: z.string().optional(),
    title: z.string().nullish(),
    description: z.string().nullish(),
    domain: z.string().nullish(),
    image: z
      .object({
        url: z.string().optional(),
        alt: z.string().nullish(),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();

const fxPollSchema = z
  .object({
    choices: z
      .array(
        z
          .object({
            label: z.string(),
            count: z.number().optional(),
            percentage: z.number().optional(),
          })
          .passthrough(),
      )
      .optional(),
    total_votes: z.number().optional(),
    time_left_en: z.string().nullish(),
  })
  .passthrough();

const fxCommunityNoteSchema = z
  .object({
    text: z.string(),
    facets: z.array(fxFacetSchema).optional(),
  })
  .passthrough();

const fxVideoVariantSchema = z
  .object({
    bit_rate: z.number().optional(),
    bitrate: z.number().optional(),
    content_type: z.string().optional(),
    url: z.string(),
  })
  .passthrough();

const fxArticleMediaInfoSchema = z
  .object({
    __typename: z.string().optional(),
    original_img_url: z.string().optional(),
    media_url_https: z.string().optional(),
    media_url: z.string().optional(),
    ext_alt_text: z.string().nullish(),
    preview_image: z
      .object({
        original_img_url: z.string().optional(),
      })
      .passthrough()
      .nullish(),
    variants: z.array(fxVideoVariantSchema).optional(),
    video_info: z
      .object({
        variants: z.array(fxVideoVariantSchema).optional(),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();

const fxArticleMediaEntitySchema = z
  .object({
    id: z.string().optional(),
    media_id: z.string().optional(),
    media_key: z.string().optional(),
    media_info: fxArticleMediaInfoSchema.nullish(),
  })
  .passthrough();

const fxArticleBlockSchema = z
  .object({
    key: z.string().optional(),
    type: z.string().default("unstyled"),
    text: z.string().default(""),
    inlineStyleRanges: z
      .array(
        z.object({
          offset: z.number(),
          length: z.number(),
          style: z.string(),
        }),
      )
      .optional(),
    entityRanges: z
      .array(
        z.object({
          key: z.union([z.number(), z.string()]),
          offset: z.number(),
          length: z.number(),
        }),
      )
      .optional(),
  })
  .passthrough();

const fxArticleEntityValueSchema = z
  .object({
    type: z.string().optional(),
    data: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

const fxArticleEntityMapEntrySchema = z
  .object({
    key: z.union([z.string(), z.number()]),
    value: fxArticleEntityValueSchema,
  })
  .passthrough();

const fxArticleSchema = z
  .object({
    id: z.string().optional(),
    title: z.string().nullish(),
    preview_text: z.string().nullish(),
    created_at: z.string().nullish(),
    modified_at: z.string().nullish(),
    cover_media: fxArticleMediaEntitySchema.nullish(),
    media_entities: z.array(fxArticleMediaEntitySchema).optional(),
    content: z
      .object({
        blocks: z.array(fxArticleBlockSchema).optional(),
        entityMap: z
          .union([
            z.array(fxArticleEntityMapEntrySchema),
            z.record(z.string(), fxArticleEntityValueSchema),
          ])
          .optional(),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();

const fxBaseStatusSchema = z
  .object({
    id: z.string().optional(),
    url: z.string().optional(),
    text: z.string().optional(),
    raw_text: fxRawTextSchema.nullish(),
    created_at: z.string().nullish(),
    created_timestamp: z.number().nullish(),
    author: fxUserSchema.nullish(),
    media: fxMediaSchema.nullish(),
    card: fxCardSchema.nullish(),
    poll: fxPollSchema.nullish(),
    community_note: fxCommunityNoteSchema.nullish(),
    article: fxArticleSchema.nullish(),
    is_note_tweet: z.boolean().optional(),
    replying_to: z
      .union([
        z.string(),
        z
          .object({
            screen_name: z.string().optional(),
            status: z.string().optional(),
            post: z.string().optional(),
          })
          .passthrough(),
      ])
      .nullish(),
  })
  .passthrough();

export const fxStatusSchema = fxBaseStatusSchema.extend({
  quote: fxBaseStatusSchema.nullish(),
});

export const fxApiResponseSchema = z
  .object({
    code: z.number(),
    message: z.string().optional(),
    status: fxStatusSchema.nullish(),
    tweet: fxStatusSchema.nullish(),
    thread: z.array(fxStatusSchema).nullish(),
    replies: z.array(fxStatusSchema).nullish(),
  })
  .passthrough();

export type FxStatus = z.infer<typeof fxStatusSchema>;
export type FxApiResponse = z.infer<typeof fxApiResponseSchema>;
type FxArticle = z.infer<typeof fxArticleSchema>;
type FxArticleBlock = z.infer<typeof fxArticleBlockSchema>;
type FxArticleEntityValue = z.infer<typeof fxArticleEntityValueSchema>;
type FxArticleMediaEntity = z.infer<typeof fxArticleMediaEntitySchema>;
type FxFacet = z.infer<typeof fxFacetSchema>;

export interface ExtractedXMetadata {
  title?: string;
  description?: string;
  author?: string;
  publisher: string;
  datePublished?: string;
  image?: string;
}

const MAX_TITLE_SNIPPET_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 500;

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeHttpUrl(raw?: string | null): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function formatAuthor(author?: FxStatus["author"]): string | undefined {
  if (!author) {
    return undefined;
  }
  const name = author.name?.trim();
  const handle = author.screen_name?.trim();
  if (name && handle) {
    return `${name} (@${handle})`;
  }
  if (handle) {
    return `@${handle}`;
  }
  return name || undefined;
}

function formatDateIso(
  rawDate?: string | null,
  timestamp?: number | null,
): string | undefined {
  if (rawDate) {
    const parsed = new Date(rawDate);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  if (typeof timestamp === "number" && Number.isFinite(timestamp)) {
    const ms = timestamp > 1e12 ? timestamp : timestamp * 1000;
    const parsed = new Date(ms);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return undefined;
}

function getArticleMediaImageUrl(
  media?: FxArticleMediaEntity | null,
): string | undefined {
  const info = media?.media_info;
  if (!info) {
    return undefined;
  }
  return (
    safeHttpUrl(info.original_img_url) ??
    safeHttpUrl(info.preview_image?.original_img_url) ??
    safeHttpUrl(info.media_url_https) ??
    safeHttpUrl(info.media_url) ??
    undefined
  );
}

function getBestMp4VariantUrl(
  variants?: z.infer<typeof fxVideoVariantSchema>[],
): string | undefined {
  if (!variants || variants.length === 0) {
    return undefined;
  }
  const mp4s = variants
    .filter((v) => v.content_type?.toLowerCase().includes("mp4"))
    .map((v) => ({
      url: safeHttpUrl(v.url),
      bitrate: v.bit_rate ?? v.bitrate ?? 0,
    }))
    .filter((v): v is { url: string; bitrate: number } => Boolean(v.url))
    .sort((a, b) => b.bitrate - a.bitrate);
  return mp4s[0]?.url;
}

function getArticleMediaVideoUrl(
  media?: FxArticleMediaEntity | null,
): string | undefined {
  const info = media?.media_info;
  if (!info) {
    return undefined;
  }
  return (
    getBestMp4VariantUrl(info.variants) ??
    getBestMp4VariantUrl(info.video_info?.variants)
  );
}

function extractPrimaryImageFromStatus(status: FxStatus): string | undefined {
  const articleCover = getArticleMediaImageUrl(status.article?.cover_media);
  if (articleCover) {
    return articleCover;
  }
  for (const entity of status.article?.media_entities ?? []) {
    const url = getArticleMediaImageUrl(entity);
    if (url) {
      return url;
    }
  }
  const photo = safeHttpUrl(status.media?.photos?.[0]?.url);
  if (photo) {
    return photo;
  }
  const videoThumb = safeHttpUrl(status.media?.videos?.[0]?.thumbnail_url);
  if (videoThumb) {
    return videoThumb;
  }
  const externalThumb = safeHttpUrl(status.media?.external?.thumbnail_url);
  if (externalThumb) {
    return externalThumb;
  }
  const cardImage = safeHttpUrl(status.card?.image?.url);
  if (cardImage) {
    return cardImage;
  }
  return undefined;
}

function truncateText(text: string, maxLength: number): string {
  const compact = text.replace(/\s+/g, " ").trim();
  const chars = Array.from(compact);
  if (chars.length <= maxLength) {
    return compact;
  }
  return `${chars
    .slice(0, maxLength - 1)
    .join("")
    .trimEnd()}…`;
}

/**
 * Guards against upstream FxTwitter facet index misalignment (for example,
 * a truncated-post `media` facet whose indices land inside full Note Tweet prose).
 */
function isFacetSliceConsistent(rawSlice: string, facet: FxFacet): boolean {
  const kind = facet.type?.toLowerCase();
  const trimmed = rawSlice.trim();
  if (kind === "media") {
    return (
      /^https?:\/\//i.test(trimmed) ||
      (Boolean(facet.original) && trimmed === facet.original?.trim())
    );
  }
  if (kind === "url") {
    return (
      /^https?:\/\//i.test(trimmed) ||
      (Boolean(facet.original) && trimmed === facet.original?.trim())
    );
  }
  if (kind === "mention") {
    return trimmed.startsWith("@");
  }
  if (kind === "hashtag") {
    return trimmed.startsWith("#");
  }
  return true;
}

function getPlainStatusText(status: FxStatus): string {
  if (status.raw_text?.text) {
    const chars = Array.from(status.raw_text.text);
    const range = status.raw_text.display_text_range;
    const startBound = range
      ? Math.max(0, Math.min(range[0], chars.length))
      : 0;
    const endBound = range
      ? Math.max(startBound, Math.min(range[1], chars.length))
      : chars.length;

    const sortedFacets = [...(status.raw_text.facets ?? [])]
      .filter((f) => {
        const [s, e] = f.indices;
        return s >= startBound && e <= endBound && e > s;
      })
      .sort((a, b) => a.indices[0] - b.indices[0]);

    let cursor = startBound;
    let out = "";
    for (const facet of sortedFacets) {
      const [s, e] = facet.indices;
      if (s < cursor) {
        continue;
      }
      const rawSlice = chars.slice(s, e).join("");
      if (!isFacetSliceConsistent(rawSlice, facet)) {
        continue;
      }
      if (s > cursor) {
        out += chars.slice(cursor, s).join("");
      }
      const kind = facet.type?.toLowerCase();
      if (kind === "media") {
        // Strip inline t.co media links from plain titles/descriptions.
      } else if (kind === "url") {
        out += facet.display?.trim() || facet.replacement?.trim() || rawSlice;
      } else {
        out += rawSlice;
      }
      cursor = e;
    }
    if (cursor < endBound) {
      out += chars.slice(cursor, endBound).join("");
    }
    return out.trim();
  }
  return (status.text ?? "").trim();
}

export function getPrimaryStatus(payload: FxApiResponse): FxStatus | null {
  return payload.status ?? payload.tweet ?? payload.thread?.[0] ?? null;
}

function getReplyingToStatusId(status: FxStatus): string | null {
  if (!status.replying_to || typeof status.replying_to === "string") {
    return null;
  }
  return status.replying_to.status ?? status.replying_to.post ?? null;
}

function compareStatusesChronologically(a: FxStatus, b: FxStatus): number {
  if (
    typeof a.created_timestamp === "number" &&
    typeof b.created_timestamp === "number" &&
    a.created_timestamp !== b.created_timestamp
  ) {
    return a.created_timestamp - b.created_timestamp;
  }
  if (a.id && b.id && /^\d+$/.test(a.id) && /^\d+$/.test(b.id)) {
    const diff = BigInt(a.id) - BigInt(b.id);
    return diff < 0n ? -1 : diff > 0n ? 1 : 0;
  }
  return 0;
}

/**
 * Selects the target post's continuous same-author thread:
 * 1) ancestor/thread posts from `payload.thread`, plus
 * 2) downstream author self-replies from `payload.replies` (when fetched via
 *    `/2/conversation/{id}`), strictly following `replying_to.status` within
 *    the author's own post chain so replies to other commenters are excluded.
 */
export function collectThreadStatuses(payload: FxApiResponse): FxStatus[] {
  const primary = getPrimaryStatus(payload);
  if (!primary) {
    return [];
  }

  const authorId = primary.author?.id;
  const authorHandle = primary.author?.screen_name?.toLowerCase();
  const isSameAuthor = (item: FxStatus) =>
    Boolean(
      (authorId && item.author?.id === authorId) ||
      (authorHandle &&
        item.author?.screen_name?.toLowerCase() === authorHandle) ||
      (!authorId && !authorHandle),
    );

  const seen = new Set<string>();
  const collected: FxStatus[] = [];

  for (const item of payload.thread ?? []) {
    const itemId = item.id ?? "";
    if (itemId && seen.has(itemId)) {
      continue;
    }
    if (!isSameAuthor(item)) {
      continue;
    }
    if (itemId) {
      seen.add(itemId);
    }
    collected.push(item);
  }

  if (!primary.id || !seen.has(primary.id)) {
    if (primary.id) {
      seen.add(primary.id);
    }
    collected.push(primary);
  }

  const authorReplies = (payload.replies ?? []).filter(isSameAuthor);
  const appended: FxStatus[] = [];
  let added = true;
  while (added && authorReplies.length > 0) {
    added = false;
    for (const reply of authorReplies) {
      const replyId = reply.id ?? "";
      if (!replyId || seen.has(replyId)) {
        continue;
      }
      const parentId = getReplyingToStatusId(reply);
      if (parentId && seen.has(parentId)) {
        seen.add(replyId);
        appended.push(reply);
        added = true;
      }
    }
  }

  if (appended.length > 0) {
    appended.sort(compareStatusesChronologically);
    collected.push(...appended);
  }

  return collected.length > 0 ? collected : [primary];
}

export function extractXMetadata(
  payload: FxApiResponse,
): ExtractedXMetadata | null {
  const primary = getPrimaryStatus(payload);
  if (!primary) {
    return null;
  }
  const statuses = collectThreadStatuses(payload);
  const articleStatus = statuses.find((s) => s.article?.title?.trim());
  const article = articleStatus?.article ?? primary.article;

  const author = formatAuthor(primary.author);
  const plainText = getPlainStatusText(primary);

  let title: string | undefined;
  if (article?.title?.trim()) {
    title = article.title.trim();
  } else if (author && plainText) {
    title = `${author}: ${truncateText(plainText, MAX_TITLE_SNIPPET_LENGTH)}`;
  } else if (plainText) {
    title = truncateText(plainText, MAX_TITLE_SNIPPET_LENGTH);
  } else if (author) {
    title = `${author} on X`;
  }

  const descriptionSource = article?.preview_text?.trim() || plainText;
  const description = descriptionSource
    ? truncateText(descriptionSource, MAX_DESCRIPTION_LENGTH)
    : undefined;

  const datePublished =
    formatDateIso(article?.created_at, null) ??
    formatDateIso(primary.created_at, primary.created_timestamp);

  let image: string | undefined;
  for (const item of statuses) {
    image = extractPrimaryImageFromStatus(item);
    if (image) {
      break;
    }
  }
  if (!image && primary.quote) {
    image = extractPrimaryImageFromStatus(primary.quote);
  }
  if (!image) {
    const avatar = safeHttpUrl(primary.author?.avatar_url);
    if (avatar) {
      image = avatar.replace(/_(?:normal|200x200)(\.[a-z]+)$/i, "_400x400$1");
    }
  }

  return {
    title,
    description,
    author,
    publisher: "X",
    datePublished,
    image,
  };
}

function renderFacetHtml(rawSlice: string, facet: FxFacet): string {
  const kind = facet.type?.toLowerCase();
  if (kind === "media") {
    return "";
  }
  if (kind === "url") {
    const href =
      safeHttpUrl(facet.replacement) ??
      safeHttpUrl(facet.original) ??
      safeHttpUrl(rawSlice);
    const label =
      facet.display?.trim() ||
      facet.replacement?.trim() ||
      rawSlice.trim() ||
      href ||
      "";
    if (href) {
      return `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
    }
    return escapeHtml(label);
  }
  if (kind === "mention") {
    const handle = (facet.original || rawSlice).replace(/^@/, "").trim();
    if (handle) {
      return `<a href="https://x.com/${encodeURIComponent(handle)}">${escapeHtml(rawSlice)}</a>`;
    }
    return escapeHtml(rawSlice);
  }
  if (kind === "hashtag") {
    const tag = rawSlice.replace(/^#/, "").trim();
    if (tag) {
      return `<a href="https://x.com/hashtag/${encodeURIComponent(tag)}">${escapeHtml(rawSlice)}</a>`;
    }
    return escapeHtml(rawSlice);
  }
  if (kind === "bold") {
    return `<strong>${escapeHtml(rawSlice)}</strong>`;
  }
  if (kind === "italic") {
    return `<em>${escapeHtml(rawSlice)}</em>`;
  }
  if (kind === "underline") {
    return `<u>${escapeHtml(rawSlice)}</u>`;
  }
  if (kind === "strikethrough") {
    return `<s>${escapeHtml(rawSlice)}</s>`;
  }
  return escapeHtml(rawSlice);
}

function renderParagraphsFromHtmlLines(inlineHtml: string): string {
  const normalized = inlineHtml.replace(/\r\n?/g, "\n").trim();
  if (!normalized) {
    return "";
  }
  return normalized
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, "<br />")}</p>`)
    .join("\n");
}

function renderTextWithFacets(
  text: string,
  facets?: FxFacet[],
  range?: [number, number],
  skipArticleSelfUrls = false,
): string {
  // X/FxTwitter facet indices and display_text_range count Unicode code points
  // (not UTF-16 code units), so emojis like 🎵 count as 1 instead of 2.
  const chars = Array.from(text);
  const startBound = range ? Math.max(0, Math.min(range[0], chars.length)) : 0;
  const endBound = range
    ? Math.max(startBound, Math.min(range[1], chars.length))
    : chars.length;

  const sortedFacets = [...(facets ?? [])]
    .filter((f) => {
      const [s, e] = f.indices;
      return s >= startBound && e <= endBound && e > s;
    })
    .sort((a, b) => a.indices[0] - b.indices[0]);

  let cursor = startBound;
  let out = "";

  for (const facet of sortedFacets) {
    const [s, e] = facet.indices;
    if (s < cursor) {
      continue;
    }
    const rawSlice = chars.slice(s, e).join("");
    if (!isFacetSliceConsistent(rawSlice, facet)) {
      continue;
    }
    if (s > cursor) {
      out += escapeHtml(chars.slice(cursor, s).join(""));
    }
    if (
      skipArticleSelfUrls &&
      facet.type?.toLowerCase() === "url" &&
      /https?:\/\/(?:x|twitter)\.com\/i\/article\//i.test(
        facet.replacement ?? facet.original ?? "",
      )
    ) {
      cursor = e;
      continue;
    }
    out += renderFacetHtml(rawSlice, facet);
    cursor = e;
  }

  if (cursor < endBound) {
    out += escapeHtml(chars.slice(cursor, endBound).join(""));
  }

  return renderParagraphsFromHtmlLines(out);
}

function renderStatusText(status: FxStatus): string {
  const hasArticle = Boolean(status.article?.content?.blocks?.length);
  if (status.raw_text?.text) {
    return renderTextWithFacets(
      status.raw_text.text,
      status.raw_text.facets,
      status.raw_text.display_text_range,
      hasArticle,
    );
  }
  if (!status.text) {
    return "";
  }
  if (hasArticle && /^https?:\/\/t\.co\/\w+$/i.test(status.text.trim())) {
    return "";
  }
  return renderParagraphsFromHtmlLines(escapeHtml(status.text));
}

function buildArticleEntityMap(
  article: FxArticle,
): Map<string, FxArticleEntityValue> {
  const map = new Map<string, FxArticleEntityValue>();
  const rawMap = article.content?.entityMap;
  if (!rawMap) {
    return map;
  }
  if (Array.isArray(rawMap)) {
    rawMap.forEach((entry, index) => {
      map.set(String(entry.key), entry.value);
      if (!map.has(String(index))) {
        map.set(String(index), entry.value);
      }
    });
  } else {
    for (const [key, value] of Object.entries(rawMap)) {
      map.set(key, value);
    }
  }
  return map;
}

function buildArticleMediaMap(
  article: FxArticle,
): Map<string, FxArticleMediaEntity> {
  const map = new Map<string, FxArticleMediaEntity>();
  for (const entity of article.media_entities ?? []) {
    if (entity.media_id) {
      map.set(entity.media_id, entity);
    }
    if (entity.id) {
      map.set(entity.id, entity);
    }
  }
  return map;
}

/**
 * Renders inline styles and LINK entities of a Draft.js block without
 * producing overlapping/malformed HTML tags by slicing at all range boundaries.
 */
function renderDraftBlockInlineHtml(
  block: FxArticleBlock,
  entityMap: Map<string, FxArticleEntityValue>,
): string {
  const text = block.text;
  if (!text) {
    return "";
  }
  const styles = block.inlineStyleRanges ?? [];
  const entities = block.entityRanges ?? [];
  if (styles.length === 0 && entities.length === 0) {
    return escapeHtml(text);
  }

  const points = new Set<number>([0, text.length]);
  for (const s of styles) {
    const start = Math.max(0, Math.min(s.offset, text.length));
    const end = Math.max(start, Math.min(s.offset + s.length, text.length));
    points.add(start);
    points.add(end);
  }
  for (const e of entities) {
    const start = Math.max(0, Math.min(e.offset, text.length));
    const end = Math.max(start, Math.min(e.offset + e.length, text.length));
    points.add(start);
    points.add(end);
  }

  const sortedPoints = [...points].sort((a, b) => a - b);
  let html = "";

  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i];
    const end = sortedPoints[i + 1];
    if (end <= start) {
      continue;
    }

    let segment = escapeHtml(text.slice(start, end));

    const activeStyles = new Set<string>();
    for (const s of styles) {
      if (s.offset <= start && s.offset + s.length >= end) {
        activeStyles.add(s.style.toUpperCase());
      }
    }
    if (activeStyles.has("CODE")) {
      segment = `<code>${segment}</code>`;
    }
    if (activeStyles.has("BOLD")) {
      segment = `<strong>${segment}</strong>`;
    }
    if (activeStyles.has("ITALIC")) {
      segment = `<em>${segment}</em>`;
    }
    if (activeStyles.has("STRIKETHROUGH")) {
      segment = `<s>${segment}</s>`;
    }

    const activeLink = entities.find((e) => {
      if (e.offset > start || e.offset + e.length < end) {
        return false;
      }
      const entity = entityMap.get(String(e.key));
      return entity?.type?.toUpperCase() === "LINK";
    });
    if (activeLink) {
      const entity = entityMap.get(String(activeLink.key));
      const urlCandidate =
        typeof entity?.data?.url === "string"
          ? entity.data.url
          : typeof entity?.data?.href === "string"
            ? entity.data.href
            : undefined;
      const href = safeHttpUrl(urlCandidate);
      if (href) {
        segment = `<a href="${escapeHtml(href)}">${segment}</a>`;
      }
    }

    html += segment;
  }

  return html;
}

function renderArticleAtomicBlock(
  block: FxArticleBlock,
  entityMap: Map<string, FxArticleEntityValue>,
  mediaMap: Map<string, FxArticleMediaEntity>,
  fallbackStatusUrl?: string | null,
): string {
  const firstEntityRange = block.entityRanges?.[0];
  if (!firstEntityRange) {
    return "";
  }
  const entity = entityMap.get(String(firstEntityRange.key));
  if (!entity) {
    return "";
  }
  const entityType = entity.type?.toUpperCase();
  const data = entity.data ?? {};

  if (entityType === "MEDIA") {
    const mediaItems = Array.isArray(data.mediaItems) ? data.mediaItems : [];
    const parts: string[] = [];
    for (const rawItem of mediaItems) {
      if (!rawItem || typeof rawItem !== "object") {
        continue;
      }
      const item = rawItem as Record<string, unknown>;
      const mediaId =
        typeof item.mediaId === "string"
          ? item.mediaId
          : typeof item.localMediaId === "string"
            ? item.localMediaId
            : "";
      const media = mediaMap.get(mediaId);
      const typename = media?.media_info?.__typename;
      const isVideo =
        typename === "ApiVideo" ||
        typename === "ApiGif" ||
        item.mediaCategory === "DraftTweetVideo";
      const imgUrl = getArticleMediaImageUrl(media);
      const mp4Url = isVideo ? getArticleMediaVideoUrl(media) : undefined;
      const alt = media?.media_info?.ext_alt_text?.trim() ?? "";

      if (mp4Url) {
        const posterAttr = imgUrl ? ` poster="${escapeHtml(imgUrl)}"` : "";
        const caption = alt
          ? `<figcaption>${escapeHtml(alt)}</figcaption>`
          : "";
        parts.push(
          `<figure><video controls preload="metadata"${posterAttr}><source src="${escapeHtml(mp4Url)}" type="video/mp4" /></video>${caption}</figure>`,
        );
      } else if (imgUrl) {
        const linkHref = isVideo ? safeHttpUrl(fallbackStatusUrl) : null;
        const caption = alt
          ? `<figcaption>${escapeHtml(alt)}</figcaption>`
          : linkHref
            ? `<figcaption><a href="${escapeHtml(linkHref)}">View video on X</a></figcaption>`
            : "";
        parts.push(
          `<figure><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(alt || (isVideo ? "Video on X" : ""))}" />${caption}</figure>`,
        );
      }
    }
    return parts.join("\n");
  }

  if (entityType === "MARKDOWN" && typeof data.markdown === "string") {
    const md = data.markdown.trim();
    if (!md) {
      return "";
    }
    const fenceMatch = md.match(/^```[^\n]*\n([\s\S]*?)\n?```$/);
    if (fenceMatch) {
      return `<pre><code>${escapeHtml(fenceMatch[1])}</code></pre>`;
    }
    return renderParagraphsFromHtmlLines(escapeHtml(md));
  }

  if (entityType === "TWEET" && typeof data.tweetId === "string") {
    const tweetUrl = `https://x.com/i/web/status/${encodeURIComponent(data.tweetId)}`;
    return `<blockquote><p><a href="${tweetUrl}">Embedded X post (${escapeHtml(data.tweetId)})</a></p></blockquote>`;
  }

  if (entityType === "DIVIDER") {
    return "<hr />";
  }

  return "";
}

function renderArticleHtml(
  article: FxArticle,
  fallbackStatusUrl?: string | null,
): string {
  const parts: string[] = [];
  const title = article.title?.trim();

  const coverUrl = getArticleMediaImageUrl(article.cover_media);
  if (coverUrl) {
    const alt = article.cover_media?.media_info?.ext_alt_text?.trim() ?? "";
    parts.push(
      `<figure><img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(alt)}" /></figure>`,
    );
  }

  const blocks = article.content?.blocks ?? [];
  if (blocks.length === 0) {
    if (article.preview_text?.trim()) {
      parts.push(
        renderParagraphsFromHtmlLines(escapeHtml(article.preview_text)),
      );
    }
    return parts.join("\n");
  }

  const entityMap = buildArticleEntityMap(article);
  const mediaMap = buildArticleMediaMap(article);

  let listTag: "ul" | "ol" | null = null;
  let codeLines: string[] = [];

  const flushList = () => {
    if (listTag) {
      parts.push(`</${listTag}>`);
      listTag = null;
    }
  };

  const flushCode = () => {
    if (codeLines.length > 0) {
      parts.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      codeLines = [];
    }
  };

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const blockType = block.type.toLowerCase();

    if (blockType === "code-block") {
      flushList();
      codeLines.push(block.text);
      continue;
    }
    flushCode();

    if (
      blockType === "unordered-list-item" ||
      blockType === "ordered-list-item"
    ) {
      const targetTag = blockType === "unordered-list-item" ? "ul" : "ol";
      if (listTag !== targetTag) {
        flushList();
        parts.push(`<${targetTag}>`);
        listTag = targetTag;
      }
      const inlineHtml = renderDraftBlockInlineHtml(block, entityMap).replace(
        /\r?\n/g,
        "<br />",
      );
      if (inlineHtml.trim()) {
        parts.push(`<li>${inlineHtml}</li>`);
      }
      continue;
    }
    flushList();

    if (blockType === "atomic") {
      const atomicHtml = renderArticleAtomicBlock(
        block,
        entityMap,
        mediaMap,
        fallbackStatusUrl,
      );
      if (atomicHtml) {
        parts.push(atomicHtml);
      }
      continue;
    }

    const inlineHtml = renderDraftBlockInlineHtml(block, entityMap).replace(
      /\r?\n/g,
      "<br />",
    );
    if (!inlineHtml.trim()) {
      continue;
    }

    // Karakeep's reader header already renders `article.title`, so step article
    // section headings down one level (header-one -> h2, header-two -> h3, etc.).
    if (blockType === "header-one") {
      if (i === 0 && title && block.text.trim() === title) {
        continue;
      }
      parts.push(`<h2>${inlineHtml}</h2>`);
    } else if (blockType === "header-two") {
      parts.push(`<h3>${inlineHtml}</h3>`);
    } else if (blockType === "header-three") {
      parts.push(`<h4>${inlineHtml}</h4>`);
    } else if (blockType === "blockquote") {
      parts.push(`<blockquote><p>${inlineHtml}</p></blockquote>`);
    } else {
      parts.push(`<p>${inlineHtml}</p>`);
    }
  }

  flushList();
  flushCode();
  return parts.join("\n");
}

function renderStatusMedia(status: FxStatus): string {
  const parts: string[] = [];

  for (const photo of status.media?.photos ?? []) {
    const src = safeHttpUrl(photo.url);
    if (!src) {
      continue;
    }
    const alt = photo.altText?.trim() ?? "";
    const caption = alt ? `<figcaption>${escapeHtml(alt)}</figcaption>` : "";
    parts.push(
      `<figure><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" />${caption}</figure>`,
    );
  }

  for (const video of status.media?.videos ?? []) {
    const thumb = safeHttpUrl(video.thumbnail_url);
    const mp4Url = safeHttpUrl(video.url)?.toLowerCase().includes(".mp4")
      ? safeHttpUrl(video.url)
      : null;
    const linkHref = safeHttpUrl(status.url) ?? safeHttpUrl(video.url);
    const label = video.type === "gif" ? "View GIF on X" : "View video on X";
    if (mp4Url) {
      const posterAttr = thumb ? ` poster="${escapeHtml(thumb)}"` : "";
      const caption = linkHref
        ? `<figcaption><a href="${escapeHtml(linkHref)}">${label}</a></figcaption>`
        : "";
      parts.push(
        `<figure><video controls preload="metadata"${posterAttr}><source src="${escapeHtml(mp4Url)}" type="video/mp4" /></video>${caption}</figure>`,
      );
    } else if (thumb) {
      const caption = linkHref
        ? `<figcaption><a href="${escapeHtml(linkHref)}">${label}</a></figcaption>`
        : "";
      parts.push(
        `<figure><img src="${escapeHtml(thumb)}" alt="${label}" />${caption}</figure>`,
      );
    } else if (linkHref) {
      parts.push(`<p><a href="${escapeHtml(linkHref)}">${label}</a></p>`);
    }
  }

  if (status.media?.external) {
    const extUrl = safeHttpUrl(status.media.external.url);
    const extThumb = safeHttpUrl(status.media.external.thumbnail_url);
    if (extThumb && extUrl) {
      parts.push(
        `<figure><img src="${escapeHtml(extThumb)}" alt="External media" /><figcaption><a href="${escapeHtml(extUrl)}">${escapeHtml(extUrl)}</a></figcaption></figure>`,
      );
    } else if (extUrl) {
      parts.push(
        `<p><a href="${escapeHtml(extUrl)}">${escapeHtml(extUrl)}</a></p>`,
      );
    }
  }

  return parts.join("\n");
}

function renderStatusPoll(status: FxStatus): string {
  const choices = status.poll?.choices;
  if (!choices || choices.length === 0) {
    return "";
  }
  const items = choices
    .map((choice) => {
      const pct =
        typeof choice.percentage === "number"
          ? ` (${Math.round(choice.percentage)}%)`
          : "";
      return `<li>${escapeHtml(choice.label)}${pct}</li>`;
    })
    .join("\n");
  const summary =
    typeof status.poll?.total_votes === "number"
      ? `<p>Poll: ${status.poll.total_votes} votes</p>`
      : "";
  return `<ul>\n${items}\n</ul>\n${summary}`.trim();
}

function renderStatusCard(status: FxStatus): string {
  const card = status.card;
  if (!card || status.article) {
    return "";
  }
  const href = safeHttpUrl(card.url);
  const title = card.title?.trim();
  const desc = card.description?.trim();
  if (!title && !desc) {
    return "";
  }
  const parts: string[] = [];
  if (title && href) {
    parts.push(`<p><a href="${escapeHtml(href)}">${escapeHtml(title)}</a></p>`);
  } else if (title) {
    parts.push(`<p><strong>${escapeHtml(title)}</strong></p>`);
  }
  if (desc) {
    parts.push(`<p>${escapeHtml(desc)}</p>`);
  }
  return parts.join("\n");
}

function renderCommunityNote(status: FxStatus): string {
  const note = status.community_note;
  if (!note?.text?.trim()) {
    return "";
  }
  const body = renderTextWithFacets(note.text, note.facets);
  return body
    ? `<aside><p><strong>Community Note</strong></p>\n${body}</aside>`
    : "";
}

function renderSingleStatusBody(
  status: FxStatus,
  opts?: { includeQuote?: boolean; includeAuthorHeading?: boolean },
): string {
  const parts: string[] = [];

  if (opts?.includeAuthorHeading) {
    const author = formatAuthor(status.author);
    const statusUrl = safeHttpUrl(status.url);
    if (author && statusUrl) {
      parts.push(
        `<p><strong><a href="${escapeHtml(statusUrl)}">${escapeHtml(author)}</a></strong></p>`,
      );
    } else if (author) {
      parts.push(`<p><strong>${escapeHtml(author)}</strong></p>`);
    }
  }

  if (status.article) {
    const articleHtml = renderArticleHtml(status.article, status.url);
    if (articleHtml) {
      parts.push(articleHtml);
    }
  }

  const textHtml = renderStatusText(status);
  if (textHtml) {
    parts.push(textHtml);
  }

  const mediaHtml = renderStatusMedia(status);
  if (mediaHtml) {
    parts.push(mediaHtml);
  }

  const pollHtml = renderStatusPoll(status);
  if (pollHtml) {
    parts.push(pollHtml);
  }

  const cardHtml = renderStatusCard(status);
  if (cardHtml) {
    parts.push(cardHtml);
  }

  if (opts?.includeQuote && status.quote) {
    const quoteBody = renderSingleStatusBody(status.quote, {
      includeQuote: false,
      includeAuthorHeading: true,
    });
    if (quoteBody) {
      parts.push(`<blockquote>\n${quoteBody}\n</blockquote>`);
    }
  }

  const communityNoteHtml = renderCommunityNote(status);
  if (communityNoteHtml) {
    parts.push(communityNoteHtml);
  }

  return parts.join("\n");
}

/**
 * Renders an FxTwitter `/2/thread/{id}` or `/2/status/{id}` response into
 * clean semantic HTML ready for DOMPurify sanitization, full-text indexing,
 * highlighting, and paragraph-by-paragraph reader translation.
 */
export function renderXContentHtml(payload: FxApiResponse): string | null {
  const statuses = collectThreadStatuses(payload);
  if (statuses.length === 0) {
    return null;
  }

  const renderedSections = statuses
    .map((status) => renderSingleStatusBody(status, { includeQuote: true }))
    .filter((html) => html.trim().length > 0);

  if (renderedSections.length === 0) {
    return null;
  }

  if (renderedSections.length === 1) {
    return `<article>\n${renderedSections[0]}\n</article>`;
  }

  const joined = renderedSections
    .map((section) => `<section>\n${section}\n</section>`)
    .join("\n<hr />\n");
  return `<article>\n${joined}\n</article>`;
}
