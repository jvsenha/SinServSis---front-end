import { useEffect, useRef, useState } from "react";
import { listarAssociados } from "../services/beneficiarios";
import type { AssociadoOption } from "../services/beneficiarios";
import { toast } from "react-toastify";

type AssociadoSearchSelectProps = {
  id?: string;
  label?: string;
  initialName?: string;
  required?: boolean;
  placeholder?: string;
  onSelect: (associado: AssociadoOption | null) => void;
};

const inputClass =
  "h-12 w-full rounded-lg border-[1.5px] border-black bg-white px-4 text-gray-900 shadow-[2.5px_3px_0_#000] outline-none transition-shadow focus:shadow-[5.5px_7px_0_#000]";

export function AssociadoSearchSelect({
  id = "associado-nome",
  label = "Associado",
  initialName = "",
  required = true,
  placeholder,
  onSelect,
}: AssociadoSearchSelectProps) {
  const [associados, setAssociados] = useState<AssociadoOption[]>([]);
  const [selected, setSelected] = useState<AssociadoOption | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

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
          onSelectRef.current(initialMatch);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(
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
  }, [initialName]);

  const normalizedSearch = searchTerm.trim().toLocaleLowerCase("pt-BR");
  const matches = associados.filter(
    (associado) =>
      associado.nome.toLocaleLowerCase("pt-BR").includes(normalizedSearch) ||
      Boolean(
        associado.matricula
          ?.toLocaleLowerCase("pt-BR")
          .includes(normalizedSearch),
      ),
  );

  const selectAssociado = (associado: AssociadoOption) => {
    setSelected(associado);
    setSearchTerm("");
    onSelectRef.current(associado);
  };

  const clearSelection = () => {
    setSelected(null);
    setSearchTerm("");
    onSelectRef.current(null);
  };

  return (
    <div className="relative grid gap-2 text-sm font-medium text-(--text)">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="search"
        autoComplete="off"
        required={required}
        placeholder={
          isLoading
            ? "Carregando associados..."
            : placeholder ?? "Pesquise pelo nome ou matrícula"
        }
        value={selected?.nome ?? searchTerm}
        onChange={(event) => {
          setSelected(null);
          onSelectRef.current(null);
          setSearchTerm(event.target.value);
        }}
        className={inputClass}
        aria-autocomplete="list"
        aria-expanded={!selected && Boolean(searchTerm.trim()) && matches.length > 0}
        aria-controls={`${id}-options`}
      />
      {!selected && searchTerm.trim() && (
        <ul
          id={`${id}-options`}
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
                  {associado.matricula && (
                    <span className="ml-2 text-xs text-(--muted)">
                      Matrícula: {associado.matricula}
                    </span>
                  )}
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
    </div>
  );
}
