export type PayCycle = "ANUAL" | "UNICO" | "MENSUAL" | "SEMESTRAL" | "TRIMESTRAL";

export type CatalogService = {
  name: string;
  priceClp: number | null;
  cycle: PayCycle | "";
  description: string;
  /** Meses de vigencia que otorga el servicio. 0: trámite de una sola vez, sin período que alargar. */
  vigenciaMeses: number;
};

export type Branch = {
  id: string;
  name: string;
  /** Vacía cuando Easy Office no indicó la sigla. No se inventa. */
  sigla: string;
  address: string;
  comuna: string;
  region: string;
  rol: string;
};

export type BankAccount = {
  id: string;
  label: string;
  detail: string;
};

export const EMPRESA = "EASY OFFICE";

export const PAYMENT_EMAIL = "pagos@easyoffice.cl";
export const OFICINA_EMAIL = "ayuda@easyoffice.cl";

export const EASY_OFFICE_RUT = "76.767.272-1";

export const DURATIONS = ["(12 MESES)", "(6 MESES)", "(4 MESES)", "(3 MESES)", "(1 MES)"] as const;

export const CYCLES: PayCycle[] = ["ANUAL", "UNICO", "MENSUAL", "SEMESTRAL", "TRIMESTRAL"];

export const BANKS: BankAccount[] = [
  {
    id: "banco-estado",
    label: "Banco Estado",
    detail:
      "transferencia en la Cuenta Corriente / Chequera Electrónica Nº 25770158951 del Banco Estado, a nombre de su titular EASY OFFICE Spa, R.U.T. 76.767.272-1",
  },
  {
    id: "mercado-pago",
    label: "Mercado Pago",
    detail:
      "transferencia en la Cuenta Vista Nº 1159226880 del Banco Mercado Pago a nombre de su titular EASY OFFICE Spa, R.U.T. 76.767.272-1",
  },
];

export const BRANCHES: Branch[] = [
  {
    id: "la-florida",
    name: "La Florida",
    sigla: "LF",
    address: "VICUÑA MACKENNA PONIENTE #7255 OFICINA 707",
    comuna: "LA FLORIDA",
    region: "METROPOLITANA",
    rol: "271-147",
  },
  {
    id: "valparaiso",
    name: "Valparaíso",
    sigla: "VL",
    address: "BLANCO N°1215 OFICINA 405",
    comuna: "VALPARAÍSO",
    region: "VALPARAÍSO",
    rol: "",
  },
  {
    id: "san-antonio",
    name: "San Antonio",
    sigla: "",
    address: "EL POTRERILLO N°8 OFICINA C ALGARROBO",
    comuna: "ALGARROBO",
    region: "VALPARAÍSO",
    rol: "",
  },
];

/** Servicios con un único precio en los documentos. Bodega, contabilidad y los “desde” no entran. */
export const CATALOG: CatalogService[] = [
  {
    name: "DOMICILIO TRIBUTARIO",
    priceClp: 59990,
    cycle: "ANUAL",
    description:
      "*Domicilio. Tributario, postal y comercial *Recepción de correspondencia fiscal *Escaneo de 1 página diaria de correspondencia fiscal no acumulable, sin costo *Uso 1 hora semanal de estación de trabajo *Inicio de actividades",
    vigenciaMeses: 12,
  },
  {
    name: "CREACION DE EMPRESAS",
    priceClp: 49990,
    cycle: "UNICO",
    description:
      "*Constitución empresa en un día, hasta 3 socios *Obtención de rut *Domicilio tributario x 3 meses *Inicio de actividad ante el SII *Inscripción factura electrónica *Gestión conjunta solicitud cuenta emprendedor BancoEstado",
    vigenciaMeses: 3,
  },
  {
    name: "WEB MAIL + DOMINIO",
    priceClp: 14990,
    cycle: "ANUAL",
    description: "*Servicio web mail corporativo 1 GB + dominio x 1 año",
    vigenciaMeses: 12,
  },
  {
    name: "FIRMA ELECTRONICA AVANZADA",
    priceClp: 5900,
    cycle: "UNICO",
    description: "Autentificado con Clave Única y Red de Notarios digitales. Trámite 100% online.",
    vigenciaMeses: 0,
  },
  {
    name: "BOLSA DE 10 FIRMAS ELECTRONICAS AVANZADAS",
    priceClp: 29990,
    cycle: "UNICO",
    description: "Autentificado con Clave Única y red de notarios digitales. Vigencia 6 meses, renovables.",
    vigenciaMeses: 6,
  },
  {
    name: "DECLARACIONES JURADAS DE DOS FIRMAS",
    priceClp: 14900,
    cycle: "UNICO",
    description: "Declaración jurada de dos firmas.",
    vigenciaMeses: 0,
  },
  {
    name: "IMPRESION/DIGITALIZACION DE DOCUMENTOS",
    priceClp: 1900,
    cycle: "UNICO",
    description: "Precio por cada página.",
    vigenciaMeses: 0,
  },
];

export type ContratacionTipo = "servicio" | "arriendo_vehiculo" | "arriendo_estacionamiento";

export const CONTRATACION_OPCIONES: { id: ContratacionTipo; label: string }[] = [
  { id: "servicio", label: "Servicio" },
  { id: "arriendo_vehiculo", label: "Arriendo de vehículo" },
  { id: "arriendo_estacionamiento", label: "Arriendo de estacionamiento" },
];

export const REGLAS_VEHICULO = [
  "La renovación solo procede por acuerdo escrito de ambas partes.",
  "El término anticipado exige aviso escrito con 30 días de anticipación.",
] as const;

export const REGLAS_ESTACIONAMIENTO = [
  "La renta se paga dentro de los primeros 5 días de cada mes, por adelantado.",
  "Después de esos 5 días, la multa es 10% de la renta por cada día de atraso y el arrendador puede poner término inmediato.",
  "La morosidad de más de 15 días corridos faculta la publicación en el Boletín Comercial.",
  "La renovación es tácita. El aviso de término es de 45 días corridos antes del vencimiento.",
  "La garantía es equivalente a 1 mes de renta.",
  "La garantía se devuelve dentro de 45 días desde la restitución efectiva.",
  "No restituir a tiempo implica una multa de 30% de la renta mensual por cada mes de atraso.",
] as const;

export function reglasDe(tipo: ContratacionTipo): readonly string[] {
  if (tipo === "arriendo_vehiculo") return REGLAS_VEHICULO;
  if (tipo === "arriendo_estacionamiento") return REGLAS_ESTACIONAMIENTO;
  return [];
}

export function contratacionLabel(codigo: string) {
  const partes = codigo.split("+").filter(Boolean);
  if (!partes.length) return "Sin contratación";
  return partes
    .map((parte) => CONTRATACION_OPCIONES.find((item) => item.id === parte)?.label ?? parte)
    .join(" y ");
}

export function codigoContratacion(flags: {
  incluyeServicio: boolean;
  incluyeVehiculo: boolean;
  incluyeEstacionamiento: boolean;
}) {
  const partes: ContratacionTipo[] = [];
  if (flags.incluyeServicio) partes.push("servicio");
  if (flags.incluyeVehiculo) partes.push("arriendo_vehiculo");
  if (flags.incluyeEstacionamiento) partes.push("arriendo_estacionamiento");
  return partes.join("+");
}

export const PRODUCT = {
  code: "DOMICILIO_TRIBUTARIO",
  name: "Domicilio Tributario",
  priceClp: 59990,
  durationMonths: 12,
  blurb:
    "Domicilio tributario, postal y comercial, con recepción de correspondencia fiscal. Vigencia anual y pago por transferencia.",
};

export function branchById(id: string) {
  return BRANCHES.find((b) => b.id === id);
}

export function bankById(id: string) {
  return BANKS.find((b) => b.id === id) ?? BANKS[0];
}

const NOMBRES_LEGIBLES: Record<string, string> = {
  "DOMICILIO TRIBUTARIO": "Domicilio tributario",
  "CREACION DE EMPRESAS": "Creación de empresas",
  "WEB MAIL + DOMINIO": "Web mail y dominio",
  "FIRMA ELECTRONICA AVANZADA": "Firma electrónica avanzada",
  "BOLSA DE 10 FIRMAS ELECTRONICAS AVANZADAS": "Bolsa de 10 firmas electrónicas avanzadas",
  "DECLARACIONES JURADAS DE DOS FIRMAS": "Declaración jurada de dos firmas",
  "IMPRESION/DIGITALIZACION DE DOCUMENTOS": "Impresión y digitalización de documentos",
};

export function nombreLegible(name: string) {
  return NOMBRES_LEGIBLES[name] ?? name;
}

export function catalogByName(name: string) {
  return CATALOG.find((s) => s.name === name);
}

export function productIdFor(name: string) {
  const plain = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  const found = CATALOG.find((item) => plain(item.name) === plain(name));
  if (!found) return null;
  return `prod-${found.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
}
