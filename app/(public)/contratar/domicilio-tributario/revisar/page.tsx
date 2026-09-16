"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { HireDraft } from "@/lib/mock/data";
import { PRODUCT } from "@/lib/mock/data";
import { addClient, getDraft, formatClp } from "@/lib/mock/store";

export default function RevisarPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<HireDraft | null | undefined>(undefined);

  useEffect(() => {
    setDraft(getDraft());
  }, []);

  if (draft === undefined) return <p className="p-16 text-center text-muted">Cargando…</p>;
  if (!draft) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p>No hay un formulario pendiente.</p>
        <Link href="/contratar/domicilio-tributario" className="btn-accent mt-6">
          Volver al formulario
        </Link>
      </div>
    );
  }

  function confirm() {
    if (!draft) return;
    const start = new Date();
    const end = new Date(start);
    end.setMonth(end.getMonth() + PRODUCT.durationMonths);
    addClient({
      rut: draft.rut,
      kind: draft.kind,
      legalName: draft.legalName,
      email: draft.email,
      phone: draft.phone,
      address: draft.address,
      comuna: draft.comuna,
      region: draft.region,
      taxAddress: draft.taxAddress,
      notes: draft.notes,
      startAt: start.toISOString().slice(0, 10),
      endAt: end.toISOString().slice(0, 10),
      owner: "Cola web",
      status: "activo",
    });
    router.push("/contratar/resultado");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <h1 className="text-3xl font-extrabold">Revisar y confirmar</h1>
      <p className="mt-2 text-muted">
        Pago simulado: no se cobra. Se creará una ficha mock en el CRM ({formatClp(PRODUCT.priceClp)}).
      </p>
      <dl className="mt-8 divide-y divide-line border border-line bg-white">
        {Object.entries({
          Tipo: draft.kind === "empresa" ? "Empresa" : "Persona natural",
          RUT: draft.rut,
          Nombre: draft.legalName,
          Email: draft.email,
          Teléfono: draft.phone,
          Dirección: draft.address,
          Comuna: draft.comuna,
          Región: draft.region,
          "Domicilio tributario": draft.taxAddress,
        }).map(([k, v]) => (
          <div key={k} className="grid grid-cols-3 gap-2 px-4 py-3 text-sm">
            <dt className="font-semibold">{k}</dt>
            <dd className="col-span-2 text-muted">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-8 flex gap-4">
        <Link href="/contratar/domicilio-tributario" className="border border-navy px-5 py-3 text-sm font-bold uppercase tracking-wider">
          Editar
        </Link>
        <button type="button" className="btn-accent" onClick={confirm}>
          Simular pago y finalizar
        </button>
      </div>
    </div>
  );
}
