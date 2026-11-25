export const STAFF = [
  { email: "admin@easyoffice.cl", name: "Admin Easy Office", role: "admin" as const },
  { email: "maria.soto@easyoffice.cl", name: "María Soto", role: "ejecutivo" as const },
];

export function responsableEmail(value: string) {
  const raw = value.trim();
  if (!raw) return "";
  if (raw.includes("@")) return raw.toLowerCase();
  const key = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (key === "maria soto") return "maria.soto@easyoffice.cl";
  return "";
}

export function nombreDeResponsable(email: string) {
  return STAFF.find((person) => person.email === email)?.name ?? "";
}

export function etiquetaResponsable(owner: string, ownerName = "") {
  if (ownerName.trim()) return ownerName.trim();
  const email = responsableEmail(owner);
  if (!email) return "Sin asignar";
  return nombreDeResponsable(email) || email;
}
