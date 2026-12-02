"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState, type FormEvent } from "react";
import { bankById, PAYMENT_EMAIL, type Client, type HireResult } from "@easyoffice/domain";
import { arriendoPdf, downloadPdf } from "@/lib/documents/arriendo";
import { contratoServiciosPdf } from "@/lib/documents/contrato";
import { DOCUMENTO_PENDIENTE } from "@/lib/documents/pago";
import { clearDraft, confirmarPagoTarjeta, consultarEntrega, cuentaDelContrato, estadoPagoWebpay, getHireResult, iniciarPagoTarjeta, iniciarPagoWebpay, tarjetaDisponible, webpayDisponible } from "@/lib/mock/store";

export default function ResultadoPage() {
  const [result, setResult] = useState<HireResult | null>(null);
  const [tarjeta, setTarjeta] = useState<"none" | "webpay" | "mercadopago" | "pending">("none");
  const [entregado, setEntregado] = useState<Client | null>(null);
  const [folio, setFolio] = useState("");
  const [rut, setRut] = useState("");
  const [consulta, setConsulta] = useState("");
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const [rechazo, setRechazo] = useState(false);
  const [medioCobro, setMedioCobro] = useState<"webpay" | "mercadopago" | "">("");
  const [conCuenta, setConCuenta] = useState(false);

  useLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const medio = params.get("medio") === "mercadopago" ? "mercadopago" : params.get("medio") === "webpay" ? "webpay" : "";
    const rechazoUrl =
      params.get("estado") === "rechazado" ||
      params.get("status") === "rejected" ||
      params.get("collection_status") === "rejected";
    if (!rechazoUrl) return;
    setRechazo(true);
    setMedioCobro(medio || "webpay");
  }, []);

  useEffect(() => {
    const hire = getHireResult();
    setResult(hire);
    setConCuenta(cuentaDelContrato(hire?.client.email ?? ""));
    setFolio(hire?.client.folio ?? "");
    setRut(hire?.client.rut ?? "");
    clearDraft();
    const params = new URLSearchParams(window.location.search);
    const medio = params.get("medio") === "mercadopago" ? "mercadopago" : params.get("medio") === "webpay" ? "webpay" : "";
    const rechazoUrl =
      params.get("estado") === "rechazado" ||
      params.get("status") === "rejected" ||
      params.get("collection_status") === "rejected";
    if (rechazoUrl) {
      setRechazo(true);
      setMedioCobro(medio || "webpay");
    }
    const paymentId = params.get("payment_id");
    if (paymentId) {
      void confirmarPagoTarjeta(paymentId)
        .then(async (pago) => {
          if (!pago.confirmed || !hire?.operation.id) {
            setRechazo(true);
            setMedioCobro("mercadopago");
            setTarjeta("pending");
            return;
          }
          setRechazo(false);
          const entrega = await consultarEntrega({ operationId: hire.operation.id });
          setTarjeta("mercadopago");
          if (entrega.confirmed && entrega.client) setEntregado(entrega.client);
        })
        .catch(() => setTarjeta("pending"));
      return;
    }
    if (medio !== "webpay" || !hire?.operation.id) return;
    void estadoPagoWebpay(hire.operation.id)
      .then(async (pago) => {
        if (!pago.confirmed || !hire.operation.id) {
          setRechazo(true);
          setMedioCobro("webpay");
          setTarjeta("pending");
          return;
        }
        setRechazo(false);
        const entrega = await consultarEntrega({ operationId: hire.operation.id });
        setTarjeta("webpay");
        if (entrega.confirmed && entrega.client) setEntregado(entrega.client);
      })
      .catch(() => setTarjeta("pending"));
  }, []);

  const bank = bankById(result?.client.bancoId || entregado?.bancoId || "banco-estado");
  const conTarjeta = tarjeta === "webpay" || tarjeta === "mercadopago";
  const listo = conTarjeta || Boolean(entregado);
  const conServicio = Boolean(entregado?.services.some((line) => line.name));
  const cobroRechazado = rechazo && !listo;
  const pasarela = medioCobro === "mercadopago" ? "Mercado Pago" : "Webpay";
  const folioVisible = result?.client.folio || entregado?.folio || "";

  async function descargar(kind: "contrato" | "vehiculo" | "estacionamiento") {
    if (!entregado) return;
    setError("");
    try {
      if (kind === "contrato") {
        downloadPdf(await contratoServiciosPdf(entregado), `${entregado.folio}-contrato.pdf`);
        return;
      }
      const tipo = kind === "vehiculo" ? "arriendo_vehiculo" : "arriendo_estacionamiento";
      downloadPdf(await arriendoPdf(entregado, tipo), `${entregado.folio}-${kind}.pdf`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo entregar el documento.");
    }
  }

  function faltaCuenta() {
    if (cuentaDelContrato(result?.client.email ?? "")) return false;
    setConCuenta(false);
    setError("Debe entrar con el correo del contrato antes de pagar.");
    return true;
  }

  async function payWebpay() {
    if (!result?.operation.id || faltaCuenta()) return;
    setError("");
    setAviso("");
    try {
      if (!(await webpayDisponible())) {
        setAviso("Cobro con Webpay no habilitado. Puede pagar por transferencia.");
        return;
      }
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

  async function payCard() {
    if (!result?.operation.id || faltaCuenta()) return;
    setError("");
    setAviso("");
    try {
      if (!(await tarjetaDisponible())) {
        setAviso("Cobro con tarjeta no habilitado. Puede pagar por transferencia.");
        return;
      }
      const pago = await iniciarPagoTarjeta(result.operation.id);
      window.location.href = pago.url;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo iniciar el pago con tarjeta.");
    }
  }

  async function buscar(event: FormEvent) {
    event.preventDefault();
    setConsulta("");
    setError("");
    setEntregado(null);
    try {
      const entrega = await consultarEntrega({ folio, rut });
      if (!entrega.confirmed || !entrega.client) {
        setConsulta(DOCUMENTO_PENDIENTE);
        return;
      }
      setEntregado(entrega.client);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo consultar el pago.");
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
        {cobroRechazado ? "Cobro no autorizado" : conTarjeta ? "Pago con tarjeta aprobado" : entregado ? "Pago confirmado" : "Transferencia pendiente"}
      </p>
      <h1 className="mt-3 text-4xl font-extrabold">
        {cobroRechazado ? "Pago rechazado" : listo ? "Pago confirmado" : "Solicitud registrada"}
      </h1>
      {cobroRechazado ? (
        <div className="mt-6 border border-line bg-soft px-6 py-5 text-left">
          <p className="text-base text-navy">
            {pasarela} no autorizó la transacción. No se realizó ningún cargo a la tarjeta.
            {folioVisible ? ` La solicitud ${folioVisible} sigue pendiente.` : " La solicitud sigue pendiente de pago."}
          </p>
          <p className="mt-3 text-sm text-muted">
            El servicio se activa solo cuando el pago queda confirmado. Puede intentar el cobro otra vez.
          </p>
          <p className="mt-3 text-sm text-navy">
            {`${bank.detail.charAt(0).toUpperCase()}${bank.detail.slice(1)}.`} Envíe el comprobante a {PAYMENT_EMAIL}.
          </p>
        </div>
      ) : (
        <p className="mt-4 text-muted">
          {result
            ? `Folio ${result.client.folio}. ${result.created ? "Se creó la ficha." : "El RUT ya tenía ficha y no se duplicó."}`
            : entregado
              ? `Folio ${entregado.folio}.`
              : "La ficha quedó pendiente de pago."}{" "}
          {entregado
            ? "El pago está confirmado. Ya puede descargar el documento con firma electrónica."
            : tarjeta === "webpay"
              ? "Webpay autorizó el pago con tarjeta. Ya puede descargar el documento con firma electrónica."
              : tarjeta === "mercadopago"
                ? "Mercado Pago aprobó el pago con tarjeta. Ya puede descargar el documento con firma electrónica."
                : `Transfiera a ${bank.label} y envíe el comprobante a ${PAYMENT_EMAIL}. El documento con firma electrónica se entrega cuando un ejecutivo confirma el abono.`}
        </p>
      )}
      {result?.conflicts.length ? (
        <ul className="mt-6 space-y-2 text-left text-sm text-muted">
          {result.conflicts.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      {listo || cobroRechazado ? null : <p className="mt-4 text-sm text-muted">{bank.detail}</p>}
      {entregado ? (
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {conServicio ? (
            <button type="button" className="btn-accent" onClick={() => void descargar("contrato")}>
              Descargar contrato
            </button>
          ) : null}
          {entregado.arriendo?.vehiculo ? (
            <button type="button" className="border border-navy px-5 py-3 text-sm font-bold" onClick={() => void descargar("vehiculo")}>
              Descargar arriendo de vehículo
            </button>
          ) : null}
          {entregado.arriendo?.estacionamiento ? (
            <button type="button" className="border border-navy px-5 py-3 text-sm font-bold" onClick={() => void descargar("estacionamiento")}>
              Descargar arriendo de estacionamiento
            </button>
          ) : null}
        </div>
      ) : null}
      {listo ? null : (
        <form className="mx-auto mt-8 grid max-w-md gap-3 text-left" onSubmit={(event) => void buscar(event)}>
          {result?.operation.id && !conCuenta ? (
            <p>
              Para pagar debe tener una cuenta con el correo del contrato.{" "}
              <Link href={`/cuenta/crear?next=${encodeURIComponent("/contratar/resultado")}&email=${encodeURIComponent(result.client.email ?? "")}`} className="font-semibold text-accent">
                Crear cuenta
              </Link>
              {" · "}
              <Link href={`/cuenta/login?next=${encodeURIComponent("/contratar/resultado")}&email=${encodeURIComponent(result.client.email ?? "")}`} className="font-semibold text-accent">
                Entrar
              </Link>
            </p>
          ) : null}
          {result?.operation.id && conCuenta ? (
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn-accent" onClick={() => void payWebpay()}>
                {cobroRechazado ? "Reintentar con Webpay" : "Pagar con Webpay"}
              </button>
              <button type="button" className="border border-navy px-5 py-3 text-sm font-bold" onClick={() => void payCard()}>
                {cobroRechazado ? "Reintentar con Mercado Pago" : "Pagar con Mercado Pago"}
              </button>
            </div>
          ) : null}
          <p className="text-sm text-muted">
            {cobroRechazado
              ? "Si el nuevo intento no se completa, la transferencia sigue disponible. Consulte con el folio y el RUT cuando el abono esté confirmado."
              : "Cuando el abono esté confirmado, consulte con el folio y el RUT para descargar el documento."}
          </p>
          <label className="text-sm font-semibold">
            Folio
            <input className="field mt-1 cursor-default bg-soft text-muted" value={folio} readOnly required />
          </label>
          <label className="text-sm font-semibold">
            RUT
            <input className="field mt-1" value={rut} onChange={(event) => setRut(event.target.value)} required />
          </label>
          <button type="submit" className="btn-accent w-fit">
            Consultar pago
          </button>
          {consulta ? <p className="text-sm text-muted">{consulta}</p> : null}
        </form>
      )}
      {aviso ? <p className="mt-4 text-sm text-muted">{aviso}</p> : null}
      {error ? <p className="mt-4 text-sm text-accent">{error}</p> : null}
      <div className="mt-8 flex justify-center gap-4">
        <Link href="/cuenta" className="btn-accent">
          Ver mis contratos
        </Link>
        <Link href="/" className="border border-navy px-5 py-3 text-sm font-bold uppercase tracking-wider">
          Inicio
        </Link>
      </div>
    </div>
  );
}
