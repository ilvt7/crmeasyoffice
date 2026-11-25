import { isValidRut, normalizeRut } from "@easyoffice/domain";

export type FichaRut = {
  razonSocial: string;
  nombreOculto: boolean;
  inicioActividades: boolean;
};

export class RutError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type RespuestaSii = {
  data?: {
    razon_social?: unknown;
    inicio_actividades?: unknown;
  };
  razon_social?: unknown;
  inicio_actividades?: unknown;
};

function texto(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function rutParaConsulta(value: string) {
  const compacto = normalizeRut(value);
  if (!isValidRut(compacto)) return "";
  return `${compacto.slice(0, -1)}-${compacto.slice(-1)}`;
}

export function nombreOculto(razonSocial: string) {
  return razonSocial.replace(/\*/g, "").trim().length === 0;
}

export function fichaDesdeSii(payload: RespuestaSii): FichaRut {
  const razonSocial = texto(payload.data?.razon_social ?? payload.razon_social);
  return {
    razonSocial,
    nombreOculto: nombreOculto(razonSocial),
    inicioActividades: Boolean(payload.data?.inicio_actividades ?? payload.inicio_actividades),
  };
}

export async function consultarRut(raw: string): Promise<FichaRut> {
  const rut = rutParaConsulta(raw);
  if (!rut) throw new RutError(422, "RUT inválido.");
  const token = process.env.APIGATEWAY_TOKEN?.trim();
  if (!token) throw new RutError(503, "Consulta no configurada. Complete los datos a mano.");
  let response: Response;
  try {
    response = await fetch(
      `https://app.apigateway.cl/api/v2/sii/contribuyentes/situacion_tributaria/tercero/${encodeURIComponent(rut)}`,
      {
        headers: { Authorization: `Token ${token}` },
        signal: AbortSignal.timeout(20000),
      },
    );
  } catch {
    throw new RutError(502, "No se pudo consultar el RUT en el SII. No se puede guardar hasta que la consulta responda.");
  }
  if (response.status === 404) throw new RutError(404, "Este RUT no está en el SII.");
  if (response.status === 400 || response.status === 422) throw new RutError(422, "RUT inválido.");
  if (!response.ok) throw new RutError(502, "No se pudo consultar el RUT en el SII. No se puede guardar hasta que la consulta responda.");
  const payload = (await response.json()) as RespuestaSii;
  return fichaDesdeSii(payload);
}
