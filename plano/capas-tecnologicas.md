# Capas tecnológicas — Easy Office

Tres piezas, no una sola app y no microservicios. Código en [GitHub](https://github.com/ilvt7/crmeasyoffice). El sitio público lo publica [Netlify crmeasyoffice](https://app.netlify.com/projects/crmeasyoffice/overview). La API y MySQL no corren en Netlify.

| Pieza | Carpeta | Puerto | Qué es |
|---|---|---|---|
| Frontend | `frontend/` | 3000 | Next.js, export estático. Pantallas públicas y CRM. |
| API | `backend/` | 4000 | Node. Login, fichas, documentos, RUT y patente. |
| Dominio | `packages/domain` | — | Catálogo, reglas, tipos y fichas de muestra. Lo importan el sitio y la API. |

La base en uso es MySQL de Aiven, vía [backend/src/db/data-source.ts](../backend/src/db/data-source.ts) y [backend/src/db/entities.ts](../backend/src/db/entities.ts).

## Capas

1. **Presentación** — `frontend/app/(public)/`, `frontend/app/(crm)/` — React, Tailwind.
2. **Entrega HTTP** — `backend/src/routes/` — health, login, clientes, documentos, RUT y patente. Puerto 4000. CORS solo hacia `http://localhost:3000` en local.
3. **Aplicación** — `backend/src/crm.ts` — altas, pagos, bajas, auditoría.
4. **Dominio** — `packages/domain` — precios, RUT, estados, vigencias. No importa Next ni TypeORM.
5. **Persistencia** — `backend/src/db/` — TypeORM + MySQL Aiven.
6. **Integraciones** — consulta de RUT, patente, correo y PDF en el navegador (`frontend/lib/documents/`).

Regla: el dominio no importa Next ni la base. La UI no habla con TypeORM. El precio sale del catálogo del dominio; el navegador no lo fija.

Si el sitio no alcanza `http://localhost:4000`, guarda en `localStorage`. En Netlify no se define `NEXT_PUBLIC_API_BASE`, así que el sitio publicado sigue con los datos del navegador.

## Etapas

| Etapa | Qué se entrega |
|---|---|
| **1** | Prototipo de pantallas. Sigue disponible como respaldo en el navegador. |
| **2 (actual)** | Sitio y API separados. Dominio compartido. MySQL en Aiven. Semilla y job de alertas en el backend. |
| 3 | Dominio + casos de uso ya viven en `packages/domain` y `backend/src/crm.ts`. |
| 4 | CRM conectado a Aiven cuando la API está encendida. |
| 5 | Pago por transferencia; el ejecutivo confirma el abono. |
| 6 | PDF en el navegador y firma de prueba en la ficha. |

## Alcance que ya se navega

- Sitio público y CRM.
- Contratar domicilio tributario: formulario, revisión y resultado.
- Login del CRM, dashboard, clientes, ficha y alertas.

Ver [backlog-mvp.md](backlog-mvp.md) y [flujos-domicilio-tributario.md](flujos-domicilio-tributario.md).
