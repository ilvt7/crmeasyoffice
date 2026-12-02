const MENSAJE_COBRO = "No se pudo completar el cobro en Mercado Pago.";

export function tarjetaHabilitada() {
  return Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN?.trim());
}

type Preferencia = {
  init_point?: string;
  sandbox_init_point?: string;
};

type PagoMercado = {
  status?: string;
  external_reference?: string;
  transaction_amount?: number;
};

async function mercadoPago(path: string, init?: RequestInit) {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim() ?? "";
  const response = await fetch(`https://api.mercadopago.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(20000),
  });
  const body = (await response.json().catch(() => ({}))) as Preferencia & PagoMercado;
  if (!response.ok) throw new Error(MENSAJE_COBRO);
  return body;
}

export async function crearPreferencia(input: {
  amountClp: number;
  operationId: string;
  title: string;
  backUrl: string;
  failureUrl?: string;
}) {
  const preference = await mercadoPago("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items: [
        {
          title: input.title,
          quantity: 1,
          currency_id: "CLP",
          unit_price: input.amountClp,
        },
      ],
      external_reference: input.operationId,
      back_urls: {
        success: input.backUrl,
        pending: input.backUrl,
        failure: input.failureUrl ?? input.backUrl,
      },
      auto_return: "approved",
    }),
  });
  const url = preference.init_point || preference.sandbox_init_point;
  if (!url) throw new Error(MENSAJE_COBRO);
  return url;
}

export async function consultarPago(paymentId: string) {
  return mercadoPago(`/v1/payments/${encodeURIComponent(paymentId)}`);
}
