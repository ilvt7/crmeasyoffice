"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { Client } from "@/lib/mock/data";
import { getClient } from "@/lib/mock/store";

function FichaInner() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const [client, setClient] = useState<Client | undefined | null>(undefined);

  useEffect(() => {
    setClient(id ? getClient(id) ?? null : null);
  }, [id]);

  if (client === undefined) return <p className="text-muted">Cargando…</p>;
  if (!client) {
    return (
      <p>
        Cliente no encontrado. <Link href="/crm/clientes">Volver</Link>
      </p>
    );
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-accent">{client.folio}</p>
      <h1 className="text-3xl font-extrabold">{client.legalName}</h1>
      <p className="text-muted">
        {client.kind === "empresa" ? "Empresa" : "Persona natural"} · {client.status}
      </p>
      <dl className="mt-8 grid gap-3 border border-line bg-white p-6 text-sm md:grid-cols-2">
        <Item k="RUT" v={client.rut} />
        <Item k="Email" v={client.email} />
        <Item k="Teléfono" v={client.phone} />
        <Item k="Comuna" v={client.comuna} />
        <Item k="Dirección" v={client.address} />
        <Item k="Domicilio tributario" v={client.taxAddress} />
        <Item k="Inicio" v={client.startAt} />
        <Item k="Vencimiento" v={client.endAt} />
        <Item k="Ejecutivo" v={client.owner} />
        <Item k="Observaciones" v={client.notes || "—"} />
      </dl>
      <Link href="/crm/clientes" className="mt-6 inline-block text-sm font-bold text-accent">
        ← Listado
      </Link>
    </div>
  );
}

export default function FichaPage() {
  return (
    <Suspense fallback={<p className="text-muted">Cargando…</p>}>
      <FichaInner />
    </Suspense>
  );
}

function Item({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase text-muted">{k}</dt>
      <dd className="mt-1">{v}</dd>
    </div>
  );
}
