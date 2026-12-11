import { Mail, MapPin, Phone, Eye, Pencil, Ban, UserX } from "lucide-react";
import { activeInactiveStatusOptions, annulledStatusOption, EntityStatusSelect } from "../../components/EntityStatusSelect";

export function UsuariosTable({ usuarios, onToggleEstado, onVerDetalles, onEditar, onEliminar }) {
  if (usuarios.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-16 text-center border border-dashed border-border rounded-lg">
        <UserX className="w-8 h-8 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">No hay usuarios registrados</p>
        <p className="text-xs text-muted-foreground">Crea el primer usuario para dar acceso al sistema.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1100px] table-fixed">
        <colgroup>
          <col className="w-[14%]" />
          <col className="w-[12%]" />
          <col className="w-[22%]" />
          <col className="w-[22%]" />
          <col className="w-[12%]" />
          <col className="w-[10%]" />
          <col className="w-[8%]" />
        </colgroup>
        <thead className="border-b border-border">
          <tr>
            <th className="px-2 pb-3 text-center align-middle font-medium">Documento</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Usuario</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Contacto</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Dirección</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Rol</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Estado</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {usuarios.map((usuario) => (
            <tr key={usuario.id_usuario} onClick={() => onVerDetalles(usuario)} className="cursor-pointer hover:bg-accent/50 transition-colors">
              <td className="px-2 py-4 text-center text-sm text-muted-foreground">
                {usuario.tipo_documento ? `${usuario.tipo_documento}-${usuario.numero_documento || ""}` : (usuario.numero_documento || "—")}
              </td>
              <td className="px-2 py-4 text-center">
                <p className="font-medium">{usuario.nombre} {usuario.apellido}</p>
              </td>
              <td className="px-2 py-4 text-center">
                <div className="space-y-1 text-sm">
                  <div className="flex items-center justify-center gap-2">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span>{usuario.email}</span>
                  </div>
                  {usuario.telefono && (
                    <div className="flex items-center justify-center gap-2">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      <span>{usuario.telefono}</span>
                    </div>
                  )}
                </div>
              </td>
              <td className="px-2 py-4 text-center">
                <div className="flex flex-col items-center gap-1">
                  <div className="flex items-center justify-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0 text-muted-foreground" />
                    <span className="capitalize">{usuario.direccion || "—"}</span>
                  </div>
                  {(usuario.municipio || usuario.departamento) && (
                    <span className="text-xs text-muted-foreground capitalize">
                      {usuario.municipio && usuario.departamento
                        ? `${usuario.departamento} - ${usuario.municipio}`
                        : usuario.departamento || usuario.municipio}
                    </span>
                  )}
                </div>
              </td>
              <td className="px-2 py-4 text-center">
                <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">
                  {usuario.rol_nombre || "Sin rol"}
                </span>
              </td>
              <td className="px-2 py-4 text-center">
                <div className="flex justify-center" onClick={(event) => event.stopPropagation()}>
                  <EntityStatusSelect
                    value={usuario.estado}
                    options={usuario.estado === "anulado"
                      ? [activeInactiveStatusOptions[0], annulledStatusOption]
                      : [...activeInactiveStatusOptions, annulledStatusOption]}
                    ariaLabel={`Estado del usuario ${usuario.nombre} ${usuario.apellido}`}
                    onChange={(estado) => onToggleEstado(usuario, estado)}
                  />
                </div>
              </td>
              <td className="px-2 py-4 text-center">
                <div className="flex items-center justify-center gap-2" onClick={(event) => event.stopPropagation()}>
                  <button
                    onClick={() => onVerDetalles(usuario)}
                    className="p-2 hover:bg-accent rounded-lg transition-colors"
                    title="Ver detalles"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onEditar(usuario)}
                    className="p-2 hover:bg-accent rounded-lg transition-colors"
                    aria-label="Editar usuario"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {usuario.estado !== "anulado" && <button
                    onClick={() => onEliminar(usuario)}
                    className="p-2 hover:bg-destructive/10 text-destructive rounded-lg transition-colors"
                    aria-label="Anular usuario"
                    title="Anular"
                  >
                    <Ban className="w-4 h-4" />
                  </button>}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
