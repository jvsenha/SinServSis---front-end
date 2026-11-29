import { Download, Plus, Printer, RefreshCw } from "lucide-react";
import { printTable } from "../../utils/exportData";

type TableHeaderProps = {
  title: string;
  description: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onExport: () => void;
  onCreate?: () => void;
  createLabel?: string;
};

const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-(--bg) px-4 py-2 text-sm font-medium text-(--text) shadow-sm ring-1 ring-(--border) transition-colors hover:bg-(--bg-second) disabled:cursor-wait disabled:opacity-50";

export function TableHeader({
  title,
  description,
  isRefreshing,
  onRefresh,
  onExport,
  onCreate,
  createLabel = "Novo cadastro",
}: TableHeaderProps) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold text-(--text)">{title}</h1>
        <p className="mt-2 text-sm text-(--muted)">{description}</p>
      </div>
      <div className="table-print-hide flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={buttonClass}
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Atualizar lista"
        >
          <RefreshCw
            size={16}
            className={isRefreshing ? "animate-spin" : undefined}
            aria-hidden="true"
          />
          Atualizar
        </button>
        <button type="button" className={buttonClass} onClick={onExport}>
          <Download size={16} aria-hidden="true" />
          Exportar CSV
        </button>
        <button type="button" className={buttonClass} onClick={printTable}>
          <Printer size={16} aria-hidden="true" />
          Imprimir / PDF
        </button>
        {onCreate && (
          <button
            type="button"
            className={`${buttonClass} bg-(--surface) hover:bg-(--bg-second-2)`}
            onClick={onCreate}
          >
            <Plus size={16} aria-hidden="true" />
            {createLabel}
          </button>
        )}
      </div>
    </header>
  );
}
