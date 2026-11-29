"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Client } from "@easyoffice/domain";
import { clearSession, getSession, loadOwnClients, type Session } from "@/lib/mock/store";

const ESTADO: Record<string, string> = {
  pendiente_pago: "Pendiente de pago",
  activo: "Activo",
  por_vencer: "Por vencer",
  vencido: "Vencido",
};

export default function CuentaPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [clients, setClients] = useState<Client[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setSession(getSession());
    void loadOwnClients()
      .then(setClients)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "No se pudieron cargar los contratos."));
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Easy Office</p>
          <h1 className="mt-2 text-4xl font-extrabold">Mis contratos</h1>
        </div>
        <button
          type="button"
          className="text-sm font-semibold"
          onClick={() => {
            clearSession();
            router.push("/cuenta/login");
          }}
        >
          Salir
        </button>
      </div>
      <dl className="mt-8 divide-y divide-line border border-line bg-white">
        {(
          [
            ["Nombre", session?.name || "-"],
            ["Correo", session?.email || "-"],
          ] as [string, string][]
        ).map(([label, value]) => (
          <div key={label} className="grid grid-cols-3 gap-2 px-4 py-3 text-sm">
            <dt className="font-semibold">{label}</dt>
            <dd className="col-span-2 text-muted">{value}</dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-8 text-xl font-extrabold">Historial de contratos</h2>
      {error ? <p className="mt-4 text-sm text-accent">{error}</p> : null}
      {clients && clients.length === 0 ? <p className="mt-8 text-muted">Todavía no hay contratos con este correo.</p> : null}
      <ul className="mt-8 divide-y divide-line border border-line bg-white">
        {clients?.map((client) => (
          <li key={client.id}>
            <Link href={`/cuenta/contrato?id=${encodeURIComponent(client.id)}`} className="grid gap-1 px-4 py-4 hover:bg-soft">
              <span className="font-semibold">
                {client.folio} · {client.legalName}
              </span>
              <span className="text-sm text-muted">{ESTADO[client.status] ?? client.status}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
