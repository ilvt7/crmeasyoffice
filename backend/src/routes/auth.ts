import { login } from "../crm";
import { readBody, send, type HttpContext } from "../http/context";

export async function handleAuth({ req, res, url }: HttpContext) {
  if (req.method !== "POST" || url.pathname !== "/api/login") return false;
  const body = await readBody(req);
  send(req, res, 200, await login(String(body.email ?? ""), String(body.password ?? "")));
  return true;
}
