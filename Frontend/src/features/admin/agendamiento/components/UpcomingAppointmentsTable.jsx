import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { EntityStatusSelect } from "../../components/EntityStatusSelect";
import { estadoLabel, estadoClass, getServicioNombre, getVehiculoNombre, getUsuarioNombre } from "../services/agendamientoData";
import { getMecanicoNombre } from "../../mecanicos/services/mecanicosService";

const PAGE_SIZE = 5;

const appointmentStatusOptions = ["programada", "en_proceso", "completada"].map((estado) => ({
  value: estado,
  label: estadoLabel[estado],
  className: estadoClass[estado],
}));

export function UpcomingAppointmentsTable({
  citas, onCitaClick, onChangeStatus, sortDirection, onToggleSortDirection, onExport,
}) {
  const [page, setPage] = useState(1);
  const pageCount = Math.ceil(citas.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const citasPagina = citas.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    setPage((current) => Math.min(current, Math.max(pageCount, 1)));
  }, [pageCount]);

  return (
    <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="font-semibold">Próximas Citas</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSortDirection}
            aria-label={`Cambiar a orden ${sortDirection === "asc" ? "descendente" : "ascendente"} por cliente`}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent transition-colors"
          >
            {sortDirection === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
            {sortDirection === "asc" ? "Cliente: A-Z" : "Cliente: Z-A"}
          </button>
          <button
            type="button"
            onClick={onExport}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent transition-colors"
          >
            <Download className="h-4 w-4" />
            Exportar Excel
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-border">
            <tr className="text-left">
              <th className="pb-3 font-medium">Fecha/Hora</th>
              <th className="pb-3 font-medium">Cliente</th>
              <th className="pb-3 font-medium">Vehículo</th>
              <th className="pb-3 font-medium">Servicio</th>
              <th className="pb-3 font-medium">Mecánico</th>
              <th className="pb-3 font-medium">Observaciones</th>
              <th className="pb-3 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {citasPagina.map((cita) => (
              <tr key={cita.id} onClick={() => onCitaClick?.(cita)} className="cursor-pointer hover:bg-accent/50 transition-colors">
                <td className="py-3">
                  <div>
                    <p className="font-medium">{cita.fecha_cita}</p>
                    <p className="text-sm text-muted-foreground">{cita.hora_cita}</p>
                  </div>
                </td>
                <td className="py-3">{getUsuarioNombre(cita.id_usuario, cita.nombre_cliente)}</td>
                <td className="py-3 text-sm">{getVehiculoNombre(cita.id_vehiculo, cita.nombre_vehiculo)}</td>
                <td className="py-3">
                  <div className="space-y-1">
                    {(cita.servicios?.length ? cita.servicios : [{ id: cita.id_servicio }]).map((servicio) => (
                      <div key={servicio.id}>{servicio.nombre || getServicioNombre(servicio.id)}</div>
                    ))}
                  </div>
                </td>
                <td className="py-3">{getMecanicoNombre(cita.id_mecanico)}</td>
                <td className="py-3 text-sm">{cita.observaciones || "-"}</td>
                <td className="py-3">
                  <div onClick={(event) => event.stopPropagation()}>
                    <EntityStatusSelect
                      value={cita.estado}
                      options={cita.estado === "cancelada"
                        ? [...appointmentStatusOptions, { value: "cancelada", label: estadoLabel.cancelada, className: estadoClass.cancelada, hiddenFromMenu: true }]
                        : appointmentStatusOptions}
                      ariaLabel={`Estado de la cita del ${cita.fecha_cita}`}
                      onChange={(estado) => onChangeStatus(cita, estado)}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {citasPagina.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-sm text-muted-foreground">
                  No hay citas para mostrar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <div className="mt-4 flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">
            Mostrando {(currentPage - 1) * PAGE_SIZE + 1}-{Math.min(currentPage * PAGE_SIZE, citas.length)} de {citas.length} citas
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Página anterior"
              className="rounded-lg border border-border p-2 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span aria-live="polite">{currentPage} / {pageCount}</span>
            <button
              type="button"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage === pageCount}
              aria-label="Página siguiente"
              className="rounded-lg border border-border p-2 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
