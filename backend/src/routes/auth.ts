import { crearCuenta, login } from "../crm";
import { readBody, send, type HttpContext } from "../http/context";

export async function handleAuth({ req, res, url }: HttpContext) {
  if (req.method !== "POST") return false;
  if (url.pathname === "/api/login") {
    const body = await readBody(req);
    send(req, res, 200, await login(String(body.email ?? ""), String(body.password ?? "")));
    return true;
  }
  if (url.pathname === "/api/cuenta") {
    const body = await readBody(req);
    send(req, res, 200, await crearCuenta(String(body.email ?? ""), String(body.password ?? "")));
    return true;
  }
  return false;
}
