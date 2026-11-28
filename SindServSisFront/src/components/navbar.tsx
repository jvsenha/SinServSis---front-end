import { ButtonRounded } from "./buttonRounded"
import { ButtonList } from "./ButtonList"
import { useNavigate } from "react-router-dom"

type NavItem = {
  label: string
  href: string
}

type NavbarProps = {
  title: string
  items: NavItem[]
}

export function Navbar({ title, items }: NavbarProps) {
    const navigate = useNavigate()
  return (
    <nav className="w-full px-6 py-4 flex items-center justify-between">
      {/* Logo / Título */}
      <h1 className="text-xl font-bold text-[var(--text)] hover:text-[var(--muted)] transition-colors">
        {title}
      </h1>

      {/* Links */}
      <ul className="flex gap-6 flex-1 justify-center items-center">
        {items.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              className="text-[var(--text)] hover:text-[var(--muted)] transition-colors"
            >
              {item.label}
            </a>
          </li>

        ))}
          <li key="filiar-button">
            <ButtonList
            label="Se Filiar!"
            onClick={() => navigate("/filiar")}
          />
            </li>
      </ul>

        <ButtonRounded
        label="Área restrita"
        onClick={() => navigate("/login")}
      />
    </nav>
  )
}