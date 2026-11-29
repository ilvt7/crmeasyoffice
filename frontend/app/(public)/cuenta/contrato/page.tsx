"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { bankById, PAYMENT_EMAIL, type Client, type Operation, type StoredDocument } from "@easyoffice/domain";
import { arriendoPdf, downloadPdf } from "@/lib/documents/arriendo";
import { contratoServiciosPdf } from "@/lib/documents/contrato";
import {
  formatClp,
  iniciarPagoTarjeta,
  iniciarPagoWebpay,
  loadOwnClient,
  loadOwnDocuments,
  loadOwnOperation,
  saveHireResult,
  tarjetaDisponible,
  webpayDisponible,
} from "@/lib/mock/store";

const ESTADO: Record<string, string> = {
  pendiente_pago: "Pendiente de pago",
  activo: "Activo",
  por_vencer: "Por vencer",
  vencido: "Vencido",
};

function ContratoInner() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const [client, setClient] = useState<Client | null>(null);
  const [docs, setDocs] = useState<StoredDocument[]>([]);
  const [operation, setOperation] = useState<Operation | null>(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (!id) return;
    void loadOwnClient(id)
      .then(async (row) => {
        setClient(row);
        setDocs(await loadOwnDocuments(row.id));
        try {
          setOperation(await loadOwnOperation(row.id));
        } catch {
          setOperation(null);
        }
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "No se pudo abrir el contrato."));
  }, [id]);

  async function descargar(kind: "contrato" | "vehiculo" | "estacionamiento") {
    if (!client) return;
    setError("");
    try {
      if (kind === "contrato") {
        downloadPdf(await contratoServiciosPdf(client), `${client.folio}-contrato.pdf`);
        return;
      }
      const tipo = kind === "vehiculo" ? "arriendo_vehiculo" : "arriendo_estacionamiento";
      downloadPdf(await arriendoPdf(client, tipo), `${client.folio}-${kind}.pdf`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo entregar el documento.");
    }
  }

  async function payWebpay() {
    if (!client || !operation) return;
    setError("");
    setAviso("");
    try {
      if (!(await webpayDisponible())) {
        setAviso("Cobro con Webpay no habilitado. Puede pagar por transferencia.");
        return;
      }
      saveHireResult({ client, created: false, conflicts: [], operation });
      const pago = await iniciarPagoWebpay(operation.id);
      const form = document.createElement("form");
      form.method = "POST";
      form.action = pago.url;
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "token_ws";
      input.value = pago.token;
      form.appendChild(input);
      document.body.appendChild(form);
      form.submit();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar el pago con Webpay.");
    }
  }

  async function payCard() {
    if (!client || !operation) return;
    setError("");
    setAviso("");
    try {
      if (!(await tarjetaDisponible())) {
        setAviso("Cobro con tarjeta no habilitado. Puede pagar por transferencia.");
        return;
      }
      saveHireResult({ client, created: false, conflicts: [], operation });
      const pago = await iniciarPagoTarjeta(operation.id);
      window.location.href = pago.url;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar el pago con tarjeta.");
    }
  }

  if (error && !client) return <p className="mx-auto max-w-3xl px-4 py-16 text-sm text-accent">{error}</p>;
  if (!client) return <p className="mx-auto max-w-3xl px-4 py-16 text-muted">Cargando…</p>;

  const pagado = client.status !== "pendiente_pago";
  const bank = bankById(client.bancoId);
  const conServicio = client.services.some((line) => line.name);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <Link href="/cuenta" className="text-sm font-semibold text-accent">
        Mis contratos
      </Link>
      <h1 className="mt-3 text-4xl font-extrabold">{client.folio}</h1>
      <p className="mt-2 text-muted">
        {client.legalName} · {ESTADO[client.status] ?? client.status}
      </p>
      <dl className="mt-8 divide-y divide-line border border-line bg-white">
        {(
          [
            ["RUT", client.rut],
            ["Mail", client.email],
            ["Celular", client.phone],
            ["Inicio", client.fechaInicio],
            ["Vencimiento", client.vencimiento || "-"],
            ["Monto", operation ? formatClp(operation.amountClp) : "-"],
          ] as [string, string][]
        ).map(([label, value]) => (
          <div key={label} className="grid grid-cols-3 gap-2 px-4 py-3 text-sm">
            <dt className="font-semibold">{label}</dt>
            <dd className="col-span-2 text-muted">{value}</dd>
          </div>
        ))}
      </dl>
      {docs.length ? (
        <ul className="mt-6 space-y-2 text-sm text-muted">
          {docs.map((doc) => (
            <li key={doc.id}>
              {doc.title} · {doc.status}
            </li>
          ))}
        </ul>
      ) : null}
      {pagado ? (
        <div className="mt-8 flex flex-wrap gap-3">
          {conServicio ? (
            <button type="button" className="btn-accent" onClick={() => void descargar("contrato")}>
              Descargar contrato
            </button>
          ) : null}
          {client.arriendo?.vehiculo ? (
            <button type="button" className="border border-navy px-5 py-3 text-sm font-bold" onClick={() => void descargar("vehiculo")}>
              Descargar arriendo de vehículo
            </button>
          ) : null}
          {client.arriendo?.estacionamiento ? (
            <button
              type="button"
              className="border border-navy px-5 py-3 text-sm font-bold"
              onClick={() => void descargar("estacionamiento")}
            >
              Descargar arriendo de estacionamiento
            </button>
          ) : null}
        </div>
      ) : (
        <div className="mt-8 grid gap-4">
          <p className="text-sm leading-6 text-muted">
            La transferencia a {bank.label} sigue pendiente. {bank.detail}. Avise el comprobante a {PAYMENT_EMAIL}. También
            puede pagar esta misma solicitud con Webpay o Mercado Pago.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-accent" onClick={() => setAviso(`Transfiera a ${bank.label} y envíe el comprobante a ${PAYMENT_EMAIL}.`)}>
              Pagar con transferencia
            </button>
            <button type="button" className="border border-navy px-5 py-3 text-sm font-bold" onClick={() => void payWebpay()}>
              Pagar con Webpay
            </button>
            <button type="button" className="border border-navy px-5 py-3 text-sm font-bold" onClick={() => void payCard()}>
              Pagar con Mercado Pago
            </button>
          </div>
        </div>
      )}
      {aviso ? <p className="mt-4 text-sm text-muted">{aviso}</p> : null}
      {error ? <p className="mt-4 text-sm text-accent">{error}</p> : null}
    </div>
  );
}

export default function ContratoPage() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-3xl px-4 py-16 text-muted">Cargando…</p>}>
      <ContratoInner />
    </Suspense>
  );
}
