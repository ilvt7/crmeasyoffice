import { listAlerts } from "../crm";
import { AppDataSource, initDb } from "../db/data-source";
import { seedIfEmpty } from "../db/seed";

initDb()
  .then(() => seedIfEmpty())
  .then(() => listAlerts())
  .then(async (alerts) => {
    console.log(`Alertas America/Santiago: ${alerts.length}`);
    for (const alert of alerts) console.log(`- ${alert.daysBefore} días · ${alert.clientName} · ${alert.message}`);
    await AppDataSource.destroy();
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
