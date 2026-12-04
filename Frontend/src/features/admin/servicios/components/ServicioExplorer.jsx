import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Clock,
  DollarSign,
  Edit,
  Plus,
  Trash2,
  Wrench,
} from "lucide-react";
import { getTipoVehiculoNombre } from "../services/serviciosData";
import { activeInactiveStatusOptions, annulledStatusOption, EntityStatusSelect } from "../../components/EntityStatusSelect";

function compareCodes(first, second) {
  return String(first || "").localeCompare(String(second || ""), undefined, { numeric: true });
}

function getChildren(service, services) {
  return services
    .filter((item) => Number(item.id_servicio_padre) === Number(service.id))
    .sort((first, second) => compareCodes(first.codigo, second.codigo));
}

function matchesSearch(service, searchTerm) {
  const search = searchTerm.trim().toLocaleLowerCase();
  return !search || `${service.nombre || ""} ${service.codigo || ""}`.toLocaleLowerCase().includes(search);
}

function hasMatchInTree(service, services, searchTerm) {
  return matchesSearch(service, searchTerm)
    || getChildren(service, services).some((child) => hasMatchInTree(child, services, searchTerm));
}

function getAncestors(service, services) {
  const ancestors = [];
  let current = service;
  while (current) {
    ancestors.unshift(current);
    current = current.id_servicio_padre == null
      ? null
      : services.find((item) => Number(item.id) === Number(current.id_servicio_padre));
  }
  return ancestors;
}

function formatPrice(value) {
  return Number(value || 0).toLocaleString("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  });
}

function TreeNode({
  service,
  allServices,
  selectedId,
  searchTerm,
  expandedIds,
  onToggle,
  onSelect,
  depth = 0,
}) {
  const children = getChildren(service, allServices);
  const isExpanded = expandedIds.has(Number(service.id))
    || (Boolean(searchTerm.trim()) && hasMatchInTree(service, allServices, searchTerm));
  const isSelected = Number(selectedId) === Number(service.id);

  return (
    <li>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onSelect(service)}
          aria-current={isSelected ? "true" : undefined}
          className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors ${
            isSelected ? "bg-primary/10 text-primary" : "hover:bg-accent"
          }`}
          style={{ paddingLeft: `${0.5 + depth * 0.9}rem` }}
        >
          <span className="shrink-0 rounded bg-background px-1.5 py-0.5 font-mono text-xs font-semibold text-primary">
            {service.codigo || "—"}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{service.nombre}</span>
          {children.length > 0 && (
            <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
              {children.length}
            </span>
          )}
        </button>
        {children.length > 0 && (
          <button
            type="button"
            onClick={() => onToggle(service.id)}
            aria-label={isExpanded ? `Contraer ${service.nombre}` : `Expandir ${service.nombre}`}
            aria-expanded={isExpanded}
            className="shrink-0 rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            {isExpanded
              ? <ChevronDown className="h-4 w-4" />
              : <ChevronRight className="h-4 w-4" />}
          </button>
        )}
      </div>
      {isExpanded && children.length > 0 && (
        <ul className="ml-4 border-l border-border py-1">
          {children.map((child) => (
            <TreeNode
              key={child.id}
              service={child}
              allServices={allServices}
              selectedId={selectedId}
              searchTerm={searchTerm}
              expandedIds={expandedIds}
              onToggle={onToggle}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function ServicioExplorer({
  roots,
  allServices,
  selected,
  searchTerm,
  onSelect,
  onEdit,
  onToggleStatus,
  onAddSubservice,
  onDelete,
}) {
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  useEffect(() => {
    if (!selected) return;
    const ancestors = getAncestors(selected, allServices).slice(0, -1);
    if (ancestors.length === 0) return;
    setExpandedIds((current) => {
      const next = new Set(current);
      ancestors.forEach((service) => next.add(Number(service.id)));
      return next;
    });
  }, [selected, allServices]);

  const ancestors = selected ? getAncestors(selected, allServices) : [];
  const children = selected ? getChildren(selected, allServices) : [];
  const level = ancestors.length;
  const isLastLevel = level >= 3;
  const canAddSubservice = selected
    && selected.estado !== "anulado"
    && level < 3
    && children.length < 3;

  function toggleExpanded(id) {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(Number(id))) next.delete(Number(id));
      else next.add(Number(id));
      return next;
    });
  }

  return (
    <div className="grid min-h-[30rem] grid-cols-1 gap-4 lg:grid-cols-[minmax(17rem,0.85fr)_minmax(0,1.8fr)]">
      <aside className="min-w-0 overflow-hidden rounded-xl border border-border">
        <div className="border-b border-border px-4 py-3">
          <h2 className="font-semibold">Estructura de servicios</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Códigos jerárquicos · {roots.length} principales
          </p>
        </div>
        {roots.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No hay servicios que coincidan con los filtros.
          </p>
        ) : (
          <ul className="max-h-[65vh] space-y-1 overflow-y-auto p-2" aria-label="Árbol de servicios">
            {roots.map((service) => (
              <TreeNode
                key={service.id}
                service={service}
                allServices={allServices}
                selectedId={selected?.id}
                searchTerm={searchTerm}
                expandedIds={expandedIds}
                onToggle={toggleExpanded}
                onSelect={onSelect}
              />
            ))}
          </ul>
        )}
      </aside>

      <section className="min-w-0 rounded-xl border border-border">
        {!selected ? (
          <div className="flex h-full min-h-[24rem] flex-col items-center justify-center px-6 text-center">
            <span className="mb-3 rounded-full bg-primary/10 p-3 text-primary">
              <Wrench className="h-6 w-6" />
            </span>
            <h2 className="font-semibold">Selecciona un servicio</h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Elige un servicio del árbol para ver sus datos y administrar sus subservicios.
            </p>
          </div>
        ) : (
          <div className={isLastLevel
            ? "mx-auto flex h-full w-full max-w-3xl flex-col"
            : "flex h-full flex-col"}>
            <div className="border-b border-border p-5">
              <nav
                aria-label="Ruta del servicio"
                className={isLastLevel
                  ? "mb-4 flex flex-wrap items-center justify-center gap-1 text-center text-xs text-muted-foreground"
                  : "mb-3 flex flex-wrap items-center gap-1 text-xs text-muted-foreground"}
              >
                {ancestors.map((service, index) => (
                  <span key={service.id} className="inline-flex items-center gap-1">
                    {index > 0 && <ChevronRight className="h-3 w-3" />}
                    <button
                      type="button"
                      onClick={() => onSelect(service)}
                      className={index === ancestors.length - 1 ? "font-semibold text-foreground" : "hover:text-primary"}
                    >
                      {service.codigo} · {service.nombre}
                    </button>
                  </span>
                ))}
              </nav>
              <div className={isLastLevel
                ? "flex flex-col items-center gap-4 text-center"
                : "flex flex-wrap items-start justify-between gap-4"}>
                <div className={isLastLevel
                  ? "flex min-w-0 flex-col items-center gap-3"
                  : "flex min-w-0 items-start gap-3"}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Wrench className="h-5 w-5" />
                  </span>
                  <div className={isLastLevel ? "min-w-0 text-center" : "min-w-0"}>
                    <div className={isLastLevel
                      ? "flex flex-wrap items-center justify-center gap-2"
                      : "flex flex-wrap items-center gap-2"}>
                      <h2 className="text-xl font-semibold">{selected.nombre}</h2>
                      <span className="rounded bg-primary/10 px-2 py-1 font-mono text-xs font-bold text-primary">
                        {selected.codigo || "Sin código"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {selected.descripcion || "Sin descripción"}
                    </p>
                    <div className="mt-2">
                      <EntityStatusSelect
                        value={selected.estado}
                        options={selected.estado === "anulado"
                          ? [activeInactiveStatusOptions[0], annulledStatusOption]
                          : [...activeInactiveStatusOptions, annulledStatusOption]}
                        ariaLabel={`Estado del servicio ${selected.nombre}`}
                        onChange={(estado) => onToggleStatus(selected.id, estado)}
                      />
                    </div>
                  </div>
                </div>
                <div className={isLastLevel
                  ? "flex shrink-0 flex-wrap justify-center gap-2"
                  : "flex shrink-0 gap-2"}>
                  <button
                    type="button"
                    onClick={() => onEdit(selected)}
                    className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent"
                  >
                    <Edit className="h-4 w-4" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(selected.id)}
                    className="inline-flex items-center gap-2 rounded-lg border border-destructive/30 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                    Eliminar
                  </button>
                </div>
              </div>

              <dl className={isLastLevel
                ? "mx-auto mt-5 grid w-full grid-cols-1 gap-3 sm:grid-cols-3"
                : "mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3"}>
                <div className={`rounded-lg bg-accent/40 p-3 ${isLastLevel ? "text-center" : ""}`}>
                  <dt className="text-xs text-muted-foreground">Tipo de vehículo</dt>
                  <dd className="mt-1 text-sm font-semibold">{getTipoVehiculoNombre(selected.id_tipo_vehiculo)}</dd>
                </div>
                <div className={`rounded-lg bg-accent/40 p-3 ${isLastLevel ? "text-center" : ""}`}>
                  <dt className="text-xs text-muted-foreground">Duración</dt>
                  <dd className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${isLastLevel ? "justify-center" : ""}`}>
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    {selected.duracion_estimada || "No definida"}
                  </dd>
                </div>
                <div className={`rounded-lg bg-accent/40 p-3 ${isLastLevel ? "text-center" : ""}`}>
                  <dt className="text-xs text-muted-foreground">Precio</dt>
                  <dd className={`mt-1 flex items-center gap-1 text-sm font-semibold text-primary ${isLastLevel ? "justify-center" : ""}`}>
                    <DollarSign className="h-4 w-4" />
                    {formatPrice(selected.precio)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex-1 p-5">
              <div className={isLastLevel
                ? "mb-4 flex flex-col items-center gap-3 text-center"
                : "mb-3 flex flex-wrap items-center justify-between gap-3"}>
                <div className={isLastLevel ? "text-center" : ""}>
                  <h3 className="font-semibold">Subservicios</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Nivel {level} de 3 · {children.length}/3 en este nivel
                  </p>
                </div>
                {level < 3 && selected.estado !== "anulado" && (
                  <button
                    type="button"
                    onClick={() => onAddSubservice(selected)}
                    disabled={!canAddSubservice}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    Agregar subservicio
                  </button>
                )}
              </div>
              {level >= 3 ? (
                null
              ) : children.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
                  <p className="text-sm font-medium">Aún no hay subservicios</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Agrega hasta tres opciones para organizar este servicio por niveles.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                  {children.map((child) => (
                    <li key={child.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(child)}
                        className={`flex w-full flex-wrap items-center gap-3 px-3 py-3 hover:bg-accent/50 ${
                          isLastLevel ? "justify-center text-center" : "text-left"
                        } ${
                          Number(selected.id) === Number(child.id) ? "bg-primary/5" : ""
                        }`}
                      >
                        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="shrink-0 rounded bg-primary/10 px-2 py-1 font-mono text-xs font-semibold text-primary">
                          {child.codigo}
                        </span>
                        <span className="min-w-0 truncate text-sm font-medium">{child.nombre}</span>
                        <span className="hidden text-xs text-muted-foreground sm:inline">{child.duracion_estimada || "Duración no definida"}</span>
                        <span className="shrink-0 text-sm font-semibold">{formatPrice(child.precio)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {children.length >= 3 && level < 3 && (
                <p className="mt-2 text-xs text-muted-foreground">Este servicio ya tiene el máximo de tres subservicios.</p>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
