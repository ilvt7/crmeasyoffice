import { createServer } from "node:http";
import { initDb } from "./db/data-source";
import { seedIfEmpty } from "./db/seed";
import { applyCors } from "./http/context";
import { dispatch } from "./routes";

const port = Number(process.env.PORT ?? 4000);

initDb()
  .then(() => seedIfEmpty())
  .then(() => {
    createServer((req, res) => {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "OPTIONS") {
        applyCors(req, res);
        res.writeHead(204);
        res.end();
        return;
      }
      void dispatch({ req, res, url }).catch((error) => {
        if (res.headersSent) return;
        applyCors(req, res);
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: error instanceof Error ? error.message : "Error" }));
      });
    }).listen(port, () => {
      console.log(`CRM API en http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
