import type { PayCycle } from "./catalog";

export type ClientKind = "persona_natural" | "empresa";

export type VehiculoArriendo = {
  marca: string;
  modelo: string;
  anio: string;
  patente: string;
  color: string;
  vin: string;
  plazo: string;
  fechaTermino: string;
  diaPago: string;
  renta: string;
};

export type EstacionamientoArriendo = {
  numero: string;
  piso: string;
  departamento: string;
  direccion: string;
  inscripcion: string;
  renta: string;
  mesesVigencia: string;
  mesesProrroga: string;
};

export type VehiculoGuardado = { tipo: "arriendo_vehiculo" } & VehiculoArriendo;

export type EstacionamientoGuardado = { tipo: "arriendo_estacionamiento" } & EstacionamientoArriendo;

export type ArriendoGuardado = {
  vehiculo: VehiculoGuardado | null;
  estacionamiento: EstacionamientoGuardado | null;
};

export type ClientStatus = "activo" | "por_vencer" | "vencido" | "pendiente_pago";

export type ServiceLine = {
  name: string;
  priceClp: number | null;
  cycle: PayCycle | "";
  description: string;
};

export type Client = {
  id: string;
  empresa: string;
  folio: string;
  kind: ClientKind;
  legalName: string;
  rut: string;
  representanteLegal: string;
  rutRepresentante: string;
  domicilioRepresentante: string;
  comunaRepresentante: string;
  regionRepresentante: string;
  giro: string;
  email: string;
  phone: string;
  fechaEscritura: string;
  sitioNotaria: string;
  sucursalId: string;
  sucursalDireccion: string;
  comunaSucursal: string;
  regionSucursal: string;
  rolPropiedad: string;
  fechaInicio: string;
  duracion: string;
  vencimiento: string;
  bancoId: string;
  /** Códigos unidos con "+": servicio, arriendo_vehiculo, arriendo_estacionamiento. */
  contratacion: string;
  arriendo: ArriendoGuardado | null;
  services: ServiceLine[];
  notes: string;
  /** Correo del usuario del CRM a cargo. Vacío: sin asignar. */
  owner: string;
  ownerName?: string;
  status: ClientStatus;
  active: boolean;
  conflicts: string[];
  /** Campos de la etapa 1, sincronizados con el diccionario real. */
  address: string;
  comuna: string;
  region: string;
  taxAddress: string;
  startAt: string;
  endAt: string;
};

export type Enrolamiento = {
  kind: ClientKind;
  legalName: string;
  rut: string;
  representanteLegal: string;
  rutRepresentante: string;
  domicilioRepresentante: string;
  comunaRepresentante: string;
  regionRepresentante: string;
  giro: string;
  email: string;
  phone: string;
  fechaEscritura: string;
  sitioNotaria: string;
  sucursalId: string;
  fechaInicio: string;
  duracion: string;
  bancoId: string;
  incluyeServicio: boolean;
  incluyeVehiculo: boolean;
  incluyeEstacionamiento: boolean;
  vehiculo: VehiculoArriendo;
  estacionamiento: EstacionamientoArriendo;
  services: ServiceLine[];
  notes: string;
};

export type OperationStatus = "pendiente_pago" | "pagado" | "cancelado";

export type Operation = {
  id: string;
  clientId: string;
  origin: "web" | "crm";
  status: OperationStatus;
  amountClp: number;
  bankId: string;
  reference: string;
  createdAt: string;
  confirmedAt?: string;
  confirmedBy?: string;
};

export type AuditEvent = {
  id: string;
  at: string;
  user: string;
  entity: string;
  entityId: string;
  action: string;
  before: string;
  after: string;
};

export type AlertItem = {
  id: string;
  clientId: string;
  clientName: string;
  daysBefore: number;
  message: string;
  /** Fecha de vencimiento del domicilio tributario, cuando el aviso es de ese servicio. */
  vencimiento?: string;
};

export type DocumentType =
  | "contrato_servicios"
  | "acuerdo_accionistas"
  | "arriendo_vehiculo"
  | "arriendo_estacionamiento"
  | "poder_simple";

export type DocumentStatus = "generado" | "en_firma" | "firmado" | "pendiente_plantilla";

export type AcuerdoInput = {
  ciudad: string;
  fecha: string;
  razonSocial: string;
  accionistas: string;
  cambioRazonSocial: boolean;
  nuevaRazonSocial: string;
  cambioFantasia: boolean;
  nuevaFantasia: string;
  eliminarRepresentante: boolean;
  representanteSale: string;
  representanteEntra: string;
  eliminarAccionista: boolean;
  accionista: string;
  ajustarCapital: boolean;
  capital: string;
  facultadoNombre: string;
  facultadoRut: string;
};

export type ArriendoInput = {
  arrendadorNombre: string;
  arrendadorRut: string;
  arrendadorDomicilio: string;
  arrendadorEmail: string;
  arrendatarioNombre: string;
  arrendatarioRut: string;
  arrendatarioDomicilio: string;
  arrendatarioEmail: string;
  bien: string;
  direccion: string;
  renta: string;
  vigencia: string;
  inicio: string;
  banco: string;
  cuenta: string;
};

export type StoredDocument = {
  id: string;
  clientId: string;
  type: DocumentType;
  title: string;
  status: DocumentStatus;
  createdAt: string;
  fileName: string;
  acuerdo?: AcuerdoInput;
  arriendo?: ArriendoInput;
  detalle?: ArriendoGuardado | null;
};

export type HireResult = {
  client: Client;
  created: boolean;
  conflicts: string[];
  operation: Operation;
};

export type SessionUser = {
  email: string;
  name: string;
  role: "admin" | "ejecutivo" | "cliente";
  token?: string;
  source: "local" | "api";
};
