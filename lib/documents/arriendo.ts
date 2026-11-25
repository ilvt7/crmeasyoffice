import { contratacionLabel, reglasDe } from "../easyoffice/catalog";
import type { Client } from "../easyoffice/types";
import { addMonths } from "../easyoffice/rules";
import { addPage, createPdf, writeLines } from "./pdf";

export async function arriendoPdf(client: Client, tipo: "arriendo_vehiculo" | "arriendo_estacionamiento") {
  const vehiculo = client.arriendo?.vehiculo;
  const estacionamiento = client.arriendo?.estacionamiento;
  if (tipo === "arriendo_vehiculo" && !vehiculo) throw new Error("Esta ficha no tiene arriendo de vehículo.");
  if (tipo === "arriendo_estacionamiento" && !estacionamiento) throw new Error("Esta ficha no tiene arriendo de estacionamiento.");
  const { doc, font, bold } = await createPdf();
  const page = addPage(doc);
  const title = tipo === "arriendo_vehiculo" ? "CONTRATO DE ARRIENDO DE VEHICULO" : "CONTRATO DE ARRIENDO DE ESTACIONAMIENTO";
  page.drawText(title, { x: 48, y: 800, size: 14, font: bold });
  const quien =
    client.kind === "persona_natural"
      ? []
      : [`Representante: ${client.representanteLegal || "-"}, RUT ${client.rutRepresentante || "-"}.`];
  const cuerpo =
    tipo === "arriendo_vehiculo" && vehiculo
      ? [
          `Arrendatario: ${client.legalName}, RUT ${client.rut}.`,
          ...quien,
          `Domicilio: ${client.domicilioRepresentante || "-"}, ${client.comunaRepresentante || "-"}.`,
          `Vehiculo: ${vehiculo.marca} ${vehiculo.modelo}, año ${vehiculo.anio}, patente ${vehiculo.patente}, color ${vehiculo.color}, VIN ${vehiculo.vin}.`,
          `Plazo: ${vehiculo.plazo}.`,
          `Inicio: ${client.fechaInicio}. Termino: ${vehiculo.fechaTermino}.`,
          `Renta mensual: ${vehiculo.renta}. Pago dentro de los primeros ${vehiculo.diaPago} dias de cada mes.`,
        ]
      : estacionamiento
        ? [
            `Arrendatario: ${client.legalName}, RUT ${client.rut}.`,
            ...quien,
            `Departamento: ${estacionamiento.departamento}. Direccion: ${estacionamiento.direccion}.`,
            `Inscripcion: ${estacionamiento.inscripcion}.`,
            `Estacionamiento numero ${estacionamiento.numero}, piso ${estacionamiento.piso}.`,
            `Renta mensual: ${estacionamiento.renta}.`,
            `Vigencia: ${estacionamiento.mesesVigencia} mes(es), desde ${client.fechaInicio}. Termino: ${addMonths(client.fechaInicio, Number(estacionamiento.mesesVigencia)) || "sin fecha"}.`,
            `Prorroga tacita: ${estacionamiento.mesesProrroga} mes(es).`,
          ]
        : [];
  const reglas = reglasDe(tipo).map((regla) => `- ${regla}`);
  writeLines(
    doc,
    page,
    font,
    [
      `Folio: ${client.folio}. Tipo: ${contratacionLabel(tipo)}.`,
      ...cuerpo,
      "",
      "Plazos del contrato",
      ...reglas,
    ].join("\n"),
    48,
    770,
  );
  return doc.save();
}

export function downloadPdf(bytes: Uint8Array, fileName: string) {
  const blob = new Blob([Uint8Array.from(bytes)], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
