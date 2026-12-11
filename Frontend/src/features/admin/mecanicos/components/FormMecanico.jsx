import { useEffect, useState } from "react";
import { onlyDigits, onlyLetters } from "../../../../shared/utils/inputValidation";
import { especialidades } from "../services/mecanicosData";
import { SearchableSelect } from "../../../../shared/ui/searchable-select";
import { getColombiaMunicipalities } from "../../../../shared/services/colombiaLocations";

export function FormMecanico({ formData, setFormData }) {
  const [municipalities, setMunicipalities] = useState([]);
  const [selectedMunicipalityKey, setSelectedMunicipalityKey] = useState("");
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [locationsError, setLocationsError] = useState("");
  const [reloadLocations, setReloadLocations] = useState(0);

  useEffect(() => {
    let active = true;
    setLocationsLoading(true);
    setLocationsError("");
    getColombiaMunicipalities()
      .then((rows) => {
        if (!active) return;
        setMunicipalities(rows);
        const selected = rows.find((item) =>
          item.name === formData.ciudad && item.department === formData.departamento
        ) || rows.find((item) => item.name === formData.ciudad);
        setSelectedMunicipalityKey(selected ? `${selected.department}|${selected.name}` : "");
      })
      .catch((error) => {
        if (active) setLocationsError(error.message);
      })
      .finally(() => {
        if (active) setLocationsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadLocations]);

  const field = (key) => (e) =>
    setFormData((prev) => ({ ...prev, [key]: key === "nombre" || key === "apellido" ? onlyLetters(e.target.value) : key === "numeroDocumento" || key === "telefono" ? onlyDigits(e.target.value).slice(0, 10) : e.target.value }));
  const handleDepartmentChange = (event) => {
    setSelectedMunicipalityKey("");
    setFormData((previous) => ({
      ...previous,
      departamento: event.target.value,
      ciudad: "",
    }));
  };
  const handleMunicipalityChange = (event) => {
    const selectedMunicipality = municipalities.find((item) => `${item.department}|${item.name}` === event.target.value);
    setSelectedMunicipalityKey(selectedMunicipality ? event.target.value : "");
    setFormData((previous) => ({
      ...previous,
      ciudad: selectedMunicipality?.name || "",
    }));
  };
  const selectedMunicipality = municipalities.find((item) =>
    `${item.department}|${item.name}` === selectedMunicipalityKey
  );
  const departments = [...new Set(municipalities.map((item) => item.department))]
    .sort((first, second) => first.localeCompare(second, "es"));

  const inputCls = "w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring";
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Tipo de Documento</label>
          <SearchableSelect value={formData.tipoDocumento} onChange={field("tipoDocumento")} className={inputCls}>
            <option value="CC">CC</option>
            <option value="CE">CE</option>
            <option value="NIT">NIT</option>
            <option value="Pasaporte">Pasaporte</option>
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Número de Documento *</label>
          <input type="text" inputMode="numeric" maxLength={10} value={formData.numeroDocumento} onChange={field("numeroDocumento")} pattern="[0-9]{1,10}" required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Nombre *</label>
          <input type="text" value={formData.nombre} onChange={field("nombre")} pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+" required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Apellido</label>
          <input type="text" value={formData.apellido} onChange={field("apellido")} pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+" className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Teléfono</label>
          <input type="text" inputMode="numeric" maxLength={10} value={formData.telefono} onChange={field("telefono")} pattern="[0-9]{0,10}" className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Dirección</label>
          <input type="text" value={formData.direccion} onChange={field("direccion")} className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Email</label>
          <input type="email" value={formData.email} onChange={field("email")} className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Turno</label>
          <SearchableSelect value={formData.turno} onChange={field("turno")} className={inputCls}>
            <option value="Mañana">Mañana</option>
            <option value="Tarde">Tarde</option>
            <option value="Completo">Completo</option>
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Departamento</label>
          <SearchableSelect
            value={formData.departamento || ""}
            onChange={handleDepartmentChange}
            disabled={locationsLoading || Boolean(locationsError)}
            className={inputCls}
          >
            <option value="">{locationsLoading ? "Cargando departamentos..." : "Seleccionar..."}</option>
            {departments.map((department) => (
              <option key={department} value={department}>{department}</option>
            ))}
          </SearchableSelect>
          {locationsError && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {locationsError}{" "}
              <button type="button" onClick={() => setReloadLocations((value) => value + 1)} className="font-medium underline">
                Reintentar
              </button>
            </p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Municipio</label>
          <SearchableSelect
            value={selectedMunicipality ? `${selectedMunicipality.department}|${selectedMunicipality.name}` : ""}
            onChange={handleMunicipalityChange}
            disabled={!formData.departamento || locationsLoading || Boolean(locationsError)}
            className={inputCls}
          >
            <option value="">
              {formData.departamento ? "Seleccionar..." : "Primero selecciona un departamento"}
            </option>
            {municipalities
              .filter((municipality) => municipality.department === formData.departamento)
              .map((municipality) => (
                <option key={`${municipality.department}|${municipality.name}`} value={`${municipality.department}|${municipality.name}`}>
                  {municipality.name}
                </option>
              ))}
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Especialidad</label>
          <SearchableSelect value={formData.especialidad} onChange={field("especialidad")} className={inputCls}>
            {especialidades.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Estado</label>
          <SearchableSelect value={formData.estado} onChange={field("estado")} searchable={false} className={inputCls}>
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
            <option value="vacaciones">Vacaciones</option>
            {formData.estado === "anulado" && <option value="anulado" disabled>Anulado</option>}
          </SearchableSelect>
        </div>
      </div>
    </div>
  );
}
