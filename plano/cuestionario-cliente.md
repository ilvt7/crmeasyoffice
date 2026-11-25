# Cuestionario para Easy Office — etapas 2 a 6

**Versión para enviar al cliente:** [cuestionario-cliente.pdf](cuestionario-cliente.pdf) (PDF ejecutivo, 10 páginas, con casillas y espacios de respuesta). Este Markdown es la copia de trabajo del equipo. La fuente de impresión está en [cuestionario-cliente.html](cuestionario-cliente.html).

Documento para que Easy Office responda **por escrito** y adjunte archivos. Con estas respuestas se congelan ficha, modelo Oracle, pagos, contrato y firma, y las etapas siguientes se implementan sobre hechos, no sobre supuestos.

Fuente de negocio: `CRM EASY OFFICE.docx` (sección 14). Diseño actual: [flujos-domicilio-tributario.md](flujos-domicilio-tributario.md), [modelo-datos-oracle.md](modelo-datos-oracle.md), [rbac-auditoria.md](rbac-auditoria.md), [integraciones.md](integraciones.md), [backlog-mvp.md](backlog-mvp.md).

El prototipo (Etapa 1) ya usa un **diccionario hipotético**, precio **$180.000 CLP** y ficha persona natural / empresa. Sin este cuestionario, las etapas 2–6 se construirían sobre esos supuestos y habría retrabajo al llegar el Excel real.

Fuera de este piloto (no hace falta diseñarlos ahora): WhatsApp, sucursales, DJ de soltería como producto, facturación SII, constructor de formularios, área de cliente con login.

## Cómo responder

- Escriba la respuesta debajo de cada pregunta, o complete la tabla de la sección J.
- Marque **confirmo**, **rechazo** o **no aplica** cuando se ofrezca esa opción.
- Donde diga **archivo**, adjunte el documento (Excel, Word, PDF, imagen, logo).
- Si no sabe aún, escriba **pendiente** y una fecha estimada: no deje la celda vacía.

| Bloque | Qué desbloquea |
|---|---|
| **A + B + C + G** | Congelar modelo y CRM (etapas 2–4) |
| **D + E + F** | Checkout, PDF y firma (etapas 5–6) |
| **H + I** | Demo / go-live y textos del sitio (pueden llegar un poco después) |

**A.1–A.6 no son opcionales:** sin Excel, listado de campos, contrato, logo/textos, precio y usuarios, el modelo y la UI se rehacen.

```mermaid
flowchart LR
  q14[Insumos seccion 14] --> e2[Etapa 2 Oracle]
  qFicha[Ficha y Excel] --> e2
  qOps[Operacion diaria] --> e4[Etapa 4 CRM]
  qPay[Pagos] --> e5[Etapa 5 checkout]
  qSign[Contrato y firma] --> e6[Etapa 6 PDF]
  e2 --> e3[Etapa 3 dominio]
  e3 --> e4
  e4 --> e5
  e5 --> e6
```

---

## A. Adjuntos obligatorios (antes de congelar el modelo Oracle)

Etapas que desbloquean: **2** (y base de 3–6).

### A.1 Excel actual de clientes

- **Tipo:** archivo (+ texto)
- **Etapa:** 2
- **Pregunta:** Adjunte la planilla Excel actual de clientes, **con macros** si existen. Si puede, un pantallazo o una nota de **qué hace cada macro** (validaciones, folio, reportes, etc.).

**Respuesta / archivo:**

### A.2 Listado definitivo de campos de ficha (~30)

- **Tipo:** archivo o tabla
- **Etapa:** 2
- **Pregunta:** Liste cada campo con: nombre, obligatorio sí/no, ejemplo de valor, y si aplica a persona natural, empresa o ambos.

**Respuesta / archivo:**

### A.3 Contrato vigente de domicilio tributario

- **Tipo:** archivo (Word o PDF)
- **Etapa:** 2 y 6
- **Pregunta:** Adjunte el contrato que usan hoy para domicilio tributario.

**Respuesta / archivo:**

### A.4 Marca y textos legales

- **Tipo:** archivo + texto
- **Etapa:** 1 residual y 5
- **Pregunta:** Adjunte logo en alta, colores/tipografía si hay marca, y textos legales del sitio (quiénes somos, contacto, disclaimers).

**Respuesta / archivo:**

### A.5 Precio vigente

- **Tipo:** número + opción
- **Etapa:** 2 y 5
- **Pregunta:** Precio vigente del domicilio tributario en CLP. ¿Incluye IVA o es neto? (El prototipo usa $180.000 CLP hipotético.)

**Respuesta:**

- Precio CLP:
- Incluye IVA: confirmo / rechazo / no aplica

### A.6 Usuarios iniciales

- **Tipo:** tabla
- **Etapa:** 2 y 4
- **Pregunta:** Liste usuarios reales de arranque: nombre, email, rol (`admin` o `ejecutivo`).

**Respuesta:**

| Nombre | Email | Rol |
|---|---|---|
| | | |

### A.7 Plataforma de firma electrónica

- **Tipo:** texto + archivo opcional
- **Etapa:** 6
- **Pregunta:** Nombre de la plataforma. Si existe, documentación o contacto de API. ¿El contrato de domicilio admite **firma desasistida**?

**Respuesta:**

- Plataforma:
- API / contacto:
- Firma desasistida aplica: confirmo / rechazo / no aplica / pendiente

### A.8 Pasarela de pago

- **Tipo:** opción + texto
- **Etapa:** 5
- **Pregunta:** ¿Transbank, Mercado Pago u otra? ¿Tienen ambiente sandbox y cuenta ya contratada? ¿Cuáles son las comisiones?

**Respuesta:**

- Pasarela: Transbank / Mercado Pago / otra (especificar):
- Cuenta contratada: sí / no
- Sandbox disponible: sí / no
- Comisiones:

### A.9 Oracle

- **Tipo:** opción
- **Etapa:** 2
- **Pregunta:** ¿Tienen instancia Oracle corporativa, Autonomous OCI, o usamos Oracle Database Free solo para el capstone/demo?

**Respuesta:** corporativa / Autonomous OCI / Free solo demo / otra:

### A.10 Ejemplos reales anonimizados

- **Tipo:** archivo
- **Etapa:** 2 y 6
- **Pregunta:** Un ejemplo de ficha completa (datos ficticios o anonimizados) y un contrato ya emitido, para calzar campos y cláusulas.

**Respuesta / archivo:**

---

## B. Identidad del cliente y duplicados

Etapas que desbloquean: **2–4**.

### B.11 Identificador único

- **Tipo:** sí/no + texto
- **Etapa:** 2
- **Pregunta:** ¿El identificador único es siempre el **RUT**? ¿Hay clientes sin RUT o con RUT provisorio?

**Respuesta:**

### B.12 Un RUT, una ficha

- **Tipo:** sí/no + texto
- **Etapa:** 2
- **Pregunta:** ¿Un RUT puede tener más de una ficha (sucursal, cónyuge, holding, etc.)?

**Respuesta:**

### B.13 Persona natural vs empresa

- **Tipo:** sí/no + texto
- **Etapa:** 2
- **Pregunta:** ¿Contratan personas naturales y empresas? Si sí, ¿qué datos extras pide cada tipo (representante, giro, nombre de fantasía)?

**Respuesta:**

### B.14 Conflicto web vs CRM

- **Tipo:** opción
- **Etapa:** 3–4
- **Pregunta:** Si un cliente ya existe en el CRM y compra por la web con datos distintos, ¿qué debe ocurrir?

Opciones:

1. Se rellenan solo los campos vacíos de la ficha.
2. Se pisan los datos de la ficha con lo de la web.
3. El ejecutivo decide campo a campo.

Hoy el diseño propone: **no pisar**; los conflictos quedan visibles en la ficha.

**Respuesta:** opción 1 / 2 / 3 / otra:

### B.15 Folio

- **Tipo:** texto
- **Etapa:** 2 y 4
- **Pregunta:** ¿El folio lo asigna hoy una macro? ¿Cuál es el formato (prefijo, correlativo, año)? ¿Debe coincidir con el Excel histórico?

**Respuesta:**

---

## C. Servicio piloto: Domicilio Tributario

Etapas que desbloquean: **2 y 5**.

### C.16 Duración

- **Tipo:** opción + texto
- **Etapa:** 2
- **Pregunta:** ¿La vigencia es siempre 12 meses? ¿Hay plazos de 6 o 24 meses?

**Respuesta:** solo 12 / también 6 / también 24 / otra:

### C.17 Fecha de inicio

- **Tipo:** opción
- **Etapa:** 3–5
- **Pregunta:** ¿La fecha de inicio es la del pago, la que elija el cliente, o la que ponga el ejecutivo?

**Respuesta:** fecha del pago / la elige el cliente / la pone el ejecutivo / otra:

### C.18 Dirección tributaria vs contacto

- **Tipo:** sí/no
- **Etapa:** 2
- **Pregunta:** ¿La dirección tributaria contratada puede ser distinta de la dirección de contacto?

**Respuesta:** sí / no

### C.19 Qué incluye el servicio

- **Tipo:** texto
- **Etapa:** 5
- **Pregunta:** ¿Qué incluye exactamente (dirección, recepción de correspondencia, uso en inicio de actividades, etc.)? Este texto va a la ficha pública del sitio.

**Respuesta:**

### C.20 Precio diferenciado

- **Tipo:** sí/no + texto
- **Etapa:** 5
- **Pregunta:** ¿Hay descuentos, promociones o precios distintos para persona natural vs empresa?

**Respuesta:**

### C.21 Varios domicilios vigentes

- **Tipo:** opción
- **Etapa:** 2–4
- **Pregunta:** ¿Un cliente puede tener **varios** domicilios tributarios vigentes a la vez, o solo uno?

**Respuesta:** solo uno / varios

### C.22 Renovación

- **Tipo:** opción
- **Etapa:** 4
- **Pregunta:** Al renovar, ¿se crea un **nuevo período** (el historial del anterior queda intacto) o se extiende la misma fila? Hoy el diseño: nuevo período ligado al anterior.

**Respuesta:** nuevo período / extender la misma fila / otra:

### C.23 Alta solo en CRM (sin web)

- **Tipo:** texto + opción
- **Etapa:** 4–5
- **Pregunta:** ¿Cómo cobran hoy esas altas (transferencia, efectivo, otro)? ¿El ejecutivo debe marcar “pagado” a mano, o el piloto asume cobrado al registrar el servicio?

**Respuesta:**

- Medio de cobro interno:
- El ejecutivo marca pagado a mano: confirmo / el sistema asume cobrado al registrar / otra:

---

## D. Flujo de operación y excepciones

Etapas que desbloquean: **3–6**.

### D.24 Secuencia

- **Tipo:** confirmo / rechazo + texto
- **Etapa:** 3
- **Pregunta:** Confirme la secuencia: pagar → generar contrato → firmar → ficha lista. ¿Hoy ocurre algo en otro orden?

**Respuesta:** confirmo / rechazo. Si rechazo, el orden real es:

### D.25 Pago fallido

- **Tipo:** opción
- **Etapa:** 5
- **Pregunta:** Si el pago falla, ¿el cliente reintenta el mismo trámite o parte de cero?

**Respuesta:** reintenta el mismo / parte de cero / otra:

### D.26 Pago ok y firma fallida o rechazada

- **Tipo:** sí/no + texto
- **Etapa:** 5–6
- **Pregunta:** Si ya pagó pero la firma falla o el cliente rechaza: ¿el servicio igual queda activo? ¿Hay reembolso?

**Respuesta:**

- Servicio queda activo: sí / no
- Reembolso: sí / no / según caso:

### D.27 Anulación o devolución

- **Tipo:** sí/no + texto
- **Etapa:** 5
- **Pregunta:** ¿Hay anulación o devolución en los primeros N días? Si sí, ¿quién la autoriza? (Hoy: solo admin, si existiera.)

**Respuesta:**

- Existe anulación/devolución: sí / no
- Plazo (días):
- Quién autoriza:

### D.28 Timeout de pago

- **Tipo:** número u opción
- **Etapa:** 5
- **Pregunta:** ¿60 minutos está bien como plazo para pagar, u otro (el de la pasarela)?

**Respuesta:** 60 minutos / el de la pasarela / otro:

### D.29 Declaraciones juradas

- **Tipo:** opción
- **Etapa:** 5
- **Pregunta:** ¿Las DJ de domicilio y de soltería se venden aparte en este piloto o quedan fuera? Hoy: **fuera**; solo el servicio domicilio tributario.

**Respuesta:** fuera del piloto / se venden aparte ahora / otra:

---

## E. Pagos y dashboard

Etapas que desbloquean: **5**.

### E.30 Significado de “ventas”

- **Tipo:** confirmo / rechazo
- **Etapa:** 5
- **Pregunta:** ¿“Ventas” del dashboard = montos cobrados en la pasarela, **sin boleta ni factura SII**? Confirme que eso es aceptable en el piloto.

**Respuesta:** confirmo / rechazo. Si rechazo, qué deben mostrar:

### E.31 Cortes de ventas

- **Tipo:** opción
- **Etapa:** 4–5
- **Pregunta:** ¿Necesitan ver ventas por ejecutivo, o solo total / por período?

**Respuesta:** por ejecutivo / solo total y período / ambos

### E.32 Precio sitio vs CRM

- **Tipo:** opción
- **Etapa:** 5
- **Pregunta:** ¿El precio del sitio debe coincidir siempre con el cobrado, o el ejecutivo puede registrar otro monto en el CRM?

**Respuesta:** siempre el del sitio / el ejecutivo puede registrar otro monto

### E.33 Comprobante al cliente

- **Tipo:** opción
- **Etapa:** 5
- **Pregunta:** ¿Requieren comprobante por email al cliente en el piloto, o basta la pantalla de resultado?

**Respuesta:** basta la pantalla / email obligatorio / otra:

---

## F. Contrato, PDF y firma

Etapas que desbloquean: **6**.

### F.34 Formato de plantilla

- **Tipo:** opción
- **Etapa:** 6
- **Pregunta:** ¿La plantilla debe ser Word, PDF, o da igual HTML → PDF si el texto legal es el mismo?

**Respuesta:** Word / PDF / da igual HTML→PDF / otra:

### F.35 Placeholders obligatorios

- **Tipo:** lista
- **Etapa:** 6
- **Pregunta:** Además de nombre, RUT, dirección, comuna, fecha, precio y folio, ¿qué otros campos **deben** ir en el contrato?

**Respuesta:**

### F.36 Firmantes

- **Tipo:** texto
- **Etapa:** 6
- **Pregunta:** ¿Quién firma? ¿Solo el cliente, o también Easy Office? ¿Cuántos firmantes?

**Respuesta:**

### F.37 Tipo de firma

- **Tipo:** opción
- **Etapa:** 6
- **Pregunta:** ¿La firma debe ser electrónica avanzada (Ley 19.799) o basta simple / desasistida para este contrato?

**Respuesta:** avanzada Ley 19.799 / simple / desasistida / no sabemos aún

### F.38 Reintentos de PDF y firma

- **Tipo:** confirmo / rechazo
- **Etapa:** 6
- **Pregunta:** ¿Solo el **admin** puede reenviar a firma o regenerar el PDF si falla? (Hoy: ejecutivo no.)

**Respuesta:** confirmo / rechazo. Si rechazo, quién más:

### F.39 Edición de cláusulas en v1

- **Tipo:** opción
- **Etapa:** 6
- **Pregunta:** ¿El admin edita cláusulas en el CRM en la primera versión, o los cambios de contrato son un archivo nuevo que el equipo versiona? Hoy: **no se edita en la UI**.

**Respuesta:** no se edita en UI (el equipo versiona) / el admin edita en el CRM / otra:

---

## G. CRM diario, roles y alertas

Etapas que desbloquean: **4**.

### G.40 Visibilidad del padrón

- **Tipo:** opción
- **Etapa:** 4
- **Pregunta:** ¿Cada ejecutivo ve **todo** el padrón (como el Excel actual) o solo sus clientes asignados?

**Respuesta:** todo el padrón / solo los asignados

### G.41 Asignación en compra web

- **Tipo:** texto
- **Etapa:** 4–5
- **Pregunta:** ¿Cómo se asigna el ejecutivo responsable cuando la compra entra por la web? Hoy: un ejecutivo por defecto, configurable.

**Respuesta:**

### G.42 Umbrales de alerta

- **Tipo:** sí/no + texto
- **Etapa:** 4
- **Pregunta:** Alertas a 60 / 30 / 15 / 7 días: ¿son fijos o el admin debe poder cambiarlos? ¿Hay otros umbrales?

**Respuesta:**

- El admin puede cambiarlos: sí / no
- Otros umbrales (días):

### G.43 Alerta ignorada

- **Tipo:** opción
- **Etapa:** 4
- **Pregunta:** Si una alerta se ignora: ¿se escala a otro usuario, se repite, o queda en bandeja hasta marcarla hecha?

**Respuesta:** queda en bandeja / se repite / se escala / otra:

### G.44 Canal de alertas en el piloto

- **Tipo:** confirmo / rechazo
- **Etapa:** 4
- **Pregunta:** ¿En el piloto las alertas viven **solo** en la bandeja interna del CRM (sin email ni WhatsApp)?

**Respuesta:** confirmo / rechazo. Si rechazo, qué canal:

### G.45 Qué auditar

- **Tipo:** confirmo / rechazo + texto
- **Etapa:** 4
- **Pregunta:** Hoy se auditan altas y ediciones de ficha, servicio, pago, documento, usuarios y logins; **no** las búsquedas. ¿Eso cubre lo que consideran un “cambio importante”?

**Respuesta:** confirmo / rechazo. Falta auditar:

### G.46 Contraseña y 2FA

- **Tipo:** texto + sí/no
- **Etapa:** 4
- **Pregunta:** ¿Contraseña mínima aceptable? Hoy: 8 o más caracteres. ¿Exigen 2FA ya en el piloto? Hoy: **sin 2FA**.

**Respuesta:**

- Mínimo de caracteres:
- 2FA en el piloto: sí / no

### G.47 Descarga de PDF

- **Tipo:** sí/no
- **Etapa:** 4 y 6
- **Pregunta:** ¿El ejecutivo puede descargar todos los PDF de la ficha?

**Respuesta:** sí / no

---

## H. Datos, hosting y corte con Excel

Etapas que desbloquean: **demo / go-live** (2 en adelante si hay restricción de país).

### H.48 Ubicación de los datos

- **Tipo:** opción
- **Etapa:** 2 / demo
- **Pregunta:** ¿Los datos personales pueden estar en un servidor fuera de Chile (p. ej. demo académica) o exigen hosting en Chile u OCI?

**Respuesta:** pueden estar fuera / solo Chile / solo OCI / otra:

### H.49 Partir en cero

- **Tipo:** confirmo / rechazo
- **Etapa:** 4 / go-live
- **Pregunta:** ¿El piloto parte **sin importar** el Excel y el histórico queda en Excel de solo lectura hasta un import posterior?

**Respuesta:** confirmo / rechazo. Si rechazo, qué hay que importar al día 1:

### H.50 Limpieza para un import futuro

- **Tipo:** texto
- **Etapa:** posterior al piloto
- **Pregunta:** Si más adelante hay import CSV, ¿quién limpia RUT duplicados y filas incompletas (Easy Office o el equipo)?

**Respuesta:**

### H.51 Baja de cliente y retención

- **Tipo:** confirmo / rechazo + texto
- **Etapa:** 4
- **Pregunta:** ¿La baja la hace solo el admin, con motivo, **sin borrar** historial ni auditoría? ¿Hay plazo de retención de datos personales?

**Respuesta:**

- Baja solo admin con motivo, sin borrar historial: confirmo / rechazo
- Plazo de retención:

### H.52 Uso operativo

- **Tipo:** texto + sí/no
- **Etapa:** 4
- **Pregunta:** ¿Cuál es el horario de operación? ¿El CRM se usará en celular en terreno?

**Respuesta:**

- Horario:
- Uso en celular: sí / no

---

## I. Marca y textos del sitio público

Etapas que desbloquean: **1 residual y 5**.

### I.53 Datos de contacto y pie de página

- **Tipo:** texto
- **Etapa:** 5
- **Pregunta:** Nombre comercial, slogan, teléfono, email y dirección de Easy Office para pie de página y /contacto.

**Respuesta:**

- Nombre comercial:
- Slogan:
- Teléfono:
- Email:
- Dirección:

### I.54 Textos de la ficha de domicilio

- **Tipo:** texto o archivo
- **Etapa:** 5
- **Pregunta:** Textos de beneficios, requisitos y condiciones para la página pública del servicio.

**Respuesta / archivo:**

### I.55 Otros servicios en el catálogo

- **Tipo:** sí/no + lista
- **Etapa:** 5
- **Pregunta:** ¿Hay más servicios que deban **aparecer** en el catálogo aunque aún no se puedan contratar?

**Respuesta:** no / sí, estos:

---

## J. Confirmar o rechazar supuestos actuales

Marque **confirmo** o **rechazo**. Si rechaza, escriba el criterio correcto en “Corrección”. Esto es más rápido que reescribir las secciones anteriores.

| # | Supuesto actual del diseño | Confirmo / rechazo | Corrección |
|---|---|---|---|
| J.1 | Un RUT = una ficha | | |
| J.2 | Clientes de tipo `persona_natural` y `empresa` | | |
| J.3 | Vigencia por defecto = 12 meses | | |
| J.4 | Renovación = nuevo período ligado al anterior (no se pisan fechas) | | |
| J.5 | El ejecutivo ve todo el padrón; el campo “responsable” solo filtra | | |
| J.6 | “Ventas” = pagos confirmados de la pasarela; no es facturación SII | | |
| J.7 | Alertas solo en bandeja del CRM (sin email ni WhatsApp en el piloto) | | |
| J.8 | En la demo, pago y firma pueden ser *stub* (simulados) | | |
| J.9 | No hay área de cliente con login en el piloto | | |
| J.10 | Fuera del piloto: SII, WhatsApp, sucursales, DJ como producto, constructor de formularios | | |
| J.11 | Conflicto web vs ficha: no pisar datos del ejecutivo; dejar el conflicto visible | | |
| J.12 | No generar contrato ni alta de servicio hasta pago confirmado | | |
| J.13 | Precio público hipotético $180.000 CLP hasta que entreguen el vigente | | |
| J.14 | Admin no edita cláusulas legales en la UI de v1 | | |
| J.15 | Zona horaria `America/Santiago` | | |

---

## Criterio de “listo para implementar”

| Paquete | Bloques que deben estar respondidos | Qué se congela |
|---|---|---|
| Modelo y CRM | **A + B + C + G** (sobre todo A.1–A.6) | Esquema Oracle, ficha, producto, roles |
| Checkout y cierre | **D + E + F** (más A.7–A.8 y A.3) | Pago, excepciones, PDF, firma |
| Demo / marca | **H + I** | Hosting, corte Excel, textos del sitio |

Cuando Easy Office devuelva este archivo, el equipo desmarca el checklist de [backlog-mvp.md](backlog-mvp.md) y deja de etiquetar el diccionario de [flujos-domicilio-tributario.md](flujos-domicilio-tributario.md) como hipotético en los puntos confirmados.
