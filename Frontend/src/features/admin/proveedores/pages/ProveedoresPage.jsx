import { AlertCircle, Plus, Trash2 } from "lucide-react";
import { useProveedores } from "../hooks/useProveedores";
import { StatsRow } from "../components/StatsRow";
import { SearchFilterBar } from "../components/SearchFilterBar";
import { FilterPanel } from "../components/FilterPanel";
import { ProveedoresTable } from "../components/ProveedoresTable";
import { ModalWrapper } from "../components/ModalWrapper";
import { ModalFooter } from "../components/ModalFooter";
import { FormProveedor } from "../components/FormProveedor";
import { DetailField } from "../components/DetailField";
import { PaginationBar } from "../../components/PaginationBar";
import { estadoConfig } from "../services/proveedoresData";

export default function ProveedoresPage() {
  const {
    searchTerm, filterEstado, setFilterEstado, sortBy,
    showFilters, setShowFilters,
    showModal, showDetailModal, showEditModal, showDeleteModal, selected, formData, setFormData,
    filtered, stats, currentPage, setCurrentPage, totalPages, startIndex, endIndex, paginatedProveedores,
    loading, saving, error, successMessage,
    handleNuevo, handleGuardarNuevo, handleVerDetalles, handleEditar,
    handleGuardarEdicion, handleEliminar, handleConfirmarEliminar, handleToggleEstado, closeAll, clearFilters,
    handleSearchChange, handleFilterEstadoChange, handleSortChange, handleExportar,
  } = useProveedores();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Gestión de Proveedores</h1>
          <p className="text-muted-foreground mt-1">Administra los proveedores del taller</p>
        </div>
        <button onClick={handleNuevo} className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-secondary transition-colors">
          <Plus className="w-5 h-5" /> Nuevo Proveedor
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
      {successMessage && <p role="status" className="rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">{successMessage}</p>}
      <StatsRow stats={stats} />

      <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
        <SearchFilterBar
          searchTerm={searchTerm}
          onSearchChange={handleSearchChange}
          sortBy={sortBy}
          onSortChange={handleSortChange}
          onExport={handleExportar}
          showFilters={showFilters}
          onToggleFilters={setShowFilters}
          filterContent={
            <FilterPanel
            filterEstado={filterEstado}
            onFilterEstadoChange={handleFilterEstadoChange}
            onSelect={() => setShowFilters(false)}
            onClear={clearFilters}
            />
          }
        />

        {loading
          ? <p className="py-10 text-center text-muted-foreground">Cargando proveedores...</p>
          : <ProveedoresTable proveedores={paginatedProveedores} onToggleEstado={handleToggleEstado} onVerDetalles={handleVerDetalles} onEditar={handleEditar} onEliminar={handleEliminar} />}

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          startIndex={startIndex}
          endIndex={endIndex}
          total={filtered.length}
          onPageChange={setCurrentPage}
          itemName="proveedores"
        />
      </div>

      {showModal && (
        <ModalWrapper title="Nuevo Proveedor" onClose={closeAll}>
          <FormProveedor formData={formData} setFormData={setFormData} requiredFields />
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          <ModalFooter onCancel={closeAll} onSave={handleGuardarNuevo} saveLabel={saving ? "Guardando..." : "Guardar Proveedor"} disabled={saving} />
        </ModalWrapper>
      )}

      {showDetailModal && selected && (
        <ModalWrapper title="Detalles del Proveedor" onClose={closeAll}>
          <div className="grid grid-cols-2 gap-4">
            <DetailField label={selected.tipo_persona === "natural" ? "Nombre" : "Razón social"} value={selected.nombre_empresa} />
            <DetailField label="Persona de contacto" value={selected.nombre_cliente || "—"} />
            <DetailField label="Tipo de persona" value={selected.tipo_persona === "natural" ? "Natural" : "Jurídica"} />
            <DetailField label="Documento" value={[selected.tipo_documento, selected.nit].filter(Boolean).join(": ") || "—"} />
            <DetailField label="Email" value={selected.email} />
            <DetailField label="Teléfono" value={selected.telefono} />
            <DetailField label="Dirección" value={selected.direccion} />
            <DetailField label="Estado" value={estadoConfig[selected.estado]?.label || selected.estado} />
          </div>
          {selected.notas && <div className="mt-4"><DetailField label="Notas" value={selected.notas} /></div>}
          <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-border">
            <button onClick={closeAll} className="px-6 py-2 border border-border rounded-lg hover:bg-accent transition-colors">Cerrar</button>
            <button onClick={() => handleEditar(selected)} className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-secondary transition-colors">Editar Proveedor</button>
          </div>
        </ModalWrapper>
      )}

      {showEditModal && selected && (
        <ModalWrapper title="Editar Proveedor" onClose={closeAll}>
          <FormProveedor formData={formData} setFormData={setFormData} />
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          <ModalFooter onCancel={closeAll} onSave={handleGuardarEdicion} saveLabel={saving ? "Guardando..." : "Guardar Cambios"} disabled={saving} />
        </ModalWrapper>
      )}

      {showDeleteModal && selected && (
        <ModalWrapper title="Eliminar Proveedor" onClose={closeAll}>
          {error && <p role="alert" className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {selected.asociado ? (
            <>
              <div role="alert" className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                <div>
                  <p className="font-medium">No se puede eliminar este proveedor</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Tiene compras u otros registros asociados. Desactiva al proveedor o desvincula esos registros antes de eliminarlo.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <button onClick={closeAll} className="rounded-lg border border-border px-6 py-2 transition-colors hover:bg-accent">
                  Cerrar
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-4 rounded-lg border border-destructive/30 bg-destructive/10 p-4">
                <Trash2 className="h-8 w-8 shrink-0 text-destructive" />
                <div>
                  <p className="font-medium">¿Estás seguro de eliminar este proveedor?</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    El proveedor <strong>{selected.nombre_empresa}</strong> se eliminará permanentemente.
                  </p>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                <button onClick={closeAll} className="rounded-lg border border-border px-6 py-2 transition-colors hover:bg-accent" disabled={saving}>
                  Cancelar
                </button>
                <button onClick={handleConfirmarEliminar} className="rounded-lg bg-destructive px-6 py-2 text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50" disabled={saving}>
                  {saving ? "Eliminando..." : "Sí, eliminar"}
                </button>
              </div>
            </>
          )}
        </ModalWrapper>
      )}
    </div>
  );
}
