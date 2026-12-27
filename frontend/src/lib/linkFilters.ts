import type {ShortUrl} from "@/types/url";

export type LinkStatusFilter = "all" | "active" | "protected" | "burner" | "inactive";
export type LinkSortOption = "newest" | "most_visited" | "title_asc";

export interface LinkFilterCounts {
  all: number;
  active: number;
  protected: number;
  burner: number;
  inactive: number;
}

export function computeLinkFilterCounts(urls: ShortUrl[]): LinkFilterCounts {
  return urls.reduce<LinkFilterCounts>(
    (acc, item) => {
      acc.all += 1;
      if (item.isActive && !item.isExpired) {
        acc.active += 1;
      } else {
        acc.inactive += 1;
      }
      if (item.hasPassword) {
        acc.protected += 1;
      }
      if (item.maxClicks !== null) {
        acc.burner += 1;
      }
      return acc;
    },
    {all: 0, active: 0, protected: 0, burner: 0, inactive: 0}
  );
}

export function filterAndSortLinks(
  urls: ShortUrl[],
  options: {
    searchQuery: string;
    filter: LinkStatusFilter;
    sort: LinkSortOption;
  }
): ShortUrl[] {
  const query = options.searchQuery.trim().toLowerCase();

  const filtered = urls.filter((item) => {
    if (options.filter === "active" && (!item.isActive || item.isExpired)) {
      return false;
    }
    if (options.filter === "inactive" && item.isActive && !item.isExpired) {
      return false;
    }
    if (options.filter === "protected" && !item.hasPassword) {
      return false;
    }
    if (options.filter === "burner" && item.maxClicks === null) {
      return false;
    }

    if (!query) return true;

    return (
      item.title.toLowerCase().includes(query) ||
      item.shortUrl.toLowerCase().includes(query) ||
      Boolean(item.customUrl && item.customUrl.toLowerCase().includes(query)) ||
      item.originalUrl.toLowerCase().includes(query)
    );
  });

  return [...filtered].sort((a, b) => {
    if (options.sort === "most_visited") {
      return (b.clickCount || 0) - (a.clickCount || 0);
    }
    if (options.sort === "title_asc") {
      return a.title.localeCompare(b.title);
    }
    return (
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  });
}

export function paginateList<T>(
  items: T[],
  page: number,
  pageSize: number
): {pageItems: T[]; totalPages: number; currentPage: number} {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * pageSize;
  return {
    pageItems: items.slice(start, start + pageSize),
    totalPages,
    currentPage,
  };
}
