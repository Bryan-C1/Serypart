import { estadoConfig } from "./mecanicosData.js";

export async function exportMecanicosToExcel(mecanicos) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Mecánicos", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  worksheet.columns = [
    { header: "Nombre", key: "nombre", width: 22 },
    { header: "Apellido", key: "apellido", width: 22 },
    { header: "Tipo de documento", key: "tipoDocumento", width: 20 },
    { header: "Número de documento", key: "numeroDocumento", width: 22 },
    { header: "Teléfono", key: "telefono", width: 18 },
    { header: "Dirección", key: "direccion", width: 32 },
    { header: "Municipio", key: "municipio", width: 22 },
    { header: "Departamento", key: "departamento", width: 22 },
    { header: "Correo electrónico", key: "email", width: 30 },
    { header: "Especialidad", key: "especialidad", width: 20 },
    { header: "Estado", key: "estado", width: 16 },
  ];
  worksheet.addRows(mecanicos.map((mecanico) => ({
    nombre: mecanico.nombre,
    apellido: mecanico.apellido,
    tipoDocumento: mecanico.tipoDocumento,
    numeroDocumento: mecanico.numeroDocumento,
    telefono: mecanico.telefono,
    direccion: mecanico.direccion,
    municipio: mecanico.ciudad,
    departamento: mecanico.departamento,
    email: mecanico.email,
    especialidad: mecanico.especialidad,
    estado: estadoConfig[mecanico.estado]?.label || mecanico.estado,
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
  worksheet.autoFilter = { from: "A1", to: `K${worksheet.rowCount}` };

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "mecanicos.xlsx";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
