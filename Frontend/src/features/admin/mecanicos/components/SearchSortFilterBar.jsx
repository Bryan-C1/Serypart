import { Search, ArrowUp, ArrowDown, Filter, Download, X } from "lucide-react";
import { especialidades } from "../services/mecanicosData";
import { FilterOptionsList } from "../../../../shared/ui/filter-options-list";

const ESTADOS = ["todos", "activo", "inactivo", "vacaciones", "anulados"];

export function SearchSortFilterBar({
  searchTerm, onSearchChange, sortBy, onSortChange,
  showFilters, onToggleFilters, filterEstado, onFilterEstadoChange,
  filterEspecialidad, onFilterEspecialidadChange, onClearFilters, onExport,
}) {
  return (
    <>
      <div className="flex flex-col md:flex-row gap-4 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="search"
            placeholder="Buscar por nombre, email, cédula o especialidad..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <button
          type="button"
          onClick={() => onSortChange(sortBy === "nombre-asc" ? "nombre-desc" : "nombre-asc")}
          aria-label={`Ordenar mecánicos por nombre de forma ${sortBy === "nombre-asc" ? "ascendente" : "descendente"}`}
          title={`Orden por nombre ${sortBy === "nombre-asc" ? "ascendente" : "descendente"}`}
          className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors"
        >
          {sortBy === "nombre-asc" ? <ArrowUp className="w-5 h-5" /> : <ArrowDown className="w-5 h-5" />}
          {sortBy === "nombre-asc" ? "Ascendente" : "Descendente"}
        </button>
        <div className="relative">
          <button
            onClick={() => onToggleFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors ${showFilters ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-accent"}`}
          >
            <Filter className="w-5 h-5" />
            Filtros
            {(filterEstado !== "todos" || filterEspecialidad !== "todas") && (
              <span className={`h-2 w-2 rounded-full ${showFilters ? "bg-primary-foreground" : "bg-primary"}`} />
            )}
          </button>
          {showFilters && (
            <div className="absolute right-0 top-full z-50 mt-2">
              <div className="grid w-[min(20rem,calc(100vw-2rem))] grid-cols-2 gap-2 rounded-lg border border-border bg-popover p-2 shadow-lg">
                <div className="col-span-2 flex items-center justify-between px-1">
                  <span className="text-sm font-medium">Filtros</span>
                  <button
                    type="button"
                    onClick={() => onToggleFilters(false)}
                    aria-label="Cerrar filtros"
                    title="Cerrar filtros"
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <FilterOptionsList
                  className="w-full"
                  value={filterEstado}
                  onChange={(value) => {
                    onFilterEstadoChange(value);
                    onToggleFilters(false);
                  }}
                  options={ESTADOS.map((opt) => ({
                    value: opt,
                    label: opt === "todos" ? "Todos" : opt === "activo" ? "Activos" : opt === "inactivo" ? "Inactivos" : opt === "vacaciones" ? "Vacaciones" : "Anulados",
                  }))}
                />
                <FilterOptionsList
                  className="w-full"
                  value={filterEspecialidad}
                  onChange={(value) => {
                    onFilterEspecialidadChange(value);
                    onToggleFilters(false);
                  }}
                  options={[
                    { value: "todas", label: "Todas" },
                    ...especialidades.map((especialidad) => ({ value: especialidad, label: especialidad })),
                  ]}
                />
                <button
                  type="button"
                  onClick={() => {
                    onClearFilters();
                    onToggleFilters(false);
                  }}
                  className="col-span-2 rounded-lg border-t border-border px-3 py-2 text-left text-sm text-primary hover:bg-accent"
                >
                  Limpiar filtros
                </button>
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onExport}
          className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-accent transition-colors"
        >
          <Download className="w-5 h-5" />
          Exportar Excel
        </button>
      </div>

    </>
  );
}
