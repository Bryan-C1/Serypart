function getServiceId(service) {
  return Number(service.id ?? service.id_servicio);
}

function compareCodes(first, second) {
  return String(first || "").localeCompare(String(second || ""), undefined, { numeric: true });
}

export function getServiceOptionName(service) {
  return String(service.nombre || "").trim().replace(/^[\s,.;:·]+/, "");
}

export function getHierarchicalServiceOptions(services) {
  const serviceIds = new Set(services.map(getServiceId));
  const childrenByParent = new Map();
  for (const service of services) {
    if (service.id_servicio_padre == null) continue;
    const parentId = Number(service.id_servicio_padre);
    const children = childrenByParent.get(parentId) || [];
    children.push(service);
    childrenByParent.set(parentId, children);
  }

  const roots = services
    .filter((service) => service.id_servicio_padre == null || !serviceIds.has(Number(service.id_servicio_padre)))
    .sort((first, second) => compareCodes(first.codigo, second.codigo));
  const ordered = [];
  const visited = new Set();

  function visit(service, parentDepth) {
    const id = getServiceId(service);
    if (visited.has(id)) return;
    visited.add(id);
    const codeDepth = service.codigo ? String(service.codigo).split(".").length - 1 : parentDepth;
    ordered.push({ ...service, optionDepth: codeDepth });
    const children = (childrenByParent.get(id) || [])
      .sort((first, second) => compareCodes(first.codigo, second.codigo));
    children.forEach((child) => visit(child, codeDepth + 1));
  }

  roots.forEach((service) => visit(service, 0));
  services
    .filter((service) => !visited.has(getServiceId(service)))
    .sort((first, second) => compareCodes(first.codigo, second.codigo))
    .forEach((service) => visit(service, 0));

  return ordered;
}
