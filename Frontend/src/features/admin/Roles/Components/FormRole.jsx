import { PermisosGrid } from "./PermisosGrid";
import { onlyLetters } from "../../../../shared/utils/inputValidation";
import { ACCIONES, MODULOS } from "../Services/rolesData";

export function FormRole({ formData, setFormData, isProtectedAdmin = false }) {
  const isAdministrator = formData.nombre?.trim().toLowerCase() === "administrador";
  const permissions = isAdministrator
    ? Object.fromEntries(MODULOS.map((module) => [
      module.key,
      Object.fromEntries(ACCIONES.map((action) => [action.key, true])),
    ]))
    : formData.permisos;

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">Nombre del Rol *</label>
        <input
          type="text"
          placeholder="Ej: Supervisor de Taller"
          value={formData.nombre}
          disabled={isProtectedAdmin}
          onChange={(e) => setFormData((f) => ({ ...f, nombre: onlyLetters(e.target.value) }))}
          pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+"
          required
          className="w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
        />
        {isProtectedAdmin && (
          <p className="mt-1 text-sm text-muted-foreground">
            El rol Administrador conserva todos sus permisos y no se puede renombrar.
          </p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium mb-2">Descripción</label>
        <textarea
          placeholder="Describe brevemente las responsabilidades de este rol"
          rows={2}
          value={formData.descripcion}
          onChange={(e) => setFormData((f) => ({ ...f, descripcion: e.target.value }))}
          className="w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring resize-none"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-2">Permisos por Módulo</label>
        <p className="mb-2 text-sm text-muted-foreground">
          Selecciona una o varias acciones para cada módulo.
        </p>
        <PermisosGrid
          permisos={permissions}
          disabled={isAdministrator}
          onChange={(permisos) => setFormData((f) => ({ ...f, permisos }))}
        />
        {isAdministrator && (
          <p className="mt-1 text-sm text-muted-foreground">
            El rol Administrador siempre tiene todos los permisos.
          </p>
        )}
      </div>
    </div>
  );
}
