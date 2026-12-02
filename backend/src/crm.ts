import { randomBytes } from "node:crypto";
import { consultarPago, crearPreferencia, tarjetaHabilitada } from "./mercadopago";
import { confirmarTransaccion, crearTransaccion, webpayHabilitado } from "./webpay";
import {
  amountOf,
  amountOfClient,
  bankLabel,
  branchById,
  clientFromEnrolamiento,
  computeAlerts,
  mergeClient,
  nextFolio,
  OFICINA_EMAIL,
  pinEmision,
  productIdFor,
  sameRut,
  statusFromVencimiento,
  type AuditEvent,
  type Client,
  type Enrolamiento,
  type Operation,
  nombreDeResponsable,
  responsableEmail,
  type StoredDocument,
} from "@easyoffice/domain";
import { bankIdFromLink, clientToRow, rowToClient } from "./db/client-row";
import { AppDataSource } from "./db/data-source";
import { AuditEntity, ClientEntity, DetalleVentaEntity, DocumentEntity, RoleEntity, SessionEntity, UserEntity, VentaEntity } from "./db/entities";
import type { DetalleVentaRow, VentaRow } from "./db/entities";
import { hashPassword, verifyPassword } from "./db/passwords";
import { sitioPublico } from "./http/context";
import { correoConfigurado, enviarCorreo } from "./mail";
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

function rolDe(code: string): "admin" | "ejecutivo" | "cliente" {
  if (code === "admin" || code === "cliente") return code;
  return "ejecutivo";
}

async function abrirSesion(user: { email: string; fullName: string; roleCode: string }) {
  const token = randomBytes(24).toString("hex");
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString();
  await AppDataSource.getRepository(SessionEntity).save({
    token,
    email: user.email,
    fullName: user.fullName,
    roleCode: user.roleCode,
    expiresAt: expires,
  });
  return { email: user.email, name: user.fullName, role: rolDe(user.roleCode), token };
}

export async function login(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const user = await AppDataSource.getRepository(UserEntity).findOne({ where: { email: normalized } });
  if (!user) throw new Error("No hay una cuenta con ese correo. Créela en Crear cuenta.");
  if (user.active !== "Y" || !verifyPassword(password, user.passwordHash)) {
    throw new Error("Correo o contraseña incorrectos.");
  }
  return abrirSesion(user);
}

export async function crearCuenta(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const users = AppDataSource.getRepository(UserEntity);
  const user = await users.findOne({ where: { email: normalized } });
  if (user?.roleCode && user.roleCode !== "cliente") throw new Error("Ese correo pertenece al equipo. Use otro correo.");
  if (user) throw new Error("Ese correo ya tiene cuenta.");
  const contratos = await contratosPropios(normalized);
  const nombre = contratos[0]?.legalName || normalized.split("@")[0] || normalized;
  const cuenta = await asegurarCliente(normalized, nombre, password);
  return abrirSesion(cuenta);
}

export async function userFromToken(token?: string) {
  if (!token) return null;
  const session = await AppDataSource.getRepository(SessionEntity).findOne({ where: { token } });
  if (!session || session.expiresAt < new Date().toISOString()) return null;
  return { email: session.email, name: session.fullName, role: rolDe(session.roleCode) };
}

async function usuariosActivos() {
  const rows = await AppDataSource.getRepository(UserEntity).find();
  return rows.filter((user) => user.active === "Y");
}

function conResponsable(client: Client, users: { email: string; fullName: string }[]) {
  const owner = responsableEmail(client.owner);
  const user = users.find((item) => item.email.toLowerCase() === owner);
  return { ...client, owner, ownerName: user?.fullName || nombreDeResponsable(owner) };
}

export async function listUsers() {
  const users = await usuariosActivos();
  return users
    .filter((user) => user.roleCode === "admin" || user.roleCode === "ejecutivo" || user.roleCode === "cliente")
    .map((user) => fichaUsuario(user));
}

async function codigoDeRol(role: string) {
  const code = role.trim().toLowerCase();
  const row = await AppDataSource.getRepository(RoleEntity).findOne({ where: { code } });
  if (!row || (row.code !== "admin" && row.code !== "ejecutivo" && row.code !== "cliente")) {
    throw new Error("Elija un rol del sistema.");
  }
  return row.code as "admin" | "ejecutivo" | "cliente";
}

function fichaUsuario(user: { email: string; fullName: string; roleCode: string }) {
  return {
    email: user.email,
    name: user.fullName,
    role: rolDe(user.roleCode),
  };
}

export async function crearUsuario(
  input: { name: string; email: string; password: string; role: string },
  actorEmail: string,
) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) throw new Error("Escriba el nombre.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Escriba un correo válido.");
  if (input.password.trim().length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
  const role = await codigoDeRol(input.role);
  const users = AppDataSource.getRepository(UserEntity);
  const existing = await users.findOne({ where: { email } });
  if (existing) throw new Error("Ese correo ya tiene usuario.");
  const saved = await users.save({
    email,
    fullName: name,
    roleCode: role,
    passwordHash: hashPassword(input.password),
    active: "Y",
  });
  await audit({
    user: actorEmail,
    entity: "USERS",
    entityId: email,
    action: "crear_usuario",
    before: "",
    after: role,
  });
  return fichaUsuario(saved);
}

export async function cambiarRol(email: string, role: string, actorEmail: string) {
  const target = email.trim().toLowerCase();
  if (target === actorEmail.trim().toLowerCase()) throw new Error("No puede cambiar su propio rol.");
  const next = await codigoDeRol(role);
  const users = AppDataSource.getRepository(UserEntity);
  const user = await users.findOne({ where: { email: target } });
  if (!user || user.active !== "Y") throw new Error("No hay un usuario con ese correo.");
  const before = user.roleCode;
  user.roleCode = next;
  await users.save(user);
  await audit({
    user: actorEmail,
    entity: "USERS",
    entityId: target,
    action: "cambiar_rol",
    before,
    after: next,
  });
  return fichaUsuario(user);
}

export async function listClients() {
  const users = await AppDataSource.getRepository(UserEntity).find();
  return (await readClients()).filter((client) => client.active).map((client) => conResponsable(client, users));
}

export async function getClient(id: string) {
  const client = (await readClients()).find((item) => item.id === id) ?? null;
  if (!client) return null;
  const users = await AppDataSource.getRepository(UserEntity).find();
  return conResponsable(client, users);
}

async function asegurarCliente(email: string, name: string, password: string) {
  const normalized = email.trim().toLowerCase();
  if (password.trim().length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
  const roles = AppDataSource.getRepository(RoleEntity);
  if (!(await roles.findOne({ where: { code: "cliente" } }))) {
    await roles.save({ id: "cliente", code: "cliente", name: "Cliente" });
  }
  const users = AppDataSource.getRepository(UserEntity);
  const existing = await users.findOne({ where: { email: normalized } });
  if (existing) {
    if (existing.roleCode !== "cliente") throw new Error("Ese correo pertenece al equipo. Use otro correo.");
    if (existing.active !== "Y" || !verifyPassword(password, existing.passwordHash)) {
      throw new Error("La contraseña no coincide con la cuenta de ese correo.");
    }
    return existing;
  }
  return users.save({
    email: normalized,
    fullName: name.trim() || normalized,
    roleCode: "cliente",
    passwordHash: hashPassword(password),
    active: "Y",
  });
}

function mismoCorreo(left: string, right: string) {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

export async function contratosPropios(email: string) {
  const users = await AppDataSource.getRepository(UserEntity).find();
  return (await readClients())
    .filter((client) => client.active && mismoCorreo(client.email, email))
    .map((client) => conResponsable(client, users));
}

export async function contratoPropio(email: string, id: string) {
  return (await contratosPropios(email)).find((client) => client.id === id) ?? null;
}

export async function documentosPropios(email: string, clientId: string) {
  const client = await contratoPropio(email, clientId);
  if (!client) return [];
  return listDocuments(clientId);
}

export async function operacionPropia(email: string, clientId: string) {
  const client = await contratoPropio(email, clientId);
  if (!client) return null;
  const ops = (await readOps()).filter((item) => item.clientId === clientId);
  return ops.find((item) => item.status === "pendiente_pago") ?? ops[0] ?? null;
}

export async function enroll(
  input: Enrolamiento,
  meta: { origin: "web" | "crm"; owner: string; reference: string },
) {
  const clients = await readClients();
  const ops = await readOps();
  const existing = clients.find((client) => sameRut(client.rut, input.rut));
  const sigla = branchById(input.sucursalId)?.sigla || "LF";
  let recibido = existing ? input : pinEmision(input);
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
  const actor = meta.origin === "crm" ? responsableEmail(meta.owner) : "sitio";
  const draft = clientFromEnrolamiento(recibido, {
    id: existing?.id ?? uid("c"),
    folio: existing?.folio ?? nextFolio(clients.map((client) => client.folio), sigla),
    owner: existing ? responsableEmail(existing.owner) : meta.origin === "crm" ? responsableEmail(meta.owner) : "",
    paid: false,
  });
  let client = draft;
  let created = false;
  let conflicts: string[] = [];
  if (!existing) {
    created = true;
    await audit({ user: actor, entity: "CLIENTS", entityId: client.id, action: "crear", before: "", after: client.folio });
  } else {
    const merged = mergeClient(existing, draft);
    client = merged.client;
    conflicts = merged.conflicts;
    await audit({
      user: actor,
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
      user: actor,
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
  const users = await AppDataSource.getRepository(UserEntity).find();
  return {
    client: conResponsable(client, users),
    created,
    conflicts,
    operation,
  };
}

export async function assignOwner(clientId: string, email: string, actor: { email: string; role: "admin" | "ejecutivo" | "cliente" }) {
  if (actor.role !== "admin") throw new Error("Solo un administrador puede cambiar el responsable.");
  const elegido = (await usuariosActivos()).find((user) => user.email.toLowerCase() === email.trim().toLowerCase());
  if (!elegido || (elegido.roleCode !== "admin" && elegido.roleCode !== "ejecutivo")) {
    throw new Error("Elija un usuario activo del CRM.");
  }
  const client = (await readClients()).find((item) => item.id === clientId);
  if (!client) return null;
  const antes = client.owner;
  client.owner = elegido.email;
  await saveClient(client);
  await audit({
    user: actor.email,
    entity: "CLIENTS",
    entityId: client.id,
    action: "asignar",
    before: antes,
    after: elegido.email,
  });
  const users = await AppDataSource.getRepository(UserEntity).find();
  return conResponsable(client, users);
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

const SIN_TARJETA = "Cobro con tarjeta no habilitado. Puede pagar por transferencia.";
const SIN_WEBPAY = "Cobro con Webpay no habilitado. Puede pagar por transferencia.";

export async function cobroDelCliente(operationId: string, email: string) {
  const operation = (await readOps()).find((item) => item.id === operationId);
  if (!operation) return false;
  const client = await getClient(operation.clientId);
  return Boolean(client && client.email.trim().toLowerCase() === email.trim().toLowerCase());
}

export async function crearCobroTarjeta(operationId: string) {
  if (!tarjetaHabilitada()) throw new Error(SIN_TARJETA);
  const operation = (await readOps()).find((item) => item.id === operationId);
  if (!operation) throw new Error("No hay una solicitud para cobrar.");
  if (operation.status === "pagado") throw new Error("Esta solicitud ya está pagada.");
  if (!Number.isInteger(operation.amountClp) || operation.amountClp <= 0) {
    throw new Error("El monto guardado no se puede cobrar con tarjeta.");
  }
  const client = await getClient(operation.clientId);
  const vuelta = `${sitioPublico()}/contratar/resultado`;
  const url = await crearPreferencia({
    amountClp: operation.amountClp,
    operationId: operation.id,
    title: `Easy Office ${client?.folio ?? ""}`.trim(),
    backUrl: vuelta,
    failureUrl: `${vuelta}?medio=mercadopago&estado=rechazado`,
  });
  return { url };
}

export async function confirmarCobroTarjeta(paymentId: string) {
  if (!tarjetaHabilitada()) throw new Error(SIN_TARJETA);
  const pago = await consultarPago(paymentId);
  if (pago.status !== "approved" || !pago.external_reference) {
    return { confirmed: false, status: pago.status ?? "" };
  }
  const operation = (await readOps()).find((item) => item.id === pago.external_reference);
  if (!operation || Number(pago.transaction_amount) !== operation.amountClp) {
    return { confirmed: false, status: pago.status ?? "" };
  }
  const result = await confirmTransfer(operation.clientId, "mercadopago");
  return { confirmed: true, status: "approved", client: result?.client ?? null, already: result?.already ?? false };
}

export async function crearCobroWebpay(operationId: string, returnUrl: string) {
  if (!webpayHabilitado()) throw new Error(SIN_WEBPAY);
  const operation = (await readOps()).find((item) => item.id === operationId);
  if (!operation) throw new Error("No hay una solicitud para cobrar.");
  if (operation.status === "pagado") throw new Error("Esta solicitud ya está pagada.");
  if (!Number.isInteger(operation.amountClp) || operation.amountClp <= 0) {
    throw new Error("El monto guardado no se puede cobrar con Webpay.");
  }
  if (operation.id.length > 26) throw new Error("La solicitud no se puede cobrar con Webpay.");
  return crearTransaccion({
    buyOrder: operation.id,
    sessionId: operation.id,
    amount: operation.amountClp,
    returnUrl,
  });
}

export async function confirmarCobroWebpay(token: string) {
  if (!webpayHabilitado()) throw new Error(SIN_WEBPAY);
  const pago = await confirmarTransaccion(token);
  if (pago.status !== "AUTHORIZED" || Number(pago.response_code) !== 0 || !pago.buy_order) {
    return { confirmed: false, status: pago.status ?? "" };
  }
  const operation = (await readOps()).find((item) => item.id === pago.buy_order);
  if (!operation || Number(pago.amount) !== operation.amountClp) {
    return { confirmed: false, status: pago.status ?? "" };
  }
  const result = await confirmTransfer(operation.clientId, "webpay");
  return { confirmed: true, status: "AUTHORIZED", client: result?.client ?? null, already: result?.already ?? false };
}

export async function estadoCobroWebpay(operationId: string) {
  const operation = (await readOps()).find((item) => item.id === operationId);
  return { confirmed: operation?.status === "pagado" && operation.confirmedBy === "webpay" };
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

export async function enviarAvisosDomicilio() {
  const clients = await listClients();
  const alerts = computeAlerts(clients);
  const lines: string[] = [];
  if (!correoConfigurado()) lines.push("Correo no configurado.");
  for (const alert of alerts) {
    if (!alert.vencimiento) continue;
    const client = clients.find((item) => item.id === alert.clientId);
    if (!client) continue;
    const previos = await listAudit(client.id);
    const enviado = previos.some((row) => row.action === `aviso_domicilio_${alert.daysBefore}` && row.after === alert.vencimiento);
    if (enviado) continue;
    if (!correoConfigurado()) continue;
    if (!client.email.trim()) {
      lines.push(`Sin correo en la ficha de ${client.legalName}.`);
      continue;
    }
    try {
      await enviarCorreo({
        to: client.email.trim(),
        cc: OFICINA_EMAIL,
        subject: `Domicilio tributario: aviso a ${alert.daysBefore} días`,
        text: alert.message,
      });
      await audit({
        user: "alertas",
        entity: "ALERTS",
        entityId: client.id,
        action: `aviso_domicilio_${alert.daysBefore}`,
        before: "",
        after: alert.vencimiento,
      });
      lines.push(`Correo enviado a ${client.legalName} (${alert.daysBefore} días).`);
    } catch {
      lines.push(`No se pudo enviar el correo de ${client.legalName}.`);
    }
  }
  return { alerts, lines };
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

const SIN_PAGO = "El documento con firma electrónica se entrega después de confirmar el pago.";

async function exigirPago(clientId: string) {
  const client = await getClient(clientId);
  if (!client || client.status === "pendiente_pago") throw new Error(SIN_PAGO);
}

export async function entregaDocumento(query: { operationId: string; folio: string; rut: string }) {
  const ops = await readOps();
  const clients = await readClients();
  if (query.operationId) {
    const operation = ops.find((item) => item.id === query.operationId);
    const client = operation ? clients.find((item) => item.id === operation.clientId) : undefined;
    if (!operation || operation.status !== "pagado" || !client || client.status === "pendiente_pago") return { confirmed: false };
    return { confirmed: true, client };
  }
  const folio = query.folio.trim();
  const rut = query.rut.trim();
  if (!folio || !rut) return { confirmed: false };
  const client = clients.find((item) => item.folio === folio && sameRut(item.rut, rut));
  const paid = client ? ops.some((item) => item.clientId === client.id && item.status === "pagado") : false;
  if (!client || !paid || client.status === "pendiente_pago") return { confirmed: false };
  return { confirmed: true, client };
}

export async function saveDocument(doc: StoredDocument) {
  await exigirPago(doc.clientId);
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
  await exigirPago(row.clientId);
  const doc = JSON.parse(row.payload) as StoredDocument;
  const before = doc.status;
  if (before === status) return doc;
  doc.status = status;
  await repo.save({ ...row, status, payload: JSON.stringify(doc) });
  await audit({ user, entity: "DOCUMENTS", entityId: doc.clientId, action: "firma", before, after: status });
  return doc;
}
