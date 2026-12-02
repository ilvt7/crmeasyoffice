import type { IncomingMessage, ServerResponse } from "node:http";

export type HttpContext = {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
};

export type SessionUser = {
  email: string;
  name: string;
  role: "admin" | "ejecutivo" | "cliente";
};

const allowedOrigins = () =>
  (process.env.CORS_ORIGIN ?? "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

function sinBarra(url: string) {
  return url.replace(/\/$/, "");
}

/** URL a la que vuelve el navegador tras el pago. En Netlify `URL` es el sitio publicado. */
export function sitioPublico() {
  const explicita = process.env.SITE_URL?.trim();
  if (explicita) return sinBarra(explicita);
  const netlify = process.env.URL?.trim();
  if (netlify) return sinBarra(netlify);
  const https = allowedOrigins().find((origin) => origin.startsWith("https://"));
  if (https) return sinBarra(https);
  return "http://localhost:3000";
}

export function applyCors(req: IncomingMessage, res: ServerResponse) {
  const origin = req.headers.origin;
  if (typeof origin !== "string" || !allowedOrigins().includes(origin)) return;
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
}

export function send(req: IncomingMessage, res: ServerResponse, status: number, body: unknown) {
  applyCors(req, res);
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

export async function readBody(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
}

export function bearer(req: IncomingMessage) {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}
