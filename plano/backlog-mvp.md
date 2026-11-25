# Backlog MVP — Domicilio Tributario

Etapa 1 (Sprint 0): prototipo **solo frontend** en `website/`. Oracle, Auth.js e integraciones entran desde la Etapa 2. Detalle en [capas-tecnologicas.md](capas-tecnologicas.md).

Fuera de este backlog: WhatsApp, sucursales, DJ de soltería, SII, constructor de formularios, Kubernetes, Prisma, migración masiva Excel.

## Sprint 0 / Etapa 1 — prototipo UI (en curso)

- Next.js + TypeScript + Tailwind en `website/`
- Identidad visual tipo Buskey (sin copiar el theme)
- Flujos mock: contratar domicilio, CRM login/dashboard/clientes/alertas
- Datos en `lib/mock` + `localStorage`
- GitHub `ilvt7/crmeasyoffice`, Netlify `crmeasyoffice`
- Sin `app/api`, TypeORM, Docker Oracle ni Auth.js

## Sprint 1 / Etapa 2 — persistencia

- Docker `gvenzl/oracle-free` y DataSource TypeORM
- Migraciones del [modelo-datos-oracle.md](modelo-datos-oracle.md)
- Seed: roles, admin, ejecutivo, producto `DOMICILIO_TRIBUTARIO`

## Sprint 1 — CRM ficha

- Alta / edición cliente con diccionario supuesto y validación RUT
- Upsert por RUT; conflictos visibles en ficha
- Búsqueda (RUT, nombre, teléfono, email, folio)
- Ficha: datos, servicios, documentos, historial
- Ejecutivo no elimina; admin baja lógica

## Sprint 2 — servicio, dashboard, alertas

- CRUD de `CLIENT_SERVICES` (alta interna origen `crm`)
- Dashboard con filtros de período (ventas = pagos confirmados)
- Job diario de vencimientos + bandeja `/crm/alertas`
- Renovación = nuevo período con `PARENT_SERVICE_ID`

## Sprint 3 — e-commerce piloto

- Landing + ficha pública del servicio
- Formulario / revisar / checkout
- `PaymentProvider` stub + webhook idempotente
- Tras `pagado`: upsert + alta de servicio (cero redigitación)

## Sprint 4 — PDF, firma, cierre

- Generar contrato PDF y guardar URI
- `SignatureProvider` stub + estados de documento
- Reintentos admin
- Rate limit en formulario público

## Criterios de done del piloto

- Un RUT = una ficha, web y CRM
- Ejecutivo usa el CRM sin consola ni SQL
- Permisos según [rbac-auditoria.md](rbac-auditoria.md)
- Writes de negocio en `AUDIT_LOG`
- Vencimientos generan alertas internas
- Contrato generado; firma en el flujo (stub aceptable)
- Demo completa con `PAYMENTS_PROVIDER=stub` y `SIGNATURE_PROVIDER=stub`

## Insumos pendientes de Easy Office (sección 14)

Cuestionario para enviar al cliente: [cuestionario-cliente.pdf](cuestionario-cliente.pdf) (PDF ejecutivo). Copia de trabajo: [cuestionario-cliente.md](cuestionario-cliente.md). Checklist para desmarcar supuestos cuando respondan:

- [ ] Listado definitivo de campos (~30) y Excel/macros de referencia
- [ ] Catálogo de servicios y características (además de domicilio tributario)
- [ ] Plantilla real del contrato de domicilio
- [ ] Nombre y API de la plataforma de firma (¿desasistida aplica?)
- [ ] Pasarela de pago y comisiones (Transbank vs Mercado Pago)
- [ ] Logo, textos y precio vigente del servicio
- [ ] Usuarios y roles iniciales reales
- [ ] Confirmar si hay instancia Oracle corporativa o se usa Free/Autonomous
- [ ] Confirmar que “ventas” operacional (sin SII) es aceptable en el dashboard

Hasta que lleguen, el diccionario de [flujos-domicilio-tributario.md](flujos-domicilio-tributario.md) rige el desarrollo y se etiqueta como **hipotético**.

## Insumos reales (fase 2)

Easy Office entregó el formulario, la muestra y los contratos. Ese material se suma al piloto; no reemplaza las pantallas de la etapa 1.

- 34 columnas de `MUESTRA DE CAMPOS BB DD EASY OFFICE.xlsx`, con hasta tres servicios (nombre, precio, ciclo, descripción).
- Folio `{sigla}-{correlativo de 4 dígitos}-{año}` (`LF-0001-2026`). La Florida es `LF`, Valparaíso es `VL`. San Antonio está en el formulario sin sigla: no se inventa.
- Domicilio tributario: $59.990, ciclo anual. Catálogo además: creación de empresa, bodega, web mail + dominio y contabilidad (esta última sin precio en el Excel).
- Pago por transferencia a Banco Estado o Mercado Pago y aviso a `pagos@easyoffice.cl`. No hay pasarela. La ficha nace en `pendiente_pago` y el servicio queda vigente cuando un ejecutivo confirma. Confirmar dos veces no crea otra ficha.
- Documentos en alcance: contrato de servicios (oficina y bodega, mismos campos de combinación), acuerdo de accionistas (artículos elegibles), arriendo de vehículo y arriendo de estacionamiento. Poder simple queda registrado, sin PDF, porque no vino la plantilla.
- Alertas 60/30/15/7 y, además, aviso de término a 30 días.
