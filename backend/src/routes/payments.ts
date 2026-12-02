import type { IncomingMessage, ServerResponse } from "node:http";
import { cobroDelCliente, confirmarCobroTarjeta, crearCobroTarjeta, confirmarCobroWebpay, crearCobroWebpay, entregaDocumento, estadoCobroWebpay, userFromToken } from "../crm";
import { bearer, readBody, send, sitioPublico, type HttpContext } from "../http/context";
import { tarjetaHabilitada } from "../mercadopago";
import { webpayHabilitado } from "../webpay";

const SIN_TARJETA = "Cobro con tarjeta no habilitado. Puede pagar por transferencia.";
const SIN_WEBPAY = "Cobro con Webpay no habilitado. Puede pagar por transferencia.";
const SIN_CUENTA = "Debe entrar con el correo del contrato antes de pagar.";

async function clienteDelCobro(req: IncomingMessage, operationId: string) {
  const user = await userFromToken(bearer(req));
  if (!user || user.role !== "cliente") return false;
  return cobroDelCliente(operationId, user.email);
}

function origenApi(req: IncomingMessage) {
  const forwarded = req.headers["x-forwarded-proto"];
  const proto = typeof forwarded === "string" && forwarded.split(",")[0]?.trim() ? forwarded.split(",")[0].trim() : "http";
  const forwardedHost = req.headers["x-forwarded-host"];
  const host =
    (typeof forwardedHost === "string" ? forwardedHost.split(",")[0]?.trim() : "") || req.headers.host || "localhost:4000";
  return `${proto}://${host}`;
}

function redirect(res: ServerResponse, location: string) {
  res.writeHead(302, { Location: location });
  res.end();
}

async function readForm(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  return new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
}

export async function handlePayments({ req, res, url }: HttpContext) {
  const path = url.pathname;

  if ((req.method === "GET" || req.method === "POST") && path === "/api/payments/webpay/return") {
    const form = req.method === "POST" ? await readForm(req) : url.searchParams;
    const tokenWs = form.get("token_ws") ?? "";
    const anulado = form.get("TBK_TOKEN") ?? "";
    let estado = "rechazado";
    if (tokenWs && !anulado && webpayHabilitado()) {
      try {
        const pago = await confirmarCobroWebpay(tokenWs);
        if (pago.confirmed) estado = "aprobado";
      } catch {
        estado = "rechazado";
      }
    }
    redirect(res, `${sitioPublico()}/contratar/resultado?medio=webpay&estado=${estado}`);
    return true;
  }

  if (req.method === "GET" && path === "/api/payments/webpay") {
    send(req, res, 200, { enabled: webpayHabilitado() });
    return true;
  }

  if (req.method === "POST" && path === "/api/payments/webpay") {
    if (!webpayHabilitado()) {
      send(req, res, 503, { error: SIN_WEBPAY });
      return true;
    }
    const body = await readBody(req);
    const operationId = String(body.operationId ?? "");
    if (!(await clienteDelCobro(req, operationId))) {
      send(req, res, 401, { error: SIN_CUENTA });
      return true;
    }
    const cobro = await crearCobroWebpay(operationId, `${origenApi(req)}/api/payments/webpay/return`);
    send(req, res, 200, cobro);
    return true;
  }

  if (req.method === "GET" && path === "/api/payments/entrega") {
    send(req, res, 200, await entregaDocumento({
      operationId: url.searchParams.get("operationId") ?? "",
      folio: url.searchParams.get("folio") ?? "",
      rut: url.searchParams.get("rut") ?? "",
    }));
    return true;
  }

  if (req.method === "GET" && path === "/api/payments/webpay/status") {
    send(req, res, 200, await estadoCobroWebpay(url.searchParams.get("operationId") ?? ""));
    return true;
  }

  if (req.method === "GET" && path === "/api/payments/card") {
    send(req, res, 200, { enabled: tarjetaHabilitada() });
    return true;
  }

  if (req.method === "POST" && path === "/api/payments/card") {
    if (!tarjetaHabilitada()) {
      send(req, res, 503, { error: SIN_TARJETA });
      return true;
    }
    const body = await readBody(req);
    const operationId = String(body.operationId ?? "");
    if (!(await clienteDelCobro(req, operationId))) {
      send(req, res, 401, { error: SIN_CUENTA });
      return true;
    }
    send(req, res, 200, await crearCobroTarjeta(operationId));
    return true;
  }

  if (req.method === "GET" && path === "/api/payments/card/confirm") {
    const paymentId = url.searchParams.get("payment_id") ?? "";
    if (!paymentId) {
      send(req, res, 400, { error: "Falta el pago." });
      return true;
    }
    if (!tarjetaHabilitada()) {
      send(req, res, 503, { error: SIN_TARJETA });
      return true;
    }
    send(req, res, 200, await confirmarCobroTarjeta(paymentId));
    return true;
  }

  if (req.method === "POST" && path === "/api/payments/card/notify") {
    if (!tarjetaHabilitada()) {
      send(req, res, 200, { ok: true });
      return true;
    }
    const body = await readBody(req);
    const data = body.data as { id?: string } | undefined;
    const paymentId = String(data?.id ?? url.searchParams.get("id") ?? "");
    if (paymentId && url.searchParams.get("topic") !== "merchant_order") {
      await confirmarCobroTarjeta(paymentId);
    }
    send(req, res, 200, { ok: true });
    return true;
  }

  return false;
}
