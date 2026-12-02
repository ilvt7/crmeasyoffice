import type { Enrolamiento } from "@easyoffice/domain";
import {
  assignOwner,
  cambiarRol,
  confirmTransfer,
  crearUsuario,
  dashboard,
  deactivate,
  enroll,
  getClient,
  listAlerts,
  listAudit,
  listClients,
  listUsers,
  userFromToken,
} from "../crm";
import { bearer, readBody, send, type HttpContext, type SessionUser } from "../http/context";

export async function handlePublicClients({ req, res, url }: HttpContext) {
  if (req.method !== "POST" || url.pathname !== "/api/clients") return false;
  const body = await readBody(req);
  const meta = body.meta as { origin?: string; reference?: string };
  const origin = meta?.origin === "crm" ? "crm" : "web";
  let owner = "";
  if (origin === "crm") {
    const session = await userFromToken(bearer(req));
    if (!session || session.role === "cliente") {
      send(req, res, 401, { error: "Sesión requerida." });
      return true;
    }
    owner = session.email;
  }
  if (origin === "web") {
    const session = await userFromToken(bearer(req));
    const email = String((body.input as Enrolamiento | undefined)?.email ?? "").trim().toLowerCase();
    if (!session || session.role !== "cliente" || session.email.trim().toLowerCase() !== email) {
      send(req, res, 401, { error: "Debe entrar con el correo del contrato antes de pagar." });
      return true;
    }
  }
  send(
    req,
    res,
    200,
    await enroll(body.input as Enrolamiento, {
      origin,
      owner,
      reference: String(meta?.reference ?? ""),
    }),
  );
  return true;
}

export async function handleClients({ req, res, url }: HttpContext, user: SessionUser) {
  const path = url.pathname;
  if (req.method === "GET" && path === "/api/clients") {
    send(req, res, 200, await listClients());
    return true;
  }
  if (req.method === "GET" && path === "/api/users") {
    send(req, res, 200, await listUsers());
    return true;
  }
  if (req.method === "POST" && path === "/api/users") {
    if (user.role !== "admin") {
      send(req, res, 403, { error: "Solo un administrador administra usuarios." });
      return true;
    }
    const body = await readBody(req);
    send(
      req,
      res,
      200,
      await crearUsuario(
        {
          name: String(body.name ?? ""),
          email: String(body.email ?? ""),
          password: String(body.password ?? ""),
          role: String(body.role ?? ""),
        },
        user.email,
      ),
    );
    return true;
  }
  if (req.method === "POST" && path === "/api/users/role") {
    if (user.role !== "admin") {
      send(req, res, 403, { error: "Solo un administrador administra usuarios." });
      return true;
    }
    const body = await readBody(req);
    send(req, res, 200, await cambiarRol(String(body.email ?? ""), String(body.role ?? ""), user.email));
    return true;
  }
  if (req.method === "GET" && path === "/api/alerts") {
    send(req, res, 200, await listAlerts());
    return true;
  }
  if (req.method === "GET" && path === "/api/dashboard") {
    send(req, res, 200, await dashboard());
    return true;
  }
  if (req.method === "GET" && path === "/api/audit") {
    send(req, res, 200, await listAudit(url.searchParams.get("clientId") ?? ""));
    return true;
  }

  const clientMatch = path.match(/^\/api\/clients\/([^/]+)(?:\/(confirm-payment|deactivate|assign))?$/);
  if (!clientMatch) return false;
  if (req.method === "GET" && !clientMatch[2]) {
    send(req, res, 200, await getClient(clientMatch[1]));
    return true;
  }
  if (req.method === "POST" && clientMatch[2] === "assign") {
    if (user.role !== "admin") {
      send(req, res, 403, { error: "Solo un administrador puede cambiar el responsable." });
      return true;
    }
    const body = await readBody(req);
    const assigned = await assignOwner(clientMatch[1], String(body.email ?? ""), user);
    if (!assigned) {
      send(req, res, 404, { error: "Cliente no encontrado." });
      return true;
    }
    send(req, res, 200, assigned);
    return true;
  }
  if (req.method === "POST" && clientMatch[2] === "confirm-payment") {
    const body = await readBody(req);
    send(req, res, 200, await confirmTransfer(clientMatch[1], String(body.user ?? user.name)));
    return true;
  }
  if (req.method === "POST" && clientMatch[2] === "deactivate") {
    if (user.role !== "admin") {
      send(req, res, 403, { error: "Solo un administrador puede dar de baja." });
      return true;
    }
    const body = await readBody(req);
    send(req, res, 200, await deactivate(clientMatch[1], user.name, String(body.reason ?? "")));
    return true;
  }
  return false;
}
