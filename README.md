# Easy Office — prototipo etapa 1

Sitio público + CRM mock. **Sin backend, Oracle ni integraciones.**

- Repo: https://github.com/ilvt7/crmeasyoffice
- Netlify: https://app.netlify.com/projects/crmeasyoffice/overview
- Diseño: identidad inspirada en Buskey (no se copia el theme de Envato)

## Local

Requiere Node.js 22+.

```bash
npm install
npm run dev
```

Abre http://localhost:3000

- Contratar: `/contratar/domicilio-tributario` (RUT chileno válido)
- CRM: `/crm/login` — cualquier email y contraseña no vacíos
- Datos: `localStorage` (se pueden borrar en DevTools)

## Qué no hay en esta etapa

`app/api`, TypeORM, Auth.js, Transbank, firma electrónica, PDF.

Ver `../plano/capas-tecnologicas.md`.
