import { useCallback, useEffect, useState } from "react";
import { emptyForm } from "../services/serviciosData";
import { exportServiciosToExcel } from "../services/serviciosExport";
import { createServicio, deleteServicio, getServicios, updateServicio } from "../services/serviciosService";

function compareText(first, second) {
  return String(first || "").localeCompare(String(second || ""), "es", {
    numeric: true,
    sensitivity: "base",
  });
}

function matchesServiceTree(service, services, query) {
  const search = query.trim().toLocaleLowerCase();
  if (!search) return true;
  if (`${service.nombre || ""} ${service.codigo || ""}`.toLocaleLowerCase().includes(search)) return true;
  return services
    .filter((child) => Number(child.id_servicio_padre) === Number(service.id))
    .some((child) => matchesServiceTree(child, services, query));
}

export function useServicios() {
  const [servicios, setServicios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterEstado, setFilterEstado] = useState("todos");
  const [filterCategoria, setFilterCategoria] = useState("todos");
  const [filterPrecioMin, setFilterPrecioMin] = useState("");
  const [filterPrecioMax, setFilterPrecioMax] = useState("");
  const [sortDirection, setSortDirection] = useState("asc");
  const [showFilter, setShowFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 5;

  const [modal, setModal] = useState("none");
  const [selected, setSelected] = useState(null);
  const [formReturnService, setFormReturnService] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteId, setDeleteId] = useState(null);

  const loadServicios = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setServicios(await getServicios());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServicios();
  }, [loadServicios]);

  const serviciosPrincipales = servicios.filter((servicio) => servicio.id_servicio_padre == null);
  const filteredServicios = serviciosPrincipales.filter((s) => {
    const matchSearch = matchesServiceTree(s, servicios, searchTerm);
    const matchEstado = filterEstado === "anulados"
      ? s.estado === "anulado"
      : filterEstado === "todos"
        ? s.estado !== "anulado"
        : s.estado === filterEstado;
    const matchCategoria = filterCategoria === "todos"
      || String(s.id_tipo_vehiculo) === filterCategoria;
    const matchPrecioMin = filterPrecioMin === "" || s.precio >= Number(filterPrecioMin);
    const matchPrecioMax = filterPrecioMax === "" || s.precio <= Number(filterPrecioMax);
    return matchSearch && matchEstado && matchCategoria && matchPrecioMin && matchPrecioMax;
  });

  const serviciosOrdenados = [...filteredServicios].sort((a, b) => (
    compareText(a.nombre, b.nombre) * (sortDirection === "asc" ? 1 : -1)
  ));
  const totalPages = Math.max(Math.ceil(serviciosOrdenados.length / itemsPerPage), 1);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedServicios = serviciosOrdenados.slice(startIndex, endIndex);

  useEffect(() => {
    if (servicios.length === 0) {
      setSelected(null);
      return;
    }

    let selectedRoot = selected;
    while (selectedRoot?.id_servicio_padre != null) {
      selectedRoot = servicios.find(
        (servicio) => Number(servicio.id) === Number(selectedRoot.id_servicio_padre),
      );
      if (!selectedRoot) break;
    }
    if (selectedRoot && filteredServicios.some((servicio) => Number(servicio.id) === Number(selectedRoot.id))) return;
    setSelected(filteredServicios[0] || null);
  }, [servicios, filteredServicios, selected]);

  const stats = {
    total: servicios.length,
    precioPromedio: servicios.length ? servicios.reduce((acc, s) => acc + s.precio, 0) / servicios.length : 0,
    activos: servicios.filter((s) => s.estado === "activo").length,
  };

  function openCrear() {
    setForm(emptyForm);
    setFormReturnService(null);
    setModal("crear");
  }

  function openCrearSubservicio(parent) {
    setFormReturnService(parent);
    setSelected(parent);
    setForm({
      ...emptyForm,
      id_tipo_vehiculo: parent.id_tipo_vehiculo,
      id_servicio_padre: parent.id,
      nombre_servicio_padre: parent.nombre,
      codigo_servicio_padre: parent.codigo,
    });
    setModal("crear");
  }

  function openEditar(s) {
    setFormReturnService(null);
    setSelected(s);
    setForm({ nombre: s.nombre, descripcion: s.descripcion, precio: s.precio, duracion_valor: s.duracion_valor, duracion_unidad: s.duracion_unidad, estado: s.estado, id_tipo_vehiculo: s.id_tipo_vehiculo, id_servicio_padre: s.id_servicio_padre, imagen: s.imagen || "", imagenArchivo: null });
    setModal("editar");
  }

  function openVer(s) {
    setSelected(s);
  }

  function closeModal() {
    setModal("none");
    setFormReturnService(null);
  }

  function backFromForm() {
    if (formReturnService) {
      setSelected(formReturnService);
      setModal("none");
      setFormReturnService(null);
      return;
    }
    closeModal();
  }

  async function handleToggleEstado(id, estado) {
    const servicio = servicios.find((item) => item.id === id);
    if (!servicio) return;
    setError("");
    try {
      const actualizado = await updateServicio(id, {
        ...servicio,
        estado: estado || (servicio.estado === "inactivo" ? "activo" : "inactivo"),
      });
      setServicios((prev) => prev.map((item) => item.id === id ? actualizado : item));
      setSelected((current) => current?.id === id ? actualizado : current);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleGuardar() {
    if (!form.nombre || !form.precio || saving) return;
    setSaving(true);
    setError("");
    try {
      if (modal === "crear") {
        const creado = await createServicio(form);
        setServicios((prev) => [creado, ...prev]);
        setSelected(creado);
        setCurrentPage(1);
        setFormReturnService(null);
        setModal("none");
        return;
      } else if (modal === "editar" && selected) {
        const actualizado = await updateServicio(selected.id, form);
        setServicios((prev) => prev.map((item) => item.id === selected.id ? actualizado : item));
        setSelected(actualizado);
      }
      closeModal();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleEliminar(id) {
    setError("");
    try {
      await deleteServicio(id);
      const deletedService = servicios.find((item) => item.id === id);
      const remainingServices = servicios.filter((item) => item.id !== id);
      setServicios(remainingServices);
      setSelected((current) => {
        if (Number(current?.id) !== Number(id)) return current;
        const parent = remainingServices.find(
          (item) => Number(item.id) === Number(deletedService?.id_servicio_padre),
        );
        return parent || remainingServices.find((item) => item.id_servicio_padre == null) || null;
      });
      setCurrentPage((page) => Math.min(
        page,
        Math.max(1, Math.ceil((filteredServicios.length - 1) / itemsPerPage)),
      ));
      setDeleteId(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function cancelarEliminar() {
    setDeleteId(null);
    setError("");
  }

  function handleExport() {
    try {
      exportServiciosToExcel(servicios);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "No se pudo exportar la lista de servicios.");
    }
  }

  function clearFilters() {
    setSearchTerm("");
    setFilterEstado("todos");
    setFilterCategoria("todos");
    setFilterPrecioMin("");
    setFilterPrecioMax("");
    setSortDirection("asc");
    setShowFilter(false);
    setCurrentPage(1);
  }

  function handleSearchChange(value) {
    setSearchTerm(value);
    setCurrentPage(1);
  }

  function handleFilterEstadoChange(value) {
    setFilterEstado(value);
    setCurrentPage(1);
  }

  function handleFilterCategoriaChange(value) {
    setFilterCategoria(value);
    setCurrentPage(1);
  }

  function handleFilterPrecioMinChange(value) {
    setFilterPrecioMin(value);
    setCurrentPage(1);
  }

  function handleFilterPrecioMaxChange(value) {
    setFilterPrecioMax(value);
    setCurrentPage(1);
  }

  function handleSortDirectionChange(direction) {
    setSortDirection(direction);
    setCurrentPage(1);
  }

  return {
    servicios, searchTerm, setSearchTerm, filterEstado, setFilterEstado,
    filterCategoria, filterPrecioMin, filterPrecioMax, loading, saving, error, loadServicios,
    sortDirection,
    showFilter, setShowFilter, modal, selected, form, setForm, deleteId, setDeleteId,
    filteredServicios, stats, currentPage, setCurrentPage, totalPages, startIndex, endIndex, paginatedServicios,
    openCrear, openCrearSubservicio, openEditar, openVer, backFromForm, closeModal, handleToggleEstado, handleGuardar, handleEliminar, cancelarEliminar, clearFilters,
    handleExport,
    handleSearchChange, handleFilterEstadoChange, handleFilterCategoriaChange,
    handleFilterPrecioMinChange, handleFilterPrecioMaxChange,
    handleSortDirectionChange,
  };
}
