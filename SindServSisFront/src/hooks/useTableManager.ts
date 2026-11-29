import { useMemo, useState } from "react";

export type TablePageSize = 10 | 25 | 50 | 100;
export type TableSortDirection = "asc" | "desc";

export type TableSortConfig = {
  key: string;
  direction: TableSortDirection;
} | null;

type UseTableManagerOptions<T> = {
  searchableText: (row: T) => string;
  sortValue: (row: T, key: string) => unknown;
  initialSort?: TableSortConfig;
  filtersKey?: string;
};

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("pt-BR");
}

function parseDate(value: string): number | null {
  let match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (match) {
    return Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
  }
  match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return null;
}

function compareValues(first: unknown, second: unknown): number {
  if (first === null || first === undefined) {
    return second === null || second === undefined ? 0 : 1;
  }
  if (second === null || second === undefined) return -1;

  if (typeof first === "boolean" && typeof second === "boolean") {
    return Number(first) - Number(second);
  }
  if (typeof first === "number" && typeof second === "number") {
    return first - second;
  }
  if (typeof first === "string" && typeof second === "string") {
    const firstDate = parseDate(first);
    const secondDate = parseDate(second);
    if (firstDate !== null && secondDate !== null) {
      return firstDate - secondDate;
    }
    return first.localeCompare(second, "pt-BR", {
      numeric: true,
      sensitivity: "base",
    });
  }
  return String(first).localeCompare(String(second), "pt-BR", {
    numeric: true,
    sensitivity: "base",
  });
}

export function useTableManager<T>(
  data: readonly T[],
  {
    searchableText,
    sortValue,
    initialSort = null,
    filtersKey = "",
  }: UseTableManagerOptions<T>,
) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<TableSortConfig>(initialSort);
  const [pageSize, setPageSize] = useState<TablePageSize>(10);
  const [pageState, setPageState] = useState({
    page: 1,
    searchTerm: "",
    filtersKey,
    pageSize: 10 as TablePageSize,
  });

  const filteredData = useMemo(() => {
    const normalizedTerm = normalizeText(searchTerm);
    const filtered = data.filter(
      (row) =>
        !normalizedTerm ||
        normalizeText(searchableText(row)).includes(normalizedTerm),
    );
    if (!sortConfig) return filtered;

    return [...filtered].sort((first, second) => {
      const compared = compareValues(
        sortValue(first, sortConfig.key),
        sortValue(second, sortConfig.key),
      );
      return sortConfig.direction === "asc" ? compared : -compared;
    });
  }, [data, searchTerm, searchableText, sortConfig, sortValue]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const pageWasReset =
    pageState.searchTerm !== searchTerm ||
    pageState.filtersKey !== filtersKey ||
    pageState.pageSize !== pageSize;
  if (pageWasReset) {
    setPageState({
      page: 1,
      searchTerm,
      filtersKey,
      pageSize,
    });
  }
  const safePage = pageWasReset
    ? 1
    : Math.min(pageState.page, totalPages);
  const paginatedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, pageSize, safePage]);

  const sortBy = (key: string) => {
    setSortConfig((current) =>
      current?.key === key
        ? {
            key,
            direction: current.direction === "asc" ? "desc" : "asc",
          }
        : { key, direction: "asc" },
    );
  };

  return {
    searchTerm,
    setSearchTerm,
    sortConfig,
    sortBy,
    filteredData,
    paginatedData,
    currentPage: safePage,
    pageSize,
    setPageSize,
    totalPages,
    totalCount: filteredData.length,
    goToPage: (page: number) =>
      setPageState({
        page: Math.max(1, Math.min(totalPages, page)),
        searchTerm,
        filtersKey,
        pageSize,
      }),
    previousPage: () =>
      setPageState({
        page: Math.max(1, safePage - 1),
        searchTerm,
        filtersKey,
        pageSize,
      }),
    nextPage: () =>
      setPageState({
        page: Math.min(totalPages, safePage + 1),
        searchTerm,
        filtersKey,
        pageSize,
      }),
  };
}
