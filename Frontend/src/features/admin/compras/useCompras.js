import { useCallback, useEffect, useState } from "react";
import { getProveedores } from "../../proveedores/services/proveedoresService";
import { getRepuestos } from "../../repuestos/services/repuestosService";
import { createCompra, getCompras, updateCompra } from "../services/comprasService";
import { emptyForm } from "../services/comprasData";

const itemsPerPage = 8;

function getToday() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function validateForm(data) {
  if (!Number.isInteger(Number(data.id_proveedor)) || Number(data.id_proveedor) < 1) {
    return "Selecciona un proveedor.";
  }
  if (!data.fecha_compra) return "Selecciona la fecha de compra.";
  if (!Array.isArray(data.items) || data.items.length === 0) {
    return "Agrega al menos un repuesto a la compra.";
  }
  if (data.items.some((item) =>
    !Number.isInteger(Number(item.id_repuesto)) || Number(item.id_repuesto) < 1
    || !Number.isInteger(Number(item.cantidad)) || Number(item.cantidad) < 1
    || String(item.precio_unitario ?? item.costo_unitario ?? "").trim() === ""
    || !Number.isFinite(Number(item.precio_unitario ?? item.costo_unitario))
    || Number(item.precio_unitario ?? item.costo_unitario) < 0
  )) {
    return "Verifica los repuestos, las cantidades y los costos unitarios.";
  }
  return "";
}

export function useCompras() {
  const [compras, setCompras] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [repuestos, setRepuestos] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterEstado, setFilterEstado] = useState("todos");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAnularModal, setShowAnularModal] = useState(false);
  const [showRecibirModal, setShowRecibirModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [formData, setFormData] = useState({ ...emptyForm });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    setSuccessMessage("");
    try {
      const [purchaseRows, supplierRows, partRows] = await Promise.all([
        getCompras(),
        getProveedores(),
        getRepuestos(),
      ]);
      setCompras(purchaseRows);
      setProveedores(supplierRows);
      setRepuestos(partRows);
    } catch (requestError) {
      setError(requestError.message || "No fue posible cargar las compras y sus catálogos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filtered = compras.filter((compra) => {
    const search = searchTerm.toLowerCase();
    const matchSearch =
      String(compra.id_compra).includes(search) ||
      String(compra.id_proveedor ?? "").includes(search) ||
      String(compra.nombre_proveedor || "").toLowerCase().includes(search) ||
      String(compra.fecha_compra || "").includes(search);
    const matchEstado = filterEstado === "todos"
      ? compra.estado !== "cancelada"
      : filterEstado === "cancelada"
        ? compra.estado === "cancelada"
        : compra.estado === filterEstado;
    return matchSearch && matchEstado;
  });

  const totalPages = Math.max(Math.ceil(filtered.length / itemsPerPage), 1);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, filtered.length);
  const paginatedCompras = filtered.slice(startIndex, endIndex);

  const totalGastado = compras
    .filter((compra) => compra.estado === "recibida")
    .reduce((sum, compra) => sum + Number(compra.total || 0), 0);
  const stats = {
    total: compras.length,
    recibidas: compras.filter((compra) => compra.estado === "recibida").length,
    pendientes: compras.filter((compra) => compra.estado === "pendiente" || compra.estado === "en_transito").length,
    anuladas: compras.filter((compra) => compra.estado === "cancelada").length,
    gasto: totalGastado,
  };

  const handleNuevo = () => {
    setError("");
    setFormData({ ...emptyForm, fecha_compra: getToday(), items: [] });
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
      const created = await createCompra(formData);
      setCompras((current) => [created, ...current]);
      setSuccessMessage("La compra se creó correctamente.");
      setShowModal(false);
      setCurrentPage(1);
      try {
        const [updatedParts, updatedPurchases] = await Promise.all([getRepuestos(), getCompras()]);
        setRepuestos(updatedParts);
        setCompras(updatedPurchases);
      } catch (refreshError) {
        setError(`La compra fue guardada, pero no se pudo actualizar la vista: ${refreshError.message}`);
      }
    } catch (requestError) {
      setError(requestError.message || "No fue posible guardar la compra.");
    } finally {
      setSaving(false);
    }
  };

  const handleVerDetalles = (compra) => {
    setSelected(compra);
    setShowDetailModal(true);
  };

  const handleEditar = (compra) => {
    if (compra.estado === "recibida" || compra.estado === "cancelada") {
      setError("Una compra recibida o anulada no se puede editar.");
      return;
    }
    setSelected(compra);
    setFormData({
      ...emptyForm,
      id_compra: compra.id_compra,
      id_proveedor: compra.id_proveedor ?? "",
      fecha_compra: compra.fecha_compra ?? "",
      total: Number(compra.total || 0),
      estado: compra.estado,
      items: compra.items ?? [],
    });
    setError("");
    setShowDetailModal(false);
    setShowEditModal(true);
  };

  const persistPurchase = async (compraId, values) => {
    const validationError = validateForm(values);
    if (validationError) {
      setError(validationError);
      return null;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await updateCompra(compraId, values);
      setCompras((current) => current.map((item) => item.id_compra === updated.id_compra ? updated : item));
      try {
        const [updatedParts, updatedPurchases] = await Promise.all([getRepuestos(), getCompras()]);
        setRepuestos(updatedParts);
        setCompras(updatedPurchases);
      } catch (refreshError) {
        setError(`La compra se guardó, pero no se pudo actualizar la vista: ${refreshError.message}`);
      }
      return updated;
    } catch (requestError) {
      setError(requestError.message || "No fue posible actualizar la compra.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleGuardarEdicion = async () => {
    if (!selected) return;
    if (selected.estado === "recibida" || selected.estado === "cancelada") {
      setError("Una compra recibida o anulada no se puede editar.");
      return;
    }
    const updated = await persistPurchase(selected.id_compra, formData);
    if (updated) setShowEditModal(false);
  };

  const handleAnular = (compra) => {
    if (compra.estado === "recibida" || compra.estado === "cancelada") return;
    setSelected(compra);
    setError("");
    setShowAnularModal(true);
  };

  const handleConfirmarAnular = async () => {
    if (!selected || selected.estado === "recibida" || selected.estado === "cancelada") return;
    const updated = await persistPurchase(selected.id_compra, { ...selected, estado: "cancelada" });
    if (updated) setShowAnularModal(false);
  };

  const handleCambiarEstado = async (compra, estado) => {
    if (!compra || compra.estado === estado || compra.estado === "recibida" || compra.estado === "cancelada") return;
    if (estado === "recibida") {
      setSelected(compra);
      setError("");
      setShowRecibirModal(true);
      return;
    }
    if (compra.estado === "cancelada") return;
    await persistPurchase(compra.id_compra, { ...compra, estado });
    setCurrentPage(1);
  };

  const handleConfirmarRecibida = async () => {
    if (!selected) return;
    const updated = await persistPurchase(selected.id_compra, { ...selected, estado: "recibida" });
    if (updated) {
      setShowRecibirModal(false);
      setSuccessMessage("La compra se marcó como recibida correctamente.");
    }
  };

  const closeAll = () => {
    setShowModal(false);
    setShowDetailModal(false);
    setShowEditModal(false);
    setShowAnularModal(false);
    setShowRecibirModal(false);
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

  return {
    compras, proveedores, repuestos, searchTerm, setSearchTerm, filterEstado, setFilterEstado,
    showFilters, setShowFilters,
    showModal, showDetailModal, showEditModal, showAnularModal, showRecibirModal, selected, formData, setFormData,
    filtered, stats, currentPage, setCurrentPage, totalPages, startIndex, endIndex, paginatedCompras,
    loading, saving, error, successMessage, setError, loadData,
    handleNuevo, handleGuardarNuevo, handleVerDetalles, handleEditar, handleGuardarEdicion,
    handleAnular, handleConfirmarAnular, handleCambiarEstado, handleConfirmarRecibida, closeAll, clearFilters,
    handleSearchChange, handleFilterEstadoChange,
  };
}
