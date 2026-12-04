const BASE_URL = "https://api-colombia.com/api/v1";

async function getJson(path) {
  const response = await fetch(`${BASE_URL}${path}`);

  if (!response.ok) {
    throw new Error(`Error consultando API-Colombia: ${response.status}`);
  }

  return response.json();
}

export function getDepartments() {
  return getJson("/Department");
}

export function getCitiesByDepartment(departmentId) {
  return getJson(`/Department/${departmentId}/cities`);
}

export function getPostalCodesByCity(cityId) {
  return getJson(`/PostalCode/city/${cityId}`);
}