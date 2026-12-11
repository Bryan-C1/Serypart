import { onlyPhone, sanitizeDocumentNumber } from "../../../../shared/utils/inputValidation";
import { SearchableSelect } from "../../../../shared/ui/searchable-select";

const inputCls = "w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring";

const identificationPatterns = {
  CC: "[0-9]{5,12}",
  CE: "[0-9]{5,30}",
  NIT: "[0-9]{5,30}",
  PPT: "[0-9]{5,30}",
  PASAPORTE: "[A-Za-z0-9]{5,20}",
};

export function FormProveedor({ formData, setFormData, requiredFields = false }) {
  const field = (key) => (event) => {
    const rawValue = event.target.value;
    const value = key === "nit"
      ? sanitizeDocumentNumber(formData.tipo_documento, rawValue)
      : key === "telefono"
        ? onlyPhone(rawValue)
        : rawValue;
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const handleDocumentTypeChange = (event) => {
    const tipoDocumento = event.target.value;
    setFormData((current) => ({
      ...current,
      tipo_documento: tipoDocumento,
      nit: sanitizeDocumentNumber(tipoDocumento, current.nit || ""),
    }));
  };

  const handlePersonTypeChange = (event) => {
    const tipoPersona = event.target.value;
    setFormData((current) => {
      const nombreContacto = current.nombre_cliente === current.nombre_empresa ? "" : current.nombre_cliente;
      return {
        ...current,
        tipo_persona: tipoPersona,
        nombre_cliente: nombreContacto,
      };
    });
  };

  const isNatural = formData.tipo_persona === "natural";
  const nameValue = formData.nombre_empresa || "";
  const identificationPattern = identificationPatterns[formData.tipo_documento] || identificationPatterns.NIT;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">{requiredFields ? "Tipo de documento *" : "Tipo de documento"}</label>
          <SearchableSelect required={requiredFields} aria-label="Tipo de documento" value={formData.tipo_documento || "NIT"} onChange={handleDocumentTypeChange} className={inputCls}>
            <option value="NIT">NIT</option>
            <option value="PPT">PPT</option>
            <option value="CC">Cédula de ciudadanía</option>
            <option value="CE">Cédula de extranjería</option>
            <option value="PASAPORTE">Pasaporte</option>
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Número de identificación/NIT{requiredFields ? " *" : ""}</label>
          <input
            type="text"
            inputMode={["CC", "CE", "NIT", "PPT"].includes(formData.tipo_documento) ? "numeric" : "text"}
            value={formData.nit || ""}
            onChange={field("nit")}
            pattern={identificationPattern}
            maxLength={30}
            required={requiredFields}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">{requiredFields ? "Tipo de persona *" : "Tipo de persona"}</label>
          <SearchableSelect required={requiredFields} aria-label="Tipo de persona" value={formData.tipo_persona || "juridica"} onChange={handlePersonTypeChange} searchable={false} className={inputCls}>
            <option value="natural">Natural</option>
            <option value="juridica">Jurídica</option>
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">{isNatural ? "Nombre completo *" : "Razón social *"}</label>
          <input
            type="text"
            value={nameValue}
            onChange={(event) => {
              const value = event.target.value;
              setFormData((current) => {
                const nombreContacto = current.nombre_cliente === current.nombre_empresa ? "" : current.nombre_cliente;
                return {
                  ...current,
                  nombre_empresa: value,
                  nombre_cliente: nombreContacto,
                };
              });
            }}
            maxLength={150}
            required
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Teléfono{requiredFields ? " *" : ""}</label>
          <input type="tel" inputMode="tel" value={formData.telefono || ""} onChange={field("telefono")} pattern="[0-9+() -]{7,30}" maxLength={30} required={requiredFields} className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Correo electrónico</label>
          <input type="email" value={formData.email || ""} onChange={field("email")} maxLength={150} className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Dirección de la empresa</label>
          <input type="text" value={formData.direccion || ""} onChange={field("direccion")} maxLength={255} className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Notas</label>
          <textarea value={formData.notas || ""} onChange={field("notas")} maxLength={2000} rows={2} className={`${inputCls} resize-y`} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Estado</label>
          <SearchableSelect value={formData.estado || "activo"} onChange={field("estado")} searchable={false} disabled={requiredFields} className={inputCls}>
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
          </SearchableSelect>
        </div>
      </div>
    </div>
  );
}
