import { describe, expect, it } from "vitest";

import { BookmarkTypes, ZBookmark } from "@karakeep/shared/types/bookmarks";

import { getDefaultLinkSection } from "./LinkContentSection";

function makeLinkBookmark(
  overrides: Partial<
    Extract<ZBookmark["content"], { type: BookmarkTypes.LINK }>
  >,
): ZBookmark {
  return {
    id: "bm-1",
    createdAt: new Date("2026-12-29T00:00:00Z"),
    modifiedAt: null,
    title: null,
    archived: false,
    favourited: false,
    taggingStatus: null,
    summarizationStatus: null,
    embeddingStatus: null,
    note: null,
    summary: null,
    tags: [],
    assets: [],
    source: "web",
    userId: "user-1",
    content: {
      type: BookmarkTypes.LINK,
      url: "https://x.com/alice/status/123456",
      crawlStatus: "success",
      readerViewStatus: "readable",
      ...overrides,
    },
  };
}

describe("getDefaultLinkSection", () => {
  it("defaults X bookmarks with crawled content to cached reader view", () => {
    const bookmark = makeLinkBookmark({
      crawlStatus: "success",
      readerViewStatus: "readable",
      contentAssetId: "asset-1",
    });
    expect(getDefaultLinkSection(bookmark, [{ id: "x" }])).toBe("cached");

    const shortPost = makeLinkBookmark({
      crawlStatus: "success",
      readerViewStatus: "not_readable",
      htmlContent: null,
    });
    expect(getDefaultLinkSection(shortPost, [{ id: "x" }])).toBe("cached");
  });

  it("keeps X iframe renderer when crawled content is unavailable or pending", () => {
    const unavailable = makeLinkBookmark({
      crawlStatus: "success",
      readerViewStatus: "unavailable",
      contentAssetId: null,
      htmlContent: null,
    });
    expect(getDefaultLinkSection(unavailable, [{ id: "x" }])).toBe("x");

    const failed = makeLinkBookmark({
      crawlStatus: "failure",
      readerViewStatus: "readable",
    });
    expect(getDefaultLinkSection(failed, [{ id: "x" }])).toBe("x");
  });

  it("preserves existing default behavior for non-X renderers and regular links", () => {
    const youtube = makeLinkBookmark({
      url: "https://www.youtube.com/watch?v=abc",
      readerViewStatus: "readable",
    });
    expect(getDefaultLinkSection(youtube, [{ id: "youtube" }])).toBe("youtube");

    const regular = makeLinkBookmark({
      url: "https://example.com/post",
      preferredPreview: "screenshot",
    });
    expect(getDefaultLinkSection(regular, [])).toBe("screenshot");
  });
});
