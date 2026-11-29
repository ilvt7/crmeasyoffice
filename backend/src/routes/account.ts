import { contratoPropio, contratosPropios, documentosPropios, operacionPropia } from "../crm";
import { send, type HttpContext, type SessionUser } from "../http/context";

export async function handleAccount({ req, res, url }: HttpContext, user: SessionUser) {
  if (user.role !== "cliente") return false;
  const path = url.pathname;
  if (req.method === "GET" && path === "/api/account/clients") {
    send(req, res, 200, await contratosPropios(user.email));
    return true;
  }
  const one = path.match(/^\/api\/account\/clients\/([^/]+)$/);
  if (req.method === "GET" && one) {
    const client = await contratoPropio(user.email, decodeURIComponent(one[1]));
    if (!client) {
      send(req, res, 404, { error: "No hay un contrato con ese correo." });
      return true;
    }
    send(req, res, 200, client);
    return true;
  }
  if (req.method === "GET" && path === "/api/account/documents") {
    send(req, res, 200, await documentosPropios(user.email, url.searchParams.get("clientId") ?? ""));
    return true;
  }
  if (req.method === "GET" && path === "/api/account/operation") {
    const operation = await operacionPropia(user.email, url.searchParams.get("clientId") ?? "");
    if (!operation) {
      send(req, res, 404, { error: "No hay un cobro para este contrato." });
      return true;
    }
    send(req, res, 200, operation);
    return true;
  }
  return false;
}
