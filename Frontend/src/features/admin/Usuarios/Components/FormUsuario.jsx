import { onlyDigits, onlyLetters } from "../../../../shared/utils/inputValidation";
import { initialRoles } from "../../Roles/Services/rolesData";
import { SearchableSelect } from "../../../../shared/ui/searchable-select";
import { useEffect, useState } from "react";
import { getDepartments, getCitiesByDepartment, getPostalCodesByCity } from "../Services/colombiaService";
import { Eye, EyeOff } from "lucide-react";

const inputCls = "w-full px-4 py-2 bg-input-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-ring";

export function FormUsuario({ formData, setFormData, isEditing }) {
  const [departments, setDepartments] = useState([]);
  const [cities, setCities] = useState([]);
  const [postalZones, setPostalZones] = useState([]);
  const [departmentId, setDepartmentId] = useState("");
  const [cityId, setCityId] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [locationError, setLocationError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const password = String(formData.contraseña ?? "");
  const passwordRules = [
    {
      label: "Contiene una mayúscula",
      valid: /[A-ZÁÉÍÓÚÜÑ]/.test(password),
    },
    {
      label: "Contiene un número",
      valid: /[0-9]/.test(password),
    },
    {
      label: "Contiene un carácter especial después del primer carácter",
      valid:
        password.length > 1 &&
        /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\s]/.test(password) &&
        /[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\s]/.test(password.slice(1)),
    },
  ];
  useEffect(() => {
  let active = true;

  getDepartments()
    .then((data) => {
      if (active) setDepartments(data);
    })
    .catch((error) => {
      if (active) setLocationError(error.message);
    });

  return () => {
    active = false;
  };
}, []);


const handleDepartmentChange = async (event) => {
  const id = event.target.value;
  const name = departments.find((item) => String(item.id) === id)?.name || "";

  setDepartmentId(id);
  setCityId("");
  setZoneId("");
  setCities([]);
  setPostalZones([]);
  setLocationError("");
  setFormData((prev) => ({
    ...prev,
    departamento: name,
    municipio: "",
    barrio: "",
  }));

  if (!id) return;

  try {
    setCities(await getCitiesByDepartment(id));
  } catch (error) {
    setLocationError(error.message);
  }
};

const handleCityChange = async (event) => {
  const id = event.target.value;
  const name = cities.find((item) => String(item.id) === id)?.name || "";

  setCityId(id);
  setZoneId("");
  setPostalZones([]);
  setLocationError("");
  setFormData((prev) => ({
    ...prev,
    municipio: name,
    barrio: "",
  }));

  if (!id) return;

  try {
    setPostalZones(await getPostalCodesByCity(id));
  } catch (error) {
    setLocationError(error.message);
  }
};

const handleZoneChange = (event) => {
  const id = event.target.value;
  const selected = postalZones.find((item) => String(item.id) === id);
  const name = selected?.neighborhoodsContainedInPostalCode?.trim() || "";

  setZoneId(id);
  setFormData((prev) => ({ ...prev, barrio: name }));
};

  const handleInvalidField = (event) => {
    const field = event.currentTarget;
    if (field.validity.valueMissing) {
      field.setCustomValidity("Este campo es obligatorio.");
    } else if (field.validity.typeMismatch) {
      field.setCustomValidity("Ingresa un correo electrónico válido.");
    } else if (field.validity.patternMismatch) {
      field.setCustomValidity("El formato ingresado no es válido.");
    }
  };

  const clearInvalidMessage = (event) => event.currentTarget.setCustomValidity("");

  const field = (key) => (e) =>
    setFormData((prev) => ({
      ...prev,
      [key]:
        key === "nombre" || key === "apellido" ? onlyLetters(e.target.value) :
        key === "numero_documento" || key === "telefono" ? onlyDigits(e.target.value).slice(0, 10) :
        key === "id_rol" ? (e.target.value === "" ? "" : Number(e.target.value)) :
        e.target.value,
    }));

  return (
    <div className={`space-y-4${isEditing ? "" : " new-user-form"}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Tipo de Documento</label>
          <SearchableSelect value={formData.tipo_documento} onChange={field("tipo_documento")} className={`${inputCls}${isEditing ? "" : " new-user-select"}`}>
            <option value="">Seleccionar</option>
            <option value="CC">Cédula Ciudadanía</option>
            <option value="PA">Pasaporte</option>
            <option value="PPT">PPT</option>
            <option value="EX">Extranjero</option>
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Número de Documento</label>
          <input type="text" inputMode="numeric" maxLength={10} placeholder="Ej: 1234567890" value={formData.numero_documento} onChange={field("numero_documento")} onInvalid={handleInvalidField} onInput={clearInvalidMessage} pattern="[0-9]{0,10}" className={inputCls}/>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Nombre *</label>
          <input type="text" placeholder="Ej: Juan" value={formData.nombre} onChange={field("nombre")} onInvalid={handleInvalidField} onInput={clearInvalidMessage} pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+" required className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Apellido</label>
          <input type="text" placeholder="Ej: Pérez" value={formData.apellido} onChange={field("apellido")} onInvalid={handleInvalidField} onInput={clearInvalidMessage} pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s'-]+" className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Teléfono</label>
          <input type="tel" inputMode="numeric" maxLength={10} placeholder="Ej: 3001234567" value={formData.telefono} onChange={field("telefono")} onInvalid={handleInvalidField} onInput={clearInvalidMessage} pattern="[0-9]{0,10}" className={inputCls}/>
        </div>
        {!isEditing && (
          <>
            <div>
              <label className="block text-sm font-medium mb-2">Departamento</label>
              <SearchableSelect
                value={departmentId}
                onChange={handleDepartmentChange}
                className={inputCls}
              >
                <option value="">Seleccionar departamento</option>
                {departments.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </SearchableSelect>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Municipio</label>
              <SearchableSelect
                value={cityId}
                onChange={handleCityChange}
                disabled={!departmentId}
                className={inputCls}
              >
                <option value="">Seleccionar municipio</option>
                {cities.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </SearchableSelect>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Barrio</label>
              <SearchableSelect
                value={zoneId}
                onChange={handleZoneChange}
                disabled={!cityId}
                className={inputCls}
              >
                <option value="">Seleccionar barrio o zona</option>
                {postalZones
                  .filter(
                    (item) =>
                      typeof item.neighborhoodsContainedInPostalCode === "string" &&
                      item.neighborhoodsContainedInPostalCode.trim()
                  )
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.neighborhoodsContainedInPostalCode.trim()}
                    </option>
                  ))}
              </SearchableSelect>
            </div>

            {locationError && (
              <p role="alert" className="text-sm text-destructive">
                {locationError}
              </p>
            )}
          </>
        )}
        <div>
          <label className="block text-sm font-medium mb-2">Dirección</label>
          <input type="text" placeholder="Ej: Calle 10 # 20-30" value={formData.direccion} onChange={field("direccion")} className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Correo *</label>
          <input type="email" placeholder="Ej: juan@correo.com" value={formData.email} onChange={field("email")} onInvalid={handleInvalidField} onInput={clearInvalidMessage} required className={inputCls} />
        </div>
        <div>
        <label className="block text-sm font-medium mb-2">Contraseña{isEditing ? "" : " *"}</label>
        <div className="relative">
            <input
              name="contraseña"
              type={showPassword ? "text" : "password"}
              placeholder="Ej: ********"
              value={formData.contraseña}
              onChange={field("contraseña")}
              onInvalid={handleInvalidField}
              onInput={clearInvalidMessage}
              required={!isEditing}
              pattern="(?=.*[A-ZÁÉÍÓÚÜÑ])(?=.*[0-9])(?=.*[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\s])(?![^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9\s])[\s\S]*"
              className={`${inputCls} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={showPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>

        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Rol *</label>
          <SearchableSelect value={formData.id_rol} onChange={field("id_rol")} required className={`${inputCls}${isEditing ? "" : " new-user-select"}`}>
            <option value="">Seleccionar rol</option>
            {initialRoles.map((rol) => (
              <option key={rol.id} value={rol.id}>{rol.nombre}</option>
            ))}
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Estado</label>
          <SearchableSelect value={formData.estado} onChange={field("estado")} searchable={false} className={`${inputCls}${isEditing ? "" : " new-user-select"}`}>
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
          </SearchableSelect>
        </div>
      </div>
    </div>
  );
}
