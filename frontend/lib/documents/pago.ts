import type { Client } from "@easyoffice/domain";

export const DOCUMENTO_PENDIENTE = "El documento con firma electrónica se entrega después de confirmar el pago.";

export function exigirPago(client: Client) {
  if (client.status === "pendiente_pago") throw new Error(DOCUMENTO_PENDIENTE);
}
