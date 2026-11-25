import { send, type HttpContext } from "../http/context";
import { consultarPatente, PatenteError } from "../vehicle-plate";

export async function handleVehicles({ req, res, url }: HttpContext) {
  if (req.method !== "GET" || url.pathname !== "/api/vehicles/plate") return false;
  try {
    send(req, res, 200, await consultarPatente(url.searchParams.get("patente") ?? ""));
  } catch (error) {
    const status = error instanceof PatenteError ? error.status : 502;
    const message = error instanceof Error ? error.message : "No se pudo consultar la patente. Complete los datos a mano.";
    send(req, res, status, { error: message });
  }
  return true;
}
