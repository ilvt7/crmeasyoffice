import { userFromToken } from "../crm";
import { bearer, send, type HttpContext } from "../http/context";
import { handleAccount } from "./account";
import { handleAuth } from "./auth";
import { handleClients, handlePublicClients } from "./clients";
import { handleDocuments } from "./documents";
import { handleHealth } from "./health";
import { handlePayments } from "./payments";
import { handleRut } from "./rut";
import { handleVehicles } from "./vehicles";

export async function dispatch(ctx: HttpContext) {
  if (await handleHealth(ctx)) return;
  if (await handleAuth(ctx)) return;
  if (await handlePublicClients(ctx)) return;
  if (await handlePayments(ctx)) return;
  if (await handleRut(ctx)) return;
  if (await handleVehicles(ctx)) return;

  const user = await userFromToken(bearer(ctx.req));
  if (!user) {
    send(ctx.req, ctx.res, 401, { error: "Sesión requerida." });
    return;
  }
  if (await handleAccount(ctx, user)) return;
  if (user.role === "cliente") {
    send(ctx.req, ctx.res, 403, { error: "Esta sesión solo ve sus contratos." });
    return;
  }
  if (await handleClients(ctx, user)) return;
  if (await handleDocuments(ctx, user)) return;
  send(ctx.req, ctx.res, 404, { error: "Ruta no encontrada." });
}
