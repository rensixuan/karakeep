import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { prepareTranslationContent } from "@karakeep/shared/translation-content";

import { extractMetadata } from "../../extractMetadata";
import { sanitizeProvidedContent } from "../../readableContent";
import {
  clearFxTwitterCache,
  getXPostContent,
  xMetadataRules,
} from "./fxtwitter";
import {
  extractXMetadata,
  fxApiResponseSchema,
  renderXContentHtml,
} from "./render";
import { extractXStatusId } from "./url";

const fetchWithProxyMock = vi.fn();

vi.mock("../../../../../network", () => ({
  fetchWithProxy: (...args: unknown[]) => fetchWithProxyMock(...args),
}));

function makeJsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

describe("extractXStatusId", () => {
  it("extracts status IDs from x.com, twitter.com, mobile and web status URLs", () => {
    expect(extractXStatusId("https://x.com/alice/status/1234567890")).toBe(
      "1234567890",
    );
    expect(
      extractXStatusId("https://twitter.com/alice/statuses/987654321?s=20"),
    ).toBe("987654321");
    expect(
      extractXStatusId("https://mobile.x.com/i/web/status/1122334455"),
    ).toBe("1122334455");
  });

  it("recovers status IDs from unauthenticated login-wall redirect URLs", () => {
    expect(
      extractXStatusId(
        "https://x.com/i/flow/login?redirect_after_login=%2Falice%2Fstatus%2F2020202020",
      ),
    ).toBe("2020202020");
  });

  it("returns null for non-post X URLs and other domains", () => {
    expect(extractXStatusId("https://x.com/alice")).toBeNull();
    expect(extractXStatusId("https://x.com/search?q=123456")).toBeNull();
    expect(
      extractXStatusId("https://example.com/alice/status/123456"),
    ).toBeNull();
  });
});

describe("FxTwitter renderer & metadata extraction", () => {
  it("renders rich text facets, photos, quote, poll, and community note safely", () => {
    const payload = fxApiResponseSchema.parse({
      code: 200,
      status: {
        id: "100",
        url: "https://x.com/alice/status/100",
        text: "Check https://t.co/abc @bob <script>alert(1)</script>\n\nSecond paragraph.",
        raw_text: {
          text: "Check https://t.co/abc @bob <script>alert(1)</script>\n\nSecond paragraph. https://t.co/pic",
          display_text_range: [0, 72],
          facets: [
            {
              type: "url",
              indices: [6, 22],
              original: "https://t.co/abc",
              replacement: "https://example.com/docs",
              display: "example.com/docs",
            },
            {
              type: "mention",
              indices: [23, 27],
            },
          ],
        },
        created_at: "Tue Dec 29 08:00:00 +0000 2026",
        author: {
          id: "u1",
          name: "Alice",
          screen_name: "alice",
        },
        media: {
          photos: [
            {
              url: "https://pbs.twimg.com/media/photo1.jpg",
              altText: "Diagram showing flow",
            },
          ],
        },
        quote: {
          id: "99",
          url: "https://x.com/carol/status/99",
          text: "Original quoted point.",
          author: { id: "u2", name: "Carol", screen_name: "carol" },
        },
        poll: {
          total_votes: 42,
          choices: [
            { label: "Yes", percentage: 75 },
            { label: "No", percentage: 25 },
          ],
        },
        community_note: {
          text: "Additional context for readers.",
          facets: [],
        },
      },
    });

    const meta = extractXMetadata(payload);
    expect(meta?.author).toBe("Alice (@alice)");
    expect(meta?.publisher).toBe("X");
    expect(meta?.image).toBe("https://pbs.twimg.com/media/photo1.jpg");
    expect(meta?.datePublished).toBe("2026-12-29T08:00:00.000Z");

    const html = renderXContentHtml(payload)!;
    expect(html).toContain(
      '<a href="https://example.com/docs">example.com/docs</a>',
    );
    expect(html).toContain('<a href="https://x.com/bob">@bob</a>');
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).toContain("<p>Second paragraph.</p>");
    expect(html).toContain('src="https://pbs.twimg.com/media/photo1.jpg"');
    expect(html).toContain("<figcaption>Diagram showing flow</figcaption>");
    expect(html).toContain("<blockquote>");
    expect(html).toContain("Original quoted point.");
    expect(html).toContain("Yes (75%)");
    expect(html).toContain("Additional context for readers.");

    // Verify compatibility with DOMPurify and reader translation segmentation.
    const { readableContent } = sanitizeProvidedContent(
      html,
      "<html><body></body></html>",
      "https://x.com/alice/status/100",
    );
    const prepared = prepareTranslationContent(
      readableContent.content,
      meta?.title ?? "",
      "gpt-5.4-mini",
      "user-1",
    );
    expect(prepared.segments.length).toBeGreaterThanOrEqual(4);
    expect(
      prepared.segments.some((s) => s.text.includes("Second paragraph.")),
    ).toBe(true);
  });

  it("handles Unicode code point facet indices and display_text_range with emojis", () => {
    const text =
      "Off to work we go 🎵\n\n@astro_anil and @csa_asc exited. https://t.co/abc";
    const payload = fxApiResponseSchema.parse({
      code: 200,
      status: {
        id: "101",
        text,
        raw_text: {
          text,
          display_text_range: [0, 54],
          facets: [
            { type: "mention", indices: [21, 32], original: "astro_anil" },
            { type: "mention", indices: [37, 45], original: "csa_asc" },
            {
              type: "media",
              indices: [55, 71],
              original: "https://t.co/abc",
            },
          ],
        },
        author: { id: "u1", name: "NASA", screen_name: "NASA" },
      },
    });

    const meta = extractXMetadata(payload);
    expect(meta?.description).toBe(
      "Off to work we go 🎵 @astro_anil and @csa_asc exited.",
    );

    const html = renderXContentHtml(payload)!;
    expect(html).toContain("<p>Off to work we go 🎵</p>");
    expect(html).toContain(
      '<p><a href="https://x.com/astro_anil">@astro_anil</a> and <a href="https://x.com/csa_asc">@csa_asc</a> exited.</p>',
    );
  });

  it("unrolls continuous same-author threads and ignores other authors", () => {
    const payload = fxApiResponseSchema.parse({
      code: 200,
      status: {
        id: "201",
        text: "Part 1 of thread.",
        author: { id: "u1", name: "Alice", screen_name: "alice" },
      },
      thread: [
        {
          id: "201",
          text: "Part 1 of thread.",
          author: { id: "u1", name: "Alice", screen_name: "alice" },
        },
        {
          id: "202",
          text: "Someone else replying.",
          author: { id: "u9", name: "Other", screen_name: "other" },
        },
        {
          id: "203",
          text: "Part 2 of thread.",
          author: { id: "u1", name: "Alice", screen_name: "alice" },
        },
      ],
    });

    const html = renderXContentHtml(payload)!;
    expect(html).toContain("<section>");
    expect(html).toContain("<hr />");
    expect(html).toContain("Part 1 of thread.");
    expect(html).toContain("Part 2 of thread.");
    expect(html).not.toContain("Someone else replying.");
  });

  it("renders X Article Draft.js blocks, inline styles, links, code and media entities", () => {
    const payload = fxApiResponseSchema.parse({
      code: 200,
      status: {
        id: "300",
        text: "https://t.co/articleonly",
        author: { id: "u1", name: "Alice", screen_name: "alice" },
        article: {
          title: "Deep Dive into SQLite",
          preview_text: "A practical guide to WAL mode and indexing.",
          created_at: "2026-12-28T10:00:00Z",
          cover_media: {
            media_id: "cover-1",
            media_info: {
              __typename: "ApiImage",
              original_img_url: "https://pbs.twimg.com/media/cover.jpg",
            },
          },
          media_entities: [
            {
              media_id: "m-1",
              media_info: {
                __typename: "ApiImage",
                original_img_url: "https://pbs.twimg.com/media/inline.png",
                ext_alt_text: "B-tree layout",
              },
            },
            {
              media_id: "v-1",
              media_info: {
                __typename: "ApiVideo",
                preview_image: {
                  original_img_url: "https://pbs.twimg.com/thumb/demo.jpg",
                },
                variants: [
                  {
                    bit_rate: 256000,
                    content_type: "video/mp4",
                    url: "https://video.twimg.com/low.mp4",
                  },
                  {
                    bit_rate: 2176000,
                    content_type: "video/mp4",
                    url: "https://video.twimg.com/hd.mp4",
                  },
                ],
              },
            },
          ],
          content: {
            blocks: [
              { type: "header-one", text: "Why WAL matters" },
              {
                type: "unstyled",
                text: "Read the docs carefully.",
                inlineStyleRanges: [
                  { offset: 0, length: 13, style: "Bold" },
                  { offset: 9, length: 4, style: "Italic" },
                ],
                entityRanges: [{ key: 0, offset: 9, length: 4 }],
              },
              { type: "blockquote", text: "Line one\nLine two" },
              { type: "unordered-list-item", text: "Concurrent readers" },
              { type: "unordered-list-item", text: "Faster commits" },
              {
                type: "atomic",
                text: " ",
                entityRanges: [{ key: 1, offset: 0, length: 1 }],
              },
              {
                type: "atomic",
                text: " ",
                entityRanges: [{ key: 2, offset: 0, length: 1 }],
              },
              {
                type: "atomic",
                text: " ",
                entityRanges: [{ key: 3, offset: 0, length: 1 }],
              },
            ],
            entityMap: [
              {
                key: "0",
                value: {
                  type: "LINK",
                  data: { url: "https://sqlite.org/wal.html" },
                },
              },
              {
                key: "1",
                value: {
                  type: "MEDIA",
                  data: { mediaItems: [{ mediaId: "m-1" }] },
                },
              },
              {
                key: "2",
                value: {
                  type: "MARKDOWN",
                  data: { markdown: "```sql\nPRAGMA journal_mode=WAL;\n```" },
                },
              },
              {
                key: "3",
                value: {
                  type: "MEDIA",
                  data: {
                    mediaItems: [
                      { mediaCategory: "DraftTweetVideo", mediaId: "v-1" },
                    ],
                  },
                },
              },
            ],
          },
        },
      },
    });

    const meta = extractXMetadata(payload);
    expect(meta?.title).toBe("Deep Dive into SQLite");
    expect(meta?.description).toBe(
      "A practical guide to WAL mode and indexing.",
    );
    expect(meta?.image).toBe("https://pbs.twimg.com/media/cover.jpg");

    const html = renderXContentHtml(payload)!;
    expect(html).not.toContain("<h1>Deep Dive into SQLite</h1>");
    expect(html).toContain("<h2>Why WAL matters</h2>");
    expect(html).toContain(
      "<blockquote><p>Line one<br />Line two</p></blockquote>",
    );
    expect(html).toContain(
      '<a href="https://sqlite.org/wal.html"><em><strong>docs</strong></em></a>',
    );
    expect(html).toContain(
      "<ul>\n<li>Concurrent readers</li>\n<li>Faster commits</li>\n</ul>",
    );
    expect(html).toContain('src="https://pbs.twimg.com/media/inline.png"');
    expect(html).toContain("<figcaption>B-tree layout</figcaption>");
    expect(html).toContain('poster="https://pbs.twimg.com/thumb/demo.jpg"');
    expect(html).toContain('src="https://video.twimg.com/hd.mp4"');
    expect(html).toContain("<pre><code>PRAGMA journal_mode=WAL;</code></pre>");
    expect(html).not.toContain("https://t.co/articleonly");
  });

  it("ignores misaligned media/url facets that overlap normal prose in Note Tweets", () => {
    const text =
      "即使你合上电脑去睡觉，Agent 依然能自主编写代码、验证结果、修复问题并完成交付。";
    const payload = fxApiResponseSchema.parse({
      code: 200,
      status: {
        id: "400",
        text,
        raw_text: {
          text,
          display_text_range: [0, Array.from(text).length],
          facets: [
            {
              type: "media",
              indices: [17, 40],
              original: "https://t.co/vIuAVWfNnk",
            },
          ],
        },
        author: { id: "u1", name: "Yoe", screen_name: "Yeeooc3" },
      },
    });

    const meta = extractXMetadata(payload);
    expect(meta?.description).toContain(
      "Agent 依然能自主编写代码、验证结果、修复问题并完成交付。",
    );
    const html = renderXContentHtml(payload)!;
    expect(html).toContain(
      "<p>即使你合上电脑去睡觉，Agent 依然能自主编写代码、验证结果、修复问题并完成交付。</p>",
    );
  });

  it("appends downstream author self-replies from /2/conversation while excluding replies to other users", () => {
    const payload = fxApiResponseSchema.parse({
      code: 200,
      status: {
        id: "1000",
        text: "Main post introducing the project.",
        created_timestamp: 1000,
        author: { id: "u1", name: "Alice", screen_name: "alice" },
      },
      thread: [
        {
          id: "1000",
          text: "Main post introducing the project.",
          created_timestamp: 1000,
          author: { id: "u1", name: "Alice", screen_name: "alice" },
        },
      ],
      replies: [
        {
          id: "1002",
          text: "Part 3: benchmark details.",
          created_timestamp: 1020,
          author: { id: "u1", name: "Alice", screen_name: "alice" },
          replying_to: { screen_name: "alice", status: "1001" },
        },
        {
          id: "1001",
          text: "Repo link: https://github.com/example/repo",
          created_timestamp: 1010,
          author: { id: "u1", name: "Alice", screen_name: "alice" },
          replying_to: { screen_name: "alice", status: "1000" },
        },
        {
          id: "1005",
          text: "@bob haha thanks!",
          created_timestamp: 1030,
          author: { id: "u1", name: "Alice", screen_name: "alice" },
          replying_to: { screen_name: "bob", status: "1004" },
        },
        {
          id: "1004",
          text: "Nice post!",
          created_timestamp: 1025,
          author: { id: "u2", name: "Bob", screen_name: "bob" },
          replying_to: { screen_name: "alice", status: "1000" },
        },
      ],
    });

    const html = renderXContentHtml(payload)!;
    expect(html).toContain("Main post introducing the project.");
    expect(html).toContain("Repo link: https://github.com/example/repo");
    expect(html).toContain("Part 3: benchmark details.");
    expect(html.indexOf("Repo link:")).toBeLessThan(
      html.indexOf("Part 3: benchmark details."),
    );
    expect(html).not.toContain("haha thanks!");
    expect(html).not.toContain("Nice post!");
  });
});

describe("FxTwitter client integration & fallback", () => {
  const originalEnv = process.env.CRAWLER_X_FXTWITTER_API_URL;

  beforeEach(() => {
    clearFxTwitterCache();
    fetchWithProxyMock.mockReset();
  });

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.CRAWLER_X_FXTWITTER_API_URL;
    } else {
      process.env.CRAWLER_X_FXTWITTER_API_URL = originalEnv;
    }
  });

  it("stays disabled and makes zero requests when CRAWLER_X_FXTWITTER_API_URL is unset", async () => {
    delete process.env.CRAWLER_X_FXTWITTER_API_URL;
    const content = await getXPostContent("https://x.com/alice/status/123");
    expect(content).toBeNull();
    expect(fetchWithProxyMock).not.toHaveBeenCalled();

    const meta = await extractMetadata(
      '<html><head><meta property="og:image" content="https://pbs.twimg.com/a_200x200.jpg"></head><body></body></html>',
      "https://x.com/alice/status/123",
      [xMetadataRules],
    );
    expect(meta.image).toBe("https://pbs.twimg.com/a_400x400.jpg");
    expect(fetchWithProxyMock).not.toHaveBeenCalled();
  });

  it("shares one /2/conversation/{id} request between metadata() and provideContent(), and prefers author avatar over login-wall og:image", async () => {
    process.env.CRAWLER_X_FXTWITTER_API_URL = "https://api.fxtwitter.com/";
    fetchWithProxyMock.mockResolvedValueOnce(
      makeJsonResponse({
        code: 200,
        status: {
          id: "555",
          text: "Text-only post without media.",
          author: {
            id: "u1",
            name: "Alice",
            screen_name: "alice",
            avatar_url: "https://pbs.twimg.com/profile_images/1/a_normal.jpg",
          },
        },
        thread: [
          {
            id: "555",
            text: "Text-only post without media.",
            author: {
              id: "u1",
              name: "Alice",
              screen_name: "alice",
              avatar_url: "https://pbs.twimg.com/profile_images/1/a_normal.jpg",
            },
          },
        ],
      }),
    );

    const url = "https://x.com/alice/status/555";
    const meta = await extractMetadata(
      '<html><head><title>Log in to X</title><meta property="og:image" content="https://abs.twimg.com/login-wall.png"></head><body></body></html>',
      url,
      [xMetadataRules],
    );
    const content = await getXPostContent(url);

    expect(fetchWithProxyMock).toHaveBeenCalledTimes(1);
    expect(fetchWithProxyMock.mock.calls[0]?.[0]).toBe(
      "https://api.fxtwitter.com/2/conversation/555",
    );
    expect(meta.title).toBe("Alice (@alice): Text-only post without media.");
    expect(meta.author).toBe("Alice (@alice)");
    expect(meta.image).toBe(
      "https://pbs.twimg.com/profile_images/1/a_400x400.jpg",
    );
    expect(content).toContain("<p>Text-only post without media.</p>");
  });

  it("falls back from /2/conversation/{id} to /2/thread/{id} and /2/status/{id} on errors", async () => {
    process.env.CRAWLER_X_FXTWITTER_API_URL = "https://api.fxtwitter.com";
    fetchWithProxyMock
      .mockResolvedValueOnce(makeJsonResponse({ code: 503 }, 503))
      .mockResolvedValueOnce(makeJsonResponse({ code: 500 }, 500))
      .mockResolvedValueOnce(
        makeJsonResponse({
          code: 200,
          status: {
            id: "777",
            text: "Fallback status succeeded.",
            author: { id: "u1", name: "Alice", screen_name: "alice" },
          },
        }),
      );

    const content = await getXPostContent("https://x.com/alice/status/777");
    expect(fetchWithProxyMock).toHaveBeenCalledTimes(3);
    expect(fetchWithProxyMock.mock.calls[0]?.[0]).toBe(
      "https://api.fxtwitter.com/2/conversation/777",
    );
    expect(fetchWithProxyMock.mock.calls[1]?.[0]).toBe(
      "https://api.fxtwitter.com/2/thread/777",
    );
    expect(fetchWithProxyMock.mock.calls[2]?.[0]).toBe(
      "https://api.fxtwitter.com/2/status/777",
    );
    expect(content).toContain("<p>Fallback status succeeded.</p>");
  });

  it("returns null gracefully when all endpoints fail", async () => {
    process.env.CRAWLER_X_FXTWITTER_API_URL = "https://api.fxtwitter.com";
    fetchWithProxyMock
      .mockRejectedValueOnce(new Error("timeout"))
      .mockResolvedValueOnce(makeJsonResponse({ code: 503 }, 503))
      .mockResolvedValueOnce(makeJsonResponse({ code: 404 }, 404));

    const content = await getXPostContent("https://x.com/alice/status/999");
    expect(content).toBeNull();
  });
});
