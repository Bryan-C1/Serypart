import { useCallback, useEffect, useState } from "react";
import { emptyForm } from "../services/repuestosData";
import {
  createMarcaRepuesto,
  createRepuesto,
  getMarcasRepuesto,
  getRepuestos,
  updateRepuesto,
  deleteRepuesto,
} from "../services/repuestosService";

const itemsPerPage = 8;

function getStockStatus(stock, minStock) {
  if (stock === 0) return "agotado";
  if (stock <= minStock) return "bajo_stock";
  return "disponible";
}

function validateForm(formData) {
  const nombre = String(formData.nombre || "").trim();
  const precio = Number(formData.precio_unitario);
  const stock = Number(formData.stock);
  const stockMinimo = Number(formData.stock_minimo);
  if (!nombre) return "El nombre del repuesto es obligatorio.";
  if (nombre.length > 150) return "El nombre no puede superar 150 caracteres.";
  if (!Number.isFinite(precio) || precio < 0) return "Ingresa un precio unitario válido.";
  if (!Number.isInteger(stock) || stock < 0) return "El stock debe ser un entero no negativo.";
  if (!Number.isInteger(stockMinimo) || stockMinimo < 0) return "El stock mínimo debe ser un entero no negativo.";
  if (String(formData.referencia || "").length > 100) return "La referencia no puede superar 100 caracteres.";
  return "";
}

export function useRepuestos() {
  const [repuestos, setRepuestos] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterEstado, setFilterEstado] = useState("todos");
  const [showFilter, setShowFilter] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showMarcaModal, setShowMarcaModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedRepuesto, setSelectedRepuesto] = useState(null);
  const [formData, setFormData] = useState({ ...emptyForm });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccessMessage("");
    try {
      const [repuestoRows, brandRows] = await Promise.all([getRepuestos(), getMarcasRepuesto()]);
      setRepuestos(repuestoRows);
      setMarcas(brandRows);
    } catch (requestError) {
      setError(requestError.message || "No fue posible cargar el inventario.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredRepuestos = repuestos.filter((repuesto) => {
    const search = searchTerm.toLowerCase();
    const matchSearch =
      String(repuesto.nombre || "").toLowerCase().includes(search) ||
      String(repuesto.descripcion || "").toLowerCase().includes(search) ||
      String(repuesto.referencia || "").toLowerCase().includes(search);
    const matchEstado = filterEstado === "todos"
      || repuesto.estado === filterEstado;
    return matchSearch && matchEstado;
  });

  const totalPages = Math.max(Math.ceil(filteredRepuestos.length / itemsPerPage), 1);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, filteredRepuestos.length);
  const paginatedRepuestos = filteredRepuestos.slice(startIndex, endIndex);
  const lowStockCount = repuestos.filter(
    (repuesto) => repuesto.estado === "bajo_stock" || repuesto.estado === "agotado",
  ).length;

  const handleNuevo = () => {
    setError("");
    setFormData({ ...emptyForm });
    setShowModal(true);
  };

  const handleGuardarNuevo = async () => {
    const validationError = validateForm(formData);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSaving(true);
    setError("");
    setSuccessMessage("");
    try {
      const created = await createRepuesto({
        ...formData,
        nombre: formData.nombre.trim(),
        estado: getStockStatus(Number(formData.stock), Number(formData.stock_minimo)),
      });
      setRepuestos((current) => [...current, created]);
      setSuccessMessage("El repuesto se creó correctamente.");
      setShowModal(false);
      setCurrentPage(1);
    } catch (requestError) {
      setError(requestError.message || "No fue posible guardar el repuesto.");
    } finally {
      setSaving(false);
    }
  };

  const handleVerDetalles = (repuesto) => {
    setSelectedRepuesto(repuesto);
    setShowDetailModal(true);
  };

  const handleEditar = (repuesto) => {
    setSelectedRepuesto(repuesto);
    setFormData({
      ...repuesto,
      referencia: repuesto.referencia || "",
    });
    setError("");
    setShowDetailModal(false);
    setShowEditModal(true);
  };

  const saveRepuesto = async (values, successCallback) => {
    const validationError = validateForm(values);
    if (validationError) {
      setError(validationError);
      return null;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await updateRepuesto(values.id_repuesto, {
        ...values,
        estado: values.estado || getStockStatus(Number(values.stock), Number(values.stock_minimo)),
      });
      setRepuestos((current) => current.map((item) => item.id_repuesto === updated.id_repuesto ? updated : item));
      setSuccessMessage("El repuesto se actualizó correctamente.");
      successCallback?.(updated);
      return updated;
    } catch (requestError) {
      setError(requestError.message || "No fue posible actualizar el repuesto.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleCambiarEstado = async (repuesto, estado) => {
    if (!repuesto) return;
    await saveRepuesto({ ...repuesto, estado });
  };

  const handleGuardarEdicion = async () => {
    if (!selectedRepuesto) return;
    const updated = await saveRepuesto({
      ...formData,
      id_repuesto: selectedRepuesto.id_repuesto,
      estado: getStockStatus(Number(formData.stock), Number(formData.stock_minimo)),
    });
    if (updated) setShowEditModal(false);
  };

  const handleEliminar = (repuesto) => {
    setSelectedRepuesto(repuesto);
    setError("");
    setShowDeleteModal(true);
  };

  const handleConfirmarEliminar = async () => {
    if (!selectedRepuesto || selectedRepuesto.asociado) return;
    setSaving(true);
    setError("");
    setSuccessMessage("");
    try {
      await deleteRepuesto(selectedRepuesto.id_repuesto);
      setRepuestos((current) => current.filter((item) => item.id_repuesto !== selectedRepuesto.id_repuesto));
      setShowDeleteModal(false);
      setSelectedRepuesto(null);
      setSuccessMessage("El repuesto se eliminó correctamente.");
    } catch (requestError) {
      setError(requestError.message || "No fue posible eliminar el repuesto.");
    } finally {
      setSaving(false);
    }
  };

  const closeAll = () => {
    setShowModal(false);
    setShowDeleteModal(false);
    setShowEditModal(false);
    setShowDetailModal(false);
    setSelectedRepuesto(null);
    setError("");
    setSuccessMessage("");
  };

  const getMarcaNombre = (id) => marcas.find((marca) => marca.id === Number(id))?.nombre || "—";

  const handleAgregarMarca = async (nombre) => {
    const trimmedName = nombre.trim();
    if (!trimmedName) {
      setError("Escribe el nombre de la marca.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const brand = await createMarcaRepuesto(trimmedName);
      setMarcas((current) => [...current, brand]);
      setShowMarcaModal(false);
    } catch (requestError) {
      setError(requestError.message || "No fue posible guardar la marca.");
    } finally {
      setSaving(false);
    }
  };

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (value) => {
    setFilterEstado(value);
    setCurrentPage(1);
  };

  const handleExportar = () => {
    const escapeCsv = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const estadoLabels = {
      disponible: "Disponible",
      bajo_stock: "Stock Bajo",
      agotado: "Agotado",
    };
    const headers = [
      "Nombre",
      "Referencia",
      "Descripción",
      "Marca",
      "Stock",
      "Stock mínimo",
      "Precio unitario",
      "Estado",
    ];
    const rows = filteredRepuestos.map((repuesto) => [
      repuesto.nombre,
      repuesto.referencia,
      repuesto.descripcion,
      getMarcaNombre(repuesto.id_marca_repuesto),
      repuesto.stock,
      repuesto.stock_minimo,
      repuesto.precio_unitario,
      estadoLabels[repuesto.estado] || repuesto.estado,
    ].map(escapeCsv).join(","));
    const csv = [headers.map(escapeCsv).join(","), ...rows].join("\r\n");
    const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "repuestos.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return {
    repuestos, marcas, getMarcaNombre, searchTerm, filteredRepuestos, lowStockCount,
    filterEstado, showFilter, setShowFilter, showModal, showMarcaModal, setShowMarcaModal,
    showDeleteModal, showEditModal, showDetailModal, selectedRepuesto, formData, setFormData,
    currentPage, setCurrentPage, totalPages, startIndex, endIndex, paginatedRepuestos,
    loading, saving, error, successMessage, setError, loadData,
    handleNuevo, handleGuardarNuevo, handleVerDetalles, handleEditar, handleCambiarEstado,
    handleGuardarEdicion, handleEliminar, handleConfirmarEliminar,
    handleAgregarMarca, closeAll, handleSearchChange, handleFilterChange, handleExportar,
  };
}
