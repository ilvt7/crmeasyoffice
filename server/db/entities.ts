import { EntitySchema } from "typeorm";

export type RoleRow = { id: string; code: string; name: string };
export type UserRow = { email: string; fullName: string; roleCode: string; passwordHash: string; active: string };
export type SessionRow = { token: string; email: string; fullName: string; roleCode: string; expiresAt: string };
export type ClientRow = {
  id: string;
  empresa: string;
  folio: string;
  fechaDeInicio: Date | null;
  sucursal: string | null;
  comunaSucursal: string | null;
  regionSucursal: string | null;
  rolPropiedad: string | null;
  duracion: string | null;
  razonSocial: string;
  rut: string;
  representanteLegal: string | null;
  rutRepLegal: string | null;
  domicRepLegal: string | null;
  comunaRepLegal: string | null;
  regionRepLegal: string | null;
  giroPrincipal: string | null;
  mail: string | null;
  celular: string | null;
  fechaEscritura: Date | null;
  sitioNotaria: string | null;
  vencimiento: Date | null;
  kind: string;
  status: string;
  active: string;
  owner: string | null;
  notes: string | null;
  conflicts: string | null;
  contratacion: string | null;
  arriendo: string | null;
};
export type ProveedorRow = {
  id: string;
  nombreEmpresa: string;
  contacto: string | null;
  telefono: string | null;
  direccion: string | null;
  email: string | null;
};
export type ProductoRow = {
  id: string;
  nombre: string;
  descripcion: string | null;
  categoria: string | null;
  precioUnitario: number | null;
  stockActual: number | null;
  ciclo: string | null;
  proveedorId: string;
};
export type VentaRow = {
  id: string;
  clientId: string;
  fechaVenta: Date | null;
  total: number;
  metodoPago: string | null;
  estado: string;
  reference: string;
  origin: string;
  confirmedAt: string | null;
  confirmedBy: string | null;
};
export type DetalleVentaRow = {
  id: string;
  ventaId: string;
  productoId: string | null;
  orden: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number | null;
  subtotal: number | null;
  ciclo: string | null;
  descripcion: string | null;
};
export type AuditRow = { id: string; entityId: string; at: string; payload: string };
export type DocumentRow = { id: string; clientId: string; status: string; payload: string };

export const RoleEntity = new EntitySchema<RoleRow>({
  name: "RoleRow",
  tableName: "ROLES",
  columns: {
    id: { type: String, primary: true, length: 40 },
    code: { type: String, length: 32, unique: true },
    name: { type: String, length: 80 },
  },
});

export const UserEntity = new EntitySchema<UserRow>({
  name: "UserRow",
  tableName: "USERS",
  columns: {
    email: { type: String, primary: true, length: 180 },
    fullName: { name: "FULL_NAME", type: String, length: 180 },
    roleCode: { name: "ROLE_CODE", type: String, length: 32 },
    passwordHash: { name: "PASSWORD_HASH", type: String, length: 255 },
    active: { type: String, length: 1, default: "Y" },
  },
});

export const SessionEntity = new EntitySchema<SessionRow>({
  name: "SessionRow",
  tableName: "SESSIONS",
  columns: {
    token: { type: String, primary: true, length: 80 },
    email: { type: String, length: 180 },
    fullName: { name: "FULL_NAME", type: String, length: 180 },
    roleCode: { name: "ROLE_CODE", type: String, length: 32 },
    expiresAt: { name: "EXPIRES_AT", type: String, length: 40 },
  },
});

const text = (name: string, length: number) => ({ name, type: String, length, nullable: true as const });
const money = (name: string) => ({ name, type: "decimal" as const, precision: 12, scale: 0, nullable: true as const });

export const ClientEntity = new EntitySchema<ClientRow>({
  name: "ClientRow",
  tableName: "CLIENTES",
  columns: {
    id: { type: String, primary: true, length: 40 },
    empresa: { name: "EMPRESA", type: String, length: 80 },
    folio: { name: "FOLIO", type: String, length: 32, unique: true },
    fechaDeInicio: { name: "FECHA_DE_INICIO", type: Date, nullable: true },
    sucursal: text("SUCURSAL", 200),
    comunaSucursal: text("COMUNA_SUCURSAL", 80),
    regionSucursal: text("REGION_SUCURSAL", 80),
    rolPropiedad: text("ROL_PROPIEDAD", 32),
    duracion: text("DURACION", 180),
    razonSocial: { name: "RAZON_SOCIAL", type: String, length: 200 },
    rut: { name: "RUT", type: String, length: 16, unique: true },
    representanteLegal: text("REPRESENTANTE_LEGAL", 180),
    rutRepLegal: text("RUT_REP_LEGAL", 16),
    domicRepLegal: text("DOMIC_REP_LEGAL", 200),
    comunaRepLegal: text("COMUNA_REP_LEGAL", 80),
    regionRepLegal: text("REGION_REP_LEGAL", 80),
    giroPrincipal: text("GIRO_PRINCIPAL", 200),
    mail: text("MAIL", 180),
    celular: text("CELULAR", 20),
    fechaEscritura: { name: "FECHA_ESCRITURA", type: Date, nullable: true },
    sitioNotaria: text("SITIO_NOTARIA", 200),
    vencimiento: { name: "VENCIMIENTO", type: Date, nullable: true },
    kind: { name: "KIND", type: String, length: 20 },
    status: { name: "STATUS", type: String, length: 32 },
    active: { name: "ACTIVE", type: String, length: 1, default: "Y" },
    owner: text("OWNER", 180),
    notes: text("NOTES", 1000),
    conflicts: text("CONFLICTS", 4000),
    contratacion: text("TIPO_CONTRATACION", 80),
    arriendo: { name: "ARRIENDO", type: "longtext", nullable: true },
  },
});

export const ProveedorEntity = new EntitySchema<ProveedorRow>({
  name: "ProveedorRow",
  tableName: "PROVEEDORES",
  columns: {
    id: { type: String, primary: true, length: 40 },
    nombreEmpresa: { name: "NOMBRE_EMPRESA", type: String, length: 180 },
    contacto: text("CONTACTO", 180),
    telefono: text("TELEFONO", 32),
    direccion: text("DIRECCION", 200),
    email: text("EMAIL_PROVEEDOR", 180),
  },
});

export const ProductoEntity = new EntitySchema<ProductoRow>({
  name: "ProductoRow",
  tableName: "PRODUCTOS",
  columns: {
    id: { type: String, primary: true, length: 40 },
    nombre: { name: "NOMBRE_PRODUCTO", type: String, length: 120, unique: true },
    descripcion: text("DESCRIPCION", 4000),
    categoria: text("CATEGORIA", 40),
    precioUnitario: money("PRECIO_UNITARIO"),
    stockActual: money("STOCK_ACTUAL"),
    ciclo: text("CICLO", 20),
    proveedorId: { name: "ID_PROVEEDOR", type: String, length: 40 },
  },
});

export const VentaEntity = new EntitySchema<VentaRow>({
  name: "VentaRow",
  tableName: "VENTAS",
  columns: {
    id: { type: String, primary: true, length: 40 },
    clientId: { name: "ID_CLIENTE", type: String, length: 40 },
    fechaVenta: { name: "FECHA_VENTA", type: Date, nullable: true },
    total: { name: "TOTAL", type: "decimal", precision: 12, scale: 0 },
    metodoPago: text("METODO_PAGO", 4000),
    estado: { name: "ESTADO_VENTA", type: String, length: 32 },
    reference: { name: "REFERENCIA", type: String, length: 180, unique: true },
    origin: { name: "ORIGEN", type: String, length: 16 },
    confirmedAt: text("CONFIRMADA_EN", 40),
    confirmedBy: text("CONFIRMADA_POR", 180),
  },
});

export const DetalleVentaEntity = new EntitySchema<DetalleVentaRow>({
  name: "DetalleVentaRow",
  tableName: "DETALLES_VENTA",
  columns: {
    id: { type: String, primary: true, length: 40 },
    ventaId: { name: "ID_VENTA", type: String, length: 40 },
    productoId: text("ID_PRODUCTO", 40),
    orden: { name: "ORDEN", type: "decimal", precision: 4, scale: 0 },
    nombre: { name: "NOMBRE", type: String, length: 120 },
    cantidad: { name: "CANTIDAD_VENDIDA", type: "decimal", precision: 8, scale: 0 },
    precioUnitario: money("PRECIO_UNITARIO_APLICADO"),
    subtotal: money("SUBTOTAL"),
    ciclo: text("CICLO", 20),
    descripcion: text("DESCRIPCION", 4000),
  },
});

export const AuditEntity = new EntitySchema<AuditRow>({
  name: "AuditRow",
  tableName: "AUDIT_LOG",
  columns: {
    id: { type: String, primary: true, length: 40 },
    entityId: { name: "ENTITY_ID", type: String, length: 40 },
    at: { type: String, length: 40 },
    payload: { type: "longtext" },
  },
});

export const DocumentEntity = new EntitySchema<DocumentRow>({
  name: "DocumentRow",
  tableName: "DOCUMENTS",
  columns: {
    id: { type: String, primary: true, length: 40 },
    clientId: { name: "CLIENT_ID", type: String, length: 40 },
    status: { type: String, length: 32 },
    payload: { type: "longtext" },
  },
});
