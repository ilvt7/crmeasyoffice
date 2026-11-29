import { bankById, branchById, catalogByName, codigoContratacion, contratacionLabel, EMPRESA, type PayCycle } from "./catalog";
import type {
  Client,
  ClientStatus,
  Enrolamiento,
  EstacionamientoArriendo,
  ServiceLine,
  VehiculoArriendo,
} from "./types";
import { formatRut, isValidRut, normalizeRut } from "../validate";

export function localToday(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function emptyVehiculo(): VehiculoArriendo {
  return {
    marca: "",
    modelo: "",
    anio: "",
    patente: "",
    color: "",
    vin: "",
    plazo: "",
    fechaTermino: "",
    diaPago: "",
    renta: "",
  };
}

export function emptyEstacionamiento(): EstacionamientoArriendo {
  return {
    numero: "",
    piso: "",
    departamento: "",
    direccion: "",
    inscripcion: "",
    renta: "",
    mesesVigencia: "",
    mesesProrroga: "",
  };
}

export function parseMonto(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

export function emptyService(): ServiceLine {
  return { name: "", priceClp: null, cycle: "", description: "" };
}

export function threeServices(value?: Partial<ServiceLine>[] | null): ServiceLine[] {
  return (value ?? []).map((s) => ({
    name: s?.name ?? "",
    priceClp:
      s?.priceClp === undefined || s?.priceClp === null || Number.isNaN(Number(s.priceClp))
        ? s?.priceClp === 0
          ? 0
          : (s?.priceClp ?? null)
        : Number(s.priceClp),
    cycle: (s?.cycle ?? "") as PayCycle | "",
    description: s?.description ?? "",
  }));
}

export function serviceTotal(services: ServiceLine[]) {
  return services.reduce((sum, line) => sum + (line.name ? line.priceClp ?? 0 : 0), 0);
}

export function pinEmision(input: Enrolamiento): Enrolamiento {
  const fechaInicio = localToday();
  const vehiculo = input.vehiculo ?? emptyVehiculo();
  const plazo = vehiculo.plazo.trim();
  const conTermino =
    input.incluyeVehiculo && /^[1-9]\d*$/.test(plazo)
      ? { ...vehiculo, fechaTermino: addMonths(fechaInicio, Number(plazo)) }
      : vehiculo;
  const fechaEscritura = input.kind === "persona_natural" ? "" : fechaInicio;
  const next = { ...input, fechaInicio, fechaEscritura, vehiculo: conTermino };
  if (!next.incluyeServicio) return next;
  const meses = (next.services ?? []).reduce(
    (max, line) => Math.max(max, catalogByName(line.name)?.vigenciaMeses ?? 0),
    0,
  );
  return { ...next, duracion: `(${meses} MESES)` };
}

export function normalizeEnrolamiento(input: Enrolamiento): Enrolamiento {
  const persona = input.kind === "persona_natural";
  const incluyeServicio = Boolean(input.incluyeServicio);
  const incluyeVehiculo = Boolean(input.incluyeVehiculo);
  const incluyeEstacionamiento = Boolean(input.incluyeEstacionamiento);
  const services = incluyeServicio
    ? (input.services ?? []).flatMap((line) => {
        const found = catalogByName(line.name);
        if (!found || found.priceClp === null) return [];
        return [{ name: found.name, priceClp: found.priceClp, cycle: found.cycle, description: found.description }];
      })
    : [];
  return {
    ...input,
    rut: isValidRut(input.rut) ? formatRut(input.rut) : input.rut.trim(),
    representanteLegal: persona ? "" : input.representanteLegal.trim(),
    rutRepresentante: persona ? "" : isValidRut(input.rutRepresentante) ? formatRut(input.rutRepresentante) : input.rutRepresentante.trim(),
    fechaEscritura: persona ? "" : input.fechaEscritura,
    sitioNotaria: persona ? "" : input.sitioNotaria.trim(),
    incluyeServicio,
    incluyeVehiculo,
    incluyeEstacionamiento,
    vehiculo: input.vehiculo ?? emptyVehiculo(),
    estacionamiento: input.estacionamiento ?? emptyEstacionamiento(),
    services,
  };
}

export function amountOf(input: Enrolamiento) {
  const normalized = normalizeEnrolamiento(input);
  return (
    serviceTotal(normalized.services) +
    (normalized.incluyeVehiculo ? parseMonto(normalized.vehiculo.renta) : 0) +
    (normalized.incluyeEstacionamiento ? parseMonto(normalized.estacionamiento.renta) : 0)
  );
}

export function amountOfClient(client: Client) {
  return (
    serviceTotal(client.services) +
    parseMonto(client.arriendo?.vehiculo?.renta ?? "") +
    parseMonto(client.arriendo?.estacionamiento?.renta ?? "")
  );
}

export function durationMonths(duracion: string) {
  const match = duracion.match(/(\d+)/);
  return match ? Number(match[1]) : 12;
}

export function vigenciaTexto(name: string) {
  const meses = catalogByName(name)?.vigenciaMeses;
  if (meses === undefined) return "";
  if (meses <= 0) return "Trámite de una sola vez. No abre un período de vigencia.";
  return `Vigencia de ${meses} meses desde el día de emisión.`;
}

export function addMonths(isoDate: string, months: number) {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
}

export function daysUntil(isoDate: string, today = new Date()) {
  if (!isoDate) return null;
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return null;
  const end = Date.UTC(y, m - 1, d);
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((end - start) / 86400000);
}

export function statusFromVencimiento(vencimiento: string, paid: boolean, today = new Date()): ClientStatus {
  if (!paid) return "pendiente_pago";
  const days = daysUntil(vencimiento, today);
  if (days === null) return "activo";
  if (days < 0) return "vencido";
  if (days <= 60) return "por_vencer";
  return "activo";
}

export function nextFolio(existing: string[], sigla: string, year = new Date().getFullYear()) {
  const re = new RegExp(`^${sigla}-(\\d+)-${year}$`, "i");
  let max = 0;
  for (const folio of existing) {
    const match = folio.match(re);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `${sigla}-${String(max + 1).padStart(4, "0")}-${year}`;
}

const MERGE_FIELDS: { key: keyof Client; label: string }[] = [
  { key: "legalName", label: "Razón social" },
  { key: "email", label: "Mail" },
  { key: "phone", label: "Celular" },
  { key: "representanteLegal", label: "Representante legal" },
  { key: "rutRepresentante", label: "RUT representante" },
  { key: "domicilioRepresentante", label: "Domicilio representante" },
  { key: "comunaRepresentante", label: "Comuna representante" },
  { key: "regionRepresentante", label: "Región representante" },
  { key: "giro", label: "Giro" },
  { key: "fechaEscritura", label: "Fecha escritura" },
  { key: "sitioNotaria", label: "Sitio / notaría" },
  { key: "fechaInicio", label: "Fecha de inicio" },
  { key: "duracion", label: "Duración" },
  { key: "vencimiento", label: "Vencimiento" },
  { key: "bancoId", label: "Banco" },
];

function serviceSnapshot(services: ServiceLine[]) {
  return services.map((s) => [s.name, s.priceClp ?? "", s.cycle, s.description].join("|")).join("||");
}

export function mergeClient(current: Client, incoming: Client): { client: Client; conflicts: string[] } {
  const conflicts: string[] = [];
  const next: Client = {
    ...current,
    services: threeServices(current.services).filter((line) => line.name),
    conflicts: [...current.conflicts],
  };

  for (const field of MERGE_FIELDS) {
    const prev = String(current[field.key] ?? "").trim();
    const value = String(incoming[field.key] ?? "").trim();
    if (!value || value === prev) continue;
    if (!prev) {
      (next[field.key] as string) = value;
    } else {
      conflicts.push(`${field.label}: la ficha tiene «${prev}» y el formulario trae «${value}».`);
    }
  }

  const merged = threeServices(current.services).filter((line) => line.name);
  incoming.services.forEach((line, index) => {
    if (!line.name) return;
    const prev = merged[index];
    if (!prev?.name) {
      merged[index] = { ...line };
      return;
    }
    if (serviceSnapshot([prev]) !== serviceSnapshot([line])) {
      conflicts.push(`Servicio ${index + 1}: la ficha conserva «${prev.name}» y no se pisa con «${line.name}».`);
    }
  });
  next.services = merged.filter((line) => line?.name);
  const arriendo = {
    vehiculo: current.arriendo?.vehiculo ?? incoming.arriendo?.vehiculo ?? null,
    estacionamiento: current.arriendo?.estacionamiento ?? incoming.arriendo?.estacionamiento ?? null,
  };
  if (
    current.arriendo?.vehiculo &&
    incoming.arriendo?.vehiculo &&
    JSON.stringify(current.arriendo.vehiculo) !== JSON.stringify(incoming.arriendo.vehiculo)
  ) {
    conflicts.push("Arriendo de vehículo: la ficha conserva los datos ya guardados.");
  }
  if (
    current.arriendo?.estacionamiento &&
    incoming.arriendo?.estacionamiento &&
    JSON.stringify(current.arriendo.estacionamiento) !== JSON.stringify(incoming.arriendo.estacionamiento)
  ) {
    conflicts.push("Arriendo de estacionamiento: la ficha conserva los datos ya guardados.");
  }
  next.arriendo = arriendo.vehiculo || arriendo.estacionamiento ? arriendo : null;
  const partes = new Set(
    `${current.contratacion}+${incoming.contratacion}`.split("+").filter((parte) => parte && parte !== "servicio"),
  );
  if (next.services.length) partes.add("servicio");
  if (next.arriendo?.vehiculo) partes.add("arriendo_vehiculo");
  if (next.arriendo?.estacionamiento) partes.add("arriendo_estacionamiento");
  next.contratacion = ["servicio", "arriendo_vehiculo", "arriendo_estacionamiento"].filter((parte) => partes.has(parte)).join("+");
  if (current.contratacion !== incoming.contratacion) {
    conflicts.push(
      `Contratación: la ficha queda en «${contratacionLabel(next.contratacion)}».`,
    );
  }
  next.conflicts = [...current.conflicts, ...conflicts];
  syncLegacy(next);
  return { client: next, conflicts };
}

export function syncLegacy(client: Client) {
  client.address = client.domicilioRepresentante;
  client.comuna = client.comunaRepresentante;
  client.region = client.regionRepresentante;
  client.taxAddress = client.sucursalDireccion;
  client.startAt = client.fechaInicio;
  client.endAt = client.vencimiento;
  return client;
}

function fechasDe(input: Enrolamiento) {
  const fechas: string[] = [];
  if (input.incluyeServicio) {
    for (const line of input.services) {
      const meses = catalogByName(line.name)?.vigenciaMeses ?? 0;
      if (meses > 0) fechas.push(addMonths(input.fechaInicio, meses));
    }
  }
  if (input.incluyeVehiculo && input.vehiculo.fechaTermino) fechas.push(input.vehiculo.fechaTermino);
  if (input.incluyeEstacionamiento) {
    const meses = Number(input.estacionamiento.mesesVigencia);
    const fin = Number.isFinite(meses) && meses > 0 ? addMonths(input.fechaInicio, meses) : "";
    if (fin) fechas.push(fin);
  }
  const vencimiento = fechas.filter(Boolean).sort()[0] ?? "";
  const duracion = input.incluyeServicio
    ? input.duracion
    : input.incluyeVehiculo
      ? input.vehiculo.plazo.trim().slice(0, 180)
      : input.incluyeEstacionamiento && /^[1-9]\d*$/.test(input.estacionamiento.mesesVigencia.trim())
        ? `(${input.estacionamiento.mesesVigencia.trim()} MESES)`
        : "";
  return { duracion, vencimiento };
}

function arriendoDe(input: Enrolamiento): Client["arriendo"] {
  const vehiculo = input.incluyeVehiculo
    ? {
        tipo: "arriendo_vehiculo" as const,
        marca: input.vehiculo.marca.trim(),
        modelo: input.vehiculo.modelo.trim(),
        anio: input.vehiculo.anio.trim(),
        patente: input.vehiculo.patente.trim(),
        color: input.vehiculo.color.trim(),
        vin: input.vehiculo.vin.trim(),
        plazo: input.vehiculo.plazo.trim(),
        fechaTermino: /^[1-9]\d*$/.test(input.vehiculo.plazo.trim())
          ? addMonths(input.fechaInicio, Number(input.vehiculo.plazo.trim()))
          : input.vehiculo.fechaTermino,
        diaPago: input.vehiculo.diaPago.trim(),
        renta: input.vehiculo.renta.trim(),
      }
    : null;
  const estacionamiento = input.incluyeEstacionamiento
    ? {
        tipo: "arriendo_estacionamiento" as const,
        numero: input.estacionamiento.numero.trim(),
        piso: input.estacionamiento.piso.trim(),
        departamento: input.estacionamiento.departamento.trim(),
        direccion: input.estacionamiento.direccion.trim(),
        inscripcion: input.estacionamiento.inscripcion.trim(),
        renta: input.estacionamiento.renta.trim(),
        mesesVigencia: input.estacionamiento.mesesVigencia.trim(),
        mesesProrroga: input.estacionamiento.mesesProrroga.trim(),
      }
    : null;
  if (!vehiculo && !estacionamiento) return null;
  return { vehiculo, estacionamiento };
}

export function clientFromEnrolamiento(
  input: Enrolamiento,
  extra: { id: string; folio: string; owner: string; paid: boolean },
): Client {
  const normalized = normalizeEnrolamiento(input);
  const branch = branchById(normalized.sucursalId);
  const { duracion, vencimiento } = fechasDe(normalized);
  const client: Client = {
    id: extra.id,
    empresa: EMPRESA,
    folio: extra.folio,
    kind: normalized.kind,
    legalName: normalized.legalName.trim(),
    rut: normalized.rut.trim(),
    representanteLegal: normalized.representanteLegal.trim(),
    rutRepresentante: normalized.rutRepresentante.trim(),
    domicilioRepresentante: normalized.domicilioRepresentante.trim(),
    comunaRepresentante: normalized.comunaRepresentante.trim(),
    regionRepresentante: normalized.regionRepresentante.trim(),
    giro: normalized.giro.trim(),
    email: normalized.email.trim(),
    phone: normalized.phone.trim(),
    fechaEscritura: normalized.fechaEscritura,
    sitioNotaria: normalized.sitioNotaria.trim(),
    sucursalId: normalized.sucursalId,
    sucursalDireccion: branch?.address ?? "",
    comunaSucursal: branch?.comuna ?? "",
    regionSucursal: branch?.region ?? "",
    rolPropiedad: branch?.rol ?? "",
    fechaInicio: normalized.fechaInicio,
    duracion,
    vencimiento,
    bancoId: normalized.bancoId,
    contratacion: codigoContratacion(normalized),
    arriendo: arriendoDe(normalized),
    services: threeServices(normalized.services).filter((line) => line.name),
    notes: normalized.notes.trim(),
    owner: extra.owner,
    status: statusFromVencimiento(vencimiento, extra.paid),
    active: true,
    conflicts: [],
    address: "",
    comuna: "",
    region: "",
    taxAddress: "",
    startAt: "",
    endAt: "",
  };
  return syncLegacy(client);
}

function requiredText(errors: Record<string, string>, key: string, value: string) {
  if (!value.trim()) errors[key] = "Obligatorio.";
}

function requiredMonths(errors: Record<string, string>, key: string, value: string) {
  if (!/^[1-9]\d*$/.test(value.trim())) errors[key] = "Indique los meses.";
}

export function validateEnrolamiento(input: Enrolamiento, _mode: "web" | "crm") {
  const errors: Record<string, string> = {};
  if (!isValidRut(input.rut)) errors.rut = "RUT inválido.";
  if (!input.legalName.trim()) errors.legalName = "Obligatorio.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.email = "Email inválido.";
  if (!/^\d{8,9}$/.test(input.phone.replace(/\s/g, ""))) errors.phone = "Use 8 o 9 dígitos, sin +56.";
  if (!input.sucursalId) errors.sucursalId = "Elija sucursal.";
  const branch = branchById(input.sucursalId);
  if (input.sucursalId && !branch?.sigla) {
    errors.sucursalId = "Esta sucursal no tiene sigla configurada. Elija La Florida o Valparaíso.";
  }
  if (!input.fechaInicio) errors.fechaInicio = "Obligatoria.";
  if (input.kind === "empresa") {
    if (!input.representanteLegal.trim()) errors.representanteLegal = "Obligatorio.";
    if (!isValidRut(input.rutRepresentante)) errors.rutRepresentante = "RUT del representante inválido.";
  } else if (input.rutRepresentante.trim() && !isValidRut(input.rutRepresentante)) {
    errors.rutRepresentante = "RUT del representante inválido.";
  }

  if (!input.incluyeServicio && !input.incluyeVehiculo && !input.incluyeEstacionamiento) {
    errors.seleccion = "Agregue al menos un servicio o un arriendo. Ninguno es obligatorio por sí solo.";
  }

  if (input.incluyeServicio) {
    const chosen = input.services.filter((line) => line.name);
    if (!chosen.length) errors.servicio1 = "Elija al menos un servicio, o desmarque Servicios.";
    input.services.forEach((line, index) => {
      if (!line.name) return;
      if (!catalogByName(line.name) || catalogByName(line.name)?.priceClp === null) {
        errors[`servicio${index}`] = "Elija un servicio del catálogo.";
      }
    });
  }

  if (input.incluyeVehiculo) {
    const vehiculo = input.vehiculo;
    requiredText(errors, "marca", vehiculo.marca);
    requiredText(errors, "modelo", vehiculo.modelo);
    requiredText(errors, "anio", vehiculo.anio);
    requiredText(errors, "patente", vehiculo.patente);
    requiredText(errors, "color", vehiculo.color);
    requiredText(errors, "vin", vehiculo.vin);
    requiredMonths(errors, "plazo", vehiculo.plazo);
    if (!/^[1-9]\d*$/.test(vehiculo.diaPago.trim())) errors.diaPago = "Indique el día de pago.";
    if (parseMonto(vehiculo.renta) <= 0) errors.rentaVehiculo = "Indique la renta.";
  }

  if (input.incluyeEstacionamiento) {
    const estacionamiento = input.estacionamiento;
    requiredText(errors, "numero", estacionamiento.numero);
    requiredText(errors, "piso", estacionamiento.piso);
    requiredText(errors, "departamento", estacionamiento.departamento);
    requiredText(errors, "direccionArriendo", estacionamiento.direccion);
    requiredText(errors, "inscripcion", estacionamiento.inscripcion);
    requiredMonths(errors, "mesesVigencia", estacionamiento.mesesVigencia);
    requiredMonths(errors, "mesesProrroga", estacionamiento.mesesProrroga);
    if (parseMonto(estacionamiento.renta) <= 0) errors.rentaEstacionamiento = "Indique la renta.";
  }
  return errors;
}

export function sameRut(a: string, b: string) {
  return normalizeRut(a) === normalizeRut(b);
}

export function bankLabel(id: string) {
  const bank = bankById(id);
  return bank.detail;
}
