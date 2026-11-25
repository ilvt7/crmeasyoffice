import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { Enrolamiento, StoredDocument } from "../lib/easyoffice/types";
import {
  assignOwner,
  confirmTransfer,
  dashboard,
  deactivate,
  enroll,
  getClient,
  listAlerts,
  listAudit,
  listClients,
  listDocuments,
  listUsers,
  login,
  saveDocument,
  setDocumentStatus,
  userFromToken,
} from "./crm";
import { initDb } from "./db/data-source";
import { seedIfEmpty } from "./db/seed";
import { consultarRut, RutError } from "./rut-sii";
import { consultarPatente, PatenteError } from "./vehicle-plate";

const port = Number(process.env.PORT ?? 4000);

function send(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  });
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
}

function bearer(req: IncomingMessage) {
  const header = req.headers.authorization ?? "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  if (req.method === "OPTIONS") {
    send(res, 204, {});
    return;
  }
  const url = new URL(req.url ?? "/", "http://localhost");
  const path = url.pathname;
  try {
    if (req.method === "GET" && path === "/api/health") {
      send(res, 200, { ok: true });
      return;
    }
    if (req.method === "POST" && path === "/api/login") {
      const body = await readBody(req);
      send(res, 200, await login(String(body.email ?? ""), String(body.password ?? "")));
      return;
    }
    if (req.method === "POST" && path === "/api/clients") {
      const body = await readBody(req);
      const meta = body.meta as { origin?: string; reference?: string };
      const origin = meta?.origin === "crm" ? "crm" : "web";
      let owner = "";
      if (origin === "crm") {
        const session = await userFromToken(bearer(req));
        if (!session) {
          send(res, 401, { error: "Sesión requerida." });
          return;
        }
        owner = session.email;
      }
      send(res, 200, await enroll(body.input as Enrolamiento, { origin, owner, reference: String(meta?.reference ?? "") }));
      return;
    }
    if (req.method === "GET" && path === "/api/rut") {
      try {
        send(res, 200, await consultarRut(url.searchParams.get("rut") ?? ""));
      } catch (error) {
        const status = error instanceof RutError ? error.status : 502;
        const message = error instanceof Error ? error.message : "No se pudo consultar el RUT en el SII. No se puede guardar hasta que la consulta responda.";
        send(res, status, { error: message });
      }
      return;
    }
    if (req.method === "GET" && path === "/api/vehicles/plate") {
      try {
        send(res, 200, await consultarPatente(url.searchParams.get("patente") ?? ""));
      } catch (error) {
        const status = error instanceof PatenteError ? error.status : 502;
        const message = error instanceof Error ? error.message : "No se pudo consultar la patente. Complete los datos a mano.";
        send(res, status, { error: message });
      }
      return;
    }

    const user = await userFromToken(bearer(req));
    if (!user) {
      send(res, 401, { error: "Sesión requerida." });
      return;
    }

    if (req.method === "GET" && path === "/api/clients") {
      send(res, 200, await listClients());
      return;
    }
    if (req.method === "GET" && path === "/api/users") {
      send(res, 200, await listUsers());
      return;
    }
    if (req.method === "GET" && path === "/api/alerts") {
      send(res, 200, await listAlerts());
      return;
    }
    if (req.method === "GET" && path === "/api/dashboard") {
      send(res, 200, await dashboard());
      return;
    }
    if (req.method === "GET" && path === "/api/audit") {
      send(res, 200, await listAudit(url.searchParams.get("clientId") ?? ""));
      return;
    }
    if (req.method === "GET" && path === "/api/documents") {
      send(res, 200, await listDocuments(url.searchParams.get("clientId") ?? ""));
      return;
    }

    const clientMatch = path.match(/^\/api\/clients\/([^/]+)(?:\/(confirm-payment|deactivate|assign))?$/);
    if (clientMatch && req.method === "GET" && !clientMatch[2]) {
      send(res, 200, await getClient(clientMatch[1]));
      return;
    }
    if (clientMatch && req.method === "POST" && clientMatch[2] === "assign") {
      if (user.role !== "admin") {
        send(res, 403, { error: "Solo un administrador puede cambiar el responsable." });
        return;
      }
      const body = await readBody(req);
      const assigned = await assignOwner(clientMatch[1], String(body.email ?? ""), user);
      if (!assigned) {
        send(res, 404, { error: "Cliente no encontrado." });
        return;
      }
      send(res, 200, assigned);
      return;
    }
    if (clientMatch && req.method === "POST" && clientMatch[2] === "confirm-payment") {
      const body = await readBody(req);
      send(res, 200, await confirmTransfer(clientMatch[1], String(body.user ?? user.name)));
      return;
    }
    if (clientMatch && req.method === "POST" && clientMatch[2] === "deactivate") {
      if (user.role !== "admin") {
        send(res, 403, { error: "Solo un administrador puede dar de baja." });
        return;
      }
      const body = await readBody(req);
      send(res, 200, await deactivate(clientMatch[1], user.name, String(body.reason ?? "")));
      return;
    }
    if (req.method === "POST" && path === "/api/documents") {
      const body = (await readBody(req)) as unknown as StoredDocument;
      send(res, 200, await saveDocument(body));
      return;
    }
    const docStatus = path.match(/^\/api\/documents\/([^/]+)\/status$/);
    if (docStatus && req.method === "POST") {
      const body = await readBody(req);
      send(res, 200, await setDocumentStatus(docStatus[1], body.status as StoredDocument["status"], String(body.user ?? user.name)));
      return;
    }
    send(res, 404, { error: "Ruta no encontrada." });
  } catch (error) {
    send(res, 400, { error: error instanceof Error ? error.message : "Error" });
  }
}

initDb()
  .then(() => seedIfEmpty())
  .then(() => {
    createServer((req, res) => {
      void handle(req, res);
    }).listen(port, () => {
      console.log(`CRM API en http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
