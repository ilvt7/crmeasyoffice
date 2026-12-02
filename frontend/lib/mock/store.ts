import {
  amountOf,
  amountOfClient,
  bankById,
  branchById,
  catalogByName,
  clientFromEnrolamiento,
  computeAlerts,
  emptyEstacionamiento,
  emptyVehiculo,
  mergeClient,
  nextFolio,
  nombreDeResponsable,
  normalizeRut,
  pinEmision,
  responsableEmail,
  sameRut,
  SEED_ALERTS,
  SEED_CLIENTS,
  SEED_OPERATIONS,
  STAFF,
  statusFromVencimiento,
  syncLegacy,
  threeServices,
  type ArriendoGuardado,
  type AuditEvent,
  type Client,
  type Enrolamiento,
  type EstacionamientoGuardado,
  type HireResult,
  type Operation,
  type SessionUser,
  type StoredDocument,
  type VehiculoGuardado,
} from "@easyoffice/domain";

const CLIENTS_KEY = "eo-proto-clients-v2";
const LEGACY_CLIENTS_KEY = "eo-proto-clients";
const OPS_KEY = "eo-proto-operations";
const AUDIT_KEY = "eo-proto-audit";
const DOCS_KEY = "eo-proto-docs";
const SESSION_KEY = "eo-proto-session";
const STAFF_KEY = "eo-proto-staff";
const DRAFT_KEY = "eo-proto-hire-draft";
const RESULT_KEY = "eo-proto-hire-result";
const CLIENT_USERS_KEY = "eo-proto-client-users";

export type Session = SessionUser;

function canUseStorage() {
  return typeof window !== "undefined";
}

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseStorage()) return fallback;
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  if (!canUseStorage()) return;
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event("eo-store"));
}

function arriendoDesde(value: ArriendoGuardado | { tipo?: string } | null | undefined): ArriendoGuardado | null {
  if (!value) return null;
  if ("tipo" in value && value.tipo === "arriendo_vehiculo") {
    return { vehiculo: value as VehiculoGuardado, estacionamiento: null };
  }
  if ("tipo" in value && value.tipo === "arriendo_estacionamiento") {
    return { vehiculo: null, estacionamiento: value as EstacionamientoGuardado };
  }
  const guardado = value as ArriendoGuardado;
  if (!guardado.vehiculo && !guardado.estacionamiento) return null;
  return { vehiculo: guardado.vehiculo ?? null, estacionamiento: guardado.estacionamiento ?? null };
}

export function hydrateClient(raw: Partial<Client> & { address?: string; taxAddress?: string }): Client {
  const services = threeServices(raw.services);
  const client: Client = {
    id: raw.id ?? uid("c"),
    empresa: raw.empresa || "EASY OFFICE",
    folio: raw.folio || "",
    kind: raw.kind === "empresa" ? "empresa" : "persona_natural",
    legalName: raw.legalName || "",
    rut: raw.rut || "",
    representanteLegal: raw.representanteLegal || "",
    rutRepresentante: raw.rutRepresentante || "",
    domicilioRepresentante: raw.domicilioRepresentante || raw.address || "",
    comunaRepresentante: raw.comunaRepresentante || raw.comuna || "",
    regionRepresentante: raw.regionRepresentante || raw.region || "METROPOLITANA",
    giro: raw.giro || "",
    email: raw.email || "",
    phone: raw.phone || "",
    fechaEscritura: raw.fechaEscritura || "",
    sitioNotaria: raw.sitioNotaria || "",
    sucursalId: raw.sucursalId || "la-florida",
    sucursalDireccion: raw.sucursalDireccion || raw.taxAddress || "",
    comunaSucursal: raw.comunaSucursal || "",
    regionSucursal: raw.regionSucursal || "",
    rolPropiedad: raw.rolPropiedad || "",
    fechaInicio: raw.fechaInicio || raw.startAt || "",
    duracion: raw.duracion || "(12 MESES)",
    vencimiento: raw.vencimiento || raw.endAt || "",
    bancoId: raw.bancoId || "banco-estado",
    contratacion: raw.contratacion || "servicio",
    arriendo: arriendoDesde(raw.arriendo),
    services,
    notes: raw.notes || "",
    owner: responsableEmail(raw.owner || ""),
    ownerName: raw.ownerName || nombreDeResponsable(responsableEmail(raw.owner || "")),
    status: raw.status || "activo",
    active: raw.active !== false,
    conflicts: Array.isArray(raw.conflicts) ? raw.conflicts : [],
    address: "",
    comuna: "",
    region: "",
    taxAddress: "",
    startAt: "",
    endAt: "",
  };
  const tieneArriendo = Boolean(client.arriendo?.vehiculo || client.arriendo?.estacionamiento);
  if (!tieneArriendo && client.contratacion === "servicio" && !client.services.some((s) => s.name)) {
    const domicilio = catalogByName("DOMICILIO TRIBUTARIO");
    if (domicilio) client.services = threeServices([domicilio]);
  }
  return syncLegacy(client);
}

function readClients(): Client[] {
  if (!canUseStorage()) return SEED_CLIENTS;
  const current = localStorage.getItem(CLIENTS_KEY);
  if (current) {
    try {
      return (JSON.parse(current) as Partial<Client>[]).map((row) => hydrateClient(row));
    } catch {
      return SEED_CLIENTS;
    }
  }
  const legacy = localStorage.getItem(LEGACY_CLIENTS_KEY);
  const source = legacy ? (JSON.parse(legacy) as Partial<Client>[]) : SEED_CLIENTS;
  const hydrated = source.map((row) => hydrateClient(row));
  writeJson(CLIENTS_KEY, hydrated);
  if (!localStorage.getItem(OPS_KEY)) writeJson(OPS_KEY, SEED_OPERATIONS);
  return hydrated;
}

function readOps(): Operation[] {
  if (!canUseStorage()) return SEED_OPERATIONS;
  const raw = localStorage.getItem(OPS_KEY);
  if (!raw) {
    writeJson(OPS_KEY, SEED_OPERATIONS);
    return SEED_OPERATIONS;
  }
  try {
    return JSON.parse(raw) as Operation[];
  } catch {
    return SEED_OPERATIONS;
  }
}

export function getClients(): Client[] {
  return readClients().filter((c) => c.active);
}

export function getAllClients(): Client[] {
  return readClients();
}

export function saveClients(clients: Client[]) {
  writeJson(CLIENTS_KEY, clients);
}

export function getClient(id: string) {
  return readClients().find((c) => c.id === id);
}

export function getOperations() {
  return readOps();
}

export function getAudit(entityId?: string) {
  const rows = readJson<AuditEvent[]>(AUDIT_KEY, []);
  return entityId ? rows.filter((row) => row.entityId === entityId) : rows;
}

export function getDocuments(clientId?: string) {
  const rows = readJson<StoredDocument[]>(DOCS_KEY, []);
  return clientId ? rows.filter((row) => row.clientId === clientId) : rows;
}

function pushAudit(event: Omit<AuditEvent, "id" | "at">) {
  const rows = readJson<AuditEvent[]>(AUDIT_KEY, []);
  rows.unshift({ ...event, id: uid("au"), at: new Date().toISOString() });
  writeJson(AUDIT_KEY, rows);
}

export function addClient(partial: Omit<Client, "id" | "folio">) {
  const clients = readClients();
  const next: Client = hydrateClient({
    ...partial,
    id: uid("c"),
    folio: nextFolio(clients.map((c) => c.folio), branchById(partial.sucursalId)?.sigla || "LF"),
  });
  saveClients([next, ...clients]);
  pushAudit({
    user: partial.owner || "CRM",
    entity: "CLIENTS",
    entityId: next.id,
    action: "crear",
    before: "",
    after: next.folio,
  });
  return next;
}

export function submitEnrolamiento(
  input: Enrolamiento,
  meta: { origin: "web" | "crm"; owner: string; reference: string },
): HireResult & { session?: Session } {
  const clients = readClients();
  const ops = readOps();
  const existing = clients.find((c) => sameRut(c.rut, input.rut));
  const recibido = existing ? input : pinEmision(input);
  const session = getSession();
  const actor = meta.origin === "crm" ? session?.email || "crm" : "sitio";
  const draft = clientFromEnrolamiento(recibido, {
    id: existing?.id ?? uid("c"),
    folio: existing?.folio ?? nextFolio(clients.map((c) => c.folio), branchById(input.sucursalId)?.sigla || "LF"),
    owner: existing ? responsableEmail(existing.owner) : meta.origin === "crm" ? session?.email || "" : "",
    paid: false,
  });

  let client: Client;
  let created = false;
  let conflicts: string[] = [];
  if (!existing) {
    client = draft;
    created = true;
    clients.unshift(client);
    pushAudit({
      user: actor,
      entity: "CLIENTS",
      entityId: client.id,
      action: "crear",
      before: "",
      after: `${client.folio} ${normalizeRut(client.rut)}`,
    });
  } else {
    const merged = mergeClient(existing, draft);
    client = merged.client;
    conflicts = merged.conflicts;
    const index = clients.findIndex((c) => c.id === existing.id);
    clients[index] = client;
    pushAudit({
      user: actor,
      entity: "CLIENTS",
      entityId: client.id,
      action: "actualizar",
      before: existing.legalName,
      after: conflicts.length ? conflicts.join(" ") : client.legalName,
    });
  }

  let operation = ops.find((op) => op.reference === meta.reference);
  if (!operation) {
    operation = {
      id: uid("op"),
      clientId: client.id,
      origin: meta.origin,
      status: "pendiente_pago",
      amountClp: amountOf(recibido),
      bankId: input.bancoId,
      reference: meta.reference,
      createdAt: new Date().toISOString(),
    };
    ops.unshift(operation);
    writeJson(OPS_KEY, ops);
    pushAudit({
      user: actor,
      entity: "OPERATIONS",
      entityId: client.id,
      action: "pendiente_pago",
      before: "",
      after: operation.reference,
    });
  }

  const paid = ops.some((op) => op.clientId === client.id && op.status === "pagado");
  if (!paid) client.status = "pendiente_pago";
  saveClients(clients);
  return { client, created, conflicts, operation };
}

export function confirmTransfer(clientId: string, user: string) {
  const clients = readClients();
  const ops = readOps();
  const client = clients.find((c) => c.id === clientId);
  if (!client) return null;
  const pending = ops.find((op) => op.clientId === clientId && op.status === "pendiente_pago");
  const already = ops.find((op) => op.clientId === clientId && op.status === "pagado");
  if (!pending && already) return { client, operation: already, already: true };
  const operation = pending ?? {
    id: uid("op"),
    clientId,
    origin: "crm" as const,
    status: "pendiente_pago" as const,
    amountClp: amountOfClient(client),
    bankId: client.bancoId,
    reference: `crm:${client.id}:${client.fechaInicio}`,
    createdAt: new Date().toISOString(),
  };
  if (!pending) ops.unshift(operation);
  operation.status = "pagado";
  operation.confirmedAt = new Date().toISOString();
  operation.confirmedBy = user;
  client.status = statusFromVencimiento(client.vencimiento, true);
  writeJson(OPS_KEY, ops);
  saveClients(clients);
  pushAudit({
    user,
    entity: "PAYMENTS",
    entityId: client.id,
    action: "confirmar_transferencia",
    before: "pendiente_pago",
    after: "pagado",
  });
  return { client, operation, already: false };
}

export function deactivateClient(clientId: string, user: string, reason: string) {
  const clients = readClients();
  const client = clients.find((c) => c.id === clientId);
  if (!client || !client.active) return client ?? null;
  client.active = false;
  client.notes = [client.notes, `Baja: ${reason}`].filter(Boolean).join(" ");
  saveClients(clients);
  pushAudit({
    user,
    entity: "CLIENTS",
    entityId: client.id,
    action: "baja_logica",
    before: "activo",
    after: reason,
  });
  return client;
}

const SIN_PAGO = "El documento con firma electrónica se entrega después de confirmar el pago.";

function exigirPagoLocal(clientId: string) {
  const client = getClient(clientId);
  if (!client || client.status === "pendiente_pago") throw new Error(SIN_PAGO);
}

export function saveDocument(doc: StoredDocument) {
  exigirPagoLocal(doc.clientId);
  const rows = readJson<StoredDocument[]>(DOCS_KEY, []);
  rows.unshift(doc);
  writeJson(DOCS_KEY, rows);
  pushAudit({
    user: "CRM",
    entity: "DOCUMENTS",
    entityId: doc.clientId,
    action: doc.status === "pendiente_plantilla" ? "plantilla_pendiente" : "generar",
    before: "",
    after: doc.type,
  });
  return doc;
}

export function setDocumentStatus(id: string, status: StoredDocument["status"], user: string) {
  const rows = readJson<StoredDocument[]>(DOCS_KEY, []);
  const doc = rows.find((row) => row.id === id);
  if (!doc) return null;
  exigirPagoLocal(doc.clientId);
  const before = doc.status;
  if (before === status) return doc;
  doc.status = status;
  writeJson(DOCS_KEY, rows);
  pushAudit({
    user,
    entity: "DOCUMENTS",
    entityId: doc.clientId,
    action: "firma",
    before,
    after: status,
  });
  return doc;
}

export function getAlerts() {
  const clients = getClients();
  const computed = computeAlerts(clients);
  const seen = new Set(computed.map((a) => `${a.clientId}:${a.daysBefore}`));
  const legacy = SEED_ALERTS.filter(
    (a) => clients.some((c) => c.id === a.clientId) && !seen.has(`${a.clientId}:${a.daysBefore}`),
  );
  return [...computed, ...legacy];
}

export function salesTotal() {
  return readOps()
    .filter((op) => op.status === "pagado")
    .reduce((sum, op) => sum + op.amountClp, 0);
}

export function cuentaDelContrato(email: string) {
  const session = getSession();
  if (!session || session.role !== "cliente") return false;
  return session.email.trim().toLowerCase() === email.trim().toLowerCase();
}

export function regresoContratar(value: string | null) {
  if (!value || !value.startsWith("/contratar/") || value.includes("..") || value.includes("\\")) return "";
  return value;
}

export function getSession(): Session | null {
  if (!canUseStorage()) return null;
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as Session;
    return { ...session, source: session.source ?? "local" };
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

export function saveDraft(draft: Enrolamiento) {
  if (!canUseStorage()) return;
  sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export function getDraft(): Enrolamiento | null {
  if (!canUseStorage()) return null;
  const raw = sessionStorage.getItem(DRAFT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Enrolamiento;
    const legado = (parsed as Enrolamiento & { contratacion?: string }).contratacion;
    if (parsed.incluyeServicio === undefined) {
      parsed.incluyeServicio = !legado || legado === "servicio" || legado.includes("servicio");
      parsed.incluyeVehiculo = legado === "arriendo_vehiculo" || Boolean(legado?.includes("arriendo_vehiculo"));
      parsed.incluyeEstacionamiento =
        legado === "arriendo_estacionamiento" || Boolean(legado?.includes("arriendo_estacionamiento"));
      if (legado === "arriendo_vehiculo") parsed.incluyeServicio = false;
      if (legado === "arriendo_estacionamiento") parsed.incluyeServicio = false;
    }
    parsed.vehiculo = parsed.vehiculo ?? emptyVehiculo();
    parsed.estacionamiento = parsed.estacionamiento ?? emptyEstacionamiento();
    parsed.services = threeServices(parsed.services);
    return parsed;
  } catch {
    return null;
  }
}

export function clearDraft() {
  if (!canUseStorage()) return;
  sessionStorage.removeItem(DRAFT_KEY);
}

export function saveHireResult(result: HireResult) {
  if (!canUseStorage()) return;
  sessionStorage.setItem(RESULT_KEY, JSON.stringify(result));
}

export function getHireResult(): HireResult | null {
  if (!canUseStorage()) return null;
  const raw = sessionStorage.getItem(RESULT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as HireResult;
  } catch {
    return null;
  }
}

export function formatClp(n: number) {
  return n.toLocaleString("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
}

export function formatBank(id: string) {
  return bankById(id).label;
}

export function resolveApiBase() {
  if (process.env.NEXT_PUBLIC_API_BASE) return process.env.NEXT_PUBLIC_API_BASE;
  if (process.env.NODE_ENV === "development") return "http://localhost:4000";
  return "";
}

let apiMode: "unknown" | "api" | "local" = "unknown";

export async function storeMode() {
  if (apiMode !== "unknown") return apiMode;
  const base = resolveApiBase();
  if (!base || !canUseStorage()) {
    apiMode = "local";
    return apiMode;
  }
  try {
    const response = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(8000) });
    apiMode = response.ok ? "api" : "local";
  } catch {
    apiMode = "local";
  }
  return apiMode;
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const session = getSession();
  const response = await fetch(`${resolveApiBase()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (response.status === 401 && path !== "/api/login") {
    clearSession();
    if (typeof window !== "undefined") {
      window.location.assign(path.startsWith("/api/account") ? "/cuenta/login" : "/crm/login");
      return new Promise(() => {});
    }
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || "No se pudo completar la operación.");
  }
  return response.json() as Promise<T>;
}

export async function loadClients() {
  if ((await storeMode()) === "api") {
    const rows = await api<Client[]>("/api/clients");
    return rows.map((row) => hydrateClient(row));
  }
  return getClients();
}

export async function loadClient(id: string) {
  if ((await storeMode()) === "api") {
    const row = await api<Client | null>(`/api/clients/${id}`);
    return row ? hydrateClient(row) : undefined;
  }
  return getClient(id);
}

export async function loadAlerts() {
  if ((await storeMode()) === "api") return api<ReturnType<typeof getAlerts>>("/api/alerts");
  return getAlerts();
}

export async function loadDashboard() {
  if ((await storeMode()) === "api") {
    return api<{ clients: number; activos: number; porVencer: number; vencidos: number; alerts: number; ventas: number }>(
      "/api/dashboard",
    );
  }
  const clients = getClients();
  return {
    clients: clients.length,
    activos: clients.filter((c) => c.status === "activo").length,
    porVencer: clients.filter((c) => c.status === "por_vencer").length,
    vencidos: clients.filter((c) => c.status === "vencido").length,
    alerts: getAlerts().length,
    ventas: salesTotal(),
  };
}

export async function loadAudit(clientId: string) {
  if ((await storeMode()) === "api") return api<AuditEvent[]>(`/api/audit?clientId=${clientId}`);
  return getAudit(clientId);
}

export async function loadDocuments(clientId: string) {
  if ((await storeMode()) === "api") return api<StoredDocument[]>(`/api/documents?clientId=${clientId}`);
  return getDocuments(clientId);
}

export async function enroll(
  input: Enrolamiento,
  meta: { origin: "web" | "crm"; owner: string; reference: string },
) {
  if (meta.origin === "web" && !cuentaDelContrato(input.email)) {
    throw new Error("Debe entrar con el correo del contrato antes de pagar.");
  }
  if ((await storeMode()) === "api") {
    const result = await api<HireResult & { session?: Session }>("/api/clients", {
      method: "POST",
      body: JSON.stringify({ input, meta }),
    });
    if (result.session) setSession({ ...result.session, source: "api" });
    return result;
  }
  const result = submitEnrolamiento(input, meta);
  if (result.session) setSession(result.session);
  return result;
}

type CuentaCliente = { email: string; name: string; password: string };

function readClientUsers() {
  return readJson<CuentaCliente[]>(CLIENT_USERS_KEY, []);
}

function asegurarClienteLocal(email: string, name: string, password: string): Session {
  const normalized = email.trim().toLowerCase();
  if (password.trim().length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
  if (readStaff().some((person) => person.email === normalized)) {
    throw new Error("Ese correo pertenece al equipo. Use otro correo.");
  }
  const users = readClientUsers();
  const existing = users.find((user) => user.email === normalized);
  if (existing) {
    if (existing.password !== password) throw new Error("La contraseña no coincide con la cuenta de ese correo.");
    return { email: existing.email, name: existing.name, role: "cliente", source: "local" };
  }
  const created = { email: normalized, name: name.trim() || normalized, password };
  writeJson(CLIENT_USERS_KEY, [...users, created]);
  return { email: created.email, name: created.name, role: "cliente", source: "local" };
}

function contratosLocales(email: string) {
  return getAllClients().filter(
    (client) => client.active && client.email.trim().toLowerCase() === email.trim().toLowerCase(),
  );
}

export async function loadOwnClients() {
  const session = getSession();
  if (!session || session.role !== "cliente") throw new Error("Sesión requerida.");
  if ((await storeMode()) === "api") {
    const rows = await api<Client[]>("/api/account/clients");
    return rows.map((row) => hydrateClient(row));
  }
  return contratosLocales(session.email);
}

export async function loadOwnClient(id: string) {
  const session = getSession();
  if (!session || session.role !== "cliente") throw new Error("Sesión requerida.");
  if ((await storeMode()) === "api") return hydrateClient(await api<Client>(`/api/account/clients/${encodeURIComponent(id)}`));
  const client = contratosLocales(session.email).find((item) => item.id === id);
  if (!client) throw new Error("No hay un contrato con ese correo.");
  return client;
}

export async function loadOwnDocuments(clientId: string) {
  const session = getSession();
  if (!session || session.role !== "cliente") throw new Error("Sesión requerida.");
  if ((await storeMode()) === "api") {
    return api<StoredDocument[]>(`/api/account/documents?clientId=${encodeURIComponent(clientId)}`);
  }
  if (!contratosLocales(session.email).some((client) => client.id === clientId)) return [];
  return getDocuments(clientId);
}

export async function loadOwnOperation(clientId: string) {
  const session = getSession();
  if (!session || session.role !== "cliente") throw new Error("Sesión requerida.");
  if ((await storeMode()) === "api") return api<Operation>(`/api/account/operation?clientId=${encodeURIComponent(clientId)}`);
  if (!contratosLocales(session.email).some((client) => client.id === clientId)) {
    throw new Error("No hay un cobro para este contrato.");
  }
  const ops = getOperations().filter((item) => item.clientId === clientId);
  const operation = ops.find((item) => item.status === "pendiente_pago") ?? ops[0];
  if (!operation) throw new Error("No hay un cobro para este contrato.");
  return operation;
}

export type StaffUser = { email: string; name: string; role: "admin" | "ejecutivo" | "cliente" };

function readStaff(): StaffUser[] {
  const stored = readJson<StaffUser[] | null>(STAFF_KEY, null);
  if (!stored?.length) return STAFF.map((person) => ({ ...person }));
  return stored;
}

export async function loadStaff() {
  if ((await storeMode()) === "api") return api<StaffUser[]>("/api/users");
  const cuentas = readClientUsers().map((user) => ({ email: user.email, name: user.name, role: "cliente" as const }));
  return [...readStaff(), ...cuentas];
}

export async function crearUsuario(input: { name: string; email: string; password: string; role: StaffUser["role"] }) {
  if ((await storeMode()) === "api") {
    return api<StaffUser>("/api/users", { method: "POST", body: JSON.stringify(input) });
  }
  const session = getSession();
  if (!session || session.role !== "admin") throw new Error("Solo un administrador administra usuarios.");
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) throw new Error("Escriba el nombre.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Escriba un correo válido.");
  if (input.password.trim().length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
  if (input.role !== "admin" && input.role !== "ejecutivo" && input.role !== "cliente") {
    throw new Error("Elija un rol del sistema.");
  }
  const staff = readStaff();
  const cuentas = readClientUsers();
  if (staff.some((person) => person.email === email) || cuentas.some((user) => user.email === email)) {
    throw new Error("Ese correo ya tiene usuario.");
  }
  if (input.role === "cliente") {
    writeJson(CLIENT_USERS_KEY, [...cuentas, { email, name, password: input.password }]);
    return { email, name, role: "cliente" as const };
  }
  const created: StaffUser = { email, name, role: input.role };
  writeJson(STAFF_KEY, [...staff, created]);
  return created;
}

export async function cambiarRol(email: string, role: StaffUser["role"]) {
  if ((await storeMode()) === "api") {
    return api<StaffUser>("/api/users/role", { method: "POST", body: JSON.stringify({ email, role }) });
  }
  const session = getSession();
  if (!session || session.role !== "admin") throw new Error("Solo un administrador administra usuarios.");
  const target = email.trim().toLowerCase();
  if (target === session.email.trim().toLowerCase()) throw new Error("No puede cambiar su propio rol.");
  if (role !== "admin" && role !== "ejecutivo" && role !== "cliente") throw new Error("Elija un rol del sistema.");
  const staff = readStaff();
  const cuentas = readClientUsers();
  const person = staff.find((item) => item.email === target);
  const cuenta = cuentas.find((item) => item.email === target);
  if (!person && !cuenta) throw new Error("No hay un usuario con ese correo.");
  if (role === "cliente") {
    if (!cuenta) {
      writeJson(CLIENT_USERS_KEY, [...cuentas, { email: target, name: person?.name || target, password: "" }]);
      writeJson(STAFF_KEY, staff.filter((item) => item.email !== target));
    }
    return { email: target, name: cuenta?.name || person?.name || target, role: "cliente" as const };
  }
  const next: StaffUser = { email: target, name: cuenta?.name || person?.name || target, role };
  writeJson(STAFF_KEY, [...staff.filter((item) => item.email !== target), next]);
  writeJson(CLIENT_USERS_KEY, cuentas.filter((item) => item.email !== target));
  return next;
}

export async function assignResponsable(clientId: string, email: string) {
  if ((await storeMode()) === "api") {
    return api<Client>(`/api/clients/${clientId}/assign`, { method: "POST", body: JSON.stringify({ email }) });
  }
  const session = getSession();
  if (!session || session.role !== "admin") throw new Error("Solo un administrador puede cambiar el responsable.");
  const elegido = readStaff().find((person) => person.email === email.trim().toLowerCase());
  if (!elegido) throw new Error("Elija un usuario activo del CRM.");
  const clients = readClients();
  const client = clients.find((item) => item.id === clientId);
  if (!client) throw new Error("Cliente no encontrado.");
  const antes = client.owner;
  client.owner = elegido.email;
  client.ownerName = elegido.name;
  saveClients(clients);
  pushAudit({
    user: session.email,
    entity: "CLIENTS",
    entityId: client.id,
    action: "asignar",
    before: antes,
    after: elegido.email,
  });
  return client;
}

const SIN_TARJETA = "Cobro con tarjeta no habilitado. Puede pagar por transferencia.";

export async function tarjetaDisponible() {
  if ((await storeMode()) !== "api") return false;
  try {
    const body = await api<{ enabled: boolean }>("/api/payments/card");
    return body.enabled;
  } catch {
    return false;
  }
}

export async function iniciarPagoTarjeta(operationId: string) {
  if ((await storeMode()) !== "api") throw new Error(SIN_TARJETA);
  return api<{ url: string }>("/api/payments/card", {
    method: "POST",
    body: JSON.stringify({ operationId }),
  });
}

export async function confirmarPagoTarjeta(paymentId: string) {
  return api<{ confirmed: boolean; status: string }>(
    `/api/payments/card/confirm?payment_id=${encodeURIComponent(paymentId)}`,
  );
}

const SIN_WEBPAY = "Cobro con Webpay no habilitado. Puede pagar por transferencia.";

export async function webpayDisponible() {
  if ((await storeMode()) !== "api") return false;
  try {
    const body = await api<{ enabled: boolean }>("/api/payments/webpay");
    return body.enabled;
  } catch {
    return false;
  }
}

export async function iniciarPagoWebpay(operationId: string) {
  if ((await storeMode()) !== "api") throw new Error(SIN_WEBPAY);
  return api<{ url: string; token: string }>("/api/payments/webpay", {
    method: "POST",
    body: JSON.stringify({ operationId }),
  });
}

export async function estadoPagoWebpay(operationId: string) {
  return api<{ confirmed: boolean }>(`/api/payments/webpay/status?operationId=${encodeURIComponent(operationId)}`);
}

export async function consultarEntrega(query: { operationId?: string; folio?: string; rut?: string }) {
  if ((await storeMode()) === "api") {
    const params = new URLSearchParams();
    if (query.operationId) params.set("operationId", query.operationId);
    if (query.folio) params.set("folio", query.folio);
    if (query.rut) params.set("rut", query.rut);
    const body = await api<{ confirmed: boolean; client?: Client }>(`/api/payments/entrega?${params}`);
    return { confirmed: body.confirmed, client: body.client ? hydrateClient(body.client) : undefined };
  }
  const ops = getOperations();
  const clients = getAllClients();
  if (query.operationId) {
    const operation = ops.find((item) => item.id === query.operationId);
    const client = operation ? clients.find((item) => item.id === operation.clientId) : undefined;
    if (!operation || operation.status !== "pagado" || !client || client.status === "pendiente_pago") return { confirmed: false };
    return { confirmed: true, client };
  }
  const folio = query.folio?.trim() ?? "";
  const rut = query.rut?.trim() ?? "";
  if (!folio || !rut) return { confirmed: false };
  const client = clients.find((item) => item.folio === folio && sameRut(item.rut, rut));
  const paid = client ? ops.some((item) => item.clientId === client.id && item.status === "pagado") : false;
  if (!client || !paid || client.status === "pendiente_pago") return { confirmed: false };
  return { confirmed: true, client };
}

export async function markTransferPaid(clientId: string, user: string) {
  if ((await storeMode()) === "api") {
    return api<{ client: Client; operation: Operation; already: boolean }>(`/api/clients/${clientId}/confirm-payment`, {
      method: "POST",
      body: JSON.stringify({ user }),
    });
  }
  return confirmTransfer(clientId, user);
}

export async function logicalDelete(clientId: string, user: string, reason: string) {
  if ((await storeMode()) === "api") {
    return api<Client>(`/api/clients/${clientId}/deactivate`, {
      method: "POST",
      body: JSON.stringify({ user, reason }),
    });
  }
  return deactivateClient(clientId, user, reason);
}

export async function persistDocument(doc: StoredDocument) {
  if ((await storeMode()) === "api") {
    return api<StoredDocument>("/api/documents", { method: "POST", body: JSON.stringify(doc) });
  }
  return saveDocument(doc);
}

export async function advanceSignature(id: string, status: StoredDocument["status"], user: string) {
  if ((await storeMode()) === "api") {
    return api<StoredDocument>(`/api/documents/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status, user }),
    });
  }
  return setDocumentStatus(id, status, user);
}

export async function loginWithPassword(email: string, password: string): Promise<Session> {
  if ((await storeMode()) === "api") {
    const user = await api<Session>("/api/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const session = { ...user, source: "api" as const };
    setSession(session);
    return session;
  }
  const normalized = email.trim().toLowerCase();
  const known = readStaff().find((person) => person.email === normalized);
  if (known) {
    const session: Session = {
      email: known.email,
      name: known.name,
      role: known.role,
      source: "local",
    };
    setSession(session);
    return session;
  }
  const cuenta = readClientUsers().find((user) => user.email === normalized);
  if (cuenta) {
    if (cuenta.password !== password) throw new Error("Correo o contraseña incorrectos.");
    const session: Session = { email: cuenta.email, name: cuenta.name, role: "cliente", source: "local" };
    setSession(session);
    return session;
  }
  if (contratosLocales(normalized).length > 0) {
    throw new Error("No hay una cuenta con ese correo. Créela en Crear cuenta.");
  }
  const session: Session = {
    email: email.trim().toLowerCase(),
    name: email.split("@")[0] || "Ejecutivo",
    role: email.includes("admin") ? "admin" : "ejecutivo",
    source: "local",
  };
  setSession(session);
  return session;
}

export async function crearCuenta(email: string, password: string): Promise<Session> {
  if ((await storeMode()) === "api") {
    const user = await api<Session>("/api/cuenta", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    const session = { ...user, source: "api" as const };
    setSession(session);
    return session;
  }
  const normalized = email.trim().toLowerCase();
  if (readStaff().some((person) => person.email === normalized)) {
    throw new Error("Ese correo pertenece al equipo. Use otro correo.");
  }
  if (readClientUsers().some((user) => user.email === normalized)) {
    throw new Error("Ese correo ya tiene cuenta.");
  }
  const contratos = contratosLocales(normalized);
  const session = asegurarClienteLocal(normalized, contratos[0]?.legalName || normalized.split("@")[0] || normalized, password);
  setSession(session);
  return session;
}
