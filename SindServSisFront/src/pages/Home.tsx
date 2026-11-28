import { Navbar } from "../components/NavbarHome";
import { useNavigate } from "react-router-dom";
import { AUTH_TOKEN_STORAGE_KEY } from "../services/api";

export default function Home() {
  const navigate = useNavigate();

  const irParaAreaRestrita = () => {
    const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    navigate(token ? "/dashboard" : "/login");
  };

  return (
    <Navbar
      title="SindServSis"
      items={[
        { label: "Sobre", href: "/sobre" },
        { label: "Serviços", href: "/servicos" },
        { label: "Contato", href: "/contato" },
        { label: "Filiar-se", href: "/filiacao", contrast: true }
   ]}
      actionButton={{
        label: "Área restrita",
        onClick: irParaAreaRestrita,
      }}
    />
  );
}
