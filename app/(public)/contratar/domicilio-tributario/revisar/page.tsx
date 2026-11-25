"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { bankById, catalogByName, codigoContratacion, contratacionLabel, nombreLegible, PAYMENT_EMAIL } from "@/lib/easyoffice/catalog";
import { addMonths, amountOf, pinEmision, vigenciaTexto } from "@/lib/easyoffice/rules";
import type { Enrolamiento } from "@/lib/mock/data";
import { enroll, formatClp, getDraft, saveHireResult } from "@/lib/mock/store";

export default function RevisarPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<Enrolamiento | null | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(getDraft());
  }, []);

  if (draft === undefined) return <p className="p-16 text-center text-muted">Cargando…</p>;
  if (!draft) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p>No hay un formulario pendiente.</p>
        <Link href="/contratar/domicilio-tributario" className="btn-accent mt-6">
          Volver al formulario
        </Link>
      </div>
    );
  }

  const emitido = pinEmision(draft);
  const detalle: [string, string][] = [
    ...(emitido.incluyeServicio
      ? emitido.services
          .filter((line) => line.name)
          .map((line, index) => {
            const meses = catalogByName(line.name)?.vigenciaMeses ?? 0;
            const fin = meses > 0 ? addMonths(emitido.fechaInicio, meses) : "";
            return [
              `Servicio ${index + 1}`,
              `${nombreLegible(line.name)} · ${line.priceClp === null ? "sin precio" : formatClp(line.priceClp)} más IVA · ${line.cycle} · ${vigenciaTexto(line.name)}${fin ? ` Vence el ${fin}.` : ""}`,
            ] as [string, string];
          })
      : []),
    ...(emitido.incluyeVehiculo
      ? ([
          ["Vehículo", `${emitido.vehiculo.marca} ${emitido.vehiculo.modelo} ${emitido.vehiculo.patente}`],
          ["Plazo del vehículo", `${emitido.vehiculo.plazo} meses`],
          ["Término del vehículo", emitido.vehiculo.fechaTermino],
          ["Renta del vehículo", emitido.vehiculo.renta],
        ] as [string, string][])
      : []),
    ...(emitido.incluyeEstacionamiento
      ? ([
          ["Estacionamiento", `Nº ${emitido.estacionamiento.numero}, piso ${emitido.estacionamiento.piso}`],
          [
            "Vigencia del estacionamiento",
            `${emitido.estacionamiento.mesesVigencia} meses, hasta ${addMonths(emitido.fechaInicio, Number(emitido.estacionamiento.mesesVigencia)) || "sin fecha"}`,
          ],
          ["Prórroga", `${emitido.estacionamiento.mesesProrroga} meses`],
          ["Renta del estacionamiento", emitido.estacionamiento.renta],
        ] as [string, string][])
      : []),
  ];
  const rows: [string, string][] = [
    ["Contratación", contratacionLabel(codigoContratacion(emitido)) || "Sin contratación"],
    ["Tipo de cliente", emitido.kind === "empresa" ? "Empresa" : "Persona natural"],
    [emitido.kind === "persona_natural" ? "Nombre" : "Razón social", emitido.legalName],
    ["RUT", emitido.rut],
    ...(emitido.kind === "empresa" ? ([["Representante", emitido.representanteLegal || "-"]] as [string, string][]) : []),
    ["Mail", emitido.email],
    ["Celular", emitido.phone],
    ["Fecha de emisión", emitido.fechaInicio],
    ["Vigencia de servicios", emitido.incluyeServicio ? emitido.duracion : "-"],
    ["Banco", bankById(emitido.bancoId).label],
    ...detalle,
  ];

  async function confirm() {
    setError("");
    try {
      const result = await enroll(draft!, {
        origin: "web",
        owner: "",
        reference: `web:${draft!.rut}:${draft!.fechaInicio}`,
      });
      saveHireResult(result);
      router.push("/contratar/resultado");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo registrar.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <h1 className="text-3xl font-extrabold">Revisar y confirmar</h1>
      <p className="mt-2 text-muted">
        Total {formatClp(amountOf(draft))}. La fecha de emisión es hoy y no se modifica desde aquí. La ficha queda
        pendiente de pago hasta que Easy Office confirme la transferencia a {bankById(draft.bancoId).label}. Avise a{" "}
        {PAYMENT_EMAIL}.
      </p>
      <dl className="mt-8 divide-y divide-line border border-line bg-white">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-3 gap-2 px-4 py-3 text-sm">
            <dt className="font-semibold">{label}</dt>
            <dd className="col-span-2 text-muted">{value}</dd>
          </div>
        ))}
      </dl>
      {error ? <p className="mt-4 text-sm text-accent">{error}</p> : null}
      <div className="mt-8 flex gap-4">
        <Link href="/contratar/domicilio-tributario" className="border border-navy px-5 py-3 text-sm font-bold uppercase tracking-wider">
          Editar
        </Link>
        <button type="button" className="btn-accent" onClick={() => void confirm()}>
          Registrar solicitud
        </button>
      </div>
    </div>
  );
}
