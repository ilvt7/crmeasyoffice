import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DataSource } from "typeorm";
import {
  AuditEntity,
  ClientEntity,
  DetalleVentaEntity,
  DocumentEntity,
  ProductoEntity,
  ProveedorEntity,
  RoleEntity,
  SessionEntity,
  UserEntity,
  VentaEntity,
} from "./entities";

const envPath = resolve(process.cwd(), ".env");
if (existsSync(envPath)) process.loadEnvFile(envPath);

function mysqlSsl() {
  const caFile = process.env.DB_SSL_CA;
  if (!caFile) return undefined;
  let raw: string;
  if (caFile.includes("BEGIN CERTIFICATE")) raw = caFile.replace(/\\n/g, "\n");
  else if (caFile.startsWith(".") || caFile.includes("/") || caFile.includes("\\")) {
    raw = readFileSync(resolve(process.cwd(), caFile), "utf8");
  } else raw = Buffer.from(caFile, "base64").toString("utf8");
  return {
    ca: raw,
    rejectUnauthorized: true,
  };
}

export const AppDataSource = new DataSource({
  type: "mysql",
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME ?? "crmeasyoffice",
  charset: "utf8mb4",
  connectTimeout: 30000,
  ssl: mysqlSsl(),
  entities: [
    RoleEntity,
    UserEntity,
    SessionEntity,
    ProveedorEntity,
    ProductoEntity,
    ClientEntity,
    VentaEntity,
    DetalleVentaEntity,
    AuditEntity,
    DocumentEntity,
  ],
  synchronize: true,
  logging: false,
});

export async function initDb() {
  if (!AppDataSource.isInitialized) await AppDataSource.initialize();
  return AppDataSource;
}
