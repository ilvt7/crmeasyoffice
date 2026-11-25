"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { etiquetaResponsable } from "@/lib/easyoffice/staff";
import type { Client } from "@/lib/mock/data";
import { loadClients } from "@/lib/mock/store";

export default function ClientesPage() {
  const [q, setQ] = useState("");
  const [clients, setClients] = useState<Client[]>([]);

  useEffect(() => {
    const refresh = () => {
      void loadClients().then(setClients);
    };
    refresh();
    window.addEventListener("eo-store", refresh);
    return () => window.removeEventListener("eo-store", refresh);
  }, []);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return clients;
    return clients.filter((c) =>
      [c.rut, c.legalName, c.email, c.phone, c.folio, ...c.services.map((s) => s.name)].join(" ").toLowerCase().includes(t),
    );
  }, [clients, q]);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Clientes</h1>
          <p className="text-sm text-muted">Búsqueda por RUT, nombre, email, teléfono o folio.</p>
        </div>
        <Link href="/crm/clientes/nuevo" className="btn-accent">
          Nuevo cliente
        </Link>
      </div>
      <input
        className="field mt-6 max-w-md"
        placeholder="Buscar…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="mt-4 overflow-x-auto border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-navy text-white">
            <tr>
              <th className="px-3 py-3">Folio</th>
              <th className="px-3 py-3">RUT</th>
              <th className="px-3 py-3">Nombre</th>
              <th className="px-3 py-3">Responsable</th>
              <th className="px-3 py-3">Estado</th>
              <th className="px-3 py-3">Vence</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id} className="border-t border-line">
                <td className="px-3 py-3">
                  <Link className="font-semibold text-accent" href={`/crm/clientes/ficha?id=${c.id}`}>
                    {c.folio}
                  </Link>
                </td>
                <td className="px-3 py-3">{c.rut}</td>
                <td className="px-3 py-3">{c.legalName}</td>
                <td className="px-3 py-3">{etiquetaResponsable(c.owner, c.ownerName)}</td>
                <td className="px-3 py-3">{c.status.replace("_", " ")}</td>
                <td className="px-3 py-3">{c.vencimiento || c.endAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
