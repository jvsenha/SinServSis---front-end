import type { ReactNode } from "react";
import { Search, X } from "lucide-react";

type TableToolbarProps = {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  searchLabel: string;
  placeholder?: string;
  children?: ReactNode;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  visibleCount: number;
  totalCount: number;
  totalLabel?: string;
};

export function TableToolbar({
  searchTerm,
  onSearchChange,
  searchLabel,
  placeholder = "Buscar...",
  children,
  hasActiveFilters,
  onClearFilters,
  visibleCount,
  totalCount,
  totalLabel = "registros",
}: TableToolbarProps) {
  return (
    <div className="table-print-hide mb-5 grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search
            size={16}
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-(--muted)"
          />
          <input
            type="search"
            aria-label={searchLabel}
            placeholder={placeholder}
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            className="h-10 w-full rounded-full bg-(--bg) py-2 pl-9 pr-10 text-sm text-(--text) outline-none ring-1 ring-(--border) focus:ring-2 focus:ring-(--surface)"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Limpar busca"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-(--muted) hover:bg-(--bg-second)"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </label>
        {children}
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="h-10 rounded-full px-4 text-sm font-medium text-(--text) ring-1 ring-(--border) hover:bg-(--bg-second)"
          >
            Limpar filtros
          </button>
        )}
      </div>
      <p className="text-sm text-(--muted)" aria-live="polite">
        Exibindo{" "}
        <span className="tabular-nums text-(--text)">{visibleCount}</span> de{" "}
        <span className="tabular-nums text-(--text)">{totalCount}</span>{" "}
        {totalLabel}
      </p>
    </div>
  );
}
