import {
  addMonths,
  bankById,
  catalogByName,
  EASY_OFFICE_RUT,
  nombreLegible,
  PAYMENT_EMAIL,
  vigenciaTexto,
  type Client,
  type ServiceLine,
} from "@easyoffice/domain";
import { formatClp } from "../mock/store";
import { exigirPago } from "./pago";
import { addPage, createPdf, pdfSafe, writeLines } from "./pdf";
import type { PDFDocument, PDFFont, PDFPage } from "pdf-lib";

const ANEXO_PUBLICADO = [
  "Firma electrónica avanzada. $5.900.",
  "Bolsa de 10 firmas electrónicas avanzadas. Vigencia 6 meses, renovables. $29.990.",
  "Firma electrónica avanzada para contratos, desde $14.900. Hasta 3 firmantes.",
  "Declaraciones juradas de una firma, desde $9.900.",
  "Declaraciones juradas de dos firmas. $14.900.",
  "Poderes y autorizaciones, desde $9.900.",
  "Certificación notarial, desde $14.900.",
  "Protocolización notarial, desde $14.900.",
  "Autentificación notarial, desde $14.900.",
  "Creación de empresa en 1 día, desde $49.900. El servicio contratado, cuando figura arriba, se cobra a $49.990.",
  "Servicio de remuneraciones, por persona, desde $14.900.",
  "Servicio de contabilidad, desde $15.900.",
  "Impresión o digitalización de documentos, $1.900 por página.",
];

function fechaLarga(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso || "sin fecha";
  return new Date(year, month - 1, day).toLocaleDateString("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function domicilioDe(services: ServiceLine[]) {
  const candidatos = services
    .map((line) => catalogByName(line.name))
    .filter((item) => item && (item.name === "DOMICILIO TRIBUTARIO" || item.name === "CREACION DE EMPRESAS"));
  return candidatos.sort((a, b) => (b?.vigenciaMeses ?? 0) - (a?.vigenciaMeses ?? 0))[0] ?? null;
}

function titulo(
  doc: PDFDocument,
  page: PDFPage,
  font: PDFFont,
  text: string,
  y: number,
) {
  let current = page;
  let cursor = y;
  if (cursor < 80) {
    current = addPage(doc);
    cursor = 800;
  }
  current.drawText(pdfSafe(text), { x: 48, y: cursor, size: 12, font });
  return { page: current, y: cursor - 18 };
}

function parrafo(
  doc: PDFDocument,
  page: PDFPage,
  font: PDFFont,
  text: string,
  y: number,
) {
  return writeLines(doc, page, font, text, 48, y, 10);
}

export async function contratoServiciosPdf(client: Client) {
  exigirPago(client);
  const { doc, font, bold } = await createPdf();
  let page = addPage(doc);
  page.drawText(pdfSafe("CONTRATO DE SERVICIOS EASY OFFICE"), { x: 48, y: 800, size: 14, font: bold });
  let y = 776;
  const servicios = client.services.filter((line) => line.name);
  const domicilio = domicilioDe(servicios);
  const banco = bankById(client.bancoId);
  const finDomicilio = domicilio ? addMonths(client.fechaInicio, domicilio.vigenciaMeses) : "";
  const persona = client.kind === "persona_natural";
  const cliente = persona
    ? `${client.legalName}, rol único tributario número ${client.rut}, de giro ${client.giro || "no informado"}, domiciliado en ${client.domicilioRepresentante || "no informado"}, comuna de ${client.comunaRepresentante || "no informada"}, región ${client.regionRepresentante || "no informada"}`
    : `${client.legalName}, rol único tributario número ${client.rut}, de giro ${client.giro || "no informado"}, representada por ${client.representanteLegal || "su representante"}, cédula de identidad número ${client.rutRepresentante || "no informado"}, con domicilio en ${client.domicilioRepresentante || "no informado"}, comuna de ${client.comunaRepresentante || "no informada"}, región ${client.regionRepresentante || "no informada"}`;

  ({ page, y } = parrafo(
    doc,
    page,
    font,
    `Nro. ${client.folio}.\nEn Santiago, a ${fechaLarga(client.fechaInicio)}, entre EASY OFFICE SpA, rol único tributario número ${EASY_OFFICE_RUT}, representada por don Marco Antonio Escobar Donoso, cédula de identidad número 10.398.885-3, ambos con domicilio en Blanco Nro. 1215, oficina 405, comuna de Valparaíso, región de Valparaíso, en adelante "EASY OFFICE"; y, por la otra, ${cliente}, en adelante "EL CLIENTE".`,
    y,
  ));

  ({ page, y } = titulo(doc, page, bold, "PRIMERO", y));
  ({ page, y } = parrafo(
    doc,
    page,
    font,
    `EASY OFFICE entrega el o los servicios de ${servicios.map((line) => nombreLegible(line.name)).join(", ") || "los que se indican en la cláusula tercera"}, en ${client.sucursalDireccion || "la sucursal contratada"}, comuna de ${client.comunaSucursal || "no informada"}, región ${client.regionSucursal || "no informada"}, en las condiciones de este contrato y de su anexo. Este instrumento es confidencial. Se puede presentar ante el Servicio de Impuestos Internos para acreditar el domicilio y la actividad económica de EL CLIENTE.`,
    y,
  ));

  if (domicilio) {
    ({ page, y } = titulo(doc, page, bold, "SEGUNDO", y));
    ({ page, y } = parrafo(
      doc,
      page,
      font,
      "El domicilio tributario, postal y comercial solo se puede usar como oficina administrativa, en las condiciones del anexo. EL CLIENTE no puede ceder este contrato. Debe mantener en ese domicilio la información contable de la empresa. Si no lo hace, EASY OFFICE queda liberada de responsabilidad ante una fiscalización del Servicio de Impuestos Internos.",
      y,
    ));
  }

  ({ page, y } = titulo(doc, page, bold, "TERCERO", y));
  ({ page, y } = parrafo(
    doc,
    page,
    font,
    [
      "El precio de cada servicio, más IVA, y su ciclo de pago son los siguientes. El precio sale del catálogo de precio único. Un trámite de una sola vez no queda vigente por 12 meses.",
      ...servicios.map((line, index) => {
        const precio = line.priceClp === null ? "sin precio" : formatClp(line.priceClp);
        const fin = addMonths(client.fechaInicio, catalogByName(line.name)?.vigenciaMeses ?? 0);
        const vence = (catalogByName(line.name)?.vigenciaMeses ?? 0) > 0 && fin ? ` Vence el ${fechaLarga(fin)}.` : "";
        return `${index + 1}. ${nombreLegible(line.name)}. ${precio}, más IVA. Ciclo ${line.cycle || "no informado"}. ${vigenciaTexto(line.name)}${vence} ${line.description || ""}`.trim();
      }),
      `El pago se hace por adelantado, dentro de las 24 horas previas al inicio de cada período, mediante ${banco.detail}. EL CLIENTE avisa cada pago a ${PAYMENT_EMAIL}. El comprobante sirve de recibo. EASY OFFICE emite la factura dentro de 3 días corridos desde que recibe el pago. Puede limitar, negar o suspender los servicios, y poner término al contrato, mientras exista una deuda, no se renueve el instrumento o EL CLIENTE no cumpla este contrato. El pago de esta solicitud ya está confirmado. Por eso se entrega este documento con firma electrónica.`,
    ].join("\n"),
    y,
  ));

  ({ page, y } = titulo(doc, page, bold, "CUARTO", y));
  ({ page, y } = parrafo(
    doc,
    page,
    font,
    `EL CLIENTE faculta a EASY OFFICE para informar al Servicio de Impuestos Internos, a la municipalidad, a la Tesorería General de la República y a los demás organismos que correspondan, las variaciones o el término de este contrato y, cuando corresponda, el uso indebido del domicilio tributario. EASY OFFICE puede recibir facturas, correspondencia y notificaciones dirigidas a EL CLIENTE, e informarle dentro de 3 días corridos. Esos documentos se guardan para su retiro, con constancia escrita. Los medios de comunicación son ayuda@easyoffice.cl y el teléfono +56 2 22777781, y por parte de EL CLIENTE el correo ${client.email || "no informado"} y el celular +56 ${client.phone || "no informado"}. Cualquier cambio de estos datos se avisa de inmediato.`,
    y,
  ));

  ({ page, y } = titulo(doc, page, bold, "QUINTO", y));
  ({ page, y } = parrafo(
    doc,
    page,
    font,
    `Este contrato entra en vigencia el ${fechaLarga(client.fechaInicio)}. La duración de cada servicio es la de la cláusula tercera. Al término del plazo de un servicio que tiene período, se renueva por ese mismo período, salvo aviso escrito por carta certificada, enviada al domicilio de cada parte, con al menos 30 días de anticipación al vencimiento. EL CLIENTE debe acreditar, dentro de ese plazo, su nuevo domicilio tributario cuando corresponda. Un servicio de una sola vez no se renueva.`,
    y,
  ));

  ({ page, y } = titulo(doc, page, bold, "SEXTO", y));
  ({ page, y } = parrafo(
    doc,
    page,
    font,
    "EASY OFFICE no responde por robos, hurtos, daños ni perjuicios de pertenencias o equipos personales, ni por las eventualidades de los negocios que EL CLIENTE genere en el recinto. Tampoco responde por la falta de servicio causada por desperfecto, huelga, demora, terremoto, tsunami, incumplimiento de un proveedor o cualquier caso fortuito.",
    y,
  ));

  ({ page, y } = titulo(doc, page, bold, "SÉPTIMO", y));
  ({ page, y } = parrafo(
    doc,
    page,
    font,
    persona
      ? "La personería de don Marco Antonio Escobar Donoso para representar a EASY OFFICE SpA consta en el estatuto actualizado del Registro de Empresas y Sociedades, conforme a la Ley Nro. 20.659, en www.tuempresaenundia.cl, con fecha 10 de agosto de 2017. EL CLIENTE comparece por sí mismo. Este contrato se firma con firma electrónica avanzada, conforme a la Ley Nro. 19.799."
      : `La personería de don Marco Antonio Escobar Donoso para representar a EASY OFFICE SpA consta en el estatuto actualizado del Registro de Empresas y Sociedades, conforme a la Ley Nro. 20.659, en www.tuempresaenundia.cl, con fecha 10 de agosto de 2017. La personería de ${client.representanteLegal || "el representante"} para representar a ${client.legalName} consta en la escritura o estatuto de fecha ${client.fechaEscritura ? fechaLarga(client.fechaEscritura) : "no informada"}, en ${client.sitioNotaria || "el sitio o notaría no informado"}. Este contrato se firma con firma electrónica avanzada, conforme a la Ley Nro. 19.799.`,
    y,
  ));

  ({ page, y } = titulo(doc, page, bold, "ANEXO 1", y));
  ({ page, y } = parrafo(
    doc,
    page,
    font,
    [
      `Servicios asociados al contrato Nro. ${client.folio}.`,
      ...servicios.map((line) => `${nombreLegible(line.name)}. ${line.description || "Sin descripción en el catálogo."}`),
      "Servicios de cargo complementario publicados en el contrato de oficina. Solo están contratados los que figuran en la cláusula tercera. Bodega virtual no forma parte de este instrumento. Los valores marcados como desde se cotizan con un ejecutivo.",
      ...ANEXO_PUBLICADO,
      "Todos los valores son más IVA.",
    ].join("\n"),
    y,
  ));

  if (domicilio && finDomicilio) {
    ({ page, y } = titulo(doc, page, bold, "AUTORIZACIÓN", y));
    ({ page, y } = parrafo(
      doc,
      page,
      font,
      [
        `En ${client.comunaSucursal || "la comuna de la sucursal"}, a ${fechaLarga(client.fechaInicio)}, Marco Antonio Escobar Donoso Servicios Retail E.I.R.L., rol único tributario número 76.431.160-4, representada por don Marco Antonio Escobar Donoso, cédula de identidad número 10.398.885-3, ambos con domicilio en calle Blanco Nro. 1215, oficina 405, comuna de Valparaíso, autorizan por ${domicilio.vigenciaMeses} meses a ${client.legalName}, rol único tributario número ${client.rut}${persona ? "" : `, representada por ${client.representanteLegal || "su representante"}, cédula de identidad número ${client.rutRepresentante || "no informado"}`}, para fijar domicilio tributario y postal en ${client.sucursalDireccion}, comuna de ${client.comunaSucursal}, región ${client.regionSucursal}, rol de avalúo fiscal Nro. ${client.rolPropiedad || "sin rol informado"}.`,
        `Esta autorización vence el ${fechaLarga(finDomicilio)} y se renueva por el mismo período de ${domicilio.vigenciaMeses} meses, salvo que se ponga término y se informe la caducidad ante el Servicio de Impuestos Internos y las instituciones que correspondan.`,
        `Este instrumento se presenta exclusivamente ante el Servicio de Impuestos Internos y la Ilustre Municipalidad de ${client.comunaSucursal || "la comuna contratada"}.`,
        `Se permite el uso de la imagen de la cédula de identidad a ${client.legalName}, RUT ${client.rut}, solo ante el Servicio de Impuestos Internos, como complemento de esta autorización.`,
      ].join("\n"),
      y,
    ));
  }

  void page;
  void y;
  return doc.save();
}
