export const commonColors = [
  { name: "Blanco", hex: "#FFFFFF" },
  { name: "Negro", hex: "#171717" },
  { name: "Gris", hex: "#737373" },
  { name: "Plata", hex: "#C0C0C0" },
  { name: "Rojo", hex: "#DC2626" },
  { name: "Azul", hex: "#2563EB" },
  { name: "Verde", hex: "#16A34A" },
  { name: "Amarillo", hex: "#EAB308" },
  { name: "Naranja", hex: "#EA580C" },
  { name: "Marrón", hex: "#78350F" },
  { name: "Beige", hex: "#D6C6A5" },
  { name: "Champagne", hex: "#F7E7CE" },
  { name: "Vino tinto", hex: "#722F37" },
  { name: "Azul marino", hex: "#001F3F" },
];

export const legacyColorHex = Object.fromEntries(commonColors.map(({ name, hex }) => [name, hex]));

export function getVehicleColorName(color) {
  if (typeof color !== "string" || !color.trim()) return "—";
  const value = color.trim();
  if (!/^#[\da-f]{6}$/i.test(value)) return value;

  const channels = value.match(/[\da-f]{2}/gi).map((channel) => parseInt(channel, 16));
  return commonColors.reduce((closest, candidate) => {
    const candidateChannels = candidate.hex.match(/[\da-f]{2}/gi).map((channel) => parseInt(channel, 16));
    const distance = channels.reduce((total, channel, index) => total + (channel - candidateChannels[index]) ** 2, 0);
    return distance < closest.distance ? { name: candidate.name, distance } : closest;
  }, { name: value, distance: Infinity }).name;
}
