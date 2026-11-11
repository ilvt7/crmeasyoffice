"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EnrolamientoForm } from "@/components/enrolamiento-form";
import { enroll, getSession } from "@/lib/mock/store";

export default function NuevoClientePage() {
  const router = useRouter();
  const [error, setError] = useState("");

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-extrabold">Nuevo cliente</h1>
      <p className="mt-1 text-sm text-muted">
        Primero elija servicio o el tipo de arriendo. El folio de sucursal se asigna al guardar. El ejecutivo no elimina registros.
      </p>
      {error ? <p className="mt-3 text-sm text-accent">{error}</p> : null}
      <div className="mt-6">
        <EnrolamientoForm
          mode="crm"
          submitLabel="Ingresar cliente"
          onSubmit={async (form) => {
            setError("");
            try {
              const session = getSession();
              const result = await enroll(form, {
                origin: "crm",
                owner: session?.name || "Ejecutivo",
                reference: `crm:${form.rut}:${form.fechaInicio}:${Date.now()}`,
              });
              router.push(`/crm/clientes/ficha?id=${result.client.id}`);
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : "No se pudo guardar.");
            }
          }}
        />
      </div>
    </div>
  );
}
