"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AlertItem } from "@/lib/mock/data";
import { getAlerts } from "@/lib/mock/store";

export default function AlertasPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  useEffect(() => {
    setAlerts(getAlerts());
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-extrabold">Alertas de vencimiento</h1>
      <p className="text-sm text-muted">Bandeja interna (60/30/15/7). Sin WhatsApp ni correo en etapa 1.</p>
      <ul className="mt-6 space-y-3">
        {alerts.map((a) => (
          <li key={a.id} className="border border-line bg-white p-5">
            <p className="text-xs font-bold uppercase text-accent">{a.daysBefore} días</p>
            <p className="font-semibold">{a.clientName}</p>
            <p className="text-sm text-muted">{a.message}</p>
            <Link href={`/crm/clientes/ficha?id=${a.clientId}`} className="mt-2 inline-block text-sm font-bold text-accent">
              Abrir ficha
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
