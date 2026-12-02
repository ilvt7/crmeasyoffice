"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  addMonths,
  amountOf,
  bankById,
  catalogByName,
  codigoContratacion,
  contratacionLabel,
  nombreLegible,
  PAYMENT_EMAIL,
  pinEmision,
  vigenciaTexto,
  type Enrolamiento,
} from "@easyoffice/domain";
import {
  cuentaDelContrato,
  enroll,
  formatClp,
  getDraft,
  iniciarPagoTarjeta,
  iniciarPagoWebpay,
  saveHireResult,
  tarjetaDisponible,
  webpayDisponible,
} from "@/lib/mock/store";

export default function RevisarPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<Enrolamiento | null | undefined>(undefined);
  const [error, setError] = useState("");
  const [tarjeta, setTarjeta] = useState("");
  const [conCuenta, setConCuenta] = useState(false);

  useEffect(() => {
    const pendiente = getDraft();
    setDraft(pendiente);
    setConCuenta(cuentaDelContrato(pendiente?.email ?? ""));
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
    ["Email", emitido.email],
    ["Celular", emitido.phone],
    ["Fecha de emisión", emitido.fechaInicio],
    ["Vigencia de servicios", emitido.incluyeServicio ? emitido.duracion : "-"],
    ["Banco", bankById(emitido.bancoId).label],
    ...detalle,
  ];

  async function registrar() {
    return enroll(draft!, {
      origin: "web",
      owner: "",
      reference: `web:${draft!.rut}:${draft!.fechaInicio}`,
    });
  }

  async function confirm() {
    setError("");
    setTarjeta("");
    try {
      const result = await registrar();
      saveHireResult(result);
      router.push("/contratar/resultado");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo registrar.");
    }
  }

  async function payCard() {
    setError("");
    setTarjeta("");
    try {
      if (!(await tarjetaDisponible())) {
        setTarjeta("Cobro con tarjeta no habilitado. Puede pagar por transferencia.");
        return;
      }
      const result = await registrar();
      saveHireResult(result);
      const pago = await iniciarPagoTarjeta(result.operation.id);
      window.location.href = pago.url;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar el pago con tarjeta.");
    }
  }

  async function payWebpay() {
    setError("");
    setTarjeta("");
    try {
      if (!(await webpayDisponible())) {
        setTarjeta("Cobro con Webpay no habilitado. Puede pagar por transferencia.");
        return;
      }
      const result = await registrar();
      saveHireResult(result);
      const pago = await iniciarPagoWebpay(result.operation.id);
      const form = document.createElement("form");
      form.method = "POST";
      form.action = pago.url;
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = "token_ws";
      input.value = pago.token;
      form.appendChild(input);
      document.body.appendChild(form);
      form.submit();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar el pago con Webpay.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <h1 className="text-3xl font-extrabold">Revisar y confirmar</h1>
      <p className="mt-2 text-muted">
        Total {formatClp(amountOf(draft))}. La fecha de emisión es hoy y no se modifica desde aquí. Puede pagar con
        transferencia a {bankById(draft.bancoId).label}, con tarjeta en Webpay o con tarjeta en Mercado Pago. La
        transferencia queda pendiente hasta que un ejecutivo la confirme. Avise a {PAYMENT_EMAIL}.
      </p>
      <dl className="mt-8 divide-y divide-line border border-line bg-white">
        {rows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-3 gap-2 px-4 py-3 text-sm">
            <dt className="font-semibold">{label}</dt>
            <dd className="col-span-2 text-muted">{value}</dd>
          </div>
        ))}
      </dl>
      {conCuenta ? null : (
        <div className="mt-6 border border-line bg-soft px-4 py-4 text-sm">
          <p>Para pagar debe tener una cuenta con el correo del contrato.</p>
          <p className="mt-3 flex flex-wrap gap-4">
            <Link
              href={`/cuenta/crear?next=${encodeURIComponent("/contratar/domicilio-tributario/revisar")}&email=${encodeURIComponent(emitido.email)}`}
              className="font-semibold text-accent"
            >
              Crear cuenta
            </Link>
            <Link
              href={`/cuenta/login?next=${encodeURIComponent("/contratar/domicilio-tributario/revisar")}&email=${encodeURIComponent(emitido.email)}`}
              className="font-semibold text-accent"
            >
              Entrar
            </Link>
          </p>
        </div>
      )}
      {error ? <p className="mt-4 text-sm text-accent">{error}</p> : null}
      {tarjeta ? <p className="mt-4 text-sm text-muted">{tarjeta}</p> : null}
      <div className="mt-8 flex flex-wrap gap-4">
        <Link href="/contratar/domicilio-tributario" className="border border-navy px-5 py-3 text-sm font-bold uppercase tracking-wider">
          Editar
        </Link>
        <button type="button" className="btn-accent" onClick={() => void confirm()}>
          Pagar con transferencia
        </button>
        <button type="button" className="border border-navy px-5 py-3 text-sm font-bold" onClick={() => void payWebpay()}>
          Pagar con Webpay
        </button>
        <button type="button" className="border border-navy px-5 py-3 text-sm font-bold" onClick={() => void payCard()}>
          Pagar con Mercado Pago
        </button>
      </div>
    </div>
  );
}
