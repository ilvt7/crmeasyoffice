export type ClientKind = "persona_natural" | "empresa";

export type Client = {
  id: string;
  folio: string;
  rut: string;
  kind: ClientKind;
  legalName: string;
  email: string;
  phone: string;
  address: string;
  comuna: string;
  region: string;
  taxAddress: string;
  startAt: string;
  endAt: string;
  owner: string;
  notes: string;
  status: "activo" | "por_vencer" | "vencido";
};

export type AlertItem = {
  id: string;
  clientId: string;
  clientName: string;
  daysBefore: 60 | 30 | 15 | 7;
  message: string;
};

export type HireDraft = {
  kind: ClientKind;
  rut: string;
  legalName: string;
  email: string;
  phone: string;
  address: string;
  comuna: string;
  region: string;
  taxAddress: string;
  notes: string;
};

export const PRODUCT = {
  code: "DOMICILIO_TRIBUTARIO",
  name: "Domicilio Tributario",
  priceClp: 180000,
  durationMonths: 12,
  blurb:
    "Dirección comercial y tributaria para tu empresa o persona natural, con seguimiento de vencimiento.",
};

export const SEED_CLIENTS: Client[] = [
  {
    id: "c1",
    folio: "EO-1001",
    rut: "76.543.210-5",
    kind: "empresa",
    legalName: "Andes SpA",
    email: "contacto@andes.cl",
    phone: "+56 9 8765 4321",
    address: "Av. Providencia 1234",
    comuna: "Providencia",
    region: "Metropolitana",
    taxAddress: "Av. Providencia 1234, of. 501",
    startAt: "2026-01-15",
    endAt: "2027-01-14",
    owner: "María Soto",
    notes: "Cliente piloto.",
    status: "activo",
  },
  {
    id: "c2",
    folio: "EO-1002",
    rut: "15.234.678-9",
    kind: "persona_natural",
    legalName: "Carlos Núñez",
    email: "carlos.nunez@mail.cl",
    phone: "+56 9 5123 8890",
    address: "Los Aromos 88",
    comuna: "Ñuñoa",
    region: "Metropolitana",
    taxAddress: "Los Aromos 88",
    startAt: "2025-10-01",
    endAt: "2026-09-30",
    owner: "María Soto",
    notes: "",
    status: "por_vencer",
  },
  {
    id: "c3",
    folio: "EO-1003",
    rut: "77.111.222-3",
    kind: "empresa",
    legalName: "Patagonia Retail Ltda.",
    email: "admin@patagoniaretail.cl",
    phone: "+56 2 2345 6677",
    address: "Moneda 970",
    comuna: "Santiago",
    region: "Metropolitana",
    taxAddress: "Moneda 970, piso 8",
    startAt: "2024-08-01",
    endAt: "2025-07-31",
    owner: "Luis Pérez",
    notes: "Pendiente renovación.",
    status: "vencido",
  },
];

export const SEED_ALERTS: AlertItem[] = [
  {
    id: "a1",
    clientId: "c2",
    clientName: "Carlos Núñez",
    daysBefore: 15,
    message: "Domicilio tributario vence el 30-09-2026",
  },
  {
    id: "a2",
    clientId: "c3",
    clientName: "Patagonia Retail Ltda.",
    daysBefore: 7,
    message: "Servicio vencido — gestionar renovación",
  },
];
