import { ButtonRounded } from "./buttonRounded"

type NavItem = {
  label: string
  href: string
}

type NavbarProps = {
  title: string
  items: NavItem[]
}

export function Navbar({ title, items }: NavbarProps) {
  return (
    <nav className="w-full bg-white  px-6 py-4 flex items-center justify-between">
      {/* Logo / Título */}
      <h1 className="text-xl font-bold text-black hover:text-gray-500 transition-colors">
        {title}
      </h1>

      {/* Links */}
      <ul className="flex gap-6">
        {items.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              className="text-black hover:text-gray-500 transition-colors"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>

      <ButtonRounded label="Cadastrar" onClick={() => {}} />
    </nav>
  )
}