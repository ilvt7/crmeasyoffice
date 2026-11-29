"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Client } from "@easyoffice/domain";
import { formatClp, loadClients, loadDashboard } from "@/lib/mock/store";

const TARJETAS = [
  "Clientes",
  "Servicios activos",
  "Por vencer",
  "Vencidos",
  "Alertas abiertas",
  "Ventas confirmadas",
] as const;

const ESTADO: Record<string, string> = {
  pendiente_pago: "Pendiente de pago",
  activo: "Activo",
  por_vencer: "Por vencer",
  vencido: "Vencido",
};

function recientes(clients: Client[]) {
  return [...clients]
    .sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio) || b.folio.localeCompare(a.folio))
    .slice(0, 6);
}

function Lista({ title, clients, vacio }: { title: string; clients: Client[]; vacio: string }) {
  return (
    <section className="border border-line bg-white">
      <h2 className="border-b border-line px-4 py-3 text-sm font-bold">{title}</h2>
      {clients.length === 0 ? <p className="px-4 py-4 text-sm text-muted">{vacio}</p> : null}
      <ul>
        {clients.map((client) => (
          <li key={client.id} className="border-t border-line first:border-t-0">
            <Link href={`/crm/clientes/ficha?id=${client.id}`} className="grid gap-1 px-4 py-3 hover:bg-soft">
              <span className="font-semibold">
                {client.folio} · {client.legalName}
              </span>
              <span className="text-sm text-muted">{ESTADO[client.status] ?? client.status}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function DashboardPage() {
  const [cards, setCards] = useState<{ label: string; value: string }[]>(
    TARJETAS.map((label) => ({ label, value: "…" })),
  );
  const [clients, setClients] = useState<Client[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void loadDashboard()
      .then((data) => {
        setCards([
          { label: "Clientes", value: String(data.clients) },
          { label: "Servicios activos", value: String(data.activos) },
          { label: "Por vencer", value: String(data.porVencer) },
          { label: "Vencidos", value: String(data.vencidos) },
          { label: "Alertas abiertas", value: String(data.alerts) },
          { label: "Ventas confirmadas", value: formatClp(data.ventas) },
        ]);
      })
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "No se pudo cargar el resumen.");
      });
    void loadClients()
      .then(setClients)
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "No se pudieron cargar los contratos.");
      });
  }, []);

  const pendientes = clients.filter((client) => client.status === "pendiente_pago");

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">Ventas = transferencias confirmadas. No es información del SII.</p>
        </div>
        <Link href="/crm/clientes" className="btn-accent">
          Ver clientes
        </Link>
      </div>
      {error ? <p className="mt-4 text-sm text-accent">{error}</p> : null}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <article key={card.label} className="border border-line bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{card.label}</p>
            <p className="mt-2 text-3xl font-extrabold text-navy">{card.value}</p>
          </article>
        ))}
      </div>
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <Lista title="Contratos recientes" clients={recientes(clients)} vacio="Todavía no hay contratos." />
        <Lista title="Pendientes de pago" clients={pendientes} vacio="No hay cobros pendientes." />
      </div>
    </div>
  );
}
