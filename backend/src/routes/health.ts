import { send, type HttpContext } from "../http/context";

export async function handleHealth({ req, res, url }: HttpContext) {
  if (req.method !== "GET" || url.pathname !== "/api/health") return false;
  send(req, res, 200, { ok: true });
  return true;
}
