import {describe, expect, it} from "vitest";
import {
  computeLinkFilterCounts,
  filterAndSortLinks,
  paginateList,
} from "@/lib/linkFilters";
import type {ShortUrl} from "@/types/url";

function sample(overrides: Partial<ShortUrl>): ShortUrl {
  return {
    id: 1,
    title: "Alpha",
    originalUrl: "https://example.com/a",
    shortUrl: "alp001",
    customUrl: null,
    qrCode: null,
    qrForegroundColor: "#0F172A",
    qrBackgroundColor: "#FFFFFF",
    expiresAt: null,
    isActive: true,
    clickCount: 0,
    maxClicks: null,
    hasPassword: false,
    isExpired: false,
    createdAt: "2026-12-01T10:00:00Z",
    ...overrides,
  };
}

describe("linkFilters", () => {
  const dataset: ShortUrl[] = [
    sample({id: 1, title: "Docs", clickCount: 15, createdAt: "2026-12-01T10:00:00Z"}),
    sample({
      id: 2,
      title: "Secret Deck",
      customUrl: "pitch-26",
      hasPassword: true,
      clickCount: 40,
      createdAt: "2026-12-05T10:00:00Z",
    }),
    sample({
      id: 3,
      title: "Burner Promo",
      maxClicks: 5,
      clickCount: 5,
      isActive: false,
      isExpired: true,
      createdAt: "2026-12-03T10:00:00Z",
    }),
  ];

  it("computes accurate workspace summary counts across categories", () => {
    expect(computeLinkFilterCounts(dataset)).toEqual({
      all: 3,
      active: 2,
      protected: 1,
      burner: 1,
      inactive: 1,
    });
  });

  it("filters by status, query, and sort order cleanly", () => {
    const mostVisited = filterAndSortLinks(dataset, {
      searchQuery: "",
      filter: "active",
      sort: "most_visited",
    });
    expect(mostVisited.map((item) => item.id)).toEqual([2, 1]);

    const searched = filterAndSortLinks(dataset, {
      searchQuery: "pitch-26",
      filter: "protected",
      sort: "title_asc",
    });
    expect(searched.map((item) => item.id)).toEqual([2]);

    const inactive = filterAndSortLinks(dataset, {
      searchQuery: "",
      filter: "inactive",
      sort: "newest",
    });
    expect(inactive.map((item) => item.id)).toEqual([3]);
  });

  it("paginates collections safely without out-of-bounds slices", () => {
    const page1 = paginateList([1, 2, 3, 4, 5], 1, 2);
    expect(page1).toEqual({pageItems: [1, 2], totalPages: 3, currentPage: 1});

    const clamped = paginateList([1, 2, 3, 4, 5], 99, 2);
    expect(clamped).toEqual({pageItems: [5], totalPages: 3, currentPage: 3});
  });
});
