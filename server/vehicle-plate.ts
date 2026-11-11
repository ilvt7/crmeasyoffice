import { normalizarPatente, patenteValida } from "../lib/easyoffice/patente";

export type FichaPatente = {
  marca: string;
  modelo: string;
  anio: string;
  color: string;
  vin: string;
};

export class PatenteError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type GetApiPlate = {
  data?: {
    color?: unknown;
    year?: unknown;
    vinNumber?: unknown;
    model?: {
      name?: unknown;
      brand?: { name?: unknown };
    };
  };
};

function texto(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" ? value.trim() : "";
}

export function modeloSinMarca(marca: string, modelo: string) {
  if (!marca || !modelo) return modelo;
  if (!modelo.toUpperCase().startsWith(marca.toUpperCase())) return modelo;
  return modelo.slice(marca.length).trim() || modelo;
}

export function fichaDesdeGetApi(payload: GetApiPlate): FichaPatente {
  const marca = texto(payload.data?.model?.brand?.name);
  const modelo = modeloSinMarca(marca, texto(payload.data?.model?.name));
  return {
    marca,
    modelo,
    anio: texto(payload.data?.year),
    color: texto(payload.data?.color),
    vin: texto(payload.data?.vinNumber),
  };
}

export async function consultarPatente(raw: string): Promise<FichaPatente> {
  const patente = normalizarPatente(raw);
  if (!patenteValida(patente)) {
    throw new PatenteError(422, "Patente inválida. Complete los datos a mano.");
  }
  const key = process.env.GETAPI_KEY?.trim();
  if (!key) {
    throw new PatenteError(503, "Consulta no configurada. Complete los datos a mano.");
  }
  let response: Response;
  try {
    response = await fetch(`https://chile.getapi.cl/v1/vehicles/plate/${encodeURIComponent(patente)}`, {
      headers: { "X-Api-Key": key },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new PatenteError(502, "No se pudo consultar la patente. Complete los datos a mano.");
  }
  if (response.status === 404) {
    throw new PatenteError(404, "No encontramos esa patente. Complete los datos a mano.");
  }
  if (response.status === 422) {
    throw new PatenteError(422, "Patente inválida. Complete los datos a mano.");
  }
  if (!response.ok) {
    throw new PatenteError(502, "No se pudo consultar la patente. Complete los datos a mano.");
  }
  const payload = (await response.json()) as GetApiPlate;
  return fichaDesdeGetApi(payload);
}
