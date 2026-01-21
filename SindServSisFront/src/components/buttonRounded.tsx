type ButtonRoundedProps = {
  label: string;
  onClick: () => void;
};

export function ButtonRounded({ label, onClick }: ButtonRoundedProps) {
  return (
    <button
      onClick={onClick}
      className="
  border-2 border-border
  text-text bg-background
  font-semibold py-2 px-4 rounded-full
  transition-colors
  hover:bg-secondary
  focus:outline-none
  focus:ring-2 focus:ring-text focus:ring-offset-2
"
    >
      {label}
    </button>
  );
}
