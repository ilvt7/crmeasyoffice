# Documento técnico ejecutivo — Easy Office

**Audiencia:** dueños, administración y contraparte técnica de Easy Office  
**Fecha:** septiembre 2026  
**Versión:** piloto Domicilio Tributario (etapas 1 a 6)  
**Estado hoy:** sitio y API separados. Frontend en el puerto 3000, API en el 4000, datos en MySQL de Aiven. Netlify publica solo el sitio.

Este documento describe **cómo quedará la plataforma cuando estén implementadas todas las etapas del piloto**. No es un catálogo de pantallas de la Etapa 1: es el mapa del sistema que Easy Office operará.

Presentación imprimible y PDF: [presentacion/documento-tecnico-ejecutivo.html](../presentacion/documento-tecnico-ejecutivo.html) · [presentacion/documento-tecnico-ejecutivo.pdf](../presentacion/documento-tecnico-ejecutivo.pdf) (incluye figuras 1–5 de arquitectura).

---

## 1. Resumen ejecutivo

Easy Office necesita dejar de operar clientes en Excel y macros, y dejar de redigitar lo que el cliente ya entregó por la web.

La solución es **una sola plataforma web** con dos caras:

| Cara | Quién la usa | Para qué |
|---|---|---|
| Sitio público | Cliente / visitante | Ver el servicio, cargar antecedentes, pagar y firmar |
| CRM interno | Ejecutivo y admin | Ficha única, dashboard, vencimientos, usuarios y auditoría |

Principio de negocio: **un RUT = una ficha**. Si el cliente contrata por la web o el ejecutivo lo carga en oficina, es el mismo registro. No hay un padrón web y otro de Excel.

El piloto cubre **un servicio de punta a punta: Domicilio Tributario**. Con ese servicio se demuestra contratación, pago, alta en CRM, contrato PDF, firma y alertas de renovación. El modelo queda preparado para más servicios después, sin construirlos ahora.

**Qué hay hoy.** El sitio (Next.js, puerto 3000) y la API (Node, puerto 4000) son proyectos distintos y comparten el catálogo y las reglas en `packages/domain`. Con la API encendida, las fichas se guardan en MySQL de Aiven. Si el sitio no la alcanza, o cuando se abre el export de Netlify, los datos quedan en el navegador.

**Qué falta para el sistema real.** Pasarela de pago, firma con un proveedor real y almacenamiento de PDF fuera del navegador. Esas piezas se montan sobre las mismas pantallas y la misma API, no sobre otro sistema.

---

## 2. El problema que resuelve

Hoy el padrón vive en planillas. Las macros validan y numeran, pero:

- el cliente entrega datos y el ejecutivo los vuelve a tipear;
- hay riesgo de fichas duplicadas o RUT mal digitado;
- los vencimientos de domicilio se siguen a mano;
- no hay un rastro único de “quién cambió qué y cuándo”.

El piloto reemplaza ese circuito por un flujo único:

```mermaid
flowchart LR
  cliente[Cliente] --> web[Sitio público]
  web --> pago[Pago confirmado]
  pago --> ficha[Una ficha CRM]
  ficha --> pdf[Contrato PDF]
  pdf --> firma[Firma electrónica]
  firma --> alerta[Alertas 60 / 30 / 15 / 7]
```

---

## 3. Quién usa la plataforma

```mermaid
flowchart LR
  subgraph personas [Personas]
    visitante[Cliente / visitante]
    ejecutivo[Ejecutivo]
    admin[Admin / dueño]
  end

  subgraph plataforma [Plataforma Easy Office]
    sitio[Sitio público]
    crm[CRM interno]
  end

  subgraph externos [Fuera de la app]
    aiven[(MySQL Aiven)]
    pasarela[Pasarela de pago]
    firma[Firma electrónica]
    storage[Almacenamiento de PDF]
  end

  visitante --> sitio
  ejecutivo --> crm
  admin --> crm
  sitio --> aiven
  crm --> aiven
  sitio --> pasarela
  sitio --> firma
  crm --> storage
```

| Rol | Qué puede hacer en el piloto |
|---|---|
| **Cliente** | Contratar sin cuenta interna. No entra al CRM. |
| **Ejecutivo** | Ver todo el padrón, crear y editar fichas y servicios, ver alertas y el historial de la ficha. No elimina clientes, no gestiona usuarios, no ve la auditoría completa. |
| **Admin** | Todo lo del ejecutivo, más usuarios, baja lógica de cliente, reintentos de PDF/firma, umbrales de alerta y consulta del log de auditoría. Nadie —ni el admin— puede borrar la auditoría. |

Visibilidad del padrón: en el piloto **ambos roles ven todos los clientes**, como el Excel actual. El ejecutivo responsable sirve para filtrar y asignar alertas, no para ocultar filas.

---

## 4. Arquitectura técnica

No son microservicios de negocio. Son dos procesos y un paquete compartido. El sitio y el CRM usan las mismas reglas y, cuando la API está encendida, la misma base.

```mermaid
flowchart LR
  browser[Navegador]
  web["frontend :3000"]
  api["backend :4000"]
  domain["packages/domain"]
  aiven[(MySQL Aiven)]
  netlify[Netlify]
  browser --> web
  browser -->|"fetch /api"| api
  web --> domain
  api --> domain
  api --> aiven
  netlify --> web
```

| Capa | Dónde | Regla |
|---|---|---|
| Presentación | `frontend/`, puerto 3000 | La UI no habla con TypeORM |
| Entrega HTTP | `backend/src/routes/`, puerto 4000 | CORS hacia el sitio; secretos fuera del código |
| Dominio | `packages/domain` | Catálogo, RUT, estados. No depende de Next ni de la base |
| Persistencia | `backend/src/db/` | TypeORM + MySQL Aiven. Un cliente, una fila |
| Integraciones | RUT, patente, correo, PDF en el navegador | El precio no lo envía el navegador |

**Por qué esta forma.** El sitio se exporta estático y Netlify solo publica `frontend/out`. La API queda en su propio proceso, con su puerto y su `.env`. El dominio compartido evita dos catálogos de precios. Si el navegador no alcanza la API, el sitio sigue usable con los datos locales.

### Stack en uso

- **Sitio:** Next.js + TypeScript + Tailwind. Puerto 3000. `output: "export"`.
- **API:** Node + TypeScript. Puerto 4000. Rutas en `backend/src/routes/`.
- **Dominio:** `@easyoffice/domain` (`packages/domain`).
- **Validación:** mismos campos en web y CRM (RUT chileno con dígito verificador).
- **Base:** MySQL de Aiven. TypeORM + `mysql2`.
- **Identidad:** sesión por token, contraseñas hasheadas, roles `admin` y `ejecutivo`.
- **Archivos:** PDF generado en el navegador con pdf-lib.
- **Pagos:** transferencia. El ejecutivo confirma el abono. No hay pasarela.
- **Firma:** prueba en la ficha (`generado` → `en_firma` → `firmado`).
- **Alertas:** `npm run alerts` en el backend. Domicilio tributario a 30, 15 y 5 días. Zona America/Santiago.

---

## 5. Cómo fluye una contratación

Flujo feliz (web):

1. El visitante ve Domicilio Tributario y pulsa contratar.  
2. Completa identidad, contacto y domicilio (persona natural o empresa).  
3. Revisa y confirma.  
4. Paga en la pasarela (o en la pantalla de simulación, si aún no hay vendor).  
5. Solo con **pago confirmado**: se busca o crea el cliente por RUT, se da de alta el servicio (12 meses) y se genera el contrato.  
6. El contrato entra a firma. El PDF queda en la ficha.  
7. El job diario crea alertas internas antes del vencimiento.

```mermaid
flowchart TD
  A[Catálogo] --> B[Formulario]
  B --> C[Revisar]
  C --> D[Pago]
  D --> E{¿Confirmado?}
  E -->|No| F[No hay servicio ni contrato]
  E -->|Sí| G[Una ficha por RUT]
  G --> H[Servicio activo]
  H --> I[PDF + firma]
  I --> J[Alertas en el CRM]
```

**Puerta de dinero.** No se genera PDF ni se crea el servicio hasta que el pago esté confirmado. Un aviso duplicado de la pasarela no crea un segundo cliente. Si falla el PDF o la firma, el cobro se conserva y el admin reintenta.

**Si el RUT ya existía.** Se rellenan solo campos vacíos. Si la web trae un dato distinto al de la ficha, el conflicto queda visible para el ejecutivo: no se pisan a ciegas los datos de oficina.

**Alta solo en CRM.** El ejecutivo puede crear la ficha y el servicio sin pasar por la web (caja o transferencia en observaciones). En el piloto ese caso se registra como operación origen `crm` ya pagada.

Precio de demostración en el prototipo: **$180.000 CLP / año**, hipotético hasta que Easy Office confirme el vigente e IVA.

---

## 6. Qué guarda el sistema

Oracle es la única base. Los PDF no se guardan como archivo dentro de la base: solo la dirección en el almacenamiento.

Entidades principales:

| Entidad | Para qué |
|---|---|
| Clientes | Ficha única por RUT (persona natural o empresa), folio visible |
| Productos | Catálogo; piloto: `DOMICILIO_TRIBUTARIO` |
| Operaciones | Una contratación, con estados desde borrador hasta firmado |
| Pagos | Confirmación de la pasarela; “ventas” del dashboard = pagos confirmados |
| Servicios del cliente | Vigencia (activo / vencido / renovado); renovación = nuevo período, no se pisan fechas |
| Documentos | Contrato generado y, si aplica, PDF firmado |
| Alertas | Avisos 60 / 30 / 15 / 7, solo dentro del CRM |
| Usuarios y roles | Admin y ejecutivo |
| Auditoría | Quién cambió qué, cuándo, valor anterior y nuevo. Solo se agrega; no se edita ni borra |

Baja de cliente: lógica (`activo` / `inactivo` + motivo). Nadie elimina físicamente un cliente desde la aplicación.

**“Ventas” en el dashboard.** Suma operacional de pagos confirmados. **No es facturación ni SII.** El piloto no emite boletas.

---

## 7. Infraestructura

El prototipo de Etapa 1 puede vivir en Netlify porque es solo interfaz. **El sistema completo necesita un servidor Node**: Oracle, sesiones, webhooks de pago/firma y el job de alertas no corren en un sitio estático.

```mermaid
flowchart LR
  nav[Navegador HTTPS] --> app[Next.js en Node<br/>Railway, Render u OCI]
  app --> db[(Oracle)]
  app --> files[Object storage PDF]
  app --> pay[Pasarela]
  app --> sign[Firma]
```

| Ambiente | Dónde |
|---|---|
| Etapa 1 (hoy) | Interfaz en Netlify; datos en el navegador |
| Desarrollo etapas 2+ | App local + Oracle Free en Docker |
| Demo / producción piloto | App Node + Oracle Autonomous o instancia Easy Office; backup diario de la base |

Secretos (claves de pasarela, firma, base) fuera del repositorio. Formulario público con límite de intentos. En almacenamiento, solo PDF.

---

## 8. Cómo se construye, etapa por etapa

El cliente no recibe un sistema distinto en cada entrega. Se construye **el mismo dibujo**, capa por capa.

| Etapa | Entrega | Qué puede hacer Easy Office |
|---|---|---|
| **1 — actual** | Prototipo de interfaz | Recorrer sitio y CRM; validar campos y flujo |
| **2** | Oracle, migraciones, usuarios semilla | Los datos dejan de vivir en el navegador |
| **3** | Reglas de negocio | RUT único, estados, upsert, auditoría |
| **4** | CRM conectado | Ficha, búsqueda, dashboard y alertas reales |
| **5** | Checkout y pago | Cobro (simulado o sandbox) y cero redigitación |
| **6** | PDF y firma | Contrato en la ficha; firma en el flujo |

Dependencia: las etapas 2–6 se congelan con las respuestas del [cuestionario](cuestionario-cliente.md). Sin Excel, campos, contrato, precio y usuarios, el modelo se reharía al llegar los insumos reales.

---

## 9. Qué queda fuera de este piloto

A propósito, para terminar un flujo real y no un framework incompleto:

- WhatsApp y correo transaccional (el diseño deja el gancho; no se implementa)  
- Sucursales como módulo  
- Declaración jurada de soltería y tienda de documentos sueltos  
- Área de cliente con login  
- Facturación electrónica / SII  
- Constructor visual de formularios  
- Migración masiva del Excel histórico (corte en go-live; el Excel queda de consulta)  
- Microservicios, Kubernetes, 2FA  

El modelo de datos **permite** más tipos de servicio después (`producto`, `tipo`), sin UI de constructor en v1.

---

## 10. Qué necesita Easy Office para las etapas 2 a 6

Adjuntos que desbloquean el modelo (detalle en el cuestionario escrito):

1. Excel actual de clientes (con macros, si existen)  
2. Listado de campos de ficha y cuáles son obligatorios  
3. Contrato vigente de domicilio tributario  
4. Logo, textos legales y precio vigente (¿incluye IVA?)  
5. Usuarios iniciales (nombre, email, admin o ejecutivo)  
6. Pasarela de pago y plataforma de firma (¿aplica firma desasistida?)  
7. Si hay Oracle corporativo, Autonomous, o solo demo académica  
8. Confirmar que “ventas” del dashboard, en el piloto, es operacional y no tributario  

Hasta que lleguen, el prototipo usa un diccionario **hipotético** (persona natural / empresa, precio $180.000 CLP).

---

## 11. Criterios de éxito del piloto

Cuando las seis etapas estén cerradas, Easy Office debe poder comprobar:

- Un RUT produce una sola ficha, venga de la web o del CRM.  
- El ejecutivo opera sin consola ni SQL.  
- Admin y ejecutivo respetan la matriz de permisos.  
- Cada cambio de negocio queda en auditoría, y esa bitácora no se altera.  
- Los vencimientos generan alertas internas 60 / 30 / 15 / 7.  
- Hay contrato PDF en la ficha y firma en el flujo (real o de demostración).  
- La demo completa funciona aunque la pasarela o la firma aún sean de prueba.

---

## 12. Cómo leer este documento en una reunión

1. Sección 1 — qué es y qué no es (2 min).  
2. Sección 5 — contratar → pagar → ficha → alerta (el de mayor valor).  
3. Sección 3 y 6 — roles y qué queda registrado.  
4. Sección 8 — etapas: hoy ven pantallas; Oracle, cobro y firma vienen después.  
5. Sección 10 — insumos para no construir sobre supuestos.

Documentos de detalle (equipo técnico): [capas](capas-tecnologicas.md), [flujos](flujos-domicilio-tributario.md), [modelo Oracle](modelo-datos-oracle.md), [RBAC](rbac-auditoria.md), [integraciones](integraciones.md), [backlog](backlog-mvp.md).
