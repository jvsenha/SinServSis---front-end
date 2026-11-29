import type { TablePageSize } from "../../hooks/useTableManager";

type TablePaginationProps = {
  currentPage: number;
  totalPages: number;
  pageSize: TablePageSize;
  totalCount: number;
  onPageSizeChange: (value: TablePageSize) => void;
  onPrevious: () => void;
  onNext: () => void;
};

const buttonClass =
  "min-h-9 rounded-full px-4 text-sm font-medium text-(--text) ring-1 ring-(--border) hover:bg-(--bg-second) disabled:cursor-not-allowed disabled:opacity-40";

export function TablePagination({
  currentPage,
  totalPages,
  pageSize,
  totalCount,
  onPageSizeChange,
  onPrevious,
  onNext,
}: TablePaginationProps) {
  return (
    <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-(--border) pt-4 text-sm text-(--muted)">
      <label className="flex items-center gap-2">
        Itens por página
        <select
          value={pageSize}
          onChange={(event) =>
            onPageSizeChange(Number(event.target.value) as TablePageSize)
          }
          className="h-9 rounded-lg border border-(--border) bg-(--bg) px-2 text-(--text)"
        >
          {[10, 25, 50, 100].map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-center gap-3">
        <span className="tabular-nums">
          Página {totalCount === 0 ? 0 : currentPage} de{" "}
          {totalCount === 0 ? 0 : totalPages}
        </span>
        <button
          type="button"
          className={buttonClass}
          onClick={onPrevious}
          disabled={currentPage <= 1 || totalCount === 0}
        >
          Anterior
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={onNext}
          disabled={currentPage >= totalPages || totalCount === 0}
        >
          Próxima
        </button>
      </div>
    </footer>
  );
}
