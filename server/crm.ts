import { randomBytes } from "node:crypto";
import { computeAlerts } from "../lib/easyoffice/alerts";
import {
  amountOf,
  amountOfClient,
  bankLabel,
  clientFromEnrolamiento,
  mergeClient,
  pinEmision,
  nextFolio,
  sameRut,
  statusFromVencimiento,
} from "../lib/easyoffice/rules";
import type { AuditEvent, Client, Enrolamiento, Operation, StoredDocument } from "../lib/easyoffice/types";
import { branchById, productIdFor } from "../lib/easyoffice/catalog";
import { bankIdFromLink, clientToRow, rowToClient } from "./db/client-row";
import { AppDataSource } from "./db/data-source";
import { AuditEntity, ClientEntity, DetalleVentaEntity, DocumentEntity, SessionEntity, UserEntity, VentaEntity } from "./db/entities";
import type { DetalleVentaRow, VentaRow } from "./db/entities";
import { verifyPassword } from "./db/passwords";
import { consultarRut, RutError } from "./rut-sii";

function clientsRepo() {
  return AppDataSource.getRepository(ClientEntity);
}
function ventasRepo() {
  return AppDataSource.getRepository(VentaEntity);
}
function detallesRepo() {
  return AppDataSource.getRepository(DetalleVentaEntity);
}

function ventaToOperation(row: VentaRow): Operation {
  return {
    id: row.id,
    clientId: row.clientId,
    origin: row.origin === "web" ? "web" : "crm",
    status: row.estado === "pagado" || row.estado === "cancelado" ? row.estado : "pendiente_pago",
    amountClp: Number(row.total) || 0,
    bankId: bankIdFromLink(row.metodoPago || ""),
    reference: row.reference,
    createdAt: row.fechaVenta ? row.fechaVenta.toISOString() : new Date().toISOString(),
    confirmedAt: row.confirmedAt || undefined,
    confirmedBy: row.confirmedBy || undefined,
  };
}

function operationToVenta(operation: Operation): VentaRow {
  return {
    id: operation.id,
    clientId: operation.clientId,
    fechaVenta: operation.createdAt ? new Date(operation.createdAt) : new Date(),
    total: operation.amountClp,
    metodoPago: bankLabel(operation.bankId),
    estado: operation.status,
    reference: operation.reference,
    origin: operation.origin,
    confirmedAt: operation.confirmedAt ?? null,
    confirmedBy: operation.confirmedBy ?? null,
  };
}

function detalleRows(ventaId: string, services: Client["services"]): DetalleVentaRow[] {
  return services
    .filter((line) => line.name)
    .map((line, index) => ({
      id: uid("dv"),
      ventaId,
      productoId: productIdFor(line.name),
      orden: index + 1,
      nombre: line.name,
      cantidad: 1,
      precioUnitario: line.priceClp,
      subtotal: line.priceClp,
      ciclo: line.cycle || null,
      descripcion: line.description || null,
    }));
}

async function readClients(): Promise<Client[]> {
  const rows = await clientsRepo().find();
  const ventas = await ventasRepo().find();
  const detalles = await detallesRepo().find();
  return rows.map((row) => {
    const own = ventas
      .filter((venta) => venta.clientId === row.id)
      .sort((a, b) => (a.fechaVenta?.getTime() ?? 0) - (b.fechaVenta?.getTime() ?? 0));
    const venta = own[own.length - 1];
    const lines = (venta ? detalles.filter((item) => item.ventaId === venta.id) : [])
      .sort((a, b) => a.orden - b.orden)
      .map((item) => ({
        name: item.nombre,
        priceClp: item.precioUnitario === null ? null : Number(item.precioUnitario),
        cycle: (item.ciclo || "") as Client["services"][number]["cycle"],
        description: item.descripcion || "",
      }));
    return rowToClient(row, lines, bankIdFromLink(venta?.metodoPago || ""));
  });
}

async function saveClient(client: Client) {
  await clientsRepo().save(clientToRow(client));
}

async function readOps(): Promise<Operation[]> {
  const rows = await ventasRepo().find();
  return rows.map(ventaToOperation);
}

async function saveOp(operation: Operation) {
  await ventasRepo().save(operationToVenta(operation));
}

async function saveDetalles(ventaId: string, services: Client["services"]) {
  const rows = detalleRows(ventaId, services);
  if (rows.length) await detallesRepo().save(rows);
}

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

async function audit(event: Omit<AuditEvent, "id" | "at">) {
  const row: AuditEvent = { ...event, id: uid("au"), at: new Date().toISOString() };
  await AppDataSource.getRepository(AuditEntity).save({
    id: row.id,
    entityId: row.entityId,
    at: row.at,
    payload: JSON.stringify(row),
  });
}

export async function login(email: string, password: string) {
  const user = await AppDataSource.getRepository(UserEntity).findOne({ where: { email: email.trim().toLowerCase() } });
  if (!user || user.active !== "Y" || !verifyPassword(password, user.passwordHash)) {
    throw new Error("Correo o contraseña incorrectos.");
  }
  const token = randomBytes(24).toString("hex");
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString();
  await AppDataSource.getRepository(SessionEntity).save({
    token,
    email: user.email,
    fullName: user.fullName,
    roleCode: user.roleCode,
    expiresAt: expires,
  });
  return {
    email: user.email,
    name: user.fullName,
    role: user.roleCode === "admin" ? "admin" : "ejecutivo",
    token,
  };
}

export async function userFromToken(token?: string) {
  if (!token) return null;
  const session = await AppDataSource.getRepository(SessionEntity).findOne({ where: { token } });
  if (!session || session.expiresAt < new Date().toISOString()) return null;
  return {
    email: session.email,
    name: session.fullName,
    role: session.roleCode === "admin" ? ("admin" as const) : ("ejecutivo" as const),
  };
}

export async function listClients() {
  return (await readClients()).filter((client) => client.active);
}

export async function getClient(id: string) {
  return (await readClients()).find((client) => client.id === id) ?? null;
}

export async function enroll(input: Enrolamiento, meta: { origin: "web" | "crm"; owner: string; reference: string }) {
  const clients = await readClients();
  const ops = await readOps();
  const existing = clients.find((client) => sameRut(client.rut, input.rut));
  const sigla = branchById(input.sucursalId)?.sigla || "LF";
  let recibido = meta.origin === "web" ? pinEmision(input) : input;
  if (!existing) {
    try {
      const ficha = await consultarRut(recibido.rut);
      if (recibido.kind === "empresa" && ficha.razonSocial && !ficha.nombreOculto) {
        recibido = { ...recibido, legalName: ficha.razonSocial };
      }
    } catch (error) {
      if (!(error instanceof RutError) || error.status !== 503) throw error;
    }
  }
  const draft = clientFromEnrolamiento(recibido, {
    id: existing?.id ?? uid("c"),
    folio: existing?.folio ?? nextFolio(clients.map((client) => client.folio), sigla),
    owner: existing?.owner || meta.owner,
    paid: false,
  });
  let client = draft;
  let created = false;
  let conflicts: string[] = [];
  if (!existing) {
    created = true;
    await audit({ user: meta.owner, entity: "CLIENTS", entityId: client.id, action: "crear", before: "", after: client.folio });
  } else {
    const merged = mergeClient(existing, draft);
    client = merged.client;
    conflicts = merged.conflicts;
    await audit({
      user: meta.owner,
      entity: "CLIENTS",
      entityId: client.id,
      action: "actualizar",
      before: existing.legalName,
      after: conflicts.join(" ") || client.legalName,
    });
  }
  let operation = ops.find((item) => item.reference === meta.reference);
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
    await saveOp(operation);
    if (draft.services.length) await saveDetalles(operation.id, draft.services);
    await audit({
      user: meta.owner,
      entity: "VENTAS",
      entityId: client.id,
      action: "pendiente_pago",
      before: "",
      after: operation.reference,
    });
  }
  const paid = ops.some((item) => item.clientId === client.id && item.status === "pagado") || operation.status === "pagado";
  if (!paid) client.status = "pendiente_pago";
  await saveClient(client);
  return { client, created, conflicts, operation };
}

export async function confirmTransfer(clientId: string, user: string) {
  const client = await getClient(clientId);
  if (!client) return null;
  const ops = await readOps();
  const pending = ops.find((item) => item.clientId === clientId && item.status === "pendiente_pago");
  const already = ops.find((item) => item.clientId === clientId && item.status === "pagado");
  if (!pending && already) return { client, operation: already, already: true };
  const operation: Operation = pending ?? {
    id: uid("op"),
    clientId,
    origin: "crm",
    status: "pendiente_pago",
    amountClp: amountOfClient(client),
    bankId: client.bancoId,
    reference: `crm:${client.id}:${client.fechaInicio}`,
    createdAt: new Date().toISOString(),
  };
  const createdNow = !pending;
  operation.status = "pagado";
  operation.confirmedAt = new Date().toISOString();
  operation.confirmedBy = user;
  client.status = statusFromVencimiento(client.vencimiento, true);
  await saveOp(operation);
  if (createdNow && client.services.length) await saveDetalles(operation.id, client.services);
  await saveClient(client);
  await audit({
    user,
    entity: "PAYMENTS",
    entityId: client.id,
    action: "confirmar_transferencia",
    before: "pendiente_pago",
    after: "pagado",
  });
  return { client, operation, already: false };
}

export async function deactivate(clientId: string, user: string, reason: string) {
  const client = await getClient(clientId);
  if (!client) return null;
  client.active = false;
  client.notes = [client.notes, `Baja: ${reason}`].filter(Boolean).join(" ");
  await saveClient(client);
  await audit({ user, entity: "CLIENTS", entityId: client.id, action: "baja_logica", before: "activo", after: reason });
  return client;
}

export async function dashboard() {
  const clients = await listClients();
  const ops = await readOps();
  const alerts = await listAlerts();
  return {
    clients: clients.length,
    activos: clients.filter((client) => client.status === "activo").length,
    porVencer: clients.filter((client) => client.status === "por_vencer").length,
    vencidos: clients.filter((client) => client.status === "vencido").length,
    alerts: alerts.length,
    ventas: ops.filter((item) => item.status === "pagado").reduce((sum, item) => sum + item.amountClp, 0),
  };
}

export async function listAlerts() {
  return computeAlerts(await listClients());
}

export async function listAudit(clientId: string) {
  const rows = await AppDataSource.getRepository(AuditEntity).find({ where: { entityId: clientId } });
  return rows
    .map((row) => JSON.parse(row.payload) as AuditEvent)
    .sort((a, b) => (a.at < b.at ? 1 : -1));
}

export async function listDocuments(clientId: string) {
  const rows = await AppDataSource.getRepository(DocumentEntity).find({ where: { clientId } });
  return rows.map((row) => JSON.parse(row.payload) as StoredDocument);
}

export async function saveDocument(doc: StoredDocument) {
  await AppDataSource.getRepository(DocumentEntity).save({
    id: doc.id,
    clientId: doc.clientId,
    status: doc.status,
    payload: JSON.stringify(doc),
  });
  await audit({
    user: "CRM",
    entity: "DOCUMENTS",
    entityId: doc.clientId,
    action: doc.status === "pendiente_plantilla" ? "plantilla_pendiente" : "generar",
    before: "",
    after: doc.type,
  });
  return doc;
}

export async function setDocumentStatus(id: string, status: StoredDocument["status"], user: string) {
  const repo = AppDataSource.getRepository(DocumentEntity);
  const row = await repo.findOne({ where: { id } });
  if (!row) return null;
  const doc = JSON.parse(row.payload) as StoredDocument;
  const before = doc.status;
  if (before === status) return doc;
  doc.status = status;
  await repo.save({ ...row, status, payload: JSON.stringify(doc) });
  await audit({ user, entity: "DOCUMENTS", entityId: doc.clientId, action: "firma", before, after: status });
  return doc;
}
