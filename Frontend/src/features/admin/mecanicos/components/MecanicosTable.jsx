import { Phone, Eye, Edit, ClipboardCheck, Trash2, Check } from "lucide-react";
import { activeInactiveStatusOptions, annulledStatusOption, EntityStatusSelect } from "../../components/EntityStatusSelect";

export function MecanicosTable({ mecanicos, onToggleEstado, onVerDetalles, onEditar, onEliminar, onReactivar, onActividad }) {
  const mechanicStatusOptions = [
    ...activeInactiveStatusOptions,
    { value: "vacaciones", label: "Vacaciones", className: "bg-warning/10 text-warning" },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="border-b border-border">
          <tr className="text-left">
            <th className="pb-3 font-medium">Tipo de documento</th>
            <th className="pb-3 font-medium">Número de documento</th>
            <th className="pb-3 font-medium">Nombre</th>
            <th className="pb-3 font-medium">Apellido</th>
            <th className="pb-3 font-medium">Teléfono</th>
            <th className="pb-3 font-medium">Dirección</th>
            <th className="pb-3 font-medium">Especialidad</th>
            <th className="pb-3 font-medium">Estado</th>
            <th className="pb-3 font-medium text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {mecanicos.length === 0 ? (
            <tr>
              <td colSpan={9} className="py-10 text-center text-muted-foreground">No se encontraron mecánicos</td>
            </tr>
          ) : (
            mecanicos.map((m) => (
              <tr key={m.id} onClick={() => onVerDetalles(m)} className="cursor-pointer hover:bg-accent/50 transition-colors">
                <td className="py-4 text-sm">{m.tipoDocumento || "—"}</td>
                <td className="py-4 text-sm">{m.numeroDocumento || "—"}</td>
                <td className="py-4 font-medium">{m.nombre}</td>
                <td className="py-4">{m.apellido || "—"}</td>
                <td className="py-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{m.telefono || "—"}</span>
                  </div>
                </td>
                <td className="py-4 text-sm">{m.direccion || "—"}</td>
                <td className="py-4 text-sm">{m.especialidad || "—"}</td>
                <td className="py-4">
                  <div onClick={(event) => event.stopPropagation()}>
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
                <td className="py-4">
                  <div className="flex items-center justify-end gap-2" onClick={(event) => event.stopPropagation()}>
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
                      title="Eliminar si no tiene registros asociados; de lo contrario, anular"
                      aria-label={`Eliminar o anular a ${m.nombre}`}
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
