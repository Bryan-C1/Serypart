import { FilterOptionsList } from "../../../../shared/ui/filter-options-list";

const ESTADOS = ["todos", "recibida", "en_transito", "pendiente", "cancelada"];

export function FilterPanel({ filterEstado, onFilterEstadoChange, onClear }) {
  return (
    <div className="w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-border bg-popover p-2 shadow-lg">
      <FilterOptionsList
        className="w-full"
        value={filterEstado}
        onChange={onFilterEstadoChange}
        options={ESTADOS.map((opt) => ({ value: opt, label: opt === "todos" ? "Todos" : opt === "recibida" ? "Recibidas" : opt === "en_transito" ? "En Tránsito" : opt === "pendiente" ? "Pendientes" : "Anuladas" }))}
      />
      <button type="button" onClick={onClear} className="mt-1 w-full rounded-lg border-t border-border px-3 py-2 text-left text-sm text-primary hover:bg-accent">
        Limpiar filtros
      </button>
    </div>
  );
}
