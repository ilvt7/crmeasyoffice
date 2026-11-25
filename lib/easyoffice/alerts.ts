import { catalogByName, OFICINA_EMAIL } from "./catalog";
import type { AlertItem, Client } from "./types";
import { addMonths, daysUntil } from "./rules";

const DOMICILIO = "DOMICILIO TRIBUTARIO";
const AVISOS = [30, 15, 5] as const;

export { OFICINA_EMAIL };

export function vencimientoDomicilio(client: Client) {
  if (!client.services.some((line) => line.name === DOMICILIO)) return "";
  const meses = catalogByName(DOMICILIO)?.vigenciaMeses ?? 12;
  return addMonths(client.fechaInicio, meses);
}

export function avisoDomicilio(days: number) {
  if (days < 0 || days > AVISOS[0]) return null;
  return [...AVISOS].reverse().find((bucket) => days <= bucket) ?? null;
}

export function mensajeDomicilio(daysBefore: number, vencimiento: string) {
  const renovacion = "El servicio se renueva por otros 12 meses, salvo aviso escrito.";
  if (daysBefore === 30) {
    return `Aviso de término del domicilio tributario. Vence el ${vencimiento}. ${renovacion}`;
  }
  return `El año del domicilio tributario se acaba el ${vencimiento}. ${renovacion}`;
}

export function computeAlerts(clients: Client[], today = new Date()): AlertItem[] {
  const alerts: AlertItem[] = [];
  for (const client of clients) {
    if (!client.active || client.status === "pendiente_pago") continue;
    const vence = vencimientoDomicilio(client);
    const falta = daysUntil(vence, today);
    const aviso = falta === null ? null : avisoDomicilio(falta);
    if (vence && aviso) {
      alerts.push({
        id: `${client.id}-domicilio-${aviso}`,
        clientId: client.id,
        clientName: client.legalName,
        daysBefore: aviso,
        vencimiento: vence,
        message: mensajeDomicilio(aviso, vence),
      });
    }
    const days = daysUntil(client.vencimiento || client.endAt, today);
    if (days === null || days < 0 || days > 60) continue;
    const avisoEstacionamiento = Boolean(client.arriendo?.estacionamiento) && days <= 45;
    const avisoTreinta = days <= 30 && (client.services.some((line) => line.name) || client.arriendo?.vehiculo);
    if (avisoEstacionamiento) {
      alerts.push({
        id: `${client.id}-termino-estacionamiento`,
        clientId: client.id,
        clientName: client.legalName,
        daysBefore: days <= 30 ? 30 : 60,
        message: "Aviso de término del estacionamiento con 45 días corridos.",
      });
    }
    if (avisoTreinta) {
      alerts.push({
        id: `${client.id}-termino-30`,
        clientId: client.id,
        clientName: client.legalName,
        daysBefore: 30,
        message: client.arriendo?.vehiculo
          ? "Aviso de término con 30 días, según el arriendo de vehículo o el contrato de servicios."
          : "Aviso de término con 30 días, según el contrato de servicios.",
      });
    }
  }
  return alerts;
}
