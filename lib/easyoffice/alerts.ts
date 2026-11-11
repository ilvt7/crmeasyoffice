import type { AlertItem, Client } from "./types";
import { daysUntil } from "./rules";

const BUCKETS = [60, 30, 15, 7] as const;

export function computeAlerts(clients: Client[], today = new Date()): AlertItem[] {
  const alerts: AlertItem[] = [];
  for (const client of clients) {
    if (!client.active || client.status === "pendiente_pago") continue;
    const days = daysUntil(client.vencimiento || client.endAt, today);
    if (days === null || days < 0 || days > 60) continue;
    const tight = [...BUCKETS].reverse().find((bucket) => days <= bucket) ?? 60;
    alerts.push({
      id: `${client.id}-vence-${tight}`,
      clientId: client.id,
      clientName: client.legalName,
      daysBefore: tight,
      message: `Servicio con vencimiento el ${client.vencimiento || client.endAt}.`,
    });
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
