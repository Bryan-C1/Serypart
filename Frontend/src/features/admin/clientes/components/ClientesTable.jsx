import { MapPin, Phone, Eye, Edit, Trash2 } from "lucide-react";
import { activeInactiveStatusOptions, annulledStatusOption, EntityStatusSelect } from "../../components/EntityStatusSelect";

export function ClientesTable({ clientes, onToggleEstado, onVerDetalles, onVerVehiculos, onEditar, onEliminar }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1100px] table-fixed">
        <colgroup>
          <col className="w-[12%]" />
          <col className="w-[14%]" />
          <col className="w-[9%]" />
          <col className="w-[9%]" />
          <col className="w-[12%]" />
          <col className="w-[16%]" />
          <col className="w-[10%]" />
          <col className="w-[9%]" />
          <col className="w-[9%]" />
        </colgroup>
        <thead className="border-b border-border">
          <tr>
            <th className="px-2 pb-3 text-center align-middle font-medium">Tipo de documento</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Número de documento</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Nombre</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Apellido</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Teléfono</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Dirección</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Estado</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Vehículos</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {clientes.length === 0 ? (
            <tr>
              <td colSpan={9} className="py-10 text-center text-muted-foreground">No se encontraron clientes</td>
            </tr>
          ) : (
            clientes.map((cliente) => (
              <tr key={cliente.id} onClick={() => onVerDetalles(cliente)} className="cursor-pointer hover:bg-accent/50 transition-colors">
                <td className="px-2 py-4 text-center">{cliente.tipoDocumento}</td>
                <td className="px-2 py-4 text-center">{cliente.numeroDocumento}</td>
                <td className="px-2 py-4 text-center capitalize">{cliente.nombre}</td>
                <td className="px-2 py-4 text-center capitalize">{cliente.apellido}</td>
                <td className="px-2 py-4 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span>{cliente.telefono}</span>
                  </div>
                </td>
                <td className="px-2 py-4 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <div className="flex items-center justify-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0 text-muted-foreground" />
                      <span className="capitalize">{cliente.direccion}</span>
                    </div>
                    {(cliente.municipio || cliente.departamento) && (
                      <span className="text-xs text-muted-foreground capitalize">
                        {cliente.municipio && cliente.departamento
                          ? `${cliente.departamento} - ${cliente.municipio}`
                          : cliente.departamento || cliente.municipio}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-2 py-4 text-center">
                  <div className="flex justify-center" onClick={(event) => event.stopPropagation()}>
                    <EntityStatusSelect
                      value={cliente.estado}
                      options={cliente.estado === "anulado"
                        ? [activeInactiveStatusOptions[0], annulledStatusOption]
                        : [...activeInactiveStatusOptions, annulledStatusOption]}
                      ariaLabel={`Estado de ${cliente.nombre} ${cliente.apellido}`}
                      onChange={(estado) => onToggleEstado(cliente, estado)}
                    />
                  </div>
                </td>
                <td className="px-2 py-4 text-center" onClick={(event) => event.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => onVerVehiculos(cliente)}
                    className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm hover:bg-primary/20 transition-colors"
                    title="Ver vehículos del cliente"
                  >
                    {cliente.vehiculos} vehículo{cliente.vehiculos !== 1 ? "s" : ""}
                  </button>
                </td>
                <td className="px-2 py-4 text-center">
                  <div className="flex items-center justify-center gap-2" onClick={(event) => event.stopPropagation()}>
                    <button onClick={() => onVerDetalles(cliente)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Ver detalles">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => onEditar(cliente)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Editar">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEliminar(cliente)}
                      className="rounded-lg p-2 text-destructive transition-colors hover:bg-destructive/10"
                      title="Eliminar cliente"
                      aria-label="Eliminar cliente"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
