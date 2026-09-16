"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ClientKind } from "@/lib/mock/data";
import { addClient } from "@/lib/mock/store";
import { isValidEmail, isValidRut } from "@/lib/validate";

export default function NuevoClientePage() {
  const router = useRouter();
  const [kind, setKind] = useState<ClientKind>("persona_natural");
  const [rut, setRut] = useState("");
  const [legalName, setLegalName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [comuna, setComuna] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="max-w-xl">
      <h1 className="text-3xl font-extrabold">Nuevo cliente</h1>
      <p className="mt-1 text-sm text-muted">Se guarda en localStorage. El ejecutivo no elimina registros.</p>
      <form
        className="mt-6 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!isValidRut(rut)) return setError("RUT inválido.");
          if (!legalName.trim()) return setError("Nombre obligatorio.");
          if (email && !isValidEmail(email)) return setError("Email inválido.");
          const start = new Date();
          const end = new Date(start);
          end.setFullYear(end.getFullYear() + 1);
          const created = addClient({
            kind,
            rut,
            legalName,
            email,
            phone,
            address,
            comuna,
            region: "Metropolitana",
            taxAddress: address,
            notes: "",
            startAt: start.toISOString().slice(0, 10),
            endAt: end.toISOString().slice(0, 10),
            owner: "Ejecutivo mock",
            status: "activo",
          });
          router.push(`/crm/clientes/ficha?id=${created.id}`);
        }}
      >
        <select className="field" value={kind} onChange={(e) => setKind(e.target.value as ClientKind)}>
          <option value="persona_natural">Persona natural</option>
          <option value="empresa">Empresa</option>
        </select>
        <input className="field" placeholder="RUT" value={rut} onChange={(e) => setRut(e.target.value)} />
        <input className="field" placeholder="Nombre / razón social" value={legalName} onChange={(e) => setLegalName(e.target.value)} />
        <input className="field" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="field" placeholder="Teléfono" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="field" placeholder="Dirección" value={address} onChange={(e) => setAddress(e.target.value)} />
        <input className="field" placeholder="Comuna" value={comuna} onChange={(e) => setComuna(e.target.value)} />
        {error ? <p className="text-sm text-accent">{error}</p> : null}
        <button className="btn-accent w-fit" type="submit">
          Guardar
        </button>
      </form>
    </div>
  );
}
