import {
  bankLabel,
  CATALOG,
  EMPRESA,
  PAYMENT_EMAIL,
  productIdFor,
  SEED_CLIENTS,
  SEED_OPERATIONS,
  serviceTotal,
  syncLegacy,
  type Client,
} from "@easyoffice/domain";
import { clientToRow } from "./client-row";
import { AppDataSource, initDb } from "./data-source";
import { ClientEntity, DetalleVentaEntity, ProductoEntity, ProveedorEntity, RoleEntity, UserEntity, VentaEntity } from "./entities";
import { hashPassword } from "./passwords";

const DOMICILIO =
  "*Domicilio. Tributario, postal y comercial *Recepción de correspondencia fiscal *Escaneo de 1 página diaria de correspondencia fiscal no acumulable, sin costo *Uso 1 hora semanal de estación de trabajo *Inicio de actividades";
const BANCO_JM =
  "transferencia en la Cuenta Corriente / Chequera Electrónica Nº 25770158951 del Banco Estado, a nombre de su titular EASY OFFICE Spa, R.U.T. 76.767.272-1";
const BANCO_SX =
  "transferencia en la Cuenta Corriente / Chequera Electrónica Nº 25770158951 del Banco Estado, a nombre de EASY OFFICE Spa, R.U.T. 76.767.272-1";

function muestra(
  partial: Omit<Client, "address" | "comuna" | "region" | "taxAddress" | "startAt" | "endAt" | "contratacion" | "arriendo">,
): Client {
  return syncLegacy({
    ...partial,
    contratacion: "servicio",
    arriendo: null,
    address: "",
    comuna: "",
    region: "",
    taxAddress: "",
    startAt: "",
    endAt: "",
  });
}

/** Filas de MUESTRA DE CAMPOS BB DD EASY OFFICE.xlsx, con el texto de la planilla. */
export const MUESTRA_CLIENTS: Client[] = [
  muestra({
    id: "c-jm-import",
    empresa: "EASY OFFICE",
    folio: "LF-01-2026",
    kind: "empresa",
    legalName: "JM IMPORT SpA",
    rut: "77.496.835-0",
    representanteLegal: "JESUS RAMÓN MARCANO JIMENEZ",
    rutRepresentante: "26.204.447-5",
    domicilioRepresentante: "AVENIDA GENERAL OSCAR BONILLA # 5933 DEPTO # 102",
    comunaRepresentante: "LO PRADO",
    regionRepresentante: "METROPOLITANA",
    giro: "VENTA X INTERNET",
    email: "jrmj1592@gmail.com",
    phone: "949836363",
    fechaEscritura: "2021-12-16",
    sitioNotaria: "www.registrodeempresasysociedades.cl",
    sucursalId: "la-florida",
    sucursalDireccion: "VICUÑA MACKENNA # 7255",
    comunaSucursal: "LA FLORIDA",
    regionSucursal: "METROPOLITANA",
    rolPropiedad: "271-147",
    fechaInicio: "2026-01-15",
    duracion: "(12 MESES)",
    vencimiento: "2027-01-13",
    bancoId: "banco-estado",
    services: [
      { name: "DOMICILIO TRIBUTARIO", priceClp: 59990, cycle: "ANUAL", description: DOMICILIO },
      {
        name: "BODEGA",
        priceClp: 71388,
        cycle: "ANUAL",
        description:
          "*Bodega: 1 Cubo rack para pañol, con acceso Lun a Vie de 10 a 16 horas. Es prohibido almacenar todo tipo de sustancias químicas y/o biológicas; explosivos; residuos contaminantes; combustibles líquidos; gases tóxicos.",
      },
      { name: "", priceClp: null, cycle: "", description: "" },
    ],
    notes: "",
    owner: "María Soto",
    status: "activo",
    active: true,
    conflicts: [],
  }),
  muestra({
    id: "c-sx4x4",
    empresa: "EASY OFFICE",
    folio: "LF-02-2026",
    kind: "empresa",
    legalName: "Sx4x4 SpA",
    rut: "78.332.529-2",
    representanteLegal: "JAVIER IGNACIO GONZALEZ SOISSA",
    rutRepresentante: "15.378.280-6",
    domicilioRepresentante: "LOS GUINDOS # 5970",
    comunaRepresentante: "PEÑALOLÉN",
    regionRepresentante: "METROPOLITANA",
    giro: "MECÁNICA A DOMICILIO",
    email: "soissaextreme@gmail.com",
    phone: "991882417",
    fechaEscritura: "2026-01-12",
    sitioNotaria: "www.tuempresaenundia.cl",
    sucursalId: "la-florida",
    sucursalDireccion: "VICUÑA MACKENNA # 7255",
    comunaSucursal: "LA FLORIDA",
    regionSucursal: "METROPOLITANA",
    rolPropiedad: "271-147",
    fechaInicio: "2026-01-15",
    duracion: "(12 MESES)",
    vencimiento: "2027-01-14",
    bancoId: "banco-estado",
    services: [
      { name: "DOMICILIO TRIBUTARIO", priceClp: 59990, cycle: "ANUAL", description: DOMICILIO },
      {
        name: "CREACIÓN DE EMPRESA",
        priceClp: 49990,
        cycle: "ÚNICO" as "UNICO",
        description:
          "*Constitución empresa en un día, hasta 3 socios  *Obtención de rut  *Domicilio tributario x 3 meses  * Inicio de actividad ante el SII  *Inscripción factura electrónica  * Gestión conjunta solicitud cuenta emprendedor BancoEstado",
      },
      { name: "", priceClp: null, cycle: "", description: "" },
    ],
    notes: "",
    owner: "María Soto",
    status: "activo",
    active: true,
    conflicts: [],
  }),
];

const USERS = [
  { email: "admin@easyoffice.cl", fullName: "Admin Easy Office", roleCode: "admin", password: "Admin-2026" },
  { email: "maria.soto@easyoffice.cl", fullName: "María Soto", roleCode: "ejecutivo", password: "Ejecutivo-2026" },
];

export async function seedIfEmpty() {
  await initDb();
  const roles = AppDataSource.getRepository(RoleEntity);
  if ((await roles.count()) === 0) {
    await roles.save([
      { id: "admin", code: "admin", name: "Administrador" },
      { id: "ejecutivo", code: "ejecutivo", name: "Usuario común" },
      { id: "cliente", code: "cliente", name: "Cliente" },
    ]);
  }
  const ejecutivo = await roles.findOne({ where: { code: "ejecutivo" } });
  if (ejecutivo?.name === "Ejecutivo") {
    ejecutivo.name = "Usuario común";
    await roles.save(ejecutivo);
  }
  if (!(await roles.findOne({ where: { code: "cliente" } }))) {
    await roles.save({ id: "cliente", code: "cliente", name: "Cliente" });
  }
  const users = AppDataSource.getRepository(UserEntity);
  for (const user of USERS) {
    const existing = await users.findOne({ where: { email: user.email } });
    if (existing) continue;
    await users.save({
      email: user.email,
      fullName: user.fullName,
      roleCode: user.roleCode,
      passwordHash: hashPassword(user.password),
      active: "Y",
    });
  }
  const proveedores = AppDataSource.getRepository(ProveedorEntity);
  if ((await proveedores.count()) === 0) {
    await proveedores.save({
      id: "prov-easyoffice",
      nombreEmpresa: `${EMPRESA} SpA`,
      contacto: "Easy Office",
      telefono: "+56222777781",
      direccion: "VICUÑA MACKENNA PONIENTE #7255 OFICINA 707",
      email: PAYMENT_EMAIL,
    });
    await AppDataSource.getRepository(ProductoEntity).save(
      CATALOG.map((item) => ({
        id: productIdFor(item.name) || item.name,
        nombre: item.name,
        descripcion: item.description || null,
        categoria: "SERVICIO",
        precioUnitario: item.priceClp,
        stockActual: null,
        ciclo: item.cycle || null,
        proveedorId: "prov-easyoffice",
      })),
    );
  }
  const clients = AppDataSource.getRepository(ClientEntity);
  if ((await clients.count()) === 0) {
    const fichas = [...SEED_CLIENTS, ...MUESTRA_CLIENTS];
    await clients.save(fichas.map((client) => clientToRow(client)));
    const ventas = fichas.map((client) => ventaDe(client));
    await AppDataSource.getRepository(VentaEntity).save(ventas.map((item) => item.venta));
    await AppDataSource.getRepository(DetalleVentaEntity).save(ventas.flatMap((item) => item.detalles));
  }
}

function ventaDe(client: Client) {
  const operation = SEED_OPERATIONS.find((item) => item.clientId === client.id);
  const lines = client.services.filter((line) => line.name);
  const banco =
    client.id === "c-jm-import" ? BANCO_JM : client.id === "c-sx4x4" ? BANCO_SX : bankLabel(operation?.bankId || client.bancoId);
  const ventaId = operation?.id ?? `venta-${client.id}`;
  return {
    venta: {
      id: ventaId,
      clientId: client.id,
      fechaVenta: client.fechaInicio ? new Date(`${client.fechaInicio}T12:00:00`) : new Date(),
      total: operation?.amountClp ?? serviceTotal(lines),
      metodoPago: banco,
      estado: operation?.status ?? "pagado",
      reference: operation?.reference ?? `seed:${client.id}`,
      origin: operation?.origin ?? "crm",
      confirmedAt: operation?.confirmedAt ?? client.fechaInicio,
      confirmedBy: operation?.confirmedBy ?? client.owner,
    },
    detalles: lines.map((line, index) => ({
      id: `dv-${client.id}-${index + 1}`,
      ventaId,
      productoId: productIdFor(line.name),
      orden: index + 1,
      nombre: line.name,
      cantidad: 1,
      precioUnitario: line.priceClp,
      subtotal: line.priceClp,
      ciclo: line.cycle || null,
      descripcion: line.description || null,
    })),
  };
}

if (process.argv[1]?.includes("seed")) {
  seedIfEmpty()
    .then(async () => {
      await AppDataSource.destroy();
      console.log("Semilla lista.");
    })
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
