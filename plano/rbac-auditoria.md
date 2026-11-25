# RBAC y auditoría — piloto Easy Office

Roles en tabla `ROLES` (`admin`, `ejecutivo`). Permisos del piloto resueltos en código por `CODE`. Ver [modelo-datos-oracle.md](modelo-datos-oracle.md).

## Matriz de permisos

| Acción | Ejecutivo | Admin |
|---|---|---|
| Login propio | Sí | Sí |
| Ver dashboard y alertas | Sí (todo el padrón; filtro por ejecutivo opcional) | Sí |
| Buscar / ver fichas | Sí | Sí |
| Crear cliente | Sí | Sí |
| Editar ficha / servicios / observaciones | Sí | Sí |
| Registrar operación origen CRM | Sí | Sí |
| Descargar PDF de la ficha | Sí | Sí |
| Reintentar generación PDF / firma | No | Sí |
| Baja lógica de cliente (`ACTIVE = N` + motivo) | No | Sí |
| Eliminar físico / DELETE | No | No |
| Crear / editar / desactivar usuarios | No | Sí |
| Asignar rol | No | Sí |
| Consultar `AUDIT_LOG` | No (sí el historial resumido en la ficha) | Sí (consulta completa) |
| Alterar o borrar `AUDIT_LOG` | No | No (tampoco en UI; el schema Oracle no otorga DELETE) |
| Editar plantillas legales | No | No en v1 (cambio por deploy / seed) |
| Configurar umbrales 60/30/15/7 | No | Sí |

Visibilidad: en el piloto **ambos roles ven todo el padrón**, como el Excel actual. `OWNER_USER_ID` sirve para filtros y para asignar alertas, no para ocultar filas (riesgo 12). Si Easy Office pide aislamiento por ejecutivo, se agrega después sin cambiar el modelo.

Admin opera también como ejecutivo (no hay “modo impersonate” aparte).

## Autenticación

- Auth.js (Credentials) + sesiones en Oracle.
- Contraseñas hasheadas (Argon2 o bcrypt).
- Política mínima: 8+ caracteres (aunque la spec no lo pida).
- 2FA: fuera del piloto; dejar el modelo de usuario extensible.
- Login ok / login fail → `AUDIT_LOG`.
- HTTPS en demo/producción.

## Qué se audita (writes de negocio)

Se registra: actor, timestamp, entidad, id, acción, valor anterior, valor nuevo, IP.

- Crear / actualizar cliente
- Baja lógica de cliente
- Crear / cambiar estado de operación
- Crear `CLIENT_SERVICES` y renovación
- Pago confirmado / fallido
- Documento generado / enviado / firmado / error
- Crear / desactivar usuario y cambio de rol
- Login ok / fail

No auditar: búsquedas, listados, renders, jobs de lectura.

## Protección append-only

- La aplicación **nunca** ejecuta `UPDATE` ni `DELETE` sobre `AUDIT_LOG`.
- Usuario Oracle de la app: `INSERT` + `SELECT` en `AUDIT_LOG`; sin `DELETE`/`UPDATE`.
- UI de auditoría solo consulta. Ni el admin puede “limpiar el historial” desde el CRM.

## Historial en la ficha

El ejecutivo ve en `/crm/clientes/[id]` un historial legible (quién cambió qué campo, cuándo) filtrado a esa entidad. No ve logins ni cambios de otros usuarios del sistema.
