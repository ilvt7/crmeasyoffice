# Flujos, estados y pantallas — piloto Domicilio Tributario

Piloto único del MVP. Mitiga los riesgos de máquina de estados incompleta, duplicados web/CRM y alcance inflado. Ver [analisis-crm-easy-office.md](analisis-crm-easy-office.md) y [modelo-datos-oracle.md](modelo-datos-oracle.md).

Zona horaria: `America/Santiago`.

## Actores

- **Visitante / cliente:** contrata en el sitio público, sin cuenta interna.
- **Ejecutivo:** opera el CRM; no elimina registros ni gestiona usuarios.
- **Admin / dueño:** todo lo del ejecutivo + usuarios, baja lógica, auditoría, configuración de umbrales de alerta.

## Diccionario supuesto (etapa 1, reemplazado)

Los campos de abajo fueron el diccionario hipotético de la etapa 1. Siguen aquí como registro. El diccionario que rige la fase 2 es el de la muestra de 34 columnas, más abajo.

**Identidad**

- Tipo de cliente: `persona_natural` | `empresa`
- RUT (clave natural, normalizado: sin puntos, con guion y DV)
- Razón social o nombres y apellidos
- Nombre de fantasía (opcional, empresa)

**Contacto**

- Email
- Teléfono
- Dirección, comuna, región

**Tributario (domicilio)**

- Dirección del domicilio tributario contratado (puede coincidir con contacto)
- Comuna / región del domicilio
- Giro o actividad (opcional)
- Representante legal (nombre + RUT) si es empresa

**Servicio**

- Tipo: `DOMICILIO_TRIBUTARIO` (único en el piloto)
- Fecha de inicio
- Fecha de término / vencimiento (por defecto inicio + 12 meses)
- Precio (CLP, entero)
- Ejecutivo responsable (asignado al confirmar el pago; en web: ejecutivo por defecto configurable)
- Observaciones

**Validaciones al guardar**

- RUT con DV válido
- Email con formato
- Campos obligatorios del tipo de cliente
- Duplicado de RUT: no crear segunda ficha; upsert (ver más abajo)

## Política de upsert (riesgo 2)

Al confirmar pago (web) o al guardar ficha (CRM):

1. Normalizar RUT.
2. Si no existe cliente activo o inactivo con ese RUT → crear.
3. Si existe → actualizar solo campos vacíos en la ficha; los que ya tienen valor y vienen distintos quedan en `OPERATIONS.CONFLICTS` (JSON) para que el ejecutivo los resuelva. Nunca pisar a ciegas datos del ejecutivo.
4. El servicio y la operación se asocian siempre a esa única ficha.

## Máquina de estados — OPERACION

Una operación = una compra de Domicilio Tributario (web o alta interna equivalente).

```mermaid
stateDiagram-v2
  [*] --> borrador
  borrador --> pendiente_pago: checkout iniciado
  borrador --> cancelado: abandono / timeout formulario
  pendiente_pago --> pagado: webhook o commit ok
  pendiente_pago --> pago_fallido: rechazo pasarela
  pendiente_pago --> cancelado: timeout sin pago
  pago_fallido --> pendiente_pago: reintento
  pagado --> documento_generado: plantilla PDF ok
  pagado --> error: falla generacion
  documento_generado --> en_firma: envio a SignatureProvider
  documento_generado --> error: falla envio
  en_firma --> firmado: callback ok
  en_firma --> firma_rechazada: rechazo firmante
  en_firma --> error: timeout / error API
  error --> documento_generado: reintento admin
  firma_rechazada --> en_firma: reenvio
  firmado --> [*]
```

Regla dura: **no generar PDF ni crear `CLIENT_SERVICES` hasta `pagado`**.

Estados finales de operación: `firmado`, `cancelado`. `error` y `firma_rechazada` son recuperables.

Cada transición escribe `AUDIT_LOG` (ver [rbac-auditoria.md](rbac-auditoria.md)).

## Máquina de estados — CLIENT_SERVICES (vigencia)

Tras `pagado` se crea el servicio:

- `activo` — vigente, fecha término en el futuro
- `por_vencer` — derivado para dashboard/alertas (umbral 60/30/15/7)
- `vencido` — `END_AT` < hoy
- `renovado` — se cerró este período y existe un hijo con `PARENT_SERVICE_ID`
- `inactivo` — baja lógica (no borrar)

Renovación (riesgo 11): el ejecutivo crea un **nuevo período** ligado al servicio padre; no se pisan fechas del período anterior. Queda evento de auditoría.

## Flujo feliz (web)

```mermaid
flowchart TD
  cat[Catalogo /servicios/domicilio-tributario] --> form[Formulario antecedentes]
  form --> rev[Revisar y confirmar]
  rev --> pay[Checkout PaymentProvider]
  pay --> wh[Webhook / commit pagado]
  wh --> upsert[Upsert cliente por RUT]
  upsert --> svc[Alta CLIENT_SERVICES activo]
  svc --> pdf[Generar contrato template v1]
  pdf --> sign[SignatureProvider stub o real]
  sign --> ficha[PDF en ficha + estado firmado]
  ficha --> job[Job alertas 60/30/15/7]
```

## Flujos de excepción

- **Pago rechazado:** operación `pago_fallido`; no hay ficha nueva si el RUT no existía, o no se toca el servicio si ya existía. El cliente puede reintentar (misma operación o nueva, con `PROVIDER_PAYMENT_ID` distinto).
- **Webhook duplicado:** idempotencia por `PROVIDER_PAYMENT_ID` único; segundo aviso no crea segundo servicio.
- **Timeout de pago:** TTL pasa `pendiente_pago` → `cancelado` (p. ej. 60 minutos).
- **Falla PDF:** `pagado` se conserva (el dinero está); estado `error`; admin reintenta generación.
- **Falla / rechazo de firma:** servicio ya existe y está `activo`; documento queda pendiente; ejecutivo ve trámites / documentos pendientes de firma.
- **Alta solo CRM (sin web):** ejecutivo crea/edita ficha y registra servicio. En el piloto el cobro interno se registra como operación origen `crm` en estado `pagado` (caja/transferencia en observaciones). Link de cobro web desde el CRM queda fuera.

## Pantallas públicas

| Ruta | Contenido |
|---|---|
| `/` | Landing mínima + CTA al servicio piloto |
| `/servicios/domicilio-tributario` | Descripción, precio, plazo, botón contratar |
| `/contratar/domicilio-tributario` | Formulario por bloques (identidad, contacto, tributario) |
| `/contratar/domicilio-tributario/revisar` | Resumen editable; confirmar |
| `/pagar/[operationId]` | Redirección a pasarela o pantalla stub “pagar” |
| `/contratar/resultado` | Éxito / pendiente / rechazo. Sin área de cliente logueada en el piloto |

Rate limit + el pago como filtro anti-spam (riesgo 15). Sin WhatsApp ni email transaccional en el piloto.

## Pantallas CRM (`/crm`, sesión obligatoria)

| Ruta | Contenido |
|---|---|
| `/crm/login` | Usuario y contraseña |
| `/crm` | Dashboard: clientes totales, nuevos del período, servicios activos / por vencer / vencidos, ventas = pagos confirmados (no SII), trámites pendientes, documentos pendientes de firma. Filtro de fechas. |
| `/crm/alertas` | Bandeja 60/30/15/7 asignada al ejecutivo de la ficha |
| `/crm/clientes` | Búsqueda: RUT, nombre, teléfono, email, folio, servicio. Filtros estado / fechas / ejecutivo |
| `/crm/clientes/nuevo` | Formulario espejo Excel: guardar explícito + validación |
| `/crm/clientes/[id]` | Ficha: datos, servicios, documentos, historial, ejecutivo, audit de la ficha |
| `/crm/operaciones/[id]` | Estados, pago, PDF, reintentos (admin) |
| `/crm/usuarios` | Solo admin: alta/edición de usuarios y roles |
| `/crm/auditoria` | Solo admin: consulta append-only |

Folio visible en ficha y listados (espejo del Excel).

## Job de vencimientos

- Corre diario (cron Next.js o Inngest), timezone Santiago.
- Umbrales configurables en `ALERT_RULE` (defaults 60, 30, 15, 7).
- Crea `ALERTS` si no existe ya el par (servicio, umbral, fecha término).
- Canal: solo CRM. Interfaces `NotificationChannel` vacías (email/WhatsApp).

## Fuera del piloto (nota de la etapa 1)

Constructor de formularios, DJ de soltería, tienda de documentos sueltos, área de cliente con login, facturación SII, migración masiva Excel. Las sucursales y los documentos que esta lista dejaba fuera entran en la fase 2, en la sección siguiente.

## Diccionario real (fase 2)

Fuente: `Documentos del cliente/MUESTRA DE CAMPOS BB DD EASY OFFICE.xlsx` y el formulario `FORMULARIO EASY OFFICE 2026 ONE DRIVE.xlsm`. El diccionario hipotético de arriba queda como antecedente.

Columnas: empresa, folio, servicio 1–3, precio 1–3, ciclo de pago 1–3, banco/link, descripción 1–3, fecha de inicio, sucursal, comuna sucursal, región sucursal, rol propiedad, duración, razón social, RUT, representante legal, RUT representante, domicilio representante, comuna representante, región representante, giro, mail, celular, fecha de escritura, sitio/notaría, vencimiento.

Sucursales del formulario: La Florida (`LF`, Vicuña Mackenna Poniente 7255, rol 271-147), Valparaíso (`VL`, Blanco 1215) y San Antonio (El Potrerillo, sin sigla en los archivos).

Pago: la operación web o de CRM nace en `pendiente_pago`. No se marca el servicio vigente hasta que un ejecutivo confirma la transferencia. La referencia del aviso es única: repetirla no abre otra ficha. Cuentas: Banco Estado 25770158951 y Mercado Pago cuenta vista 1159226880. Aviso a `pagos@easyoffice.cl`.

Un RUT normalizado es una ficha. Si el campo ya tiene valor y el formulario trae otro, se conserva el de la ficha y el conflicto queda visible. La baja es lógica y solo la hace un administrador.

Documentos generados desde la ficha: contrato de servicios (campos de combinación de los contratos de oficina y bodega), acuerdo de accionistas (artículos de cambio de razón social, nombre de fantasía, representante, accionista y capital) y arriendos de vehículo y estacionamiento (espacios de las partes). Poder simple: tipo de documento en la ficha, sin PDF, hasta que llegue la plantilla. La firma avanzada pasa por estados `generado` → `en_firma` → `firmado` en un adaptador de prueba.

Alertas: 60, 30, 15 y 7 días antes del vencimiento, y un aviso adicional de término a 30 días. Zona `America/Santiago`. El cálculo está en `website/lib/easyoffice/alerts.ts` y el comando `npm run alerts`.
