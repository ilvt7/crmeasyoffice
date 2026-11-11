"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatClp, loadDashboard } from "@/lib/mock/store";

export default function DashboardPage() {
  const [cards, setCards] = useState<{ label: string; value: string | number }[]>([]);

  useEffect(() => {
    void loadDashboard().then((data) => {
      setCards([
        { label: "Clientes", value: data.clients },
        { label: "Servicios activos", value: data.activos },
        { label: "Por vencer", value: data.porVencer },
        { label: "Vencidos", value: data.vencidos },
        { label: "Alertas abiertas", value: data.alerts },
        { label: "Ventas confirmadas", value: formatClp(data.ventas) },
      ]);
    });
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-extrabold">Dashboard</h1>
      <p className="mt-1 text-sm text-muted">
        Ventas = transferencias confirmadas. No es información del SII.
      </p>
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
