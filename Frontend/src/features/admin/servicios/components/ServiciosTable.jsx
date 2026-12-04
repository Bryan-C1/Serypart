import { Fragment, useState } from "react";
import { ChevronDown, ChevronRight, Clock, DollarSign, Eye, Edit, Trash2 } from "lucide-react";
import { getTipoVehiculoNombre } from "../services/serviciosData";
import { activeInactiveStatusOptions, annulledStatusOption, EntityStatusSelect } from "../../components/EntityStatusSelect";

function compareCodes(first, second) {
  return String(first || "").localeCompare(String(second || ""), undefined, { numeric: true });
}

function matchesSearch(service, searchTerm) {
  const query = searchTerm.trim().toLocaleLowerCase();
  return !query || `${service.nombre || ""} ${service.codigo || ""}`.toLocaleLowerCase().includes(query);
}

function hasSearchMatchInTree(service, allServices, searchTerm) {
  return matchesSearch(service, searchTerm) || allServices
    .filter((child) => Number(child.id_servicio_padre) === Number(service.id))
    .some((child) => hasSearchMatchInTree(child, allServices, searchTerm));
}

function ServicioTreeRow({ servicio, allServices, searchTerm, depth, onToggleEstado, onVer, onEditar, onEliminar }) {
  const [expanded, setExpanded] = useState(false);
  const children = allServices
    .filter((item) => Number(item.id_servicio_padre) === Number(servicio.id))
    .sort((a, b) => compareCodes(a.codigo, b.codigo));
  const hasChildren = children.length > 0;
  const expandForSearch = Boolean(searchTerm.trim()) && hasSearchMatchInTree(servicio, allServices, searchTerm);
  const isExpanded = expanded || expandForSearch;
  const level = servicio.codigo?.split(".").length || depth + 1;

  return (
    <Fragment>
      <tr onClick={() => onVer(servicio)} className="cursor-pointer hover:bg-accent/50 transition-colors">
        <td className="py-4">
          <div className="flex min-w-0 items-start gap-2" style={{ paddingLeft: `${depth * 1.25}rem` }}>
            {hasChildren ? (
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setExpanded((value) => !value);
                }}
                aria-label={isExpanded ? `Contraer ${servicio.nombre}` : `Expandir ${servicio.nombre}`}
                aria-expanded={isExpanded}
                className="mt-0.5 shrink-0 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
            ) : (
              <span className="mt-0.5 w-5 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-medium">
                <span>{servicio.nombre}</span>
                {servicio.codigo && <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{servicio.codigo}</span>}
              </p>
              <p className="text-sm text-muted-foreground line-clamp-1">{servicio.descripcion}</p>
              {depth > 0 && <p className="mt-1 text-xs text-muted-foreground">Nivel {level} · Subservicio</p>}
            </div>
          </div>
        </td>
        <td className="py-4">
          <span className="px-3 py-1 bg-primary/10 text-primary rounded-full font-medium text-xs">
            {getTipoVehiculoNombre(servicio.id_tipo_vehiculo)}
          </span>
        </td>
        <td className="py-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>{servicio.duracion_estimada}</span>
          </div>
        </td>
        <td className="py-4">
          <div className="flex items-center gap-1 font-semibold text-primary">
            <DollarSign className="w-4 h-4" />
            <span>{servicio.precio}</span>
          </div>
        </td>
        <td className="py-4">
          <div onClick={(event) => event.stopPropagation()}>
            <EntityStatusSelect
              value={servicio.estado}
              options={servicio.estado === "anulado"
                ? [activeInactiveStatusOptions[0], annulledStatusOption]
                : [...activeInactiveStatusOptions, annulledStatusOption]}
              ariaLabel={`Estado del servicio ${servicio.nombre}`}
              onChange={(estado) => onToggleEstado(servicio.id, estado)}
            />
          </div>
        </td>
        <td className="py-4">
          <div className="flex items-center justify-end gap-2" onClick={(event) => event.stopPropagation()}>
            <button onClick={() => onVer(servicio)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Ver detalles">
              <Eye className="w-4 h-4" />
            </button>
            <button onClick={() => onEditar(servicio)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Editar">
              <Edit className="w-4 h-4" />
            </button>
            <button onClick={() => onEliminar(servicio.id)} className="p-2 hover:bg-destructive/10 text-destructive rounded-lg transition-colors" title="Eliminar">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>
      {isExpanded && children.map((child) => (
        <ServicioTreeRow
          key={child.id}
          servicio={child}
          allServices={allServices}
          searchTerm={searchTerm}
          depth={depth + 1}
          onToggleEstado={onToggleEstado}
          onVer={onVer}
          onEditar={onEditar}
          onEliminar={onEliminar}
        />
      ))}
    </Fragment>
  );
}

export function ServiciosTable({ servicios, allServices = servicios, searchTerm = "", onToggleEstado, onVer, onEditar, onEliminar }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="border-b border-border">
          <tr className="text-left">
            <th className="pb-3 font-medium">Servicio</th>
            <th className="pb-3 font-medium">Tipo de Vehículo</th>
            <th className="pb-3 font-medium">Duración Estimada</th>
            <th className="pb-3 font-medium">Precio</th>
            <th className="pb-3 font-medium">Estado</th>
            <th className="pb-3 font-medium text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {servicios.length === 0 ? (
            <tr>
              <td colSpan={6} className="py-10 text-center text-muted-foreground">No se encontraron servicios</td>
            </tr>
          ) : (
            servicios.map((servicio) => (
              <ServicioTreeRow
                key={servicio.id}
                servicio={servicio}
                allServices={allServices}
                searchTerm={searchTerm}
                depth={0}
                onToggleEstado={onToggleEstado}
                onVer={onVer}
                onEditar={onEditar}
                onEliminar={onEliminar}
              />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
