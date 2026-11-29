type StatusBadgeProps = {
  active: boolean | null;
  activeLabel?: string;
  inactiveLabel?: string;
};

export function StatusBadge({
  active,
  activeLabel = "Ativo",
  inactiveLabel = "Inativo",
}: StatusBadgeProps) {
  const label =
    active === null ? "Não informado" : active ? activeLabel : inactiveLabel;
  const color =
    active === null
      ? "bg-(--bg-second) text-(--muted)"
      : active
        ? "bg-emerald-100 text-emerald-800"
        : "bg-rose-100 text-rose-700";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${color}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active === null
            ? "bg-(--muted)"
            : active
              ? "bg-emerald-600"
              : "bg-rose-600"
        }`}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
