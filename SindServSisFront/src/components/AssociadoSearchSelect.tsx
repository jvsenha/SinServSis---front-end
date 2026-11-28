import { useEffect, useState } from "react";
import { listarAssociados } from "../services/beneficiarios";
import type { AssociadoOption } from "../services/beneficiarios";

type AssociadoSearchSelectProps = {
  initialName?: string;
  onSelect: (associado: AssociadoOption | null) => void;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow focus:shadow-[5.5px_7px_0_#000]";

export function AssociadoSearchSelect({
  initialName = "",
  onSelect,
}: AssociadoSearchSelectProps) {
  const [associados, setAssociados] = useState<AssociadoOption[]>([]);
  const [selected, setSelected] = useState<AssociadoOption | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    listarAssociados()
      .then((result) => {
        if (!active) return;
        setAssociados(result);
        const normalizedInitialName = initialName.trim().toLocaleLowerCase("pt-BR");
        const initialMatch = normalizedInitialName
          ? result.find(
              (associado) =>
                associado.nome.trim().toLocaleLowerCase("pt-BR") ===
                normalizedInitialName,
            )
          : undefined;
        if (initialMatch) {
          setSelected(initialMatch);
          onSelect(initialMatch);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? `Não foi possível carregar os associados: ${error.message}`
              : "Não foi possível carregar os associados.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialName, onSelect]);

  const matches = associados.filter((associado) =>
    associado.nome
      .toLocaleLowerCase("pt-BR")
      .includes(searchTerm.trim().toLocaleLowerCase("pt-BR")),
  );

  const selectAssociado = (associado: AssociadoOption) => {
    setSelected(associado);
    setSearchTerm("");
    onSelect(associado);
  };

  const clearSelection = () => {
    setSelected(null);
    setSearchTerm("");
    onSelect(null);
  };

  return (
    <div className="relative grid gap-2 text-sm font-medium text-(--text)">
      <label htmlFor="associado-nome">Associado</label>
      <input
        id="associado-nome"
        type="search"
        autoComplete="off"
        required
        placeholder={isLoading ? "Carregando associados..." : "Pesquise pelo nome"}
        value={selected?.nome ?? searchTerm}
        onChange={(event) => {
          setSelected(null);
          onSelect(null);
          setSearchTerm(event.target.value);
        }}
        className={inputClass}
        aria-autocomplete="list"
        aria-expanded={!selected && Boolean(searchTerm.trim()) && matches.length > 0}
        aria-controls="associado-search-options"
      />
      {!selected && searchTerm.trim() && (
        <ul
          id="associado-search-options"
          role="listbox"
          aria-label="Associados correspondentes"
          className="absolute top-full z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-(--border) bg-white p-1 shadow-lg"
        >
          {matches.length > 0 ? (
            matches.map((associado) => (
              <li key={associado.id} role="option" aria-selected="false">
                <button
                  type="button"
                  className="w-full rounded-lg px-3 py-2 text-left hover:bg-(--bg-second)"
                  onClick={() => selectAssociado(associado)}
                >
                  {associado.nome}
                </button>
              </li>
            ))
          ) : (
            <li className="px-3 py-2 text-(--muted)">
              Nenhum associado encontrado.
            </li>
          )}
        </ul>
      )}
      {selected && (
        <button
          type="button"
          className="justify-self-start text-xs underline"
          onClick={clearSelection}
        >
          Trocar associado
        </button>
      )}
      {errorMessage && (
        <span role="alert" className="text-xs text-red-800">
          {errorMessage}
        </span>
      )}
    </div>
  );
}
