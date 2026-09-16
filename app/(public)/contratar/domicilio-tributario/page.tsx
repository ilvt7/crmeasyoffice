"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ClientKind, HireDraft } from "@/lib/mock/data";
import { saveDraft } from "@/lib/mock/store";
import { isValidEmail, isValidRut } from "@/lib/validate";

const empty: HireDraft = {
  kind: "persona_natural",
  rut: "",
  legalName: "",
  email: "",
  phone: "",
  address: "",
  comuna: "",
  region: "Metropolitana",
  taxAddress: "",
  notes: "",
};

export default function ContratarPage() {
  const router = useRouter();
  const [form, setForm] = useState<HireDraft>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function set<K extends keyof HireDraft>(key: K, value: HireDraft[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!isValidRut(form.rut)) next.rut = "RUT inválido (incluya dígito verificador).";
    if (!form.legalName.trim()) next.legalName = "Obligatorio.";
    if (!isValidEmail(form.email)) next.email = "Email inválido.";
    if (!form.phone.trim()) next.phone = "Obligatorio.";
    if (!form.address.trim()) next.address = "Obligatorio.";
    if (!form.comuna.trim()) next.comuna = "Obligatorio.";
    if (!form.taxAddress.trim()) next.taxAddress = "Obligatorio.";
    setErrors(next);
    if (Object.keys(next).length) return;
    saveDraft(form);
    router.push("/contratar/domicilio-tributario/revisar");
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-extrabold">Contratar domicilio tributario</h1>
      <p className="mt-2 text-muted">Completa tus antecedentes. El pago se simula en el siguiente paso. Ejemplo de RUT válido: 12.345.678-5</p>
      <form onSubmit={onSubmit} className="mt-8 grid gap-4">
        <label className="text-sm font-semibold">
          Tipo de cliente
          <select
            className="field mt-1"
            value={form.kind}
            onChange={(e) => set("kind", e.target.value as ClientKind)}
          >
            <option value="persona_natural">Persona natural</option>
            <option value="empresa">Empresa</option>
          </select>
        </label>
        <Field label="RUT" value={form.rut} error={errors.rut} onChange={(v) => set("rut", v)} placeholder="12.345.678-5" />
        <Field
          label={form.kind === "empresa" ? "Razón social" : "Nombre completo"}
          value={form.legalName}
          error={errors.legalName}
          onChange={(v) => set("legalName", v)}
        />
        <Field label="Email" value={form.email} error={errors.email} onChange={(v) => set("email", v)} />
        <Field label="Teléfono" value={form.phone} error={errors.phone} onChange={(v) => set("phone", v)} />
        <Field label="Dirección de contacto" value={form.address} error={errors.address} onChange={(v) => set("address", v)} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Comuna" value={form.comuna} error={errors.comuna} onChange={(v) => set("comuna", v)} />
          <Field label="Región" value={form.region} onChange={(v) => set("region", v)} />
        </div>
        <Field
          label="Dirección del domicilio tributario"
          value={form.taxAddress}
          error={errors.taxAddress}
          onChange={(v) => set("taxAddress", v)}
        />
        <label className="text-sm font-semibold">
          Observaciones
          <textarea className="field mt-1 min-h-24" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </label>
        <button type="submit" className="btn-accent mt-2 w-fit">
          Revisar datos
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
}) {
  return (
    <label className="text-sm font-semibold">
      {label}
      <input
        className="field mt-1"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? <span className="mt-1 block text-xs font-normal text-accent">{error}</span> : null}
    </label>
  );
}
