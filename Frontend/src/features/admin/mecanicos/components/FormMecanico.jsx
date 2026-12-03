import { useEffect, useRef, useState } from "react";
import { onlyDigits, onlyLetters } from "../../../../shared/utils/inputValidation";
import {
  CIUDADES_ANTIOQUIA,
  DEPARTAMENTOS_COLOMBIA,
  REGIONES_ANTIOQUIA,
  especialidades,
} from "../services/mecanicosData";
import { SearchableSelect } from "../../../../shared/ui/searchable-select";
import { getEmailValidation } from "../utils/emailValidation";

const sortByName = (items) => [...items].sort((a, b) => (
  a.name.localeCompare(b.name, "es", { sensitivity: "base" })
));

export function FormMecanico({ formData, setFormData }) {
  const [departamentos, setDepartamentos] = useState([]);
  const [ciudades, setCiudades] = useState([]);
  const [cargandoDepartamentos, setCargandoDepartamentos] = useState(true);
  const [cargandoCiudades, setCargandoCiudades] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState("");
  const cambioDepartamento = useRef(false);

  useEffect(() => {
    let vigente = true;

    const cargarDepartamentos = async () => {
      try {
        const response = await fetch("https://api-colombia.com/api/v1/Department");
        if (!response.ok) throw new Error("No se pudieron cargar los departamentos.");
        const data = await response.json();
        if (!Array.isArray(data) || data.some((item) => !item.name || item.id == null)) {
          throw new Error("La API devolvió departamentos inválidos.");
        }
        if (vigente) setDepartamentos(sortByName(data));
      } catch {
        if (vigente) {
          setErrorUbicacion("No se pudieron cargar los datos");
          setDepartamentos(sortByName(DEPARTAMENTOS_COLOMBIA.map((name) => ({ id: null, name }))));
          setCiudades(formData.departamento === "Antioquia"
            ? sortByName(CIUDADES_ANTIOQUIA.map((name) => ({ name })))
            : []);
        }
      } finally {
        if (vigente) setCargandoDepartamentos(false);
      }
    };

    cargarDepartamentos();
    return () => {
      vigente = false;
    };
  }, []);

  const departamentoSeleccionado = departamentos.find(
    (departamento) => departamento.name === (formData.departamento ?? "Antioquia"),
  );

  useEffect(() => {
    if (!departamentoSeleccionado?.id) return undefined;

    let vigente = true;
    setCiudades([]);
    setCargandoCiudades(true);

    const cargarCiudades = async () => {
      try {
        const response = await fetch(
          `https://api-colombia.com/api/v1/Department/${departamentoSeleccionado.id}/cities`,
        );
        if (!response.ok) throw new Error("No se pudieron cargar las ciudades.");
        const data = await response.json();
        if (!Array.isArray(data) || data.some((item) => !item.name)) {
          throw new Error("La API devolvió ciudades inválidas.");
        }
        const ciudadesOrdenadas = sortByName(data);
        if (vigente) {
          setCiudades(ciudadesOrdenadas);
          setErrorUbicacion("");
          if (cambioDepartamento.current) {
            if (
              departamentoSeleccionado.name === "Antioquia"
              && ciudadesOrdenadas.some((ciudad) => ciudad.name === "Medellín")
            ) {
              setFormData((prev) => (
                prev.departamento === "Antioquia" && !prev.ciudad
                  ? { ...prev, ciudad: "Medellín" }
                  : prev
              ));
            }
            cambioDepartamento.current = false;
          }
        }
      } catch {
        if (vigente) {
          setErrorUbicacion("No se pudieron cargar los datos");
          const ciudadesFallback = departamentoSeleccionado.name === "Antioquia"
            ? sortByName(CIUDADES_ANTIOQUIA.map((name) => ({ name })))
            : [];
          setCiudades(ciudadesFallback);
          if (cambioDepartamento.current) {
            if (departamentoSeleccionado.name === "Antioquia") {
              setFormData((prev) => (
                prev.departamento === "Antioquia" && !prev.ciudad
                  ? { ...prev, ciudad: "Medellín" }
                  : prev
              ));
            }
            cambioDepartamento.current = false;
          }
        }
      } finally {
        if (vigente) setCargandoCiudades(false);
      }
    };

    cargarCiudades();
    return () => {
      vigente = false;
    };
  }, [departamentoSeleccionado?.id, departamentoSeleccionado?.name, setFormData]);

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
  const ciudadActual = formData.ciudad ?? "";
  const ciudadesDisponibles = ciudades.some((ciudad) => ciudad.name === ciudadActual) || !ciudadActual
    ? ciudades
    : [{ name: ciudadActual }, ...ciudades];
  const departamentoActual = formData.departamento ?? "Antioquia";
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
      {errorUbicacion && <p role="alert" className="text-sm text-destructive">{errorUbicacion}</p>}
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
          <SearchableSelect
            value={departamentoActual}
            onChange={(event) => {
              const departamento = event.target.value;
              cambioDepartamento.current = Boolean(departamentos.find((item) => item.name === departamento)?.id);
              setFormData((prev) => ({
                ...prev,
                departamento,
                ciudad: cambioDepartamento.current
                  ? ""
                  : departamento === "Antioquia" ? "Medellín" : "",
                regionAntioquia: departamento === "Antioquia"
                  ? prev.regionAntioquia || "Valle de Aburrá"
                  : "",
              }));
            }}
            disabled={cargandoDepartamentos}
            placeholder={cargandoDepartamentos ? "Cargando..." : "Seleccionar..."}
            className={inputCls}
          >
            {!departamentos.some((item) => item.name === departamentoActual)
              && <option value={departamentoActual}>{departamentoActual}</option>}
            {departamentos.map((departamento) => (
              <option key={departamento.name} value={departamento.name}>{departamento.name}</option>
            ))}
          </SearchableSelect>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Ciudad</label>
          <SearchableSelect
            value={cargandoCiudades ? "" : ciudadActual}
            onChange={field("ciudad")}
            disabled={cargandoCiudades || ciudadesDisponibles.length === 0}
            placeholder={cargandoCiudades ? "Cargando..." : "Seleccionar..."}
            className={inputCls}
          >
            {ciudadesDisponibles.map((ciudad) => (
              <option key={ciudad.name} value={ciudad.name}>{ciudad.name}</option>
            ))}
          </SearchableSelect>
        </div>
        {esAntioquia && (
          <div>
            <label className="block text-sm font-medium mb-2">Región de Antioquia</label>
            <SearchableSelect value={formData.regionAntioquia || "Valle de Aburrá"} onChange={field("regionAntioquia")} className={inputCls}>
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
