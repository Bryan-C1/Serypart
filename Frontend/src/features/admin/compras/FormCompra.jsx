import { useState } from "react";
import { X } from "lucide-react";
import { SearchableSelect } from "../../../../shared/ui/searchable-select";

const inputCls = "w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring";

export function FormCompra({ formData, setFormData, proveedores = [], repuestos = [] }) {
  const [repuestoActual, setRepuestoActual] = useState("");
  const [cantidadActual, setCantidadActual] = useState("1");
  const [itemError, setItemError] = useState("");

  const field = (key) => (e) =>
    setFormData((prev) => ({ ...prev, [key]: e.target.value }));
  const items = formData.items || [];
  const totalCalculado = items.reduce(
    (sum, item) => sum + Number(item.cantidad) * Number(item.precio_unitario ?? item.costo_unitario),
    0,
  );

  const handleAgregarItem = () => {
    const cantidad = Number(cantidadActual);
    const repuesto = repuestos.find((item) => String(item.id_repuesto) === String(repuestoActual));
    if (!repuesto || !Number.isInteger(cantidad) || cantidad < 1) {
      setItemError("Selecciona un repuesto y una cantidad entera mayor que cero.");
      return;
    }
    if (items.some((item) => Number(item.id_repuesto) === repuesto.id_repuesto)) {
      setItemError("Ese repuesto ya está agregado a la compra.");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      items: [...(prev.items || []), {
        id_repuesto: repuesto.id_repuesto,
        nombre: repuesto.nombre,
        cantidad,
        precio_unitario: Number(repuesto.precio_unitario),
        costo_unitario: Number(repuesto.precio_unitario),
      }],
    }));
    setRepuestoActual("");
    setCantidadActual("1");
    setItemError("");
  };

  const handleQuitarItem = (idRepuesto) => {
    setFormData((prev) => ({ ...prev, items: (prev.items || []).filter((item) => item.id_repuesto !== idRepuesto) }));
  };

  const handlePrecioChange = (idRepuesto, value) => {
    const precio = value === "" ? "" : Number(value);
    setFormData((prev) => ({
      ...prev,
      items: (prev.items || []).map((item) => item.id_repuesto === idRepuesto
        ? { ...item, precio_unitario: precio, costo_unitario: precio }
        : item),
    }));
  };

  const handleCantidadItemChange = (idRepuesto, value) => {
    const cantidad = value === "" ? "" : Number(value);
    setFormData((prev) => ({
      ...prev,
      items: (prev.items || []).map((item) => item.id_repuesto === idRepuesto
        ? { ...item, cantidad }
        : item),
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.5fr)]">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2">Proveedor *</label>
          <SearchableSelect value={formData.id_proveedor} onChange={field("id_proveedor")} required className={inputCls}>
            <option value="">Seleccionar proveedor</option>
            {proveedores.map((proveedor) => (
              <option key={proveedor.id_proveedor} value={proveedor.id_proveedor}>
                {proveedor.nombre_empresa}
              </option>
            ))}
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Fecha de compra *</label>
          <input type="date" value={formData.fecha_compra || ""} onChange={field("fecha_compra")} required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Estado</label>
          <SearchableSelect value={formData.estado} onChange={field("estado")} searchable={false} className={inputCls}>
            <option value="pendiente">Pendiente</option>
            <option value="en_transito">En Tránsito</option>
            <option value="recibida">Recibida</option>
            <option value="cancelada">Cancelada</option>
          </SearchableSelect>
        </div>
      </div>

      <div className="min-w-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-base font-semibold">Repuestos *</h3>
          <span className="text-xs text-muted-foreground">{items.length} elemento{items.length !== 1 ? "s" : ""}</span>
        </div>
        <div className="mb-4 grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_auto]">
          <SearchableSelect
            value={repuestoActual}
            onChange={(event) => setRepuestoActual(event.target.value)}
            className={`${inputCls} min-w-0`}
          >
            <option value="">Seleccionar repuesto</option>
            {repuestos
              .filter((repuesto) => !items.some((item) => Number(item.id_repuesto) === repuesto.id_repuesto))
              .map((repuesto) => (
                <option key={repuesto.id_repuesto} value={repuesto.id_repuesto}>
                  {repuesto.nombre}
                </option>
              ))}
          </SearchableSelect>
          <input
            type="number"
            min={1}
            step={1}
            value={cantidadActual}
            onChange={(event) => setCantidadActual(event.target.value)}
            className={`${inputCls} min-w-0`}
            placeholder="Cant."
            aria-label="Cantidad de repuestos"
          />
          <button
            type="button"
            onClick={handleAgregarItem}
            disabled={!repuestoActual}
            className="shrink-0 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-secondary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Agregar
          </button>
        </div>
        {itemError && <p role="alert" className="mb-3 text-sm text-destructive">{itemError}</p>}
        {items.length > 0 ? (
          <div className="border border-border rounded-lg overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead className="bg-accent/50">
                <tr className="text-left">
                  <th className="px-3 py-2 font-medium">Repuesto</th>
                  <th className="px-3 py-2 font-medium">Cantidad</th>
                  <th className="px-3 py-2 font-medium">Costo Unit.</th>
                  <th className="px-3 py-2 font-medium text-right">Subtotal</th>
                  <th className="px-3 py-2 font-medium text-right">Quitar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => (
                  <tr key={item.id_repuesto}>
                    <td className="px-3 py-2">{item.nombre}</td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={item.cantidad ?? ""}
                        onChange={(event) => handleCantidadItemChange(item.id_repuesto, event.target.value)}
                        aria-label={`Cantidad de ${item.nombre}`}
                        className="w-20 rounded-md border border-border bg-input-background px-2 py-1"
                        required
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.precio_unitario ?? item.costo_unitario}
                        onChange={(event) => handlePrecioChange(item.id_repuesto, event.target.value)}
                        aria-label={`Costo unitario de ${item.nombre}`}
                        className="w-28 rounded-md border border-border bg-input-background px-2 py-1"
                        required
                      />
                    </td>
                    <td className="px-3 py-2 text-right">
                      ${(Number(item.cantidad) * Number(item.precio_unitario ?? item.costo_unitario)).toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button type="button" onClick={() => handleQuitarItem(item.id_repuesto)} className="p-1 hover:bg-destructive/10 text-destructive rounded-md transition-colors" aria-label={`Quitar ${item.nombre}`}>
                        <X className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
            Selecciona un repuesto arriba para agregarlo a la compra.
          </div>
        )}
        <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
          <span className="font-semibold">Total calculado</span>
          <output className="text-lg font-semibold text-primary" aria-live="polite">${totalCalculado.toFixed(2)}</output>
        </div>
      </div>
    </div>
  );
}
