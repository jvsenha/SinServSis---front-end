import { FileSearch } from "lucide-react";

type TableSkeletonProps = {
  columns: number;
  rows?: number;
};

export function TableSkeleton({ columns, rows = 5 }: TableSkeletonProps) {
  return (
    <>
      {Array.from({ length: rows }, (_, row) => (
        <tr key={`skeleton-${row}`} aria-hidden="true">
          {Array.from({ length: columns }, (_, column) => (
            <td key={column} className="px-4 py-4">
              <span className="block h-5 animate-pulse rounded bg-(--bg-second)" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

type TableEmptyStateProps = {
  colSpan: number;
  title: string;
  subtitle?: string;
  onClear?: () => void;
  clearLabel?: string;
  onCreate?: () => void;
  createLabel?: string;
};

export function TableEmptyState({
  colSpan,
  title,
  subtitle = "Tente ajustar os filtros ou a busca.",
  onClear,
  clearLabel = "Limpar filtros",
  onCreate,
  createLabel = "Cadastrar",
}: TableEmptyStateProps) {
  return (
    <tr>
      <td colSpan={colSpan} className="rounded-xl bg-(--bg) px-4 py-10">
        <div className="mx-auto grid max-w-md justify-items-center gap-2 text-center">
          <FileSearch size={24} className="text-(--muted)" aria-hidden="true" />
          <p className="font-semibold text-(--text)">{title}</p>
          <p className="text-sm text-(--muted)">{subtitle}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {onClear && (
              <button
                type="button"
                onClick={onClear}
                className="min-h-9 rounded-full px-4 text-sm font-medium text-(--text) ring-1 ring-(--border) hover:bg-(--bg-second)"
              >
                {clearLabel}
              </button>
            )}
            {onCreate && (
              <button
                type="button"
                onClick={onCreate}
                className="min-h-9 rounded-full bg-(--surface) px-4 text-sm font-semibold text-(--text) ring-1 ring-(--border) hover:bg-(--bg-second-2)"
              >
                {createLabel}
              </button>
            )}
          </div>
        </div>
      </td>
    </tr>
  );
}
