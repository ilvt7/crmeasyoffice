# Planos — Easy Office CRM + E-commerce

Documentos de diseño del capstone. Fuente de negocio: `CRM EASY OFFICE.docx` en la raíz del proyecto.

Estructura en uso: `frontend/` en el puerto 3000, `backend/` en el puerto 4000 y `packages/domain` compartido. Netlify publica solo el sitio (`frontend/out`). Los datos de la API están en MySQL de Aiven.

| Archivo | Contenido |
|---|---|
| [capas-tecnologicas.md](capas-tecnologicas.md) | Frontend :3000, API :4000 y dominio compartido |
| [analisis-crm-easy-office.md](analisis-crm-easy-office.md) | Alcance, riesgos, stack Next.js + Oracle, MVP |
| [flujos-domicilio-tributario.md](flujos-domicilio-tributario.md) | Flujos, estados y pantallas del piloto |
| [modelo-datos-oracle.md](modelo-datos-oracle.md) | Esquema Oracle: ficha del Excel unida al pedido (proveedor, producto, venta y detalle) |
| [rbac-auditoria.md](rbac-auditoria.md) | Roles, permisos y auditoría append-only |
| [integraciones.md](integraciones.md) | Adaptadores de pago y firma (stubs) |
| [backlog-mvp.md](backlog-mvp.md) | Backlog del piloto e insumos pendientes |
| [cuestionario-cliente.pdf](cuestionario-cliente.pdf) | Cuestionario ejecutivo para Easy Office (etapas 2–6) |
| [cuestionario-cliente.md](cuestionario-cliente.md) | Copia de trabajo del cuestionario |
| [documento-tecnico-ejecutivo.md](documento-tecnico-ejecutivo.md) | Arquitectura objetivo (etapas 1–6) para compartir con el cliente |

Presentación al cliente: [documento técnico ejecutivo PDF](../presentacion/documento-tecnico-ejecutivo.pdf) (arquitectura con diagramas), [HTML](../presentacion/documento-tecnico-ejecutivo.html), [diapositivas Etapa 1](../presentacion/etapa-1.html) y [guion](../presentacion/one-pager-etapa-1.html).

La copia de seguimiento en Cursor (`.cursor/plans/`) no reemplaza esta carpeta: aquí está la versión canónica del equipo.
