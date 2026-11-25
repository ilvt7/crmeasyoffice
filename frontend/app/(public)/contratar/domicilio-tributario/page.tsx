"use client";

import { useRouter } from "next/navigation";
import { EnrolamientoForm } from "@/components/enrolamiento-form";
import { saveDraft } from "@/lib/mock/store";

export default function ContratarPage() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Easy Office</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Contratar</h1>
      <p className="mt-3 max-w-xl leading-7 text-muted">
        Elija un servicio del catálogo, un arriendo o ambos. El precio no se edita y la fecha de emisión es el día de
        hoy. El pago es por transferencia y un ejecutivo lo confirma. El RUT se puede escribir seguido, por ejemplo 123456785.
      </p>
      <div className="mt-8">
        <EnrolamientoForm
          mode="web"
          submitLabel="Revisar datos"
          onSubmit={(form) => {
            saveDraft(form);
            router.push("/contratar/domicilio-tributario/revisar");
          }}
        />
      </div>
    </div>
  );
}
