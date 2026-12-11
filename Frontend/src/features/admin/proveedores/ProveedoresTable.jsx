import { Mail, Phone, Eye, Edit, Trash2 } from "lucide-react";
import { activeInactiveStatusOptions, EntityStatusSelect } from "../../components/EntityStatusSelect";

export function ProveedoresTable({ proveedores, onToggleEstado, onVerDetalles, onEditar, onEliminar }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="border-b border-border">
          <tr className="text-left">
            <th className="pb-3 font-medium">Nombre / Razón social</th>
            <th className="pb-3 font-medium">Persona de contacto</th>
            <th className="pb-3 font-medium">Documento</th>
            <th className="pb-3 font-medium">Correo / Teléfono</th>
            <th className="pb-3 font-medium">Dirección</th>
            <th className="pb-3 font-medium">Estado</th>
            <th className="pb-3 font-medium text-right">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {proveedores.length === 0 ? (
            <tr><td colSpan={7} className="py-10 text-center text-muted-foreground">No se encontraron proveedores</td></tr>
          ) : proveedores.map((p) => (
            <tr key={p.id_proveedor} onClick={() => onVerDetalles(p)} className="cursor-pointer hover:bg-accent/50 transition-colors">
              <td className="py-4">
                <p className="font-medium">{p.nombre_empresa || "—"}</p>
              </td>
              <td className="py-4 text-sm">{p.nombre_cliente || "—"}</td>
              <td className="py-4 text-sm">
                {p.nit ? `${p.tipo_documento || "NIT"}: ${p.nit}` : "—"}
              </td>
              <td className="py-4">
                <div className="space-y-1 text-sm">
                  <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-muted-foreground" /><span>{p.email || "—"}</span></div>
                  <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-muted-foreground" /><span>{p.telefono || "—"}</span></div>
                </div>
              </td>
              <td className="py-4 text-sm">{p.direccion || "—"}</td>
              <td className="py-4">
                <div onClick={(event) => event.stopPropagation()}>
                  {p.asociado ? (
                    <EntityStatusSelect
                      value={p.estado === "inactivo" ? "inactivo" : "activo"}
                      options={activeInactiveStatusOptions}
                      ariaLabel={`Estado de activación del proveedor ${p.nombre_empresa}: ${p.estado === "inactivo" ? "Inactivo" : "Activo"}`}
                      onChange={(estado) => onToggleEstado(p, estado)}
                    />
                  ) : (
                    <span className="text-sm text-muted-foreground">Sin asociaciones</span>
                  )}
                </div>
              </td>
              <td className="py-4">
                <div className="flex items-center justify-end gap-2" onClick={(event) => event.stopPropagation()}>
                  <button onClick={() => onVerDetalles(p)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Ver detalles"><Eye className="w-4 h-4" /></button>
                  <button onClick={() => onEditar(p)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Editar"><Edit className="w-4 h-4" /></button>
                  {!p.asociado && <button onClick={() => onEliminar(p)} className="p-2 hover:bg-destructive/10 text-destructive rounded-lg transition-colors" title="Eliminar proveedor"><Trash2 className="w-4 h-4" /></button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
