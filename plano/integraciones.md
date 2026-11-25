# Integraciones — pago, firma y PDF

Feature flags para que la demo del capstone no dependa de vendors (riesgo 16). Ver estados en [flujos-domicilio-tributario.md](flujos-domicilio-tributario.md).

Variables de entorno (nombres):

- `PAYMENTS_PROVIDER` = `stub` | `transbank` | `mercadopago`
- `SIGNATURE_PROVIDER` = `stub` | (nombre real cuando exista API)
- `PDF_PROVIDER` = `react-pdf` (piloto)

## PaymentProvider

Contrato TypeScript (implementaciones intercambiables):

- `createCheckout(operation)` → URL o token de pago
- `parseWebhook(request)` → `{ providerPaymentId, status, amountClp }`
- `getStatus(providerPaymentId)` → mismo shape (reconciliación)

Reglas:

- No pasar a `pagado` ni crear servicio/PDF hasta confirmación.
- `PAYMENTS.PROVIDER_PAYMENT_ID` UNIQUE: webhook duplicado = no-op.
- Timeout: `pendiente_pago` → `cancelado` (p. ej. 60 min).
- Stub: pantalla `/pagar/[id]` con botones “simular éxito” y “simular rechazo” (solo no-producción).
- Transbank Webpay Plus o Mercado Pago: sandbox detrás del mismo contrato. Elegir uno cuando Easy Office entregue condiciones (sección 14).
- “Ventas” del dashboard = pagos `paid`. Sin boleta/SII.

## SignatureProvider

- `send(documentPdf, signers)` → `providerSignId`
- `parseCallback(request)` → `{ providerSignId, status }` — `signed` | `rejected` | `error`
- `getStatus(providerSignId)`

Stub: al “enviar”, marca `en_firma` y un job o botón admin pasa a `firmado` copiando el PDF generado a `SIGNED_STORAGE_URI`.

Supuesto legal (validar con Easy Office): el contrato de domicilio tributario puede usar firma desasistida. Si la API real no lo permite, el adaptador concreto lo documenta; el dominio no cambia.

Un firmante en el piloto: el cliente (nombre + RUT + email del formulario). Firma de Easy Office queda fuera hasta tener API.

## PDF / plantillas

- Una plantilla versionada para `DOMICILIO_TRIBUTARIO` (HTML → PDF).
- Placeholders: nombre, RUT, dirección, comuna, servicio, fecha, precio, folio.
- Guardar `TEMPLATE_VERSION` / `TEMPLATE_ID` en cada `DOCUMENTS`.
- Storage S3-compatible (R2, OCI Object Storage). Solo `application/pdf`.
- Si falla la generación: operación `error`, pago intacto, reintento admin.

## NotificationChannel (vacío)

`sendEmail` / `sendWhatsApp` no se implementan. El job de alertas solo inserta `ALERTS` para el CRM.

## Webhooks

Rutas:

- `POST /api/webhooks/payments`
- `POST /api/webhooks/signature`

Verificar firma del vendor cuando no sea stub. Idempotentes. Secrets fuera del repo.

## Fase 2 — transferencia, PDF y firma de prueba

Los contratos de Easy Office no usan Transbank ni Mercado Pago Checkout. El pago del piloto es una transferencia:

- `PAYMENTS_PROVIDER=transferencia`
- Cuentas en `packages/domain/src/easyoffice/catalog.ts` (Banco Estado y Mercado Pago cuenta vista).
- El cliente avisa a `pagos@easyoffice.cl`.
- `POST /api/clients/:id/confirm-payment` en [backend/src/routes/clients.ts](../backend/src/routes/clients.ts) pasa la operación a `pagado`. Si ya estaba pagada, responde sin crear otra ficha.

No hay webhook de pasarela. La ruta `POST /api/webhooks/payments` del diseño anterior queda para una pasarela futura.

PDF: `frontend/lib/documents/` arma el contrato de servicios, el acuerdo de accionistas y los dos arriendos con pdf-lib. Poder simple no se genera.

Firma: `SIGNATURE_PROVIDER=stub`. En la ficha, «Enviar a firma de prueba» y «Marcar firmado» recorren `generado` → `en_firma` → `firmado` y dejan el cambio en `AUDIT_LOG`.

La API (`backend/src/index.ts`, puerto 4000) escribe en MySQL de Aiven. El sitio estático, si no alcanza esa API, sigue guardando en el navegador. Netlify publica solo el frontend y no llama a la API.
