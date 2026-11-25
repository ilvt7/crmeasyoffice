> Copia canónica del análisis. Actualizado: 2026-09-15.
> Ver también: [README](README.md) | [capas](capas-tecnologicas.md) | [flujos](flujos-domicilio-tributario.md) | [modelo Oracle](modelo-datos-oracle.md) | [RBAC](rbac-auditoria.md) | [integraciones](integraciones.md) | [backlog](backlog-mvp.md)
# Análisis de especificaciones: CRM Easy Office

Fuente: [CRM EASY OFFICE.docx](c:\Users\GABPA\OneDrive\Desktop\Capstone\CRM EASY OFFICE.docx) (~8 páginas, ~2.035 palabras). Última edición: 11-sep-2026 (Natanael Escobar). El workspace está vacío salvo este documento: el proyecto aún no tiene código.

## Carpeta `plano` (documentos de diseño)

Todos los planes y diseños generados viven en:

[c:\Users\GABPA\OneDrive\Desktop\Capstone\plano](c:\Users\GABPA\OneDrive\Desktop\Capstone\plano)

Carpeta creada. Entregables:

- `plano/analisis-crm-easy-office.md` — este análisis (alcance, riesgos, stack Next.js + Oracle)
- `plano/flujos-domicilio-tributario.md` — flujos, estados y pantallas del piloto
- `plano/modelo-datos-oracle.md` — esquema Oracle, entidades TypeORM, constraints
- `plano/rbac-auditoria.md` — matriz de permisos y eventos de auditoría
- `plano/integraciones.md` — adaptadores de pago y firma (stubs)
- `plano/backlog-mvp.md` — backlog del piloto e insumos pendientes (sección 14)

El archivo de Cursor en `.cursor/plans/` se mantiene para el seguimiento de todos; la copia canónica del equipo es `Capstone/plano`.

## Qué pide el documento

Easy Office necesita **una sola plataforma** que reemplace Excel + macros y evite redigitar datos del cliente. Se divide en dos frentes:

- **A. CRM interno** — dueños, administradores y ejecutivos
- **B. Sitio web con e-commerce** — clientes y público

El flujo objetivo (sección 12) es:

```mermaid
flowchart LR
  cliente[Cliente] --> ecom[E-commerce]
  ecom --> pago[Pago]
  pago --> gen[Generacion documentos]
  gen --> firma[Firma electronica]
  firma --> crm[CRM]
  crm --> seg[Seguimiento]
  seg --> rec[Recordatorios]
```

Contexto chileno implícito: RUT, domicilio tributario, declaraciones juradas, firma electrónica.

## Fortalezas de la especificación

- Objetivos y criterios de éxito claros (secciones 2 y 13).
- Roles definidos: Admin (CRUD + usuarios + auditoría) vs Ejecutivo (sin eliminar).
- Auditoría exigente: usuario, fecha/hora, registro, acción, valor anterior/nuevo; log no editable.
- Recordatorios configurables (60/30/15/7 días) con ejemplo concreto (domicilio tributario).
- Formularios dinámicos por tipo de servicio; plantillas de contratos/documentos.
- Integración e-commerce → CRM como requisito central (cero doble digitación).
- Escalabilidad modular (nuevos servicios, documentos, roles, sucursales, pasarelas).
- Sección 14 lista lo que Easy Office debe entregar; sección 15 recomienda un **servicio piloto** antes del desarrollo completo.

## Módulos y requisitos (mapa)

```mermaid
flowchart TB
  subgraph publico [Sitio publico]
    catalogo[Catalogo de servicios]
    forms[Formularios dinamicos]
    checkout[Pago en linea]
    docsPub[Venta de documentos]
  end
  subgraph interno [CRM interno]
    clientes[Clientes y ficha]
    servicios[Servicios y vencimientos]
    dash[Dashboard]
    users[Usuarios y RBAC]
    audit[Auditoria]
  end
  subgraph transversal [Transversal]
    plantillas[Plantillas]
    firmaMod[Firma electronica]
    pagos[Pasarela de pago]
    files[Gestion documental]
  end
  catalogo --> forms --> checkout --> plantillas --> firmaMod --> clientes
  docsPub --> checkout
  clientes --> servicios --> dash
```

**CRM:** BD centralizada (~30 campos/cliente, no listados), identificador único, búsqueda (RUT, nombre, teléfono, correo, folio, servicio), ficha unificada, N servicios por cliente, dashboard (clientes, ventas, vencidos, trámites, firmas pendientes).

**E-commerce:** seleccionar servicio → datos → confirmar → pagar → generar documento → firma → cerrar operación y volcar al CRM.

**Documentos iniciales:** declaraciones juradas de domicilio y de soltería, más tipos futuros.

## Puntos ciegos y riesgos

El documento es un **alcance de negocio**, no un diseño funcional. Abajo cada punto ciego se describe con lo que dice (o no dice) la spec, el riesgo si se ignora, gravedad y mitigación para el piloto.

Gravedad: **alta** = puede invalidar el flujo punta a punta o generar incumplimiento; **media** = retrabajo o deuda operativa; **baja** = se puede diferir con un supuesto documentado.

```mermaid
flowchart TB
  insumos[Insumos seccion 14]
  identidad[Identidad y duplicados]
  estados[Estados de operacion]
  legal[Legal y datos personales]
  pagos[Pagos y conciliacion]
  firma[Firma electronica]
  docs[Plantillas y documentos]
  excel[Migracion Excel]
  nfr[Operacion y seguridad]
  alcance[Alcance y cambio]
  insumos --> identidad
  identidad --> estados
  estados --> pagos
  estados --> firma
  pagos --> docs
  firma --> docs
  excel --> identidad
  nfr --> alcance
```

### 1. Insumos que Easy Office no adjuntó (sección 14)

- **Punto ciego:** se estima ~30 campos por cliente, un Excel con macros, catálogo de servicios, plantillas, API de firma, condiciones de pago, marca y roles iniciales. Ninguno viene en este archivo.
- **Riesgo:** diseñar sobre supuestos y rehacer formularios, BD y plantillas cuando lleguen los insumos reales. Sin catálogo no se sabe qué es “un servicio” ni qué datos pide cada uno.
- **Gravedad:** alta (bloquea implementación fiel; no bloquea un piloto con diccionario hipotético).
- **Mitigación:** diccionario de datos **marcado como supuesto** para Domicilio Tributario; checklist de entrega a Easy Office; no generalizar el modelo a 30 campos opacos — usar ficha base + atributos por tipo de servicio.

### 2. Identidad del cliente y duplicados (web vs CRM)

- **Punto ciego:** cada cliente tendrá un identificador único y se buscará por RUT, pero no se define si el RUT es clave de negocio, qué pasa si el cliente ya existe, ni cómo fusionar una compra web con una ficha creada por un ejecutivo. Tampoco hay persona natural vs empresa (RUT distintos, representantes, apoderados).
- **Riesgo:** duplicar fichas, romper “cero redigitación”, asociar el contrato al cliente equivocado, o pisar datos del ejecutivo con el formulario web (o viceversa).
- **Gravedad:** alta.
- **Mitigación:** RUT normalizado como clave natural; al pagar, **buscar y actualizar** si existe, crear si no; política de merge (campos vacíos se rellenan; conflictos quedan en cola para el ejecutivo). Distinguir `persona_natural` / `empresa` desde el piloto.

### 3. Máquina de estados incompleta

- **Punto ciego:** el flujo se describe en línea recta (compra → pago → documento → firma → CRM). No hay estados ni excepciones: pago fallido, pago ok y firma fallida, documento generado pero no enviado, cliente abandona el formulario, renovación vs primera contratación, anulación, reembolso, vencido-no-renovado.
- **Riesgo:** el CRM no sabrá qué hacer con trámites a medias; el dashboard de “pendientes” no tendrá semántica; un ejecutivo no podrá retomar un caso.
- **Gravedad:** alta.
- **Mitigación:** estados explícitos por operación, por ejemplo `borrador` → `pendiente_pago` → `pagado` → `documento_generado` → `en_firma` → `firmado` / `rechazado` / `error`, más `vencido` y `renovado` en el servicio. Cada transición queda en auditoría.

### 4. Pago: confirmación, idempotencia y dinero real

- **Punto ciego:** hay que “verificar el resultado del pago antes de continuar”, sin pasarela, webhooks, conciliación, montos, descuentos, impuestos, ni qué ocurre si el webhook llega dos veces o nunca.
- **Riesgo:** generar contrato sin cobro; cobrar y no registrar el servicio; doble alta por reintentos; dashboard de “ventas” desalineado de la pasarela.
- **Gravedad:** alta.
- **Mitigación:** no generar documento ni alta de servicio hasta confirmación (webhook o commit); `payment_id` único e idempotente; estado `pendiente_pago` con timeout; en el piloto, sandbox + stub. Facturación SII queda **fuera del MVP** (ver punto 10).

### 5. Firma electrónica: proveedor, modalidad y validez legal

- **Punto ciego:** existe “una plataforma” con firma **desasistida** y API incierta. No hay nombre del proveedor, tipo de firma (simple vs avanzada, Ley 19.799), firmantes (¿solo el cliente? ¿también Easy Office?), plazos, rechazo, ni qué hacer si la API no soporta desasistida para ese documento.
- **Riesgo:** el piloto se declara “integrado” pero los documentos no tienen valor jurídico; o se acopla el código a un vendor que después cambia.
- **Gravedad:** alta para el negocio; media para el capstone si se usa adaptador.
- **Mitigación:** interfaz `SignatureProvider`; stub que marca `en_firma` / `firmado` con PDF de prueba; cuando exista API, un solo adaptador. Documentar supuesto legal: validar con Easy Office si domicilio tributario admite firma desasistida.

### 6. Plantillas, formato y contenido variable

- **Punto ciego:** “formatos previamente definidos” y campos de ejemplo (nombre, RUT, dirección, comuna). No hay formato (DOCX/PDF/HTML), versionado, cláusulas condicionales, ni quién edita plantillas (¿admin o desarrollador?).
- **Riesgo:** un cambio de contrato exige redeploy; documentos mal rellenados; mezclar versión vieja de plantilla con clientes nuevos.
- **Gravedad:** media (alta si se promete “configurable” en v1).
- **Mitigación:** piloto con **una** plantilla versionada (HTML o DOCX → PDF); placeholders fijos; admin no edita cláusulas legales en v1. Guardar `template_version` en cada documento emitido.

### 7. Documentos de venta vs contratos de servicio

- **Punto ciego:** el e-commerce vende servicios (p. ej. domicilio) **y** documentos sueltos (DJ de domicilio, DJ de soltería). No se aclara si una DJ es un producto independiente, un anexo del servicio, o ambos; ni si genera vencimientos (probablemente no).
- **Riesgo:** modelo de datos que trata todo como “servicio con fecha de término”, o al revés, documentos huérfanos sin ficha.
- **Gravedad:** media.
- **Mitigación:** dos tipos de producto: `servicio` (con vigencia y recordatorios) y `documento` (emisión puntual). Ambos crean operación + archivo en la ficha. El piloto implementa solo `servicio` (domicilio tributario).

### 8. Migración desde Excel y macros (proceso actual)

- **Punto ciego:** se pide “reemplazar progresivamente” Excel, pero no hay volumen de clientes, calidad de datos, RUT duplicados, ni si hay que importar histórico o partir en cero.
- **Riesgo:** el CRM nace vacío y los ejecutivos siguen en Excel (doble sistema); o una importación masiva contamina la BD.
- **Gravedad:** media (alta operativamente el día del go-live).
- **Mitigación:** piloto **sin migración masiva**; importación opcional posterior (CSV por RUT) con informe de rechazos. Criterio de corte: fecha de go-live; histórico queda en Excel de solo lectura.

### 9. Borrado, retención y datos personales (Chile)

- **Punto ciego:** ejecutivos no pueden eliminar; no hay baja lógica, derecho de supresión, plazos de retención, ni mención a Ley 19.628 / Ley 21.719 (datos personales) ni a dónde se alojan los datos (servidor en Chile vs extranjero).
- **Riesgo:** borrar en cascada pierde trazabilidad; o el sistema retiene PII para siempre; hosting fuera de Chile puede ser objeción del cliente.
- **Gravedad:** alta legal si se pone en producción real; media en capstone académico.
- **Mitigación:** **baja lógica** (`activo` / `inactivo`); nunca borrar `audit_log`; no implementar “eliminar cliente” en ejecutivo; admin con baja lógica + motivo. Documentar ubicación del hosting. 2FA y política de contraseñas mínimas aunque la spec no las pida.

### 10. Fiscalidad y “ventas” en el dashboard

- **Punto ciego:** hay indicadores de ventas por servicio y por ejecutivo, pero no boletas, facturas, neto/IVA, ni SII. No está si el monto es el cobrado en pasarela o el pactado en Excel.
- **Riesgo:** el dashboard se usa como verdad financiera y no cuadra con contabilidad.
- **Gravedad:** media (alta si Easy Office espera que el CRM reemplace la facturación).
- **Mitigación:** en el piloto, “ventas” = **pagos confirmados** de la pasarela, etiquetado como operacional, no tributario. Facturación electrónica explícitamente fuera de alcance.

### 11. Recordatorios: canal, responsable y renovación

- **Punto ciego:** alertas internas configurables (60/30/15/7); correo/WhatsApp “más adelante”. No dice quién es dueño de la alerta (ejecutivo de la ficha vs cola general), qué pasa si se ignora, ni si renovar crea un **nuevo** servicio o extiende el actual. Tampoco hay zona horaria ni feriados.
- **Riesgo:** alertas que nadie atiende; doble aviso; renovación que duplica el servicio o no actualiza el vencimiento.
- **Gravedad:** media.
- **Mitigación:** alertas solo **dentro del CRM** (bandeja + dashboard); asignadas al ejecutivo de la ficha. Renovación = nuevo período ligado al servicio padre, o extensión de `fecha_termino` con evento de auditoría. America/Santiago. Hooks de canal (email/WhatsApp) vacíos, no implementados.

### 12. Permisos más finos de lo que parece

- **Punto ciego:** dos perfiles y “modelo por roles para el futuro”. No cubre: ¿el ejecutivo ve todos los clientes o solo los asignados? ¿el admin opera como ejecutivo? ¿quién corrige un pago o una firma? ¿quién descarga documentos? ¿un dueño puede borrar auditoría? (la spec dice que usuarios normales no).
- **Riesgo:** fugas de información entre ejecutivos; o un único rol admin demasiado amplio.
- **Gravedad:** media.
- **Mitigación:** matriz del piloto: admin ve todo; ejecutivo ve todo el padrón (como parece el Excel actual) pero no elimina ni gestiona usuarios ni toca `audit_log`. Campo `ejecutivo_responsable` para filtros, no para ocultar filas, hasta que Easy Office pida visibilidad restringida.

### 13. Auditoría: volumen y “modificación importante”

- **Punto ciego:** cada cambio importante debe guardar usuario, timestamp, registro, acción, valor anterior/nuevo. No define qué es “importante” (¿cada tecla? ¿solo guardar ficha? ¿logins?).
- **Riesgo:** log inútil (demasiado ruidoso) o insuficiente para el criterio de éxito.
- **Gravedad:** baja/media.
- **Mitigación:** auditar **writes de negocio**: crear/editar cliente, servicio, documento, usuario, pago, cambio de estado; más logins fallidos/ok. No auditar búsquedas. Tabla append-only.

### 14. Requisitos no funcionales ausentes

- **Punto ciego:** cero cifras de clientes, picos, RTO/RPO, horario de operación, ni “el CRM debe usarse en celular”. La escalabilidad se pide en abstracto (“aumentar considerablemente”).
- **Riesgo:** arquitectura sobredimensionada para un capstone, o una app de escritorio que no sirve en terreno.
- **Gravedad:** baja para el piloto; media si se vende como producción.
- **Mitigación:** supuesto de diseño: cientos/pocos miles de clientes, decenas de usuarios internos, uso web responsive. Backup diario de Oracle (RPO ~24 h; Autonomous o RMAN según el despliegue). Un solo ambiente de staging + producción cuando haya hosting.

### 15. Seguridad de aplicación e infraestructura

- **Punto ciego:** usuario/contraseña, roles, “protección de la información”, respaldos, medidas “recomendadas por el equipo”. Sin HTTPS, secretos, subida de archivos maliciosos, CSRF, ni exposición del e-commerce (formularios públicos = spam y datos falsos).
- **Riesgo:** el formulario público es un vector de PII basura o abuso; archivos de “documentos firmados” pueden ser ejecutables.
- **Gravedad:** alta en producción.
- **Mitigación:** HTTPS; contraseñas hasheadas; rate limit en formularios públicos; captcha simple o verificación de pago como filtro anti-spam; solo PDF en storage; secrets fuera del repo.

### 16. Dependencia de proveedores externos

- **Punto ciego:** pagos, firma, hosting y “otras integraciones posteriores”. Sin plan B si el vendor cae o no entrega API a tiempo (típico en un capstone).
- **Riesgo:** el camino crítico entero depende de terceros; la demo falla el día de la defensa.
- **Gravedad:** alta para la demostración.
- **Mitigación:** **stubs de primer día**; feature flags `PAYMENTS_PROVIDER` y `SIGNATURE_PROVIDER`; demo del piloto posible 100% en sandbox.

### 17. Alcance, sucursales y “plataforma escalable”

- **Punto ciego:** se listan sucursales, nuevos pagos, nuevas firmas, WhatsApp, más documentos, más servicios. Eso es un producto de años, no un entregable único.
- **Riesgo:** el equipo intenta construir el framework genérico (formularios 100% dinámicos, multi-sucursal, multi-pasarela) y no termina el flujo piloto.
- **Gravedad:** alta de proyecto.
- **Mitigación:** formularios **configurados en código/JSON para 1 servicio**; modelo de datos que *permite* más tipos (`service_type`, `product_kind`) sin UI de constructor. Sucursales: un campo opcional nulo, no un módulo.

### 18. Cambio organizacional y usabilidad

- **Punto ciego:** “los ejecutivos deben poder usar el CRM sin conocimientos técnicos”, tomando el Excel actual como referencia. No hay usuarios a entrevistar, ni volumen de capacitaciones, ni qué macros hacen hoy (validaciones, folios, reportes).
- **Riesgo:** un CRM “correcto” que no calza con el hábito diario; rechazo de adopción; se sigue usando Excel en paralelo.
- **Gravedad:** media.
- **Mitigación:** espejar el formulario Excel en la ficha del piloto (mismos bloques: contacto, tributario, servicio, fechas, observaciones). Folio visible. Guardar explícito con validación, como pide la spec.

### Decisiones de diseño que salen de estos riesgos

- Un cliente = un RUT; upsert desde e-commerce.
- Operación con máquina de estados; pago confirmado es la puerta al documento.
- Productos `servicio` vs `documento`; piloto solo servicio Domicilio Tributario.
- Baja lógica; auditoría append-only; ventas = pagos confirmados (no SII).
- Alertas internas solamente; canales externos como interfaz vacía.
- Adaptadores stub de pago y firma para no depender del vendor.
- Diccionario de campos supuesto hasta que llegue el Excel real.
- Oracle como única BD; Prisma queda fuera (no tiene conector oficial).

### 19. Oracle: licencia, hosting y DX en Node

- **Punto ciego:** la spec cita PostgreSQL/SQL Server/MySQL como ejemplos; Oracle no aparece. Implica edición (Free vs Enterprise), DBA, y que PaaS tipo Railway no ofrecen Oracle administrado.
- **Riesgo:** el equipo se bloquea con Instant Client en Windows; el costo de licencia/OCI supera el presupuesto; o se insiste en Prisma y no hay driver.
- **Gravedad:** media (alta si se exige Oracle Enterprise on-prem sin DBA).
- **Mitigación:** **Oracle Database Free 23ai** en Docker para desarrollo; **Autonomous Always Free** (OCI) o la instancia que ya tenga Easy Office para la demo. Driver `oracledb` en **Thin mode** (sin Instant Client). Lógica de negocio en TypeScript, no en PL/SQL, salvo secuencias y constraints.

## Recomendación técnica (sección 10)

El equipo maneja **TypeScript/React** y la BD objetivo es **Oracle**. La spec no impone motor, pero sí pide costos y mantenimiento previsibles. Recomendación: **un solo proyecto fullstack Next.js** contra Oracle; no un frontend y un backend separados.

### Stack elegido

- **Lenguaje:** TypeScript en todo (UI, API, jobs, entidades TypeORM).
- **Framework:** [Next.js](https://nextjs.org/) App Router — una app, dos superficies:
  - rutas públicas `/` (catálogo, formulario, checkout)
  - rutas internas `/crm` (fichas, dashboard, alertas)
- **UI:** Tailwind CSS + [shadcn/ui](https://ui.shadcn.com/) (tablas, formularios, diálogos; calza con un CRM usable sin diseño custom pesado).
- **Validación:** Zod en cliente y servidor (mismos schemas para el formulario web y el alta en CRM).
- **API:** Route Handlers de Next.js (`app/api/...`) + Server Actions para el CRM autenticado. Suficiente para el dominio; extraer Nest/Fastify solo si más adelante hay una app móvil nativa.
- **BD:** Oracle Database (Free 23ai en local; Autonomous o instancia Easy Office en demo). Tipos: `VARCHAR2`, `NUMBER`, `TIMESTAMP WITH TIME ZONE`, `CHAR(1)` para flags, `JSON` (23ai) o `CLOB` para atributos por servicio. Identidad con `GENERATED BY DEFAULT AS IDENTITY`. RUT con unique constraint. **No guardar PDF en BLOBs**; van a object storage.
- **Driver / ORM:** [`oracledb`](https://node-oracledb.readthedocs.io/) modo **Thin** + **TypeORM** (sí habla Oracle; Prisma y Drizzle no). Pool de conexiones en el servidor Next; un DataSource singleton. Migraciones TypeORM versionadas en `server/db/migrations`.
- **Auth / RBAC:** Auth.js (NextAuth) con Credentials + sesiones en tablas Oracle (adapter TypeORM o tablas propias `USERS`, `SESSIONS`, `ROLES`); roles `admin` y `ejecutivo`.
- **Archivos:** storage S3-compatible (Cloudflare R2, OCI Object Storage o bucket del PaaS) para PDF generados/firmados.
- **PDF:** plantilla HTML + `@react-pdf/renderer` o Puppeteer; guardar `TEMPLATE_VERSION` en cada emisión.
- **Pagos:** interfaz `PaymentProvider`; implementación sandbox (Transbank Webpay Plus o Mercado Pago) detrás de flag. Webhook idempotente.
- **Firma:** interfaz `SignatureProvider` + stub; un adaptador real cuando exista API.
- **Jobs:** cron de Next.js o Inngest para vencimientos 60/30/15/7 (alertas internas).
- **Hosting:** app Node en Railway, Render o OCI Compute; **la BD no va en Neon/Supabase**. Local: Docker `gvenzl/oracle-free`. Producción/demo: Oracle Autonomous (Always Free) o servidor Oracle de Easy Office, con backup diario (Autonomous lo incluye).

```mermaid
flowchart TB
  subgraph app [Next.js TypeScript]
    web[Sitio publico]
    crm[CRM /crm]
    api[Route Handlers]
    jobs[Cron vencimientos]
  end
  db[(Oracle Database)]
  files[Object storage PDF]
  pay[PaymentProvider]
  sign[SignatureProvider]
  web --> api
  crm --> api
  api --> db
  api --> files
  api --> pay
  api --> sign
  jobs --> db
```

### Por qué esta opción (y no otras)

- **Un repo / un deploy / un lenguaje:** el capstone es CRM + e-commerce + documentos; separar NestJS + React duplica auth, CORS, tipos y hosting sin ganancia en el piloto.
- **Oracle en vez de PostgreSQL:** decisión de proyecto (licencia corporativa, DBA de Easy Office o requisito académico). El modelo relacional no cambia: clientes, servicios, operaciones, auditoría.
- **TypeORM + oracledb Thin, no Prisma:** Prisma no tiene conector Oracle oficial; Thin mode evita instalar Instant Client en Windows.
- **Lógica en TypeScript:** constraints y unique en Oracle; no migrar el negocio a packages PL/SQL (el equipo no es DBA y complica tests).
- **SEO y formulario público:** Next.js sirve la vitrina y el checkout; el CRM queda detrás de sesión.
- **Cero redigitación:** la misma capa de API escribe la ficha.
- **Mercado chileno:** Transbank y Mercado Pago tienen SDK/REST usables desde Node.

Qué **no** meter en el piloto: microservicios, GraphQL, Redis obligatorio, constructor visual de formularios, WhatsApp, multi-sucursal, facturación SII, Kubernetes, APEX, PL/SQL como capa de aplicación, Instant Client (salvo que Thin no alcance).

### Estructura de carpetas sugerida

- `app/(public)/` — catálogo y checkout
- `app/(crm)/crm/` — panel interno
- `app/api/` — pagos, webhooks, documentos
- `server/domain/` — clientes, operaciones, estados (lógica pura, testeable)
- `server/providers/` — `payments/`, `signature/`, `pdf/`
- `server/db/` — DataSource TypeORM, entidades, migraciones Oracle

Principio: **un cliente, una ficha**; el e-commerce no crea un silo paralelo.

## MVP recomendado (sección 15)

Piloto **Domicilio Tributario**, punta a punta:

1. Catálogo público con ese servicio
2. Formulario de antecedentes
3. Pago (o sandbox) y confirmación
4. Alta/actualización de cliente + servicio (inicio/vencimiento)
5. Contrato desde plantilla
6. Envío a firma (o stub si no hay API)
7. Asociación del PDF a la ficha
8. Alerta de vencimiento en CRM + dashboard mínimo
9. Roles admin/ejecutivo y auditoría de cambios

Fuera del piloto: WhatsApp, múltiples sucursales, catálogo completo de DJ, reportes avanzados.

Fases posteriores: CRM completo (clientes/servicios/búsqueda) → dashboard/vencimientos → e-commerce + pagos → plantillas + firma → tienda de documentos.

## Criterios de éxito del piloto

Cubrir los de la sección 13 sobre un solo servicio: ficha única y trazable, CRM usable, permisos, auditoría, sin redigitación, alertas de vencimiento, contrato generado, firma en el flujo (real o stub), seguridad/respaldo básicos.

## Diseños derivados (esta carpeta)

Estos archivos ya están en `plano/`:

1. [flujos-domicilio-tributario.md](flujos-domicilio-tributario.md)
2. [modelo-datos-oracle.md](modelo-datos-oracle.md)
3. [rbac-auditoria.md](rbac-auditoria.md)
4. [integraciones.md](integraciones.md)
5. [backlog-mvp.md](backlog-mvp.md)

Los campos de cliente del piloto son un **diccionario supuesto** hasta que Easy Office entregue el Excel (sección 14).

