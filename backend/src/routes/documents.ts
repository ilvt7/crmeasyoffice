import type { StoredDocument } from "@easyoffice/domain";
import { listDocuments, saveDocument, setDocumentStatus } from "../crm";
import { readBody, send, type HttpContext, type SessionUser } from "../http/context";

export async function handleDocuments({ req, res, url }: HttpContext, user: SessionUser) {
  if (req.method === "GET" && url.pathname === "/api/documents") {
    send(req, res, 200, await listDocuments(url.searchParams.get("clientId") ?? ""));
    return true;
  }
  if (req.method === "POST" && url.pathname === "/api/documents") {
    const body = (await readBody(req)) as unknown as StoredDocument;
    send(req, res, 200, await saveDocument(body));
    return true;
  }
  const docStatus = url.pathname.match(/^\/api\/documents\/([^/]+)\/status$/);
  if (docStatus && req.method === "POST") {
    const body = await readBody(req);
    send(req, res, 200, await setDocumentStatus(docStatus[1], body.status as StoredDocument["status"], String(body.user ?? user.name)));
    return true;
  }
  return false;
}
