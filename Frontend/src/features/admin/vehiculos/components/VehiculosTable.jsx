import { Eye, Edit } from "lucide-react";
import { estadoClass } from "../services/vehiculosData";
import { getVehicleColorName } from "../services/vehicleColors";
import { annulledStatusOption, EntityStatusSelect } from "../../components/EntityStatusSelect";

export function VehiculosTable({ vehiculos, onToggleEstado, onVer, onEditar }) {
  const vehicleStatusOptions = [
    { value: "activo", label: "Activo", className: estadoClass.activo },
    { value: "en_servicio", label: "En Servicio", className: estadoClass.en_servicio },
    { value: "inactivo", label: "Inactivo", className: estadoClass.inactivo },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1200px] table-fixed">
        <colgroup>
          <col className="w-[13%]" />
          <col className="w-[9%]" />
          <col className="w-[13%]" />
          <col className="w-[13%]" />
          <col className="w-[13%]" />
          <col className="w-[10%]" />
          <col className="w-[7%]" />
          <col className="w-[11%]" />
          <col className="w-[11%]" />
        </colgroup>
        <thead className="border-b border-border">
          <tr>
            <th className="px-2 pb-3 text-center align-middle font-medium">Tipo de vehículo</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Placa</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Cliente</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Marca</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Modelo</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Color</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Año</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Estado</th>
            <th className="px-2 pb-3 text-center align-middle font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {vehiculos.length === 0 ? (
            <tr>
              <td colSpan={9} className="py-10 text-center text-muted-foreground">No se encontraron vehículos</td>
            </tr>
          ) : (
            vehiculos.map((v) => (
              <tr key={v.id} onClick={() => onVer(v)} className="cursor-pointer hover:bg-accent/50 transition-colors">
                <td className="px-2 py-4 text-center text-sm capitalize">{v.tipo_vehiculo || "—"}</td>
                <td className="px-2 py-4 text-center font-medium">{v.placa}</td>
                <td className="px-2 py-4 text-center text-sm capitalize">{v.nombre_cliente || "—"}</td>
                <td className="px-2 py-4 text-center text-sm capitalize">{v.marca || "—"}</td>
                <td className="px-2 py-4 text-center text-sm capitalize">{v.modelo || "—"}</td>
                <td className="px-2 py-4 text-center text-sm capitalize">{getVehicleColorName(v.color)}</td>
                <td className="px-2 py-4 text-center text-sm">{v.año}</td>
                <td className="px-2 py-4 text-center">
                  <div className="flex justify-center" onClick={(event) => event.stopPropagation()}>
                    <EntityStatusSelect
                      value={v.estado}
                      options={v.estado === "anulado"
                        ? [vehicleStatusOptions[0], annulledStatusOption]
                        : [...vehicleStatusOptions, annulledStatusOption]}
                      ariaLabel={`Estado del vehículo ${v.placa}`}
                      onChange={(estado) => onToggleEstado(v.id, estado)}
                    />
                  </div>
                </td>
                <td className="px-2 py-4 text-center">
                  <div className="flex items-center justify-center gap-2" onClick={(event) => event.stopPropagation()}>
                    <button onClick={() => onVer(v)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Ver detalles">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => onEditar(v)} className="p-2 hover:bg-accent rounded-lg transition-colors" title="Editar">
                      <Edit className="w-4 h-4" />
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
