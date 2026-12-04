import { useEffect, useRef, useState } from "react";
import {
  createMecanico,
  deleteMecanico,
  getMecanicos,
  updateMecanico,
  updateMecanicoEstado,
} from "../services/mecanicosService";
import { emptyForm } from "../services/mecanicosData";
import { getEmailValidation } from "../utils/emailValidation";
import { exportMecanicosToExcel } from "../services/mecanicosExport";

const itemsPerPage = 5;

export function useMecanicos() {
  const [mecanicos, setMecanicos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");
  const [formError, setFormError] = useState("");
  const savingRef = useRef(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterEstado, setFilterEstado] = useState("todos");
  const [filterEspecialidad, setFilterEspecialidad] = useState("todas");
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState("nombre-asc");
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [selectedMecanico, setSelectedMecanico] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [successMessage, setSuccessMessage] = useState("");

  const loadMecanicos = async () => {
    setLoading(true);
    setError("");
    setSuccessMessage("");
    try {
      setMecanicos(await getMecanicos());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMecanicos();
  }, []);

  const runMutation = async (operation, showPageError = false) => {
    if (savingRef.current) return null;
    savingRef.current = true;
    setSaving(true);
    setFormError("");
    setSuccessMessage("");
    if (showPageError) setError("");
    try {
      return await operation();
    } catch (requestError) {
      if (showPageError) setError(requestError.message);
      else setFormError(requestError.message);
      return null;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const filtered = mecanicos.filter((m) => {
    const matchSearch =
      m.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.cedula.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.especialidad.toLowerCase().includes(searchTerm.toLowerCase());
    const matchEstado = filterEstado === "todos"
      ? m.estado !== "anulado"
      : filterEstado === "anulados"
        ? m.estado === "anulado"
        : m.estado === filterEstado;
    const matchEsp = filterEspecialidad === "todas" || m.especialidad === filterEspecialidad;
    return matchSearch && matchEstado && matchEsp;
  });

  const sortedMecanicos = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case "nombre-asc":
        return a.nombre.localeCompare(b.nombre);
      case "nombre-desc":
        return b.nombre.localeCompare(a.nombre);
      default:
        return 0;
    }
  });

  const totalPages = Math.max(Math.ceil(sortedMecanicos.length / itemsPerPage), 1);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedMecanicos = sortedMecanicos.slice(startIndex, endIndex);

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterEstadoChange = (value) => {
    setFilterEstado(value);
    setCurrentPage(1);
  };

  const handleFilterEspecialidadChange = (value) => {
    setFilterEspecialidad(value);
    setCurrentPage(1);
  };

  const handleSortChange = (value) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    handleFilterEstadoChange("todos");
    handleFilterEspecialidadChange("todas");
    handleSearchChange("");
    setSortBy("nombre-asc");
  };

  const handleExportarExcel = async () => {
    setExportError("");
    try {
      await exportMecanicosToExcel(sortedMecanicos);
    } catch (exportFailure) {
      setExportError(exportFailure instanceof Error
        ? `No se pudo exportar el archivo de mecánicos: ${exportFailure.message}`
        : "No se pudo exportar el archivo de mecánicos.");
    }
  };

  const stats = {
    total: mecanicos.length,
    activos: mecanicos.filter((m) => m.estado === "activo").length,
    inactivos: mecanicos.filter((m) => m.estado === "inactivo" || m.estado === "vacaciones").length,
  };

  const handleNuevo = () => { setFormError(""); setFormData(emptyForm); setShowModal(true); };

  const handleGuardarNuevo = async () => {
    if (!formData.nombre.trim()) return;
    const numeroDocumento = String(formData.numeroDocumento || "");
    const documentoValido = formData.tipoDocumento === "CC"
      ? /^[0-9]{3,10}$/.test(numeroDocumento)
      : formData.tipoDocumento === "CE"
        ? /^[0-9]{4,7}$/.test(numeroDocumento)
        : formData.tipoDocumento === "NIT"
          ? /^(?:[0-9]{9}|[0-9]{10}|[0-9]{9}-[0-9]|[0-9]{10}-[0-9]|[0-9]{3}\.[0-9]{3}\.[0-9]{3}(?:-[0-9])?)$/.test(numeroDocumento)
          : /^[A-Za-z0-9]{6,9}$/.test(numeroDocumento);
    if (!documentoValido) {
      setFormError("El número de documento no corresponde al tipo seleccionado.");
      return;
    }
    if (!/^[0-9]{7,10}$/.test(String(formData.telefono || ""))) {
      setFormError("El teléfono debe contener entre 7 y 10 dígitos.");
      return;
    }
    const emailValidation = getEmailValidation(formData.email);
    if (!emailValidation.valid) {
      setFormError(emailValidation.message);
      return;
    }
    const created = await runMutation(() => createMecanico(formData));
    if (!created) return;
    setMecanicos((current) => [...current, created]);
    setShowModal(false);
  };

  const handleVerDetalles = (m) => { setSelectedMecanico(m); setShowDetailModal(true); };

  const handleEditar = (m) => {
    setFormError("");
    setSelectedMecanico(m);
    setFormData({ ...m, apellido: m.apellido ?? "", tipoDocumento: m.tipoDocumento ?? "CC", numeroDocumento: m.numeroDocumento ?? "", notas: m.notas ?? "" });
    setShowDetailModal(false);
    setShowEditModal(true);
  };

  const handleGuardarEdicion = async () => {
    if (!selectedMecanico || !formData.nombre.trim()) return;
    const numeroDocumento = String(formData.numeroDocumento || "");
    const documentoValido = formData.tipoDocumento === "CC"
      ? /^[0-9]{3,10}$/.test(numeroDocumento)
      : formData.tipoDocumento === "CE"
        ? /^[0-9]{4,7}$/.test(numeroDocumento)
        : formData.tipoDocumento === "NIT"
          ? /^(?:[0-9]{9}|[0-9]{10}|[0-9]{9}-[0-9]|[0-9]{10}-[0-9]|[0-9]{3}\.[0-9]{3}\.[0-9]{3}(?:-[0-9])?)$/.test(numeroDocumento)
          : /^[A-Za-z0-9]{6,9}$/.test(numeroDocumento);
    if (!documentoValido) {
      setFormError("El número de documento no corresponde al tipo seleccionado.");
      return;
    }
    if (!/^[0-9]{7,10}$/.test(String(formData.telefono || ""))) {
      setFormError("El teléfono debe contener entre 7 y 10 dígitos.");
      return;
    }
    const emailValidation = getEmailValidation(formData.email);
    if (!emailValidation.valid) {
      setFormError(emailValidation.message);
      return;
    }
    const data = { ...formData, estado: selectedMecanico.estado === "anulado" ? "anulado" : formData.estado };
    const updated = await runMutation(() => updateMecanico(selectedMecanico.id, data));
    if (!updated) return;
    setMecanicos((current) => current.map((m) => m.id === updated.id ? updated : m));
    setSelectedMecanico(updated);
    setShowEditModal(false);
  };

  const handleEliminar = (m) => {
    setFormError("");
    setError("");
    setSuccessMessage("");
    setSelectedMecanico(m);
    setShowDeleteModal(true);
  };

  const handleConfirmarEliminar = async () => {
    if (!selectedMecanico) return;
    const action = await runMutation(() => deleteMecanico(selectedMecanico.id));
    if (!action) return;

    if (action === "annulled") {
      setMecanicos((current) => current.map((mecanico) => (
        mecanico.id === selectedMecanico.id ? { ...mecanico, estado: "anulado" } : mecanico
      )));
      setSuccessMessage("El mecánico tiene registros asociados; se anuló en lugar de eliminarlo.");
    } else {
      setMecanicos((current) => current.filter((mecanico) => mecanico.id !== selectedMecanico.id));
      if (paginatedMecanicos.length === 1 && currentPage > 1) {
        setCurrentPage((page) => page - 1);
      }
      setSuccessMessage("El mecánico se eliminó correctamente.");
    }

    setShowDeleteModal(false);
    setSelectedMecanico(null);
  };

  const handleToggleEstado = async (m, estado) => {
    if (!m) return;
    if (m.estado === "anulado" && estado === "activo") {
      await handleReactivar(m);
      return;
    }
    const updated = await runMutation(
      () => updateMecanicoEstado(m.id, estado || (m.estado === "activo" ? "inactivo" : "activo")),
      true,
    );
    if (updated) setMecanicos((current) => current.map((mec) => mec.id === updated.id ? updated : mec));
  };
  const handleReactivar = async (m) => {
    if (!m) return;
    const updated = await runMutation(() => updateMecanicoEstado(m.id, "activo"), true);
    if (!updated) return;
    setMecanicos((current) => current.map((mecanico) => mecanico.id === updated.id ? updated : mecanico));
    if (filterEstado === "anulados") setFilterEstado("todos");
    setCurrentPage(1);
    setSuccessMessage("El mecánico volvió a estar activo.");
  };
  const closeAll = () => {
    setFormError("");
    setShowModal(false); setShowDetailModal(false);
    setShowEditModal(false); setShowDeleteModal(false);
    setSelectedMecanico(null);
  };

  return {
    searchTerm, filterEstado, filterEspecialidad, showFilters, setShowFilters, sortBy,
    loading, saving, error, exportError, formError, loadMecanicos,
    successMessage,
    currentPage, setCurrentPage, totalPages, startIndex, endIndex,
    mecanicos, sortedMecanicos, paginatedMecanicos, stats,
    showModal, showDetailModal, showEditModal, showDeleteModal,
    selectedMecanico, formData, setFormData,
    handleSearchChange, handleFilterEstadoChange, handleFilterEspecialidadChange, handleSortChange, clearFilters, handleExportarExcel,
    handleNuevo, handleGuardarNuevo, handleVerDetalles, handleEditar,
    handleGuardarEdicion, handleEliminar, handleConfirmarEliminar,
    handleToggleEstado, handleReactivar, closeAll,
  };
}
