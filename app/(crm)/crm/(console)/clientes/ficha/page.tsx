"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FichaDocumentos } from "@/components/ficha-documentos";
import { bankById, contratacionLabel, nombreLegible } from "@/lib/easyoffice/catalog";
import { etiquetaResponsable } from "@/lib/easyoffice/staff";
import type { AuditEvent, Client, StoredDocument } from "@/lib/mock/data";
import { assignResponsable, formatClp, getSession, loadAudit, loadClient, loadDocuments, loadStaff, logicalDelete, markTransferPaid, type Session, type StaffUser } from "@/lib/mock/store";

function FichaInner() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const [client, setClient] = useState<Client | undefined | null>(undefined);
  const [docs, setDocs] = useState<StoredDocument[]>([]);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [reason, setReason] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [staff, setStaff] = useState<StaffUser[]>([]);
  const [responsable, setResponsable] = useState("");
  const [assignError, setAssignError] = useState("");

  async function refresh(clientId: string) {
    const [row, documents, events] = await Promise.all([loadClient(clientId), loadDocuments(clientId), loadAudit(clientId)]);
    setClient(row ?? null);
    setResponsable(row?.owner || "");
    setDocs(documents);
    setAudit(events);
  }

  useEffect(() => {
    const current = getSession();
    setSession(current);
    if (current?.role === "admin") void loadStaff().then(setStaff).catch(() => setStaff([]));
    if (!id) {
      setClient(null);
      return;
    }
    void refresh(id);
  }, [id]);

  if (client === undefined) return <p className="text-muted">Cargando…</p>;
  if (!client) {
    return (
      <p>
        Cliente no encontrado. <Link href="/crm/clientes">Volver</Link>
      </p>
    );
  }

  const paid = client.status !== "pendiente_pago";

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-accent">{client.folio}</p>
      <h1 className="text-3xl font-extrabold">{client.legalName}</h1>
      <p className="text-muted">
        {client.kind === "empresa" ? "Empresa" : "Persona natural"} · {client.status.replaceAll("_", " ")} ·{" "}
        {etiquetaResponsable(client.owner, client.ownerName)}
      </p>
      {session?.role === "admin" ? (
        <form
          className="mt-4 flex flex-wrap items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setAssignError("");
            if (!responsable) {
              setAssignError("Elija un usuario activo del CRM.");
              return;
            }
            void assignResponsable(client.id, responsable)
              .then(() => refresh(client.id))
              .catch((cause: unknown) => setAssignError(cause instanceof Error ? cause.message : "No se pudo asignar."));
          }}
        >
          <label className="text-sm font-semibold">
            Responsable
            <select className="field mt-1" value={responsable} onChange={(event) => setResponsable(event.target.value)}>
              <option value="">Sin asignar</option>
              {staff.map((person) => (
                <option key={person.email} value={person.email}>
                  {person.name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn-accent" type="submit">
            Asignar
          </button>
          {assignError ? <p className="text-sm text-accent">{assignError}</p> : null}
        </form>
      ) : null}
      {!paid ? (
        <button
          type="button"
          className="btn-accent mt-4"
          onClick={() =>
            void markTransferPaid(client.id, session?.name || "Ejecutivo").then(() => refresh(client.id))
          }
        >
          Confirmar transferencia
        </button>
      ) : (
        <p className="mt-3 text-sm text-muted">Transferencia confirmada. Un segundo aviso no crea otra ficha.</p>
      )}
      <dl className="mt-8 grid gap-3 border border-line bg-white p-6 text-sm md:grid-cols-2">
        <Item k="RUT" v={client.rut} />
        <Item k="Mail" v={client.email} />
        <Item k="Celular" v={client.phone} />
        <Item k="Giro" v={client.giro || "—"} />
        {client.kind === "empresa" ? <Item k="Representante" v={client.representanteLegal || "—"} /> : null}
        {client.kind === "empresa" ? <Item k="RUT representante" v={client.rutRepresentante || "—"} /> : null}
        <Item k={client.kind === "persona_natural" ? "Domicilio" : "Domicilio representante"} v={client.domicilioRepresentante || "—"} />
        <Item k={client.kind === "persona_natural" ? "Comuna" : "Comuna representante"} v={client.comunaRepresentante || "—"} />
        <Item k="Sucursal" v={`${client.sucursalDireccion} · ${client.comunaSucursal}`} />
        <Item k="Rol propiedad" v={client.rolPropiedad || "—"} />
        <Item k="Contratación" v={contratacionLabel(client.contratacion)} />
        <Item k="Inicio" v={client.fechaInicio} />
        <Item k="Vencimiento" v={client.vencimiento} />
        <Item k="Duración" v={client.duracion || "—"} />
        <Item k="Banco" v={bankById(client.bancoId).label} />
        {client.kind === "empresa" ? <Item k="Escritura" v={client.fechaEscritura || "—"} /> : null}
        {client.kind === "empresa" ? <Item k="Sitio / notaría" v={client.sitioNotaria || "—"} /> : null}
        <Item k="Observaciones" v={client.notes || "—"} />
      </dl>
      {client.services.some((line) => line.name) ? (
        <div className="mt-4 grid gap-3">
          {client.services.filter((line) => line.name).map((line, index) => (
            <article key={`${line.name}-${index}`} className="border border-line bg-white p-4 text-sm">
              <p className="font-bold">
                Servicio {index + 1}: {nombreLegible(line.name)}
              </p>
              <p className="text-muted">
                {line.priceClp === null ? "Sin precio de catálogo" : `${formatClp(line.priceClp)} más IVA`} · {line.cycle || "sin ciclo"} ·{" "}
                {paid ? "vigente al confirmar pago" : "borrador hasta el pago"}
              </p>
              <p className="mt-2">{line.description}</p>
            </article>
          ))}
        </div>
      ) : null}
      <ArriendoFicha client={client} />
      {client.conflicts.length ? (
        <ul className="mt-4 space-y-2 text-sm">
          {client.conflicts.map((item) => (
            <li key={item} className="border border-line bg-white px-3 py-2">
              {item}
            </li>
          ))}
        </ul>
      ) : null}
      <FichaDocumentos
        client={client}
        documents={docs}
        user={session?.name || "CRM"}
        onChange={(update) => setDocs(update)}
      />
      <section className="mt-8 border border-line bg-white p-6">
        <h2 className="text-lg font-bold">Historial</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {audit.length === 0 ? <li className="text-muted">Sin movimientos en esta sesión.</li> : null}
          {audit.map((event, index) => (
            <li key={`${event.id}-${index}`}>
              {event.at.slice(0, 16).replace("T", " ")} · {event.user} · {event.action}
              {event.after ? ` · ${event.after}` : ""}
            </li>
          ))}
        </ul>
      </section>
      {session?.role === "admin" && client.active ? (
        <form
          className="mt-6 flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!reason.trim()) return;
            void logicalDelete(client.id, session.name, reason.trim()).then(() => refresh(client.id));
          }}
        >
          <input className="field max-w-sm" placeholder="Motivo de baja" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="border border-navy px-4 py-2 text-sm font-bold" type="submit">
            Baja lógica
          </button>
        </form>
      ) : null}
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

function ArriendoFicha({ client }: { client: Client }) {
  const vehiculo = client.arriendo?.vehiculo;
  const estacionamiento = client.arriendo?.estacionamiento;
  if (!vehiculo && !estacionamiento) return null;
  const bloques: { titulo: string; rows: [string, string][] }[] = [];
  if (vehiculo) {
    bloques.push({
      titulo: "Arriendo de vehículo",
      rows: [
        ["Marca", vehiculo.marca],
        ["Modelo", vehiculo.modelo],
        ["Año", vehiculo.anio],
        ["Patente", vehiculo.patente],
        ["Color", vehiculo.color],
        ["VIN", vehiculo.vin],
        ["Plazo", vehiculo.plazo],
        ["Término", vehiculo.fechaTermino],
        ["Día de pago", vehiculo.diaPago],
        ["Renta", vehiculo.renta],
      ],
    });
  }
  if (estacionamiento) {
    bloques.push({
      titulo: "Arriendo de estacionamiento",
      rows: [
        ["Número", estacionamiento.numero],
        ["Piso", estacionamiento.piso],
        ["Departamento", estacionamiento.departamento],
        ["Dirección", estacionamiento.direccion],
        ["Inscripción", estacionamiento.inscripcion],
        ["Meses de vigencia", estacionamiento.mesesVigencia],
        ["Meses de prórroga", estacionamiento.mesesProrroga],
        ["Renta", estacionamiento.renta],
      ],
    });
  }
  return (
    <div className="mt-4 grid gap-3">
      {bloques.map((bloque) => (
        <dl key={bloque.titulo} className="grid gap-3 border border-line bg-white p-6 text-sm md:grid-cols-2">
          <div className="md:col-span-2 font-bold">{bloque.titulo}</div>
          {bloque.rows.map(([label, value]) => (
            <Item key={`${bloque.titulo}-${label}`} k={label} v={value || "—"} />
          ))}
        </dl>
      ))}
    </div>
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
