# Easy Office — fase 2

Sitio público y CRM. Netlify sigue publicando el export estático (`out/`) y guarda los datos en el navegador. Con MySQL en Aiven, las mismas pantallas escriben en la base.

- Repo: https://github.com/ilvt7/crmeasyoffice
- Netlify: https://app.netlify.com/projects/crmeasyoffice/overview

## Local (navegador)

Requiere Node.js 22+.

```bash
npm install
npm run dev
```

Abre http://localhost:3000

- Contratar: `/contratar/domicilio-tributario` (RUT válido, p. ej. `12.345.678-5`)
- CRM sin la API: cualquier email y contraseña no vacíos
- Datos: `localStorage`

## Local (MySQL en Aiven)

Copia `.env.example` a `.env` y completa `DB_PASSWORD`. Descarga el certificado CA del servicio en la consola de Aiven y guárdalo como `ca.pem` (lo apunta `DB_SSL_CA`).

```bash
npm install
npm run db:seed
npm run server
```

La API queda en http://localhost:4000. En desarrollo el sitio la detecta sola. Usuarios de semilla:

- `admin@easyoffice.cl` / `Admin-2026`
- `maria.soto@easyoffice.cl` / `Ejecutivo-2026`

`npm run alerts` avisa el domicilio tributario a 30, 15 y 5 días. Sin SMTP el aviso queda en el CRM y el trabajo dice que el correo no está configurado.
