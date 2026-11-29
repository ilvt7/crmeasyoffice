"use client";

import { useState } from "react";
import { emptyAcuerdo, acuerdoPdf } from "@/lib/documents/acuerdo";
import { arriendoPdf, downloadPdf } from "@/lib/documents/arriendo";
import { contratoServiciosPdf } from "@/lib/documents/contrato";
import { contratacionLabel, reglasDe, type AcuerdoInput, type Client, type StoredDocument } from "@easyoffice/domain";
import { DOCUMENTO_PENDIENTE } from "@/lib/documents/pago";
import { advanceSignature, persistDocument } from "@/lib/mock/store";

export function FichaDocumentos({
  client,
  documents,
  user,
  onChange,
}: {
  client: Client;
  documents: StoredDocument[];
  user: string;
  onChange: (update: (current: StoredDocument[]) => StoredDocument[]) => void;
}) {
  const [acuerdo, setAcuerdo] = useState<AcuerdoInput>(() => emptyAcuerdo(client));
  const [error, setError] = useState("");
  const pagado = client.status !== "pendiente_pago";
  const esServicio = client.services.some((line) => line.name);
  const vehiculo = client.arriendo?.vehiculo;
  const estacionamiento = client.arriendo?.estacionamiento;

  async function store(partial: Omit<StoredDocument, "id" | "createdAt">, bytes?: Uint8Array) {
    const doc: StoredDocument = {
      ...partial,
      id: `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
    };
    const saved = await persistDocument(doc);
    onChange((current) => [saved, ...current]);
    if (bytes) downloadPdf(bytes, doc.fileName);
  }

  async function run(action: () => Promise<void>) {
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo generar el documento.");
    }
  }

  return (
    <section className="mt-8 border border-line bg-white p-6">
      <h2 className="text-lg font-bold">Documentos</h2>
      <p className="mt-1 text-sm text-muted">
        {pagado
          ? "Cada documento usa solo lo que esta ficha tiene contratado. La firma avanzada es un adaptador de prueba."
          : DOCUMENTO_PENDIENTE}
      </p>
      {pagado && esServicio ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            className="btn-accent"
            onClick={() =>
              void run(async () => {
                const bytes = await contratoServiciosPdf(client);
                await store(
                  {
                    clientId: client.id,
                    type: "contrato_servicios",
                    title: "Contrato de servicios",
                    status: "generado",
                    fileName: `${client.folio}-contrato.pdf`,
                  },
                  bytes,
                );
              })
            }
          >
            Contrato de servicios
          </button>
          <button
            type="button"
            className="border border-navy px-4 py-2 text-sm font-bold"
            onClick={() =>
              void run(async () => {
                await store({
                  clientId: client.id,
                  type: "poder_simple",
                  title: "Poder simple",
                  status: "pendiente_plantilla",
                  fileName: "",
                });
              })
            }
          >
            Poder simple
          </button>
        </div>
      ) : null}
      {pagado && vehiculo ? (
        <button
          type="button"
          className="btn-accent mt-4"
          onClick={() =>
            void run(async () => {
              const bytes = await arriendoPdf(client, "arriendo_vehiculo");
              await store(
                {
                  clientId: client.id,
                  type: "arriendo_vehiculo",
                  title: contratacionLabel("arriendo_vehiculo"),
                  status: "generado",
                  fileName: `${client.folio}-arriendo-vehiculo.pdf`,
                  detalle: { vehiculo, estacionamiento: null },
                },
                bytes,
              );
            })
          }
        >
          Generar arriendo de vehículo
        </button>
      ) : null}
      {pagado && estacionamiento ? (
        <button
          type="button"
          className="btn-accent mt-4 ml-3"
          onClick={() =>
            void run(async () => {
              const bytes = await arriendoPdf(client, "arriendo_estacionamiento");
              await store(
                {
                  clientId: client.id,
                  type: "arriendo_estacionamiento",
                  title: contratacionLabel("arriendo_estacionamiento"),
                  status: "generado",
                  fileName: `${client.folio}-arriendo-estacionamiento.pdf`,
                  detalle: { vehiculo: null, estacionamiento },
                },
                bytes,
              );
            })
          }
        >
          Generar arriendo de estacionamiento
        </button>
      ) : null}
      {esServicio ? (
        <p className="mt-2 text-sm text-muted">
          Poder simple: Easy Office lo describe, pero no adjuntó la plantilla. No se redacta un poder de reemplazo.
        </p>
      ) : null}
      {vehiculo ? (
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted">
          {reglasDe("arriendo_vehiculo").map((regla) => (
            <li key={regla}>{regla}</li>
          ))}
        </ul>
      ) : null}
      {estacionamiento ? (
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted">
          {reglasDe("arriendo_estacionamiento").map((regla) => (
            <li key={regla}>{regla}</li>
          ))}
        </ul>
      ) : null}

      {pagado && esServicio ? (
        <div className="mt-6 grid gap-3 border border-line p-4">
          <h3 className="font-bold">Acuerdo de accionistas</h3>
          <input className="field" value={acuerdo.accionistas} placeholder="Accionistas" onChange={(e) => setAcuerdo({ ...acuerdo, accionistas: e.target.value })} />
          <label className="text-sm">
            <input type="checkbox" checked={acuerdo.cambioRazonSocial} onChange={(e) => setAcuerdo({ ...acuerdo, cambioRazonSocial: e.target.checked })} /> Cambio de razón social
          </label>
          {acuerdo.cambioRazonSocial ? (
            <input className="field" placeholder="Nueva razón social" value={acuerdo.nuevaRazonSocial} onChange={(e) => setAcuerdo({ ...acuerdo, nuevaRazonSocial: e.target.value })} />
          ) : null}
          <label className="text-sm">
            <input type="checkbox" checked={acuerdo.cambioFantasia} onChange={(e) => setAcuerdo({ ...acuerdo, cambioFantasia: e.target.checked })} /> Cambio de nombre de fantasía
          </label>
          {acuerdo.cambioFantasia ? (
            <input className="field" placeholder="Nuevo nombre de fantasía" value={acuerdo.nuevaFantasia} onChange={(e) => setAcuerdo({ ...acuerdo, nuevaFantasia: e.target.value })} />
          ) : null}
          <label className="text-sm">
            <input type="checkbox" checked={acuerdo.eliminarRepresentante} onChange={(e) => setAcuerdo({ ...acuerdo, eliminarRepresentante: e.target.checked })} /> Eliminar representante legal
          </label>
          {acuerdo.eliminarRepresentante ? (
            <div className="grid gap-2 md:grid-cols-2">
              <input className="field" placeholder="Representante que sale" value={acuerdo.representanteSale} onChange={(e) => setAcuerdo({ ...acuerdo, representanteSale: e.target.value })} />
              <input className="field" placeholder="Representante que entra" value={acuerdo.representanteEntra} onChange={(e) => setAcuerdo({ ...acuerdo, representanteEntra: e.target.value })} />
            </div>
          ) : null}
          <label className="text-sm">
            <input type="checkbox" checked={acuerdo.eliminarAccionista} onChange={(e) => setAcuerdo({ ...acuerdo, eliminarAccionista: e.target.checked })} /> Eliminar accionista
          </label>
          {acuerdo.eliminarAccionista ? (
            <input className="field" placeholder="Accionista" value={acuerdo.accionista} onChange={(e) => setAcuerdo({ ...acuerdo, accionista: e.target.value })} />
          ) : null}
          <label className="text-sm">
            <input type="checkbox" checked={acuerdo.ajustarCapital} onChange={(e) => setAcuerdo({ ...acuerdo, ajustarCapital: e.target.checked })} /> Ajustar capital
          </label>
          {acuerdo.ajustarCapital ? (
            <input className="field" placeholder="Nuevo capital" value={acuerdo.capital} onChange={(e) => setAcuerdo({ ...acuerdo, capital: e.target.value })} />
          ) : null}
          <div className="grid gap-2 md:grid-cols-2">
            <input className="field" placeholder="Facultado para inscribir" value={acuerdo.facultadoNombre} onChange={(e) => setAcuerdo({ ...acuerdo, facultadoNombre: e.target.value })} />
            <input className="field" placeholder="RUT facultado" value={acuerdo.facultadoRut} onChange={(e) => setAcuerdo({ ...acuerdo, facultadoRut: e.target.value })} />
          </div>
          <button
            type="button"
            className="btn-accent w-fit"
            onClick={() =>
              void run(async () => {
                const bytes = await acuerdoPdf(client, acuerdo);
                await store(
                  {
                    clientId: client.id,
                    type: "acuerdo_accionistas",
                    title: "Acuerdo de accionistas",
                    status: "generado",
                    fileName: `${client.folio}-acuerdo.pdf`,
                    acuerdo,
                  },
                  bytes,
                );
              })
            }
          >
            Generar acuerdo
          </button>
        </div>
      ) : null}

      {error ? <p className="mt-3 text-sm text-accent">{error}</p> : null}
      <ul className="mt-4 space-y-2 text-sm">
        {documents.map((doc) => (
          <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 border border-line px-3 py-2">
            <span>
              {doc.title} · {doc.status.replaceAll("_", " ")}
            </span>
            {pagado && (doc.status === "generado" || doc.status === "en_firma") ? (
              <button
                type="button"
                className="text-sm font-bold text-accent"
                onClick={() =>
                  void run(async () => {
                    const next = doc.status === "generado" ? "en_firma" : "firmado";
                    const saved = await advanceSignature(doc.id, next, user);
                    if (!saved) return;
                    onChange((current) => current.map((item) => (item.id === saved.id ? saved : item)));
                  })
                }
              >
                {doc.status === "generado" ? "Enviar a firma de prueba" : "Marcar firmado"}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
