import { BRANCHES, type PayCycle } from "../../lib/easyoffice/catalog";
import { syncLegacy, threeServices } from "../../lib/easyoffice/rules";
import { nombreDeResponsable, responsableEmail } from "../../lib/easyoffice/staff";
import type {
  ArriendoGuardado,
  Client,
  ClientKind,
  ClientStatus,
  EstacionamientoGuardado,
  ServiceLine,
  VehiculoGuardado,
} from "../../lib/easyoffice/types";
import type { ClientRow } from "./entities";

const CYCLES = new Set<string>(["ANUAL", "UNICO", "MENSUAL", "SEMESTRAL", "TRIMESTRAL"]);

function text(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  return trimmed || null;
}

function readText(value: string | null | undefined) {
  return value?.trim() ?? "";
}

function toDate(iso: string): Date | null {
  if (!iso) return null;
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function fromDate(value: Date | string | null | undefined) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function money(value: number | null | undefined) {
  return value === null || value === undefined || Number.isNaN(value) ? null : value;
}

function readMoney(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = Number(value);
  return Number.isNaN(amount) ? null : amount;
}

function plain(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
}

function cycleOf(value: string | null | undefined): PayCycle | "" {
  const cycle = plain(value || "");
  return CYCLES.has(cycle) ? (cycle as PayCycle) : "";
}

function serviceName(value: string | null | undefined) {
  const name = readText(value);
  return plain(name) === "CREACION DE EMPRESA" ? "CREACION DE EMPRESA" : name;
}

function line(name: string | null, price: number | string | null, cycle: string | null, description: string | null): ServiceLine {
  return {
    name: serviceName(name),
    priceClp: readMoney(price),
    cycle: cycleOf(cycle),
    description: readText(description),
  };
}

export function bankIdFromLink(value: string) {
  const textValue = value.toLowerCase();
  if (textValue.includes("mercado pago") || textValue.includes("1159226880")) return "mercado-pago";
  return "banco-estado";
}

function branchIdFrom(comuna: string, address: string) {
  const comunaKey = comuna.trim().toUpperCase();
  const byComuna = BRANCHES.find((branch) => branch.comuna.toUpperCase() === comunaKey);
  if (byComuna) return byComuna.id;
  const addressKey = address.trim().toUpperCase();
  return BRANCHES.find((branch) => addressKey && branch.address.toUpperCase().includes(addressKey.slice(0, 16)))?.id ?? "";
}

function readContratacion(value: string | null | undefined) {
  const partes = (value ?? "")
    .split("+")
    .filter((parte) => parte === "servicio" || parte === "arriendo_vehiculo" || parte === "arriendo_estacionamiento");
  return partes.length ? partes.join("+") : "servicio";
}

function readArriendo(value: string | null | undefined): ArriendoGuardado | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as ArriendoGuardado & { tipo?: string };
    if (parsed?.tipo === "arriendo_vehiculo") {
      return { vehiculo: parsed as unknown as VehiculoGuardado, estacionamiento: null };
    }
    if (parsed?.tipo === "arriendo_estacionamiento") {
      return { vehiculo: null, estacionamiento: parsed as unknown as EstacionamientoGuardado };
    }
    const vehiculo = parsed?.vehiculo?.tipo === "arriendo_vehiculo" ? parsed.vehiculo : null;
    const estacionamiento = parsed?.estacionamiento?.tipo === "arriendo_estacionamiento" ? parsed.estacionamiento : null;
    if (!vehiculo && !estacionamiento) return null;
    return { vehiculo, estacionamiento };
  } catch {
    return null;
  }
}

function readConflicts(value: string | null) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function clientToRow(client: Client): ClientRow {
  return {
    id: client.id,
    empresa: client.empresa || "EASY OFFICE",
    folio: client.folio,
    fechaDeInicio: toDate(client.fechaInicio),
    sucursal: text(client.sucursalDireccion),
    comunaSucursal: text(client.comunaSucursal),
    regionSucursal: text(client.regionSucursal),
    rolPropiedad: text(client.rolPropiedad),
    duracion: text(client.duracion),
    razonSocial: client.legalName,
    rut: client.rut,
    representanteLegal: text(client.representanteLegal),
    rutRepLegal: text(client.rutRepresentante),
    domicRepLegal: text(client.domicilioRepresentante),
    comunaRepLegal: text(client.comunaRepresentante),
    regionRepLegal: text(client.regionRepresentante),
    giroPrincipal: text(client.giro),
    mail: text(client.email),
    celular: text(client.phone),
    fechaEscritura: toDate(client.fechaEscritura),
    sitioNotaria: text(client.sitioNotaria),
    vencimiento: toDate(client.vencimiento),
    kind: client.kind,
    status: client.status,
    active: client.active ? "Y" : "N",
    owner: text(client.owner),
    notes: text(client.notes),
    conflicts: client.conflicts.length ? JSON.stringify(client.conflicts) : null,
    contratacion: client.contratacion || "servicio",
    arriendo: client.arriendo ? JSON.stringify(client.arriendo) : null,
  };
}

export function rowToClient(row: ClientRow, services: ServiceLine[], bancoId: string): Client {
  const kind: ClientKind = row.kind === "persona_natural" ? "persona_natural" : "empresa";
  const status = (row.status || "pendiente_pago") as ClientStatus;
  return syncLegacy({
    id: row.id,
    empresa: readText(row.empresa) || "EASY OFFICE",
    folio: row.folio,
    kind,
    legalName: readText(row.razonSocial),
    rut: readText(row.rut),
    representanteLegal: readText(row.representanteLegal),
    rutRepresentante: readText(row.rutRepLegal),
    domicilioRepresentante: readText(row.domicRepLegal),
    comunaRepresentante: readText(row.comunaRepLegal),
    regionRepresentante: readText(row.regionRepLegal),
    giro: readText(row.giroPrincipal),
    email: readText(row.mail),
    phone: readText(row.celular),
    fechaEscritura: fromDate(row.fechaEscritura),
    sitioNotaria: readText(row.sitioNotaria),
    sucursalId: branchIdFrom(readText(row.comunaSucursal), readText(row.sucursal)),
    sucursalDireccion: readText(row.sucursal),
    comunaSucursal: readText(row.comunaSucursal),
    regionSucursal: readText(row.regionSucursal),
    rolPropiedad: readText(row.rolPropiedad),
    fechaInicio: fromDate(row.fechaDeInicio),
    duracion: readText(row.duracion),
    vencimiento: fromDate(row.vencimiento),
    bancoId: bancoId || "banco-estado",
    contratacion: readContratacion(row.contratacion),
    arriendo: readArriendo(row.arriendo),
    services: threeServices(services).filter((service) => service.name),
    notes: readText(row.notes),
    owner: responsableEmail(readText(row.owner)),
    ownerName: nombreDeResponsable(responsableEmail(readText(row.owner))),
    status,
    active: row.active !== "N",
    conflicts: readConflicts(row.conflicts),
    address: "",
    comuna: "",
    region: "",
    taxAddress: "",
    startAt: "",
    endAt: "",
  });
}
