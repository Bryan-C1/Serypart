import { Plus } from "lucide-react";
import { useServicios } from "../hooks/useServicios";
import { StatsRow } from "../components/StatsRow";
import { SearchFilterBar } from "../components/SearchFilterBar";
import { ServicioExplorer } from "../components/ServicioExplorer";
import { ServicioFormModal } from "../components/ServicioFormModal";
import { DeleteConfirmModal } from "../components/DeleteConfirmModal";
import { PaginationBar } from "../../components/PaginationBar";

export default function ServiciosPage() {
  const {
    servicios, searchTerm, filterEstado, setFilterEstado, loading, saving, error, loadServicios,
    filterCategoria, filterPrecioMin, filterPrecioMax,
    sortDirection,
    showFilter, setShowFilter, modal, selected, form, setForm, deleteId, setDeleteId,
    filteredServicios, stats, currentPage, setCurrentPage, totalPages, startIndex, endIndex, paginatedServicios,
    openCrear, openCrearSubservicio, openEditar, openVer, backFromForm, closeModal, handleToggleEstado, handleGuardar, handleEliminar, cancelarEliminar, clearFilters, handleExport,
    handleSearchChange, handleFilterEstadoChange, handleFilterCategoriaChange,
    handleFilterPrecioMinChange, handleFilterPrecioMaxChange, handleSortDirectionChange,
  } = useServicios();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Gestión de Servicios</h1>
          <p className="text-muted-foreground mt-1">Administra los servicios del taller</p>
        </div>
        <button
          onClick={openCrear}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-secondary transition-colors"
        >
          <Plus className="w-5 h-5" />
          Nuevo Servicio
        </button>
      </div>

      <StatsRow stats={stats} />

      <div className="bg-card border border-border rounded-lg p-6 shadow-sm">
        <SearchFilterBar
          searchTerm={searchTerm}
          onSearchChange={handleSearchChange}
          filterEstado={filterEstado}
          onFilterEstadoChange={handleFilterEstadoChange}
          filterCategoria={filterCategoria}
          onFilterCategoriaChange={handleFilterCategoriaChange}
          filterPrecioMin={filterPrecioMin}
          onFilterPrecioMinChange={handleFilterPrecioMinChange}
          filterPrecioMax={filterPrecioMax}
          onFilterPrecioMaxChange={handleFilterPrecioMaxChange}
          sortDirection={sortDirection}
          onSortDirectionChange={handleSortDirectionChange}
          onExport={handleExport}
          showFilter={showFilter}
          onToggleFilter={setShowFilter}
          onClearFilters={clearFilters}
        />

        {error && deleteId === null && (
          <div role="alert" className="my-4 flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm">
            <span>{error}</span>
            <button onClick={loadServicios} className="font-medium text-primary hover:underline">Reintentar</button>
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Cargando servicios...</p>
        ) : (
          <ServicioExplorer
            roots={paginatedServicios}
            allServices={servicios}
            selected={selected}
            searchTerm={searchTerm}
            onSelect={openVer}
            onEdit={openEditar}
            onToggleStatus={handleToggleEstado}
            onAddSubservice={openCrearSubservicio}
            onDelete={setDeleteId}
          />
        )}

        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          startIndex={startIndex}
          endIndex={endIndex}
          total={filteredServicios.length}
          onPageChange={setCurrentPage}
          itemName="servicios"
        />
      </div>

      <ServicioFormModal modal={modal} form={form} setForm={setForm} onClose={closeModal} onBack={backFromForm} onGuardar={handleGuardar} saving={saving} error={error} />

      <DeleteConfirmModal deleteId={deleteId} onCancel={cancelarEliminar} onConfirm={handleEliminar} error={error} />
    </div>
  );
}
