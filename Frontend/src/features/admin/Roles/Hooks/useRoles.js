import { useCallback, useEffect, useState } from "react";
import { ACCIONES, emptyForm, MODULOS, permisosVacios } from "../Services/rolesData";
import { createRole, getRoles, updateRole } from "../Services/rolesService";

const itemsPerPage = 5;

export function useRoles() {
  const [roles, setRoles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterEstado, setFilterEstado] = useState("todos");
  const [showFilters, setShowFilters] = useState(false);
  const [sortDirection, setSortDirection] = useState("asc");
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [selectedRole, setSelectedRole] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [error, setError] = useState("");

  const loadRoles = useCallback(async () => {
    setError("");
    try {
      setRoles(await getRoles());
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    loadRoles();
  }, [loadRoles]);
  

  const filteredRoles = roles.filter((r) => {
    const matchSearch =
      r.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.descripcion.toLowerCase().includes(searchTerm.toLowerCase());
    const matchEstado = filterEstado === "anulados"
      ? r.estado === "anulado"
      : filterEstado === "todos"
        ? r.estado !== "anulado"
        : r.estado === filterEstado;
    return matchSearch && matchEstado;
  });

  const sortedRoles = [...filteredRoles].sort((a, b) =>
    sortDirection === "asc"
      ? a.nombre.localeCompare(b.nombre)
      : b.nombre.localeCompare(a.nombre)
  );

  const totalPages = Math.ceil(sortedRoles.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedRoles = sortedRoles.slice(startIndex, endIndex);

  const handleSearchChange = (value) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (value) => {
    setFilterEstado(value);
    setCurrentPage(1);
  };

  const handleSortToggle = () => {
    setSortDirection((current) => current === "asc" ? "desc" : "asc");
    setCurrentPage(1);
  };

  const clearFilters = () => {
    handleFilterChange("todos");
    handleSearchChange("");
    setSortDirection("asc");
  };

  const stats = {
    total: roles.length,
    activos: roles.filter((r) => r.estado === "activo").length,
    inactivos: roles.filter((r) => r.estado === "inactivo").length,
    usuarios: roles.reduce((acc, r) => acc + r.usuariosAsignados, 0),
  };

  const handleNuevo = () => {
    setFormData(emptyForm);
    setShowModal(true);
  };

  const handleGuardarNuevo = async () => {
    if (!formData.nombre.trim()) return;

    setError("");
    try {
      const createdRole = await createRole(formData);
      const updatedRoles = await getRoles();
      setRoles(updatedRoles);

      setSearchTerm("");
      setFilterEstado("todos");
      setSortDirection("asc");

      const visibleRoles = updatedRoles
        .filter((role) => role.estado !== "anulado")
        .sort((a, b) => a.nombre.localeCompare(b.nombre));
      const roleIndex = visibleRoles.findIndex(
        (role) => role.id === createdRole.id
      );

      setCurrentPage(Math.floor(Math.max(roleIndex, 0) / itemsPerPage) + 1);
      setShowModal(false);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleVerDetalles = (role) => {
    setSelectedRole(role);
    setShowDetailModal(true);
  };

  const handleEditar = (role) => {
    setSelectedRole(role);
    setFormData({
      nombre: role.nombre,
      descripcion: role.descripcion,
      estado: role.estado,
      usuariosAsignados: role.usuariosAsignados,
      permisos: role.permisos || permisosVacios(),
    });
    setShowDetailModal(false);
    setShowEditModal(true);
  };

  const handleGuardarEdicion = async () => {
    if (!selectedRole || !formData.nombre.trim()) return;

    setError("");
    try {
      const updatedRole = await updateRole(selectedRole.id, formData);
      setRoles((currentRoles) => currentRoles.map((role) =>
        role.id === updatedRole.id ? updatedRole : role
      ));
      setShowEditModal(false);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleEliminar = (role) => {
    setSelectedRole(role);
    setShowDeleteModal(true);
  };

  const handleConfirmarEliminar = () => {
    if (!selectedRole) return;
    setRoles(roles.map((r) => r.id === selectedRole.id ? { ...r, estado: "anulado" } : r));
    setShowDeleteModal(false);
  };

  const handleToggleEstado = (role, estado) => {
    if (!role) return;
    setRoles(roles.map((r) =>
      r.id === role.id ? { ...r, estado: estado || (r.estado === "inactivo" ? "activo" : "inactivo") } : r
    ));
  };

  const handleExportar = async () => {
    setError("");
    try {
      const { default: ExcelJS } = await import("exceljs");
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Roles", {
        views: [{ state: "frozen", ySplit: 1 }],
      });
      worksheet.columns = [
        { header: "Nombre", key: "nombre", width: 24 },
        { header: "Descripción", key: "descripcion", width: 40 },
        { header: "Usuarios asignados", key: "usuariosAsignados", width: 20 },
        { header: "Estado", key: "estado", width: 16 },
        { header: "Permisos activos", key: "permisos", width: 60 },
      ];
      worksheet.addRows(sortedRoles.map((role) => ({
        nombre: role.nombre,
        descripcion: role.descripcion,
        usuariosAsignados: role.usuariosAsignados,
        estado: role.estado === "anulado" ? "Anulado" : role.estado === "activo" ? "Activo" : "Inactivo",
        permisos: MODULOS.flatMap((modulo) =>
          ACCIONES
            .filter((accion) => role.permisos?.[modulo.key]?.[accion.key])
            .map((accion) => `${modulo.label}: ${accion.label}`)
        ).join("; "),
      })));

      worksheet.eachRow({ includeEmpty: true }, (row) => {
        row.eachCell({ includeEmpty: true }, (cell) => {
          cell.alignment = { horizontal: "left", vertical: "middle" };
        });
      });
      const header = worksheet.getRow(1);
      header.height = 24;
      header.font = { bold: true, color: { argb: "FFFFFFFF" } };
      header.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF334155" },
      };
      worksheet.autoFilter = { from: "A1", to: `E${worksheet.rowCount}` };

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "roles.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (exportError) {
      setError(`No se pudo exportar el archivo de roles: ${exportError.message}`);
    }
  };

  const closeAll = () => {
    setShowModal(false);
    setShowDetailModal(false);
    setShowEditModal(false);
    setShowDeleteModal(false);
    setSelectedRole(null);
  };

  return {
    error, searchTerm, filterEstado, showFilters, setShowFilters, sortDirection,
    currentPage, setCurrentPage, totalPages, startIndex, endIndex,
    sortedRoles, paginatedRoles, stats,
    showModal, showDetailModal, showEditModal, showDeleteModal,
    selectedRole, formData, setFormData,
    handleSearchChange, handleFilterChange, handleSortToggle, clearFilters,
    handleNuevo, handleGuardarNuevo, handleVerDetalles, handleEditar,
    handleGuardarEdicion, handleEliminar, handleConfirmarEliminar,
    handleToggleEstado, handleExportar, closeAll,
  };
}
