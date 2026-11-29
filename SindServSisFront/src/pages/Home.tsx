import { Navbar } from "../components/NavbarHome";
import { useNavigate } from "react-router-dom";
import { getValidAuthToken } from "../services/api";

export default function Home() {
  const navigate = useNavigate();

  const irParaAreaRestrita = () => {
    const token = getValidAuthToken();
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
