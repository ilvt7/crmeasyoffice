import { send, type HttpContext } from "../http/context";
import { consultarRut, RutError } from "../rut-sii";

export async function handleRut({ req, res, url }: HttpContext) {
  if (req.method !== "GET" || url.pathname !== "/api/rut") return false;
  try {
    send(req, res, 200, await consultarRut(url.searchParams.get("rut") ?? ""));
  } catch (error) {
    const status = error instanceof RutError ? error.status : 502;
    const message =
      error instanceof Error
        ? error.message
        : "No se pudo consultar el RUT en el SII. No se puede guardar hasta que la consulta responda.";
    send(req, res, status, { error: message });
  }
  return true;
}
