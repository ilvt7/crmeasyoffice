"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { bankById, PAYMENT_EMAIL, type HireResult } from "@easyoffice/domain";
import { clearDraft, confirmarPagoTarjeta, estadoPagoWebpay, getHireResult } from "@/lib/mock/store";

export default function ResultadoPage() {
  const [result, setResult] = useState<HireResult | null>(null);
  const [tarjeta, setTarjeta] = useState<"none" | "webpay" | "mercadopago" | "pending">("none");

  useEffect(() => {
    const hire = getHireResult();
    setResult(hire);
    clearDraft();
    const params = new URLSearchParams(window.location.search);
    const paymentId = params.get("payment_id");
    if (paymentId) {
      void confirmarPagoTarjeta(paymentId)
        .then((pago) => setTarjeta(pago.confirmed ? "mercadopago" : "pending"))
        .catch(() => setTarjeta("pending"));
      return;
    }
    if (params.get("medio") !== "webpay" || !hire?.operation.id) return;
    void estadoPagoWebpay(hire.operation.id)
      .then((pago) => setTarjeta(pago.confirmed ? "webpay" : "pending"))
      .catch(() => setTarjeta("pending"));
  }, []);

  const bank = bankById(result?.client.bancoId || "banco-estado");
  const aprobado = tarjeta === "webpay" || tarjeta === "mercadopago";

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
        {aprobado ? "Pago con tarjeta aprobado" : "Transferencia pendiente"}
      </p>
      <h1 className="mt-3 text-4xl font-extrabold">{aprobado ? "Pago confirmado" : "Solicitud registrada"}</h1>
      <p className="mt-4 text-muted">
        {result
          ? `Folio ${result.client.folio}. ${result.created ? "Se creó la ficha." : "El RUT ya tenía ficha y no se duplicó."}`
          : "La ficha quedó pendiente de pago."}{" "}
        {tarjeta === "webpay"
          ? "Webpay autorizó el pago con tarjeta. El servicio queda confirmado."
          : tarjeta === "mercadopago"
            ? "Mercado Pago aprobó el pago con tarjeta. El servicio queda confirmado."
            : `Transfiera a ${bank.label} y envíe el comprobante a ${PAYMENT_EMAIL}. El ejecutivo confirma el pago antes de activar el servicio.`}
      </p>
      {result?.conflicts.length ? (
        <ul className="mt-6 space-y-2 text-left text-sm text-muted">
          {result.conflicts.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      {aprobado ? null : <p className="mt-4 text-sm text-muted">{bank.detail}</p>}
      <div className="mt-8 flex justify-center gap-4">
        <Link href="/crm/login" className="btn-accent">
          Ver en el CRM
        </Link>
        <Link href="/" className="border border-navy px-5 py-3 text-sm font-bold uppercase tracking-wider">
          Inicio
        </Link>
      </div>
    </div>
  );
}
