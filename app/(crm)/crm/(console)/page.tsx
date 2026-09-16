"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAlerts, getClients } from "@/lib/mock/store";
import type { Client } from "@/lib/mock/data";

export default function DashboardPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [alerts, setAlerts] = useState(0);

  useEffect(() => {
    setClients(getClients());
    setAlerts(getAlerts().length);
  }, []);

  const activos = clients.filter((c) => c.status === "activo").length;
  const vencer = clients.filter((c) => c.status === "por_vencer").length;
  const vencidos = clients.filter((c) => c.status === "vencido").length;

  const cards = [
    { label: "Clientes", value: clients.length },
    { label: "Servicios activos", value: activos },
    { label: "Por vencer", value: vencer },
    { label: "Vencidos", value: vencidos },
    { label: "Alertas abiertas", value: alerts },
    { label: "Ventas (mock)", value: "—" },
  ];

  return (
    <div>
      <h1 className="text-3xl font-extrabold">Dashboard</h1>
      <p className="mt-1 text-sm text-muted">Indicadores de demostración. No hay conciliación de pagos ni SII.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <article key={c.label} className="border border-line bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{c.label}</p>
            <p className="mt-2 text-3xl font-extrabold text-navy">{c.value}</p>
          </article>
        ))}
      </div>
      <Link href="/crm/clientes" className="btn-accent mt-8">
        Ver clientes
      </Link>
    </div>
  );
}
