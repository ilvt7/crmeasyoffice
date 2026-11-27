const MENSAJE_COBRO = "No se pudo completar el cobro en Webpay.";
const INTEGRACION_CODIGO = "597055555532";
const INTEGRACION_LLAVE = "579B532A7440BB0C9079DED94D31EA1615BACEB56610332264630D42D0A36B1C";

type Credenciales = { code: string; key: string; host: string };

type TransaccionCreada = { token?: string; url?: string };

type TransaccionConfirmada = {
  status?: string;
  response_code?: number;
  amount?: number;
  buy_order?: string;
};

export function webpayHabilitado() {
  return credenciales() !== null;
}

function credenciales(): Credenciales | null {
  const production = (process.env.WEBPAY_ENV ?? "integration").trim().toLowerCase() === "production";
  const code = process.env.WEBPAY_COMMERCE_CODE?.trim() ?? "";
  const key = process.env.WEBPAY_API_KEY?.trim() ?? "";
  if (production) {
    if (!code || !key) return null;
    return { code, key, host: "https://webpay3g.transbank.cl" };
  }
  return {
    code: code || INTEGRACION_CODIGO,
    key: key || INTEGRACION_LLAVE,
    host: "https://webpay3gint.transbank.cl",
  };
}

async function webpay(path: string, init?: RequestInit) {
  const acceso = credenciales();
  if (!acceso) throw new Error(MENSAJE_COBRO);
  const response = await fetch(`${acceso.host}${path}`, {
    ...init,
    headers: {
      "Tbk-Api-Key-Id": acceso.code,
      "Tbk-Api-Key-Secret": acceso.key,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(20000),
  });
  const body = (await response.json().catch(() => ({}))) as TransaccionCreada & TransaccionConfirmada;
  if (!response.ok) throw new Error(MENSAJE_COBRO);
  return body;
}

export async function crearTransaccion(input: { buyOrder: string; sessionId: string; amount: number; returnUrl: string }) {
  const created = await webpay("/rswebpaytransaction/api/webpay/v1.2/transactions", {
    method: "POST",
    body: JSON.stringify({
      buy_order: input.buyOrder,
      session_id: input.sessionId,
      amount: input.amount,
      return_url: input.returnUrl,
    }),
  });
  if (!created.token || !created.url) throw new Error(MENSAJE_COBRO);
  return { token: created.token, url: created.url };
}

export async function confirmarTransaccion(token: string) {
  return webpay(`/rswebpaytransaction/api/webpay/v1.2/transactions/${encodeURIComponent(token)}`, { method: "PUT" });
}
