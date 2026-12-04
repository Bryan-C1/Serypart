const API_BASE_URL = "https://api-colombia.com/api/v1";

async function fetchCollection(resource) {
  const response = await fetch(`${API_BASE_URL}/${resource}`);
  if (!response.ok) {
    throw new Error(`No se pudieron cargar los datos de ${resource === "City" ? "municipios" : "departamentos"}.`);
  }
  const rows = await response.json();
  if (!Array.isArray(rows)) {
    throw new Error(`La API devolvió un formato inválido para ${resource === "City" ? "municipios" : "departamentos"}.`);
  }
  return rows;
}

export async function getColombiaMunicipalities() {
  const [cities, departments] = await Promise.all([
    fetchCollection("City"),
    fetchCollection("Department"),
  ]);
  const departmentNames = new Map(departments.map(({ id, name }) => [id, name]));

  return cities
    .map((city) => ({
      name: city.name,
      department: departmentNames.get(city.departmentId) || "",
    }))
    .filter((city) => city.name && city.department)
    .sort((first, second) => first.name.localeCompare(second.name, "es"));
}
