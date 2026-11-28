type ButtonListProps = {
  label: string
  onClick: () => void
}

export function ButtonList({ label, onClick }: ButtonListProps) {
  return (
    <button
      onClick={onClick}
      className="
        text-text 
        font-bold 
        border-b-2
        hover:transform
        hover:scale-110
        transition-all"
    >
      {label}
    </button>
  )
}