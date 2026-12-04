import { useState } from "react";
import { ChevronDown, ChevronRight, Wrench, Clock, DollarSign, Eye, Edit, Trash2 } from "lucide-react";
import { ImageWithFallback } from "../../../../shared/figma/ImageWithFallback";
import { servicioIcono, servicioImagenes, getTipoVehiculoNombre } from "../services/serviciosData";
import { activeInactiveStatusOptions, annulledStatusOption, EntityStatusSelect } from "../../components/EntityStatusSelect";

function compareCodes(first, second) {
  return String(first || "").localeCompare(String(second || ""), undefined, { numeric: true });
}

function ServicioSubserviceNode({ servicio, allServices, onVer, depth = 0 }) {
  const [expanded, setExpanded] = useState(false);
  const children = allServices
    .filter((item) => Number(item.id_servicio_padre) === Number(servicio.id))
    .sort((a, b) => compareCodes(a.codigo, b.codigo));

  return (
    <li>
      <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: `${depth * 0.75}rem` }}>
        {children.length > 0 ? (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-label={expanded ? `Contraer ${servicio.nombre}` : `Expandir ${servicio.nombre}`}
            aria-expanded={expanded}
            className="shrink-0 rounded p-1 text-muted-foreground hover:bg-accent"
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <span className="w-6 shrink-0" />
        )}
        <button
          type="button"
          onClick={() => onVer(servicio)}
          className="min-w-0 flex-1 truncate py-1 text-left text-xs hover:text-primary"
        >
          <span className="mr-1.5 font-semibold text-primary">{servicio.codigo}</span>
          {servicio.nombre}
        </button>
      </div>
      {expanded && children.length > 0 && (
        <ul className="border-l border-border ml-3">
          {children.map((child) => (
            <ServicioSubserviceNode
              key={child.id}
              servicio={child}
              allServices={allServices}
              onVer={onVer}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function ServicioCardGrid({ servicios, allServices = servicios, onToggleEstado, onVer, onEditar, onEliminar }) {
  const [expandedRoots, setExpandedRoots] = useState(() => new Set());

  if (servicios.length === 0) {
    return <div className="text-center py-12 text-muted-foreground">No se encontraron servicios.</div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {servicios.map((s) => {
        const IconoServicio = servicioIcono || Wrench;
        const children = allServices
          .filter((item) => Number(item.id_servicio_padre) === Number(s.id))
          .sort((a, b) => compareCodes(a.codigo, b.codigo));
        const isExpanded = expandedRoots.has(s.id);
        return (
          <div key={s.id} onClick={() => onVer(s)} className="cursor-pointer bg-accent/30 border border-border rounded-lg overflow-hidden hover:shadow-md transition-shadow">
            <div className="relative h-40 overflow-hidden bg-primary/10">
              <ImageWithFallback
                src={s.imagen || servicioImagenes[s.id]}
                alt={s.nombre}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              <div className="absolute left-5 bottom-4 w-11 h-11 rounded-lg bg-white/90 flex items-center justify-center">
                <IconoServicio className="w-6 h-6 text-primary" />
              </div>
            </div>
            <div className="p-5">
            <div className="flex items-start gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="mb-1 flex items-center gap-2 font-semibold text-lg">
                  <span className="truncate">{s.nombre}</span>
                  {s.codigo && <span className="shrink-0 rounded bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{s.codigo}</span>}
                </h3>
                <p className="text-sm text-muted-foreground line-clamp-2">{s.descripcion}</p>
              </div>
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 bg-primary/10 text-primary rounded-full font-medium text-xs">
                  {getTipoVehiculoNombre(s.id_tipo_vehiculo)}
                </span>
                <div onClick={(event) => event.stopPropagation()}>
                  <EntityStatusSelect
                    value={s.estado}
                    options={s.estado === "anulado"
                      ? [activeInactiveStatusOptions[0], annulledStatusOption]
                      : [...activeInactiveStatusOptions, annulledStatusOption]}
                    ariaLabel={`Estado del servicio ${s.nombre}`}
                    onChange={(estado) => onToggleEstado(s.id, estado)}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="w-4 h-4" />
                  <span>{s.duracion_estimada}</span>
                </div>
                <div className="flex items-center gap-1 text-lg font-semibold text-primary">
                  <DollarSign className="w-5 h-5" />
                  <span>{s.precio}</span>
                </div>
              </div>
            </div>

            {children.length > 0 && (
              <div className="mb-4 rounded-lg border border-border bg-background/50 px-3 py-2" onClick={(event) => event.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setExpandedRoots((current) => {
                    const next = new Set(current);
                    if (next.has(s.id)) next.delete(s.id);
                    else next.add(s.id);
                    return next;
                  })}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center gap-2 text-left text-sm font-medium hover:text-primary"
                >
                  {isExpanded
                    ? <ChevronDown className="h-4 w-4 shrink-0" />
                    : <ChevronRight className="h-4 w-4 shrink-0" />}
                  Subservicios
                  <span className="ml-auto text-xs text-muted-foreground">{children.length}</span>
                </button>
                {isExpanded && (
                  <ul className="mt-2 border-t border-border pt-2">
                    {children.map((child) => (
                      <ServicioSubserviceNode
                        key={child.id}
                        servicio={child}
                        allServices={allServices}
                        onVer={onVer}
                      />
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="flex gap-2" onClick={(event) => event.stopPropagation()}>
              <button
                onClick={() => onVer(s)}
                className="p-2 bg-background hover:bg-accent rounded-lg transition-colors"
                title="Ver detalles"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={() => onEditar(s)}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-background hover:bg-accent rounded-lg transition-colors text-sm"
              >
                <Edit className="w-4 h-4" />
                Editar
              </button>
              <button
                onClick={() => onEliminar(s.id)}
                className="p-2 bg-background hover:bg-destructive/10 text-destructive rounded-lg transition-colors"
                title="Eliminar"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
