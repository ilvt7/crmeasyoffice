import { createServer } from "node:http";
import { enviarAvisosDomicilio } from "./crm";
import { initDb } from "./db/data-source";
import { seedIfEmpty } from "./db/seed";
import { applyCors } from "./http/context";
import { dispatch } from "./routes";

function msHastaLasNueveSantiago(ahora = new Date()) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Santiago",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(ahora);
  const valor = (tipo: string) => Number(partes.find((parte) => parte.type === tipo)?.value ?? "0");
  let hora = valor("hour");
  if (hora === 24) hora = 0;
  const segundos = hora * 3600 + valor("minute") * 60 + valor("second");
  const meta = 9 * 3600;
  const falta = segundos < meta ? meta - segundos : 24 * 3600 - (segundos - meta);
  return falta * 1000;
}

function correrAvisos() {
  void enviarAvisosDomicilio()
    .then(({ lines }) => {
      for (const line of lines) console.log(line);
    })
    .catch((error) => console.error(error));
}

function programarAvisos() {
  correrAvisos();
  const esperar = msHastaLasNueveSantiago();
  setTimeout(() => {
    correrAvisos();
    setInterval(correrAvisos, 24 * 60 * 60 * 1000);
  }, esperar);
}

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
      programarAvisos();
    });
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
