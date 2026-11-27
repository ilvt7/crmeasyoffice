import { enviarAvisosDomicilio } from "../../backend/src/crm";
import { initDb } from "../../backend/src/db/data-source";
import { seedIfEmpty } from "../../backend/src/db/seed";

export default async () => {
  await initDb();
  await seedIfEmpty();
  const { lines } = await enviarAvisosDomicilio();
  return new Response(lines.join("\n") || "Sin avisos nuevos.");
};

export const config = { schedule: "0 12 * * *" };
