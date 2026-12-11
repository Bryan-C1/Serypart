import { Plus, Ban } from "lucide-react";
import { useCompras } from "../hooks/useCompras";
import { StatsRow } from "../components/StatsRow";
import { SearchFilterBar } from "../components/SearchFilterBar";
import { FilterPanel } from "../components/FilterPanel";
import { ComprasTable } from "../components/ComprasTable";
import { ModalWrapper } from "../components/ModalWrapper";
import { ModalFooter } from "../components/ModalFooter";
import { FormCompra } from "../components/FormCompra";
import { DetailField } from "../components/DetailField";
import { PaginationBar } from "../../components/PaginationBar";
import { estadoConfig } from "../services/comprasData";

export default function ComprasPage() {
  const {
    proveedores, repuestos, searchTerm, filterEstado, setFilterEstado,
    showFilters, setShowFilters,
    showModal, showDetailModal, showEditModal, showAnularModal, showRecibirModal, selected, formData, setFormData,
    filtered, stats, currentPage, setCurrentPage, totalPages, startIndex, endIndex, paginatedCompras,
    loading, saving, error, successMessage,
    handleNuevo, handleGuardarNuevo, handleVerDetalles, handleEditar,
    handleGuardarEdicion, handleAnular, handleConfirmarAnular, handleCambiarEstado, handleConfirmarRecibida, closeAll, clearFilters,
    handleSearchChange, handleFilterEstadoChange,
  } = useCompras();

  const proveedoresActivos = proveedores.filter((proveedor) => !["inactivo", "anulado"].includes(String(proveedor.estado || "").toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Gestión de Compras</h1>
          <p className="text-muted-foreground mt-1">Control de pedidos y compras a proveedores</p>
        </div>
        <button onClick={handleNuevo} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-secondary transition-colors">
          <Plus className="w-5 h-5" /> Nueva Compra
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
      {successMessage && <p role="status" className="rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">{successMessage}</p>}
      <StatsRow stats={stats} />

      <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
        <SearchFilterBar
          searchTerm={searchTerm}
          onSearchChange={handleSearchChange}
          showFilters={showFilters}
          onToggleFilters={setShowFilters}
          filterContent={
            <FilterPanel
            filterEstado={filterEstado}
            onFilterEstadoChange={handleFilterEstadoChange}
            onClear={clearFilters}
            />
          }
        />

        {loading
          ? <p className="py-10 text-center text-muted-foreground">Cargando compras...</p>
          : <ComprasTable compras={paginatedCompras} proveedores={proveedores} onVerDetalles={handleVerDetalles} onEditar={handleEditar} onAnular={handleAnular} onCambiarEstado={handleCambiarEstado} />}

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          startIndex={startIndex}
          endIndex={endIndex}
          total={filtered.length}
          onPageChange={setCurrentPage}
          itemName="compras"
        />
      </div>

      {showModal && (
        <ModalWrapper title="Nueva Compra" onClose={closeAll} maxWidth="max-w-6xl" tall>
          <FormCompra formData={formData} setFormData={setFormData} proveedores={proveedoresActivos} repuestos={repuestos} />
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          <ModalFooter onCancel={closeAll} onSave={handleGuardarNuevo} saveLabel={saving ? "Guardando..." : "Guardar Compra"} disabled={saving} />
        </ModalWrapper>
      )}

      {showDetailModal && selected && (
        <ModalWrapper title="Detalles de la Compra" onClose={closeAll}>
          <div className="grid grid-cols-2 gap-4">
            <DetailField label="N° Compra" value={`#${selected.id_compra}`} />
            <DetailField label="Proveedor" value={selected.nombre_proveedor || proveedores.find((proveedor) => proveedor.id_proveedor === selected.id_proveedor)?.nombre_empresa || "—"} />
            <DetailField label="Fecha de compra" value={selected.fecha_compra ? new Date(`${selected.fecha_compra}T00:00:00`).toLocaleDateString() : "—"} />
            <DetailField label="Total" value={`$${Number(selected.total).toFixed(2)}`} />
            <DetailField label="Estado" value={estadoConfig[selected.estado].label} />
          </div>
          <div className="mt-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Repuestos de la Compra</p>
            {selected.items && selected.items.length > 0 ? (
              <div className="border border-border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-accent/50">
                    <tr className="text-left">
                      <th className="px-3 py-2 font-medium">Repuesto</th>
                      <th className="px-3 py-2 font-medium">Cantidad</th>
                      <th className="px-3 py-2 font-medium">Costo Unit.</th>
                      <th className="px-3 py-2 font-medium text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {selected.items.map((it) => (
                      <tr key={it.id_repuesto}>
                        <td className="px-3 py-2">{it.nombre}</td>
                        <td className="px-3 py-2">{it.cantidad}</td>
                        <td className="px-3 py-2">${Number(it.costo_unitario).toFixed(2)}</td>
                        <td className="px-3 py-2 text-right">${(Number(it.costo_unitario) * Number(it.cantidad)).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No se registraron repuestos para esta compra.</p>
            )}
          </div>
          <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-border">
            <button onClick={closeAll} className="px-6 py-2 border border-border rounded-lg hover:bg-accent transition-colors">Cerrar</button>
            {selected.estado !== "recibida" && selected.estado !== "cancelada" && (
              <button onClick={() => handleEditar(selected)} className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-secondary transition-colors">Editar Compra</button>
            )}
          </div>
        </ModalWrapper>
      )}

      {showEditModal && selected && (
        <ModalWrapper title="Editar Compra" onClose={closeAll} maxWidth="max-w-6xl" tall>
          <FormCompra formData={formData} setFormData={setFormData} proveedores={proveedoresActivos} repuestos={repuestos} />
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          <ModalFooter onCancel={closeAll} onSave={handleGuardarEdicion} saveLabel={saving ? "Guardando..." : "Guardar Cambios"} disabled={saving} />
        </ModalWrapper>
      )}

      {showAnularModal && selected && (
        <ModalWrapper title="Anular Compra" onClose={closeAll}>
          <div className="flex items-center gap-4 p-4 bg-destructive/10 border border-destructive/30 rounded-lg">
            <Ban className="w-8 h-8 text-destructive shrink-0" />
            <div>
              <p className="font-medium">¿Estás seguro de anular esta compra?</p>
              <p className="text-sm text-muted-foreground mt-1">La compra <strong>#{selected.id_compra}</strong>{selected.nombre_proveedor ? <> de <strong>{selected.nombre_proveedor}</strong></> : null} se conservará como anulada.</p>
            </div>
          </div>
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-border">
            <button onClick={closeAll} className="px-6 py-2 border border-border rounded-lg hover:bg-accent transition-colors">Cancelar</button>
            <button onClick={handleConfirmarAnular} disabled={saving} className="px-6 py-2 bg-destructive text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50">{saving ? "Anulando..." : "Sí, Anular"}</button>
          </div>
        </ModalWrapper>
      )}

      {showRecibirModal && selected && (
        <ModalWrapper title="Confirmar recepción de compra" onClose={closeAll}>
          <div className="flex items-center gap-4 p-4 bg-warning/5 border border-warning/30 rounded-lg">
            <Ban className="w-8 h-8 text-warning shrink-0" />
            <div>
              <p className="font-medium">¿Está seguro de marcar esta compra como recibida? Una vez confirmada esta acción, no se podrá revertir.</p>
            </div>
          </div>
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-border">
            <button onClick={closeAll} className="px-6 py-2 border border-border rounded-lg hover:bg-accent transition-colors">Cancelar</button>
            <button onClick={handleConfirmarRecibida} disabled={saving} className="px-6 py-2 bg-success text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50">{saving ? "Confirmando..." : "Confirmar"}</button>
          </div>
        </ModalWrapper>
      )}
    </div>
  );
}
