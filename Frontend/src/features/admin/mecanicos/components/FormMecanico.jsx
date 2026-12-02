import { onlyDigits, onlyLetters } from "../../../../shared/utils/inputValidation";
import {
  CIUDADES_ANTIOQUIA,
  DEPARTAMENTOS_COLOMBIA,
  REGIONES_ANTIOQUIA,
  especialidades,
} from "../services/mecanicosData";
import { SearchableSelect } from "../../../../shared/ui/searchable-select";
import { getEmailValidation } from "../utils/emailValidation";

export function FormMecanico({ formData, setFormData }) {
  const field = (key) => (e) =>
    setFormData((prev) => ({
      ...prev,
      [key]:
        key === "nombre" || key === "apellido"
          ? onlyLetters(e.target.value).slice(0, 30)
          : key === "numeroDocumento"
            ? prev.tipoDocumento === "CC"
              ? onlyDigits(e.target.value).slice(0, 10)
              : prev.tipoDocumento === "CE"
                ? onlyDigits(e.target.value).slice(0, 7)
                : prev.tipoDocumento === "NIT"
                  ? e.target.value.replace(/[^0-9.-]/g, "").slice(0, 14)
                  : e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 9)
            : key === "telefono"
              ? onlyDigits(e.target.value).slice(0, 10)
              : key === "direccion"
                ? e.target.value.slice(0, 255)
                : key === "email"
                ? e.target.value.slice(0, 50)
                  : e.target.value,
    }));

  const inputCls = "w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring";
  const esAntioquia = (formData.departamento ?? "Antioquia") === "Antioquia";
  const tipoDocumento = formData.tipoDocumento || "CC";
  const documentoConfig =
    tipoDocumento === "CC"
      ? { inputMode: "numeric", minLength: 3, maxLength: 10, pattern: "[0-9]{3,10}", placeholder: "Ej: 1234567890" }
      : tipoDocumento === "CE"
        ? { inputMode: "numeric", minLength: 4, maxLength: 7, pattern: "[0-9]{4,7}", placeholder: "Ej: 1234567" }
        : tipoDocumento === "NIT"
          ? { inputMode: "text", minLength: 9, maxLength: 14, pattern: "(?:[0-9]{9}|[0-9]{10}|[0-9]{9}-[0-9]|[0-9]{10}-[0-9]|[0-9]{3}\\.[0-9]{3}\\.[0-9]{3}(?:-[0-9])?)", placeholder: "Ej: 900123456-7" }
          : { inputMode: "text", minLength: 6, maxLength: 9, pattern: "[A-Za-z0-9]{6,9}", placeholder: "Ej: AB123456" };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Tipo de Documento</label>
          <SearchableSelect
            value={tipoDocumento}
            onChange={(event) => setFormData((prev) => ({ ...prev, tipoDocumento: event.target.value, numeroDocumento: "" }))}
            required
            className={inputCls}
          >
            <option value="CC">CC</option>
            <option value="CE">CE</option>
            <option value="NIT">NIT</option>
            <option value="Pasaporte">Pasaporte</option>
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Número de Documento</label>
          <input
            type="text"
            inputMode={documentoConfig.inputMode}
            value={formData.numeroDocumento}
            onChange={field("numeroDocumento")}
            minLength={documentoConfig.minLength}
            maxLength={documentoConfig.maxLength}
            pattern={documentoConfig.pattern}
            placeholder={documentoConfig.placeholder}
            required
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Nombre *</label>
          <input type="text" value={formData.nombre} onChange={field("nombre")} minLength={2} maxLength={30} pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+" required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Apellido *</label>
          <input type="text" value={formData.apellido} onChange={field("apellido")} minLength={2} maxLength={30} pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+" required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Teléfono *</label>
          <input type="tel" inputMode="numeric" value={formData.telefono} onChange={field("telefono")} minLength={7} maxLength={10} pattern="[0-9]{7,10}" required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Dirección *</label>
          <input type="text" value={formData.direccion} onChange={field("direccion")} minLength={5} maxLength={255} required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Email *</label>
          <input
            type="email"
            value={formData.email}
            onChange={(event) => {
              field("email")(event);
              const result = getEmailValidation(event.target.value);
              event.target.setCustomValidity(result.valid ? "" : result.message);
            }}
            maxLength={50}
            required
            className={inputCls}
          />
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
          <SearchableSelect value={formData.departamento ?? "Antioquia"} onChange={field("departamento")} className={inputCls}>
            {DEPARTAMENTOS_COLOMBIA.map((departamento) => (
              <option key={departamento} value={departamento}>{departamento}</option>
            ))}
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Ciudad</label>
          <SearchableSelect value={formData.ciudad ?? "Medellín"} onChange={field("ciudad")} className={inputCls}>
            {CIUDADES_ANTIOQUIA.map((ciudad) => (
              <option key={ciudad} value={ciudad}>{ciudad}</option>
            ))}
          </SearchableSelect>
        </div>
        {esAntioquia && (
          <div>
            <label className="block text-sm font-medium mb-2">Región de Antioquia</label>
            <SearchableSelect value={formData.regionAntioquia ?? "Valle de Aburrá"} onChange={field("regionAntioquia")} className={inputCls}>
              {REGIONES_ANTIOQUIA.map((region) => (
                <option key={region} value={region}>{region}</option>
              ))}
            </SearchableSelect>
          </div>
        )}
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
