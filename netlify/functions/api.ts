import type { IncomingMessage, ServerResponse } from "node:http";
import { initDb } from "../../backend/src/db/data-source";
import { seedIfEmpty } from "../../backend/src/db/seed";
import { applyCors } from "../../backend/src/http/context";
import { dispatch } from "../../backend/src/routes";

let lista = false;

function ruta(request: Request) {
  const directa = new URL(request.url);
  if (directa.pathname.startsWith("/api/")) return directa;
  const forwarded = request.headers.get("x-forwarded-uri") || request.headers.get("x-original-url") || "";
  if (forwarded.startsWith("/api/")) return new URL(forwarded, directa.origin);
  return directa;
}

async function preparar() {
  if (lista) return;
  await initDb();
  await seedIfEmpty();
  lista = true;
}

function pedido(request: Request, raw: Buffer) {
  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key] = value;
  });
  return {
    method: request.method,
    headers,
    async *[Symbol.asyncIterator]() {
      if (raw.length) yield raw;
    },
  } as unknown as IncomingMessage;
}

function respuesta() {
  const headers = new Headers();
  let status = 200;
  let body = "";
  const res = {
    headersSent: false,
    statusCode: 200,
    setHeader(name: string, value: string) {
      headers.set(name, value);
    },
    writeHead(code: number, second?: string | Record<string, string | number | string[]>, third?: Record<string, string | number | string[]>) {
      status = code;
      this.statusCode = code;
      this.headersSent = true;
      const extra = typeof second === "object" && second ? second : third;
      if (extra) {
        for (const [key, value] of Object.entries(extra)) headers.set(key, Array.isArray(value) ? value.join(", ") : String(value));
      }
      return this;
    },
    end(chunk?: string) {
      this.headersSent = true;
      if (chunk) body = chunk;
    },
  };
  return {
    res: res as unknown as ServerResponse,
    done: () => new Response(body || null, { status, headers }),
  };
}

export default async (request: Request) => {
  const url = ruta(request);
  if (request.method === "OPTIONS") {
    const raw = Buffer.alloc(0);
    const req = pedido(request, raw);
    const out = respuesta();
    applyCors(req, out.res);
    out.res.writeHead(204);
    out.res.end();
    return out.done();
  }
  if (url.pathname !== "/api/health") await preparar();
  const raw = Buffer.from(await request.arrayBuffer());
  const req = pedido(request, raw);
  const out = respuesta();
  try {
    await dispatch({ req, res: out.res, url });
  } catch (error) {
    if (!out.res.headersSent) {
      applyCors(req, out.res);
      out.res.writeHead(400, { "Content-Type": "application/json" });
      out.res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Error" }));
    }
  }
  return out.done();
};
