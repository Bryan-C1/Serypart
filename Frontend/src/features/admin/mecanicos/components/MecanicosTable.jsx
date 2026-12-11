import { Phone, MapPin, Eye, Edit, ClipboardCheck, Trash2, Check } from "lucide-react";
import { activeInactiveStatusOptions, annulledStatusOption, EntityStatusSelect } from "../../components/EntityStatusSelect";

export function MecanicosTable({ mecanicos, onToggleEstado, onVerDetalles, onEditar, onEliminar, onReactivar, onActividad }) {
  const mechanicStatusOptions = [
    ...activeInactiveStatusOptions,
    { value: "vacaciones", label: "Vacaciones", className: "bg-warning/10 text-warning" },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1400px] table-fixed">
        <colgroup>
          <col className="w-[11%]" />
          <col className="w-[12%]" />
          <col className="w-[8%]" />
          <col className="w-[8%]" />
          <col className="w-[10%]" />
          <col className="w-[12%]" />
          <col className="w-[8%]" />
          <col className="w-[8%]" />
          <col className="w-[9%]" />
          <col className="w-[7%]" />
          <col className="w-[7%]" />
        </colgroup>
        <thead className="border-b border-border">
          <tr>
            <th className="px-2 pb-3 text-center align-middle font-medium">Tipo de documento</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Número de documento</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Nombre</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Apellido</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Teléfono</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Dirección</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Municipio</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Departamento</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Especialidad</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Estado</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {mecanicos.length === 0 ? (
            <tr>
              <td colSpan={11} className="py-10 text-center text-muted-foreground">No se encontraron mecánicos</td>
            </tr>
          ) : (
            mecanicos.map((m) => (
              <tr key={m.id} onClick={() => onVerDetalles(m)} className="cursor-pointer hover:bg-accent/50 transition-colors">
                <td className="px-2 py-4 text-center text-sm">{m.tipoDocumento || "—"}</td>
                <td className="px-2 py-4 text-center text-sm">{m.numeroDocumento || "—"}</td>
                <td className="px-2 py-4 text-center capitalize">{m.nombre}</td>
                <td className="px-2 py-4 text-center capitalize">{m.apellido || "—"}</td>
                <td className="px-2 py-4 text-center">
                  <div className="flex items-center justify-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{m.telefono || "—"}</span>
                  </div>
                </td>
                <td className="px-2 py-4 text-center text-sm">
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-center justify-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0 text-muted-foreground" />
                      <span className="capitalize">{m.direccion || "—"}</span>
                    </div>
                    {(m.ciudad || m.departamento) && (
                      <span className="text-xs text-muted-foreground capitalize">
                        {m.ciudad && m.departamento
                          ? `${m.departamento} - ${m.ciudad}`
                          : m.departamento || m.ciudad}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-2 py-4 text-center text-sm capitalize">{m.ciudad || "—"}</td>
                <td className="px-2 py-4 text-center text-sm capitalize">{m.departamento || "—"}</td>
                <td className="px-2 py-4 text-center text-sm">{m.especialidad || "—"}</td>
                <td className="px-2 py-4 text-center">
                  <div className="flex justify-center" onClick={(event) => event.stopPropagation()}>
                    <EntityStatusSelect
                      value={m.estado}
                      options={m.estado === "anulado"
                        ? [annulledStatusOption]
                        : [...mechanicStatusOptions, annulledStatusOption]}
                      ariaLabel={`Estado del mecánico ${m.nombre}`}
                      disabled={m.estado === "anulado"}
                      onChange={(estado) => onToggleEstado(m, estado)}
                    />
                  </div>
                </td>
                <td className="px-2 py-4 text-center">
                  <div className="flex items-center justify-center gap-2" onClick={(event) => event.stopPropagation()}>
                    <button onClick={() => onVerDetalles(m)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Ver detalles">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => onActividad(m)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Calendario de asistencia y liquidación mensual">
                      <ClipboardCheck className="w-4 h-4" />
                    </button>
                    <button onClick={() => onEditar(m)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Editar">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onEliminar(m)}
                      className="p-2 hover:bg-destructive/10 text-destructive rounded-lg transition-colors"
                      title="Eliminar si no tiene registros asociados; de lo contrario, inactivar"
                      aria-label={`Eliminar o inactivar a ${m.nombre}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    {m.estado === "anulado" && (
                      <button
                        onClick={() => onReactivar(m)}
                        className="p-2 rounded-lg text-success transition-colors hover:bg-success/10"
                        title="Reactivar"
                        aria-label={`Reactivar a ${m.nombre}`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
