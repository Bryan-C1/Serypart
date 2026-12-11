import { useCallback, useEffect, useState } from "react";
import { emptyForm } from "../services/proveedoresData";
import { createProveedor, deleteProveedor, getProveedores, updateProveedor } from "../services/proveedoresService";

const itemsPerPage = 8;

function validateForm(data, requireIdentificationAndPhone = false) {
  const nombre = String(data.nombre_empresa || "").trim();
  const nit = String(data.nit || "").trim();
  const phone = String(data.telefono || "").trim();
  const email = String(data.email || "").trim();
  if (!nombre) return "El nombre o razón social es obligatorio.";
  if (nombre.length > 150) return "El nombre o razón social no puede superar 150 caracteres.";
  if (requireIdentificationAndPhone && !nit) return "El número de identificación es obligatorio.";
  if (nit.length > 30) return "El número de identificación no puede superar 30 caracteres.";
  const documentType = String(data.tipo_documento || "NIT").toUpperCase();
  if (["CC", "CE", "NIT", "PPT"].includes(documentType) && nit && !/^\d+$/.test(nit)) {
    return "Este tipo de documento solo admite números.";
  }
  if (documentType === "PASAPORTE" && nit && !/^[A-Za-z0-9]+$/.test(nit)) {
    return "El pasaporte solo admite letras y números.";
  }
  if (phone && (!/^[0-9+()\s-]{7,30}$/.test(phone) || phone.replace(/\D/g, "").length < 7)) {
    return "Ingresa un teléfono válido con al menos 7 dígitos.";
  }
  if (requireIdentificationAndPhone && !phone) return "El teléfono es obligatorio.";
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Ingresa un correo electrónico válido.";
  return "";
}

export function useProveedores() {
  const [proveedores, setProveedores] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterEstado, setFilterEstado] = useState("todos");
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState("nombre-asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formData, setFormData] = useState({ ...emptyForm });

  const loadProveedores = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccessMessage("");
    try {
      setProveedores(await getProveedores());
    } catch (requestError) {
      setError(requestError.message || "No fue posible cargar los proveedores.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProveedores();
  }, [loadProveedores]);

  const filtered = proveedores.filter((proveedor) => {
    const search = searchTerm.toLowerCase();
    const matchSearch =
      String(proveedor.nombre_empresa || "").toLowerCase().includes(search) ||
      String(proveedor.nombre_cliente || "").toLowerCase().includes(search) ||
      String(proveedor.nit || "").toLowerCase().includes(search);
    const matchEstado = filterEstado === "todos"
      ? proveedor.estado !== "anulado"
      : filterEstado === "anulados"
        ? proveedor.estado === "anulado"
        : proveedor.estado === filterEstado;
    return matchSearch && matchEstado;
  });

  const sortedProveedores = [...filtered].sort((a, b) => {
    const nombreA = String(a.nombre_empresa || "").trim();
    const nombreB = String(b.nombre_empresa || "").trim();
    const comparison = nombreA.localeCompare(nombreB, "es", { sensitivity: "base" });
    return sortBy === "nombre-desc" ? -comparison : comparison;
  });

  const totalPages = Math.max(Math.ceil(sortedProveedores.length / itemsPerPage), 1);
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, sortedProveedores.length);
  const paginatedProveedores = sortedProveedores.slice(startIndex, endIndex);

  useEffect(() => {
    if (currentPage !== safeCurrentPage) setCurrentPage(safeCurrentPage);
  }, [currentPage, safeCurrentPage]);

  const stats = {
    total: proveedores.length,
    activos: proveedores.filter((proveedor) => proveedor.estado === "activo").length,
    pendientes: proveedores.filter((proveedor) => proveedor.estado === "pendiente").length,
    inactivos: proveedores.filter((proveedor) => proveedor.estado === "inactivo").length,
  };

  const handleNuevo = () => {
    setError("");
    setFormData({ ...emptyForm, estado: "activo" });
    setShowModal(true);
  };

  const handleGuardarNuevo = async () => {
    const validationError = validateForm(formData, true);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSaving(true);
    setError("");
    setSuccessMessage("");
    try {
      const created = await createProveedor(formData);
      setProveedores((current) => [...current, created]);
      setSuccessMessage("El proveedor se creó correctamente.");
      setShowModal(false);
      setCurrentPage(1);
    } catch (requestError) {
      setError(requestError.message || "No fue posible guardar el proveedor.");
    } finally {
      setSaving(false);
    }
  };

  const handleVerDetalles = (proveedor) => {
    setSelected(proveedor);
    setShowDetailModal(true);
  };

  const handleEditar = (proveedor) => {
    setSelected(proveedor);
    setFormData({ ...emptyForm, ...proveedor });
    setError("");
    setShowDetailModal(false);
    setShowEditModal(true);
  };

  const persistProveedor = async (id, values) => {
    const validationError = validateForm(values);
    if (validationError) {
      setError(validationError);
      return null;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await updateProveedor(id, values);
      setProveedores((current) => current.map((item) => item.id_proveedor === updated.id_proveedor ? updated : item));
      return updated;
    } catch (requestError) {
      setError(requestError.message || "No fue posible actualizar el proveedor.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleGuardarEdicion = async () => {
    if (!selected) return;
    const updated = await persistProveedor(selected.id_proveedor, {
      ...formData,
      estado: selected.estado === "anulado" ? "anulado" : formData.estado,
    });
    if (updated) setShowEditModal(false);
  };

  const handleToggleEstado = async (proveedor, estado) => {
    if (!proveedor || proveedor.estado === estado) return;
    const updated = await persistProveedor(proveedor.id_proveedor, { ...proveedor, estado });
    if (updated && proveedor.estado === "anulado" && filterEstado === "anulados") {
      setFilterEstado("todos");
      setCurrentPage(1);
    }
  };

  const handleReactivar = (proveedor) => handleToggleEstado(proveedor, "activo");

  const handleEliminar = (proveedor) => {
    if (proveedor.asociado) return;
    setSelected(proveedor);
    setError("");
    setShowDeleteModal(true);
  };

  const handleConfirmarEliminar = async () => {
    if (!selected || selected.asociado) return;
    setSaving(true);
    setError("");
    setSuccessMessage("");
    try {
      await deleteProveedor(selected.id_proveedor);
      setProveedores((current) => current.filter((item) => item.id_proveedor !== selected.id_proveedor));
      setShowDeleteModal(false);
      setSelected(null);
      setSuccessMessage("El proveedor se eliminó correctamente.");
    } catch (requestError) {
      setError(requestError.message || "No fue posible eliminar el proveedor.");
    } finally {
      setSaving(false);
    }
  };

  const closeAll = () => {
    setShowModal(false);
    setShowDetailModal(false);
    setShowEditModal(false);
    setShowDeleteModal(false);
    setSelected(null);
    setError("");
    setSuccessMessage("");
  };

  const clearFilters = () => {
    setFilterEstado("todos");
    setSearchTerm("");
    setCurrentPage(1);
  };

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterEstadoChange = (value) => {
    setFilterEstado(value);
    setCurrentPage(1);
  };

  const handleSortChange = (value) => {
    setSortBy(value);
    setCurrentPage(1);
  };

  const handleExportar = () => {
    const escapeCsv = (value) => {
      const text = String(value ?? "");
      const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replaceAll('"', '""')}"`;
    };
    const estadoLabels = {
      activo: "Activo",
      pendiente: "Pendiente",
      inactivo: "Inactivo",
      anulado: "Anulado",
    };
    const headers = [
      "Razón social / Nombre",
      "Persona de contacto",
      "Tipo de persona",
      "Tipo de documento",
      "Número de identificación",
      "Teléfono",
      "Correo electrónico",
      "Dirección",
      "Notas",
      "Estado",
    ];
    const rows = sortedProveedores.map((proveedor) => [
      proveedor.nombre_empresa,
      proveedor.nombre_cliente,
      proveedor.tipo_persona === "natural" ? "Natural" : "Jurídica",
      proveedor.tipo_documento,
      proveedor.nit,
      proveedor.telefono,
      proveedor.email,
      proveedor.direccion,
      proveedor.notas,
      estadoLabels[proveedor.estado] || proveedor.estado,
    ].map(escapeCsv).join(","));
    const csv = [headers.map(escapeCsv).join(","), ...rows].join("\r\n");
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "proveedores.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return {
    proveedores, searchTerm, setSearchTerm, filterEstado, setFilterEstado, sortBy,
    showFilters, setShowFilters, showModal, showDetailModal, showEditModal, showDeleteModal,
    selected, formData, setFormData, filtered: sortedProveedores, stats, currentPage: safeCurrentPage, setCurrentPage,
    totalPages, startIndex, endIndex, paginatedProveedores, loading, saving, error, successMessage, loadProveedores,
    handleNuevo, handleGuardarNuevo, handleVerDetalles, handleEditar, handleGuardarEdicion,
    handleEliminar, handleConfirmarEliminar, handleToggleEstado, handleReactivar,
    closeAll, clearFilters, handleSearchChange, handleFilterEstadoChange, handleSortChange, handleExportar,
  };
}
