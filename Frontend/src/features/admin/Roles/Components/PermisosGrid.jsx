import { MODULOS, ACCIONES } from "../Services/rolesData";

export function PermisosGrid({ permisos, onChange, disabled = false }) {
  function toggle(moduloKey, accionKey) {
    onChange({
      ...permisos,
      [moduloKey]: {
        ...permisos[moduloKey],
        [accionKey]: !permisos[moduloKey]?.[accionKey],
      },
    });
  }

  function toggleFila(moduloKey) {
    const todosActivos = ACCIONES.every((a) => permisos[moduloKey]?.[a.key]);
    const nuevo = {};
    ACCIONES.forEach((a) => { nuevo[a.key] = !todosActivos; });
    onChange({ ...permisos, [moduloKey]: nuevo });
  }

  function toggleColumna(accionKey) {
    const todosActivos = MODULOS.every((m) => permisos[m.key]?.[accionKey]);
    const nuevosPermisos = { ...permisos };
    MODULOS.forEach((m) => {
      nuevosPermisos[m.key] = {
        ...permisos[m.key],
        [accionKey]: !todosActivos,
      };
    });
    onChange(nuevosPermisos);
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <div className="overflow-x-auto max-h-80 overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-accent">
            <tr className="text-left">
              <th className="px-4 py-2 font-medium">Módulo</th>
              {ACCIONES.map((a) => {
                const todosActivos = MODULOS.every((m) => permisos[m.key]?.[a.key]);
                const algunosActivos = MODULOS.some((m) => permisos[m.key]?.[a.key]);
                return (
                  <th key={a.key} className="px-3 py-2 font-medium text-center">
                    <label className="inline-flex flex-col items-center justify-center gap-1 cursor-pointer">
                      <span>{a.label}</span>
                      <input
                        type="checkbox"
                        checked={todosActivos}
                        ref={(checkbox) => {
                          if (checkbox) checkbox.indeterminate = algunosActivos && !todosActivos;
                        }}
                        onChange={() => toggleColumna(a.key)}
                        disabled={disabled}
                        aria-label={`${todosActivos ? "Desmarcar" : "Seleccionar"} ${a.label.toLowerCase()} en todos los módulos`}
                        className="h-5 w-5 shrink-0 accent-primary cursor-pointer"
                      />
                    </label>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {MODULOS.map((m) => (
              <tr key={m.key} className="hover:bg-accent/30 transition-colors">
                <td className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => toggleFila(m.key)}
                    disabled={disabled}
                    className="font-medium hover:text-primary transition-colors text-left"
                    title="Marcar/desmarcar toda la fila"
                    aria-label={`Marcar o desmarcar todos los permisos de ${m.label}`}
                  >
                    {m.label}
                  </button>
                </td>
                {ACCIONES.map((a) => (
                  <td key={a.key} className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={!!permisos[m.key]?.[a.key]}
                      onChange={() => toggle(m.key, a.key)}
                      disabled={disabled}
                      aria-label={`${a.label} en ${m.label}`}
                      title={`${a.label} - ${m.label}`}
                      className="h-5 w-5 shrink-0 accent-primary cursor-pointer"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
