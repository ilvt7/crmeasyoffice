import {
  SEED_ALERTS,
  SEED_CLIENTS,
  type AlertItem,
  type Client,
  type HireDraft,
} from "./data";

const CLIENTS_KEY = "eo-proto-clients";
const SESSION_KEY = "eo-proto-session";
const DRAFT_KEY = "eo-proto-hire-draft";

function canUseStorage() {
  return typeof window !== "undefined";
}

function readClients(): Client[] {
  if (!canUseStorage()) return SEED_CLIENTS;
  const raw = localStorage.getItem(CLIENTS_KEY);
  if (!raw) {
    localStorage.setItem(CLIENTS_KEY, JSON.stringify(SEED_CLIENTS));
    return SEED_CLIENTS;
  }
  try {
    return JSON.parse(raw) as Client[];
  } catch {
    return SEED_CLIENTS;
  }
}

export function getClients(): Client[] {
  return readClients();
}

export function saveClients(clients: Client[]) {
  if (!canUseStorage()) return;
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
  window.dispatchEvent(new Event("eo-store"));
}

export function getClient(id: string) {
  return getClients().find((c) => c.id === id);
}

export function addClient(partial: Omit<Client, "id" | "folio">) {
  const clients = getClients();
  const n = clients.length + 1001;
  const next: Client = {
    ...partial,
    id: `c${Date.now()}`,
    folio: `EO-${n}`,
  };
  saveClients([next, ...clients]);
  return next;
}

export function getAlerts(): AlertItem[] {
  return SEED_ALERTS.filter((a) => getClients().some((c) => c.id === a.clientId));
}

export type Session = { email: string; name: string; role: "admin" | "ejecutivo" };

export function getSession(): Session | null {
  if (!canUseStorage()) return null;
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export function setSession(session: Session) {
  if (!canUseStorage()) return;
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  if (!canUseStorage()) return;
  localStorage.removeItem(SESSION_KEY);
}

export function saveDraft(draft: HireDraft) {
  if (!canUseStorage()) return;
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function getDraft(): HireDraft | null {
  if (!canUseStorage()) return null;
  const raw = sessionStorage.getItem(DRAFT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as HireDraft;
  } catch {
    return null;
  }
}

export function clearDraft() {
  if (!canUseStorage()) return;
  sessionStorage.removeItem(DRAFT_KEY);
}

export function formatClp(n: number) {
  return n.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
}
