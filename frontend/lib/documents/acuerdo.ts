import type { AcuerdoInput, Client } from "@easyoffice/domain";
import { exigirPago } from "./pago";
import { addPage, createPdf, writeLines } from "./pdf";

export function emptyAcuerdo(client: Client): AcuerdoInput {
  return {
    ciudad: "SANTIAGO",
    fecha: client.fechaInicio || new Date().toISOString().slice(0, 10),
    razonSocial: client.legalName,
    accionistas: client.representanteLegal
      ? `${client.representanteLegal}, RUT ${client.rutRepresentante}`
      : "",
    cambioRazonSocial: false,
    nuevaRazonSocial: "",
    cambioFantasia: false,
    nuevaFantasia: "",
    eliminarRepresentante: false,
    representanteSale: "",
    representanteEntra: "",
    eliminarAccionista: false,
    accionista: "",
    ajustarCapital: false,
    capital: "",
    facultadoNombre: "",
    facultadoRut: "",
  };
}

export async function acuerdoPdf(client: Client, input: AcuerdoInput) {
  const { doc, font, bold } = await createPdf();
  const page = addPage(doc);
  page.drawText("ACUERDO DE ACCIONISTAS", { x: 48, y: 800, size: 14, font: bold });
  const articles: string[] = [];
  if (input.cambioRazonSocial && input.nuevaRazonSocial.trim()) {
    articles.push(`Se reemplaza la razon social de ${input.razonSocial} por ${input.nuevaRazonSocial.trim()}.`);
  }
  if (input.cambioFantasia && input.nuevaFantasia.trim()) {
    articles.push(`Se reemplaza el nombre de fantasia por ${input.nuevaFantasia.trim()}.`);
  }
  if (input.eliminarRepresentante && input.representanteSale.trim()) {
    articles.push(
      `Se elimina a ${input.representanteSale.trim()} como representante legal.${
        input.representanteEntra.trim() ? ` En su reemplazo asume ${input.representanteEntra.trim()}.` : ""
      }`,
    );
  }
  if (input.eliminarAccionista && input.accionista.trim()) {
    articles.push(`Se elimina al accionista ${input.accionista.trim()}.`);
  }
  if (input.ajustarCapital && input.capital.trim()) {
    articles.push(`Se ajusta el capital a ${input.capital.trim()}.`);
  }
  const body = [
    `De ${input.razonSocial || client.legalName}, RUT ${client.rut}.`,
    `En ${input.ciudad}, a ${input.fecha}.`,
    `Accionistas: ${input.accionistas || "-"}.`,
    "",
    articles.length ? articles.map((line, i) => `${i + 1}. ${line}`).join("\n") : "Sin articulos seleccionados.",
    "",
    input.facultadoNombre
      ? `Se faculta a ${input.facultadoNombre}, RUT ${input.facultadoRut || "-"}, para inscribir la modificacion.`
      : "",
    `Folio de cliente: ${client.folio}.`,
  ]
    .filter(Boolean)
    .join("\n");
  writeLines(doc, page, font, body, 48, 770);
  return doc.save();
}
