import { ButtonRounded } from "./buttonRounded";

type NavItem = {
  label: string;
  href: string;
  contrast?: boolean;
};

type NavbarProps = {
  title: string;
  items: NavItem[];
  actionButton?: {
    label: string;
    onClick: () => void;
  };
};

export function Navbar({ title, items, actionButton }: NavbarProps) {
  return (
    <nav className="w-full px-6 py-4 flex items-center justify-between">
      {/* Logo / Título */}
      <h1 className="text-4xl font-bold text-(--text) hover:text-(--muted) transition-colors">
        {title}
      </h1>

      {/* Links */}
      <ul className="flex gap-6 flex-1 justify-center items-center text-2xl">
        {items.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              className={`text-(--text) hover:text-(--muted) transition-colors${
                item.contrast ? " font-bold" : ""
              }`}
            >
              {item.label}
            </a>
          </li>
        ))}
        
      </ul>
      {actionButton && (
        <ButtonRounded
          label={actionButton.label}
          onClick={actionButton.onClick}
        />
      )}
    </nav>
  );
}
