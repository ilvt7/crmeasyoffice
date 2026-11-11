"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { bankById, PAYMENT_EMAIL } from "@/lib/easyoffice/catalog";
import type { HireResult } from "@/lib/mock/data";
import { clearDraft, getHireResult } from "@/lib/mock/store";

export default function ResultadoPage() {
  const [result, setResult] = useState<HireResult | null>(null);

  useEffect(() => {
    setResult(getHireResult());
    clearDraft();
  }, []);

  const bank = bankById(result?.client.bancoId || "banco-estado");

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Transferencia pendiente</p>
      <h1 className="mt-3 text-4xl font-extrabold">Solicitud registrada</h1>
      <p className="mt-4 text-muted">
        {result
          ? `Folio ${result.client.folio}. ${result.created ? "Se creó la ficha." : "El RUT ya tenía ficha y no se duplicó."}`
          : "La ficha quedó pendiente de pago."}{" "}
        Transfiera a {bank.label} y envíe el comprobante a {PAYMENT_EMAIL}. El ejecutivo confirma el pago antes de activar el servicio.
      </p>
      {result?.conflicts.length ? (
        <ul className="mt-6 space-y-2 text-left text-sm text-muted">
          {result.conflicts.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      <p className="mt-4 text-sm text-muted">{bank.detail}</p>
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
