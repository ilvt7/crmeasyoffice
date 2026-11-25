import { enviarAvisosDomicilio } from "../crm";
import { AppDataSource, initDb } from "../db/data-source";
import { seedIfEmpty } from "../db/seed";

initDb()
  .then(() => seedIfEmpty())
  .then(() => enviarAvisosDomicilio())
  .then(async ({ alerts, lines }) => {
    console.log(`Alertas America/Santiago: ${alerts.length}`);
    for (const alert of alerts) console.log(`- ${alert.daysBefore} días · ${alert.clientName} · ${alert.message}`);
    for (const line of lines) console.log(line);
    await AppDataSource.destroy();
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });