# Easy Office

Sitio público y CRM. El frontend es un export estático de Next.js. La API escribe en MySQL de Aiven.

- Repo: https://github.com/ilvt7/crmeasyoffice
- Netlify: https://app.netlify.com/projects/crmeasyoffice/overview

Requiere Node.js 22+.

## Puertos

| Proceso | Carpeta | URL |
| --- | --- | --- |
| Frontend | `frontend/` | http://localhost:3000 |
| API | `backend/` | http://localhost:4000 |

El navegador llama a la API con `NEXT_PUBLIC_API_BASE` (`frontend/.env.local`). La API solo acepta el origen de `CORS_ORIGIN` (`backend/.env`, por defecto `http://localhost:3000`).

## Arranque

```bash
npm install
npm run dev
```

Eso levanta la API y el sitio juntos. Por separado:

```bash
npm run dev:api
npm run dev:web
```

Comprueba la API en http://localhost:4000/api/health.

- Contratar: http://localhost:3000/contratar/domicilio-tributario
- CRM: http://localhost:3000/crm/login

Si la API no responde, el sitio usa `localStorage` y, en el login del CRM, cualquier email y contraseña no vacíos.

## Base de datos

Copia `backend/.env.example` a `backend/.env` y completa `DB_PASSWORD`. El certificado CA de Aiven va en `backend/ca.pem` (`DB_SSL_CA`).

```bash
npm run db:seed
```

Usuarios de semilla:

- `admin@easyoffice.cl` / `Admin-2026`
- `maria.soto@easyoffice.cl` / `Ejecutivo-2026`

`npm run alerts` avisa el domicilio tributario a 30, 15 y 5 días. Sin SMTP el aviso queda en el CRM y el trabajo dice que el correo no está configurado.

El export de Netlify se genera con `npm run build` y queda en `frontend/out`.
