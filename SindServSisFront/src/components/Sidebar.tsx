import { useState } from "react";
import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { logout } from "../services/auth";

type SideItem = {
  label: string;
  subItems: string[];
};

type SideProps = {
  title: string;
  items: SideItem[];
  selectedItem: string;
  onSelect: (label: string) => void;
};

export function Sidebar({ title, items, selectedItem, onSelect }: SideProps) {
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logout();
      toast.success("Você saiu da sua conta.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? `Sessão encerrada neste navegador, mas não foi possível confirmar a revogação no servidor: ${error.message}`
          : "Sessão encerrada neste navegador, mas não foi possível confirmar a revogação no servidor.",
      );
    } finally {
      navigate("/login", { replace: true });
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="flex h-screen w-75 flex-col border-r-2 border-(--border) text-text">
      <h1 className="text-4xl font-bold text-(--text) hover:text-(--muted) transition-colors pl-6 pt-5 mb-30">
        {title}
      </h1>

      <ul className="min-h-0 flex flex-1 flex-col gap-6 overflow-y-auto text-2xl p-6 pt-5">
        {items.map((item) => (
          <li key={item.label}>
            <button
              type="button"
              onClick={() =>
                setExpandedItem((current) =>
                  current === item.label ? null : item.label,
                )
              }
              aria-expanded={expandedItem === item.label}
              aria-controls={`sidebar-subitems-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
              className="flex h-12 w-full items-center overflow-hidden rounded-lg p-4 text-left transition-colors duration-250 ease-in-out hover:bg-(--bg-second) "
            >
              {item.label}
              <span className="ml-auto text-base" aria-hidden="true">
                {expandedItem === item.label ? "−" : "+"}
              </span>
            </button>
            {expandedItem === item.label && (
              <ul
                id={`sidebar-subitems-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                className="ml-4 mt-3 flex flex-col gap-2 border-l-2 border-(--border) pl-3 text-lg"
              >
                {item.subItems.map((subItem) => (
                  <li key={subItem}>
                    <button
                      type="button"
                      onClick={() => onSelect(subItem)}
                      aria-current={
                        selectedItem === subItem ? "page" : undefined
                      }
                      className={`w-full rounded-md px-3 py-2 text-left transition-colors ${
                        selectedItem === subItem
                          ? "bg-[var(--bg-second)] border-[1.5px] border-black shadow-[2.5px_3px_0_#000] focus-within:shadow-[5.5px_7px_0_#000]"
                          : "hover:bg-(--bg-second)"
                      }`}
                    >
                      {subItem}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      <div className="border-t border-(--border) p-5">
        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={isLoggingOut}
          className="flex min-h-12 w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-base font-semibold text-(--text) transition-colors hover:bg-(--bg-second) disabled:cursor-wait disabled:opacity-60"
        >
          <LogOut size={20} aria-hidden="true" />
          {isLoggingOut ? "Saindo..." : "Sair"}
        </button>
      </div>
    </div>
  );
}
