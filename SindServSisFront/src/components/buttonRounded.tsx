type ButtonRoundedProps = {
  label: string
  onClick: () => void
}

export function ButtonRounded({ label, onClick }: ButtonRoundedProps) {
  return (
    <button
      onClick={onClick}
      className="border-2 border-[var(--border)]
        text-text bg-[var(--bg-second)]
        font-semibold py-2 px-4 rounded-full
        transition-colors
        hover:bg-[var(--surface)]"
    >
      {label}
    </button>
  )
}