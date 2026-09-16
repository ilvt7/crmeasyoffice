"use client";

import Link from "next/link";
import { useEffect } from "react";
import { clearDraft } from "@/lib/mock/store";

export default function ResultadoPage() {
  useEffect(() => {
    clearDraft();
  }, []);

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Operación simulada</p>
      <h1 className="mt-3 text-4xl font-extrabold">Contratación registrada</h1>
      <p className="mt-4 text-muted">
        El pago y la firma no están integrados. La ficha quedó en el CRM mock (localStorage) para que un ejecutivo la vea.
      </p>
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
