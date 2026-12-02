"use client";

import { useMemo, useRef, useState } from "react";
import {
  addMonths,
  BANKS,
  BRANCHES,
  CATALOG,
  catalogByName,
  emptyEstacionamiento,
  emptyService,
  emptyVehiculo,
  formatRut,
  isValidRut,
  localToday,
  nombreLegible,
  normalizarPatente,
  patenteValida,
  pinEmision,
  reglasDe,
  validateEnrolamiento,
  vigenciaTexto,
  type Enrolamiento,
  type EstacionamientoArriendo,
  type ServiceLine,
  type VehiculoArriendo,
} from "@easyoffice/domain";
import { formatClp, resolveApiBase } from "@/lib/mock/store";

export function emptyEnrolamiento(_mode: "web" | "crm"): Enrolamiento {
  return {
    kind: "empresa",
    legalName: "",
    rut: "",
    representanteLegal: "",
    rutRepresentante: "",
    domicilioRepresentante: "",
    comunaRepresentante: "",
    regionRepresentante: "METROPOLITANA",
    giro: "",
    email: "",
    phone: "",
    fechaEscritura: "",
    sitioNotaria: "",
    sucursalId: "la-florida",
    fechaInicio: localToday(),
    duracion: "(12 MESES)",
    bancoId: "banco-estado",
    incluyeServicio: false,
    incluyeVehiculo: false,
    incluyeEstacionamiento: false,
    vehiculo: emptyVehiculo(),
    estacionamiento: emptyEstacionamiento(),
    services: [emptyService()],
    notes: "",
  };
}

export function EnrolamientoForm({
  mode,
  initial,
  submitLabel,
  onSubmit,
}: {
  mode: "web" | "crm";
  initial?: Enrolamiento;
  submitLabel: string;
  onSubmit: (value: Enrolamiento) => void | Promise<void>;
}) {
  const [form, setForm] = useState<Enrolamiento>(initial ?? emptyEnrolamiento(mode));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [avisoVehiculo, setAvisoVehiculo] = useState("");
  const [avisoRut, setAvisoRut] = useState("");
  const [rutRechazado, setRutRechazado] = useState("");
  const [giroAyuda, setGiroAyuda] = useState(false);
  const patentesConsultadas = useRef(new Set<string>());
  const rutsConsultados = useRef(new Map<string, { razonSocial: string; nombreOculto: boolean; inicioActividades: boolean }>());
  const branch = BRANCHES.find((item) => item.id === form.sucursalId);
  const web = mode === "web";
  const card = web
    ? "grid gap-5 rounded-2xl border border-line bg-white p-6 shadow-[0_12px_40px_rgba(28,31,36,0.05)]"
    : "grid gap-3 border border-line bg-white p-4";
  const heading = web ? "text-lg font-semibold tracking-tight" : "text-sm font-bold uppercase tracking-wider text-accent";
  const vencimiento = useMemo(() => previewVencimiento({ ...form, fechaInicio: localToday() }), [form]);

  function set<K extends keyof Enrolamiento>(key: K, value: Enrolamiento[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setSucursal(sucursalId: string) {
    const sede = BRANCHES.find((item) => item.id === sucursalId);
    setForm((current) => ({
      ...current,
      sucursalId,
      regionRepresentante: sede?.region ?? current.regionRepresentante,
    }));
  }

  function textoDeFicha(
    ficha: { razonSocial: string; nombreOculto: boolean; inicioActividades: boolean },
    kind: Enrolamiento["kind"],
    nombreActual: string,
  ) {
    const inicio = ficha.inicioActividades ? "Con inicio de actividades." : "Sin inicio de actividades.";
    if (kind === "empresa" && ficha.razonSocial && !ficha.nombreOculto) {
      const distinto = nombreActual.trim() && nombreActual.trim().toUpperCase() !== ficha.razonSocial.toUpperCase();
      return distinto
        ? `La razón social quedó como la del SII: ${ficha.razonSocial}. ${inicio}`
        : `Razón social según el SII: ${ficha.razonSocial}. ${inicio}`;
    }
    return `El RUT está registrado en el SII. ${inicio}`;
  }

  function setKind(kind: Enrolamiento["kind"]) {
    const ficha = rutsConsultados.current.get(form.rut);
    if (ficha) setAvisoRut(textoDeFicha(ficha, kind, form.legalName));
    setForm((current) => ({
      ...current,
      kind,
      legalName:
        kind === "empresa" && ficha && ficha.razonSocial && !ficha.nombreOculto ? ficha.razonSocial : current.legalName,
      ...(kind === "persona_natural"
        ? { representanteLegal: "", rutRepresentante: "", fechaEscritura: "", sitioNotaria: "" }
        : {}),
    }));
  }

  async function consultarRutEnFormulario(raw: string) {
    if (!isValidRut(raw)) {
      setAvisoRut("");
      setRutRechazado("");
      return;
    }
    const formateado = formatRut(raw);
    set("rut", formateado);
    const guardada = rutsConsultados.current.get(formateado);
    if (guardada) {
      setRutRechazado("");
      setAvisoRut(textoDeFicha(guardada, form.kind, form.legalName));
      if (form.kind === "empresa" && guardada.razonSocial && !guardada.nombreOculto) set("legalName", guardada.razonSocial);
      return;
    }
    const base = resolveApiBase();
    if (!base) {
      setAvisoRut("No se pudo consultar el RUT. Complete los datos a mano.");
      setRutRechazado("");
      return;
    }
    setAvisoRut("Consultando RUT en el SII…");
    setRutRechazado("");
    try {
      const response = await fetch(`${base}/api/rut?rut=${encodeURIComponent(formateado)}`);
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        razonSocial?: string;
        nombreOculto?: boolean;
        inicioActividades?: boolean;
      };
      if (response.status === 503) {
        setAvisoRut(body.error || "Consulta no configurada. Complete los datos a mano.");
        setRutRechazado("");
        return;
      }
      if (response.status === 404) {
        const mensaje = body.error || "Este RUT no está en el SII.";
        setRutRechazado(mensaje);
        setAvisoRut("");
        setErrors((current) => ({ ...current, rut: mensaje }));
        return;
      }
      if (!response.ok || (body.razonSocial === undefined && body.inicioActividades === undefined)) {
        const mensaje = body.error || "No se pudo consultar el RUT en el SII. No se puede guardar hasta que la consulta responda.";
        setRutRechazado(mensaje);
        setAvisoRut("");
        setErrors((current) => ({ ...current, rut: mensaje }));
        return;
      }
      const ficha = {
        razonSocial: body.razonSocial ?? "",
        nombreOculto: Boolean(body.nombreOculto),
        inicioActividades: Boolean(body.inicioActividades),
      };
      rutsConsultados.current.set(formateado, ficha);
      setRutRechazado("");
      setErrors((current) => {
        const next = { ...current };
        delete next.rut;
        return next;
      });
      setAvisoRut(textoDeFicha(ficha, form.kind, form.legalName));
      if (form.kind === "empresa" && ficha.razonSocial && !ficha.nombreOculto) set("legalName", ficha.razonSocial);
    } catch {
      setAvisoRut("No se pudo consultar el RUT. Complete los datos a mano.");
      setRutRechazado("");
    }
  }

  function setService(index: number, patch: Partial<ServiceLine>) {
    setForm((current) => {
      const services = [...current.services];
      services[index] = { ...services[index], ...patch };
      return { ...current, services };
    });
  }

  function chooseService(index: number, name: string) {
    const found = catalogByName(name);
    setService(
      index,
      found
        ? { name: found.name, priceClp: found.priceClp, cycle: found.cycle, description: found.description }
        : emptyService(),
    );
  }

  function setVehiculo<K extends keyof VehiculoArriendo>(key: K, value: VehiculoArriendo[K]) {
    setForm((current) => ({ ...current, vehiculo: { ...current.vehiculo, [key]: value } }));
  }

  function setEstacionamiento<K extends keyof EstacionamientoArriendo>(key: K, value: EstacionamientoArriendo[K]) {
    setForm((current) => ({ ...current, estacionamiento: { ...current.estacionamiento, [key]: value } }));
  }

  async function consultarPatenteEnFormulario(raw: string) {
    const patente = normalizarPatente(raw);
    if (!patente) {
      setAvisoVehiculo("");
      return;
    }
    if (!patenteValida(patente)) {
      setAvisoVehiculo("La patente no tiene un formato reconocible. Complete los datos a mano.");
      return;
    }
    if (patentesConsultadas.current.has(patente)) return;
    const base = resolveApiBase();
    if (!base) {
      setAvisoVehiculo("No se pudo consultar la patente. Complete los datos a mano.");
      return;
    }
    setAvisoVehiculo("Consultando patente…");
    try {
      const response = await fetch(`${base}/api/vehicles/plate?patente=${encodeURIComponent(patente)}`);
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        marca?: string;
        modelo?: string;
        anio?: string;
        color?: string;
        vin?: string;
      };
      if (!response.ok) {
        setAvisoVehiculo(body.error || "No se pudo consultar la patente. Complete los datos a mano.");
        return;
      }
      patentesConsultadas.current.add(patente);
      setForm((current) => ({
        ...current,
        vehiculo: {
          ...current.vehiculo,
          patente,
          ...(body.marca ? { marca: body.marca } : {}),
          ...(body.modelo ? { modelo: body.modelo } : {}),
          ...(body.anio ? { anio: body.anio } : {}),
          ...(body.color ? { color: body.color } : {}),
          ...(body.vin ? { vin: body.vin } : {}),
        },
      }));
      setAvisoVehiculo("Datos del vehículo completados. Puede corregirlos.");
    } catch {
      setAvisoVehiculo("No se pudo consultar la patente. Complete los datos a mano.");
    }
  }

  return (
    <form
      className={web ? "grid gap-6 [&_.field]:rounded-lg" : "grid gap-4"}
      onSubmit={(event) => {
        event.preventDefault();
        const payload = pinEmision({
          ...form,
          regionRepresentante: branch?.region ?? form.regionRepresentante,
        });
        const next = validateEnrolamiento(payload, mode);
        if (rutRechazado) next.rut = rutRechazado;
        setErrors(next);
        if (Object.keys(next).length) return;
        void onSubmit(payload);
      }}
    >
      <section className={card}>
        <h2 className={heading}>Qué se contrata</h2>
        <p className="text-sm leading-6 text-muted">
          Marque servicios, arriendo de vehículo, arriendo de estacionamiento o cualquier combinación. Ninguno es
          obligatorio. El precio de un servicio queda fijo y es más IVA.
        </p>
        <p className="text-sm leading-6 text-muted">
          Bodega, contabilidad y los trámites con precio «desde» se cotizan con un ejecutivo. No se contratan en este
          formulario.
        </p>
        {errors.seleccion ? <p className="text-sm text-accent">{errors.seleccion}</p> : null}
        <div className={web ? "grid gap-3 md:grid-cols-3" : "grid gap-2"}>
          {(
            [
              ["incluyeServicio", "Servicios", "Catálogo con precio fijo. Puede agregar más de uno."],
              ["incluyeVehiculo", "Vehículo", "Arriendo con plazo y renta acordados."],
              ["incluyeEstacionamiento", "Estacionamiento", "Arriendo con meses de vigencia y prórroga."],
            ] as const
          ).map(([key, title, text]) => (
            <label
              key={key}
              className={
                web
                  ? `cursor-pointer rounded-xl border p-4 transition ${form[key] ? "border-accent bg-[#eef8ef]" : "border-line hover:border-heading"}`
                  : "flex items-center gap-2 text-sm font-semibold"
              }
            >
              <span className={web ? "flex items-center gap-2" : "contents"}>
                <input
                  type="checkbox"
                  className={web ? "accent-[#21b55a]" : undefined}
                  checked={form[key]}
                  onChange={(e) => set(key, e.target.checked)}
                />
                <span className={web ? "text-sm font-semibold" : undefined}>
                  {web ? title : key === "incluyeServicio" ? "Servicios (puede agregar más de uno)" : key === "incluyeVehiculo" ? "Arriendo de vehículo" : "Arriendo de estacionamiento"}
                </span>
              </span>
              {web ? <span className="mt-2 block text-xs leading-5 text-muted">{text}</span> : null}
            </label>
          ))}
        </div>
      </section>

      <section className={card}>
        <h2 className={heading}>Sucursal y vigencia</h2>
        <label className="text-sm font-semibold">
          Sucursal
          <select className="field mt-1" value={form.sucursalId} onChange={(e) => setSucursal(e.target.value)}>
            {BRANCHES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {item.sigla ? ` (${item.sigla})` : " (sigla pendiente)"}
              </option>
            ))}
          </select>
        </label>
        {errors.sucursalId ? <p className="text-sm text-accent">{errors.sucursalId}</p> : null}
        {branch ? (
          <p className="text-sm text-muted">
            {branch.address}. {branch.comuna}, {branch.region}. Rol {branch.rol || "sin rol informado"}.
          </p>
        ) : null}
        <div className={web ? "rounded-xl bg-soft px-4 py-4 text-sm" : "border border-line p-4 text-sm"}>
          <p className="font-semibold">Fecha de emisión</p>
          <p className="mt-1 text-lg tracking-tight">{formatFecha(localToday())}</p>
          <p className="mt-2 leading-6 text-muted">
            Es el día en que se registra esta solicitud. No se adelanta ni se atrasa. Cada servicio trae su propia
            vigencia; un trámite único no abre un período.
          </p>
        </div>
        {vencimiento.length ? (
          <div className="text-sm leading-6">
            {vencimiento.map((linea) => (
              <p key={linea}>{linea}</p>
            ))}
          </div>
        ) : null}
        <label className="text-sm font-semibold">
          Banco / cuenta
          <select className="field mt-1" value={form.bancoId} onChange={(e) => set("bancoId", e.target.value)}>
            {BANKS.map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {form.incluyeServicio ? (
        <ServiciosSection
          web={web}
          fechaInicio={localToday()}
          services={form.services}
          errors={errors}
          onChoose={chooseService}
          onAdd={() => setForm((current) => ({ ...current, services: [...current.services, emptyService()] }))}
          onRemove={(index) =>
            setForm((current) => ({ ...current, services: current.services.filter((_, item) => item !== index) }))
          }
        />
      ) : null}

      {form.incluyeVehiculo ? (
        <section className={card}>
          <h2 className={heading}>Arriendo de vehículo</h2>
          <Field
            label="Patente"
            value={form.vehiculo.patente}
            error={errors.patente}
            onChange={(v) => setVehiculo("patente", v)}
            onBlur={(v) => void consultarPatenteEnFormulario(v)}
          />
          {avisoVehiculo ? <p className="text-sm text-muted">{avisoVehiculo}</p> : null}
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Marca" value={form.vehiculo.marca} error={errors.marca} onChange={(v) => setVehiculo("marca", v)} />
            <Field label="Modelo" value={form.vehiculo.modelo} error={errors.modelo} onChange={(v) => setVehiculo("modelo", v)} />
            <Field label="Año" value={form.vehiculo.anio} error={errors.anio} onChange={(v) => setVehiculo("anio", v)} />
            <Field label="Color" value={form.vehiculo.color} error={errors.color} onChange={(v) => setVehiculo("color", v)} />
            <Field label="VIN / chasis" value={form.vehiculo.vin} error={errors.vin} onChange={(v) => setVehiculo("vin", v)} />
          </div>
          <Field label="Plazo (meses)" value={form.vehiculo.plazo} error={errors.plazo} onChange={(v) => setVehiculo("plazo", v)} />
          {/^[1-9]\d*$/.test(form.vehiculo.plazo.trim()) ? (
            <p className="text-sm text-muted">
              Término: {formatFecha(addMonths(localToday(), Number(form.vehiculo.plazo.trim())))}
            </p>
          ) : null}
          <Field
            label="Día de pago (primeros X días del mes)"
            value={form.vehiculo.diaPago}
            error={errors.diaPago}
            onChange={(v) => setVehiculo("diaPago", v)}
          />
          <Field label="Renta mensual" value={form.vehiculo.renta} error={errors.rentaVehiculo} onChange={(v) => setVehiculo("renta", v)} />
          <Reglas items={reglasDe("arriendo_vehiculo")} />
        </section>
      ) : null}

      {form.incluyeEstacionamiento ? (
        <section className={card}>
          <h2 className={heading}>Arriendo de estacionamiento</h2>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Número" value={form.estacionamiento.numero} error={errors.numero} onChange={(v) => setEstacionamiento("numero", v)} />
            <Field label="Piso" value={form.estacionamiento.piso} error={errors.piso} onChange={(v) => setEstacionamiento("piso", v)} />
            <Field
              label="Departamento"
              value={form.estacionamiento.departamento}
              error={errors.departamento}
              onChange={(v) => setEstacionamiento("departamento", v)}
            />
            <Field
              label="Meses de vigencia"
              value={form.estacionamiento.mesesVigencia}
              error={errors.mesesVigencia}
              onChange={(v) => setEstacionamiento("mesesVigencia", v)}
            />
            <Field
              label="Meses de prórroga"
              value={form.estacionamiento.mesesProrroga}
              error={errors.mesesProrroga}
              onChange={(v) => setEstacionamiento("mesesProrroga", v)}
            />
          </div>
          <Field
            label="Dirección"
            value={form.estacionamiento.direccion}
            error={errors.direccionArriendo}
            onChange={(v) => setEstacionamiento("direccion", v)}
          />
          <Field
            label="Inscripción (fojas, número, conservador y año)"
            value={form.estacionamiento.inscripcion}
            error={errors.inscripcion}
            onChange={(v) => setEstacionamiento("inscripcion", v)}
          />
          <Field
            label="Renta mensual"
            value={form.estacionamiento.renta}
            error={errors.rentaEstacionamiento}
            onChange={(v) => setEstacionamiento("renta", v)}
          />
          <Reglas items={reglasDe("arriendo_estacionamiento")} />
        </section>
      ) : null}

      <section className={card}>
        <h2 className={heading}>{form.kind === "persona_natural" ? "Datos de la persona" : "Datos de la empresa y representante"}</h2>
        <label className="text-sm font-semibold">
          Tipo de cliente
          <select className="field mt-1" value={form.kind} onChange={(e) => setKind(e.target.value as Enrolamiento["kind"])}>
            <option value="empresa">Empresa</option>
            <option value="persona_natural">Persona natural</option>
          </select>
        </label>
        <Field
          label={form.kind === "persona_natural" ? "Nombre" : "Razón social"}
          value={form.legalName}
          error={errors.legalName}
          onChange={(v) => set("legalName", v)}
        />
        <Field
          label="RUT"
          value={form.rut}
          error={errors.rut}
          onChange={(v) => {
            setRutRechazado("");
            setAvisoRut("");
            set("rut", v);
          }}
          onBlur={(v) => void consultarRutEnFormulario(v)}
          placeholder="123456785"
        />
        {avisoRut ? <p className="text-sm text-muted">{avisoRut}</p> : null}
        {form.kind === "empresa" ? (
          <>
            <Field label="Representante legal" value={form.representanteLegal} error={errors.representanteLegal} onChange={(v) => set("representanteLegal", v)} />
            <Field
              label="RUT representante"
              value={form.rutRepresentante}
              error={errors.rutRepresentante}
              onChange={(v) => set("rutRepresentante", v)}
              onBlur={(v) => {
                if (isValidRut(v)) set("rutRepresentante", formatRut(v));
              }}
            />
          </>
        ) : null}
        <Field
          label={form.kind === "persona_natural" ? "Domicilio" : "Domicilio representante"}
          value={form.domicilioRepresentante}
          onChange={(v) => set("domicilioRepresentante", v)}
        />
        <div className="grid gap-3 md:grid-cols-2">
          <Field
            label={form.kind === "persona_natural" ? "Comuna" : "Comuna representante"}
            value={form.comunaRepresentante}
            onChange={(v) => set("comunaRepresentante", v)}
          />
          <Field
            label={form.kind === "persona_natural" ? "Región" : "Región representante"}
            value={branch?.region ?? form.regionRepresentante}
            readOnly
            onChange={() => undefined}
          />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <label htmlFor="giro-principal" className="text-sm font-semibold">
              Giro principal
            </label>
            <button
              type="button"
              className="inline-flex text-[#ffc107] hover:text-[#e0a800]"
              aria-label="Qué es el giro principal"
              onClick={() => setGiroAyuda(true)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8 4a.905.905 0 0 0-.9.995l.35 3.507a.552.552 0 0 0 1.1 0l.35-3.507A.905.905 0 0 0 8 4m.002 6a1 1 0 1 0 0 2 1 1 0 0 0 0-2" />
              </svg>
            </button>
          </div>
          <input
            id="giro-principal"
            className="field mt-1"
            value={form.giro}
            onChange={(event) => set("giro", event.target.value)}
          />
        </div>
        {giroAyuda ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
            onClick={() => setGiroAyuda(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="giro-ayuda-titulo"
              className="w-full max-w-md overflow-hidden rounded-lg border border-black/20 bg-white text-left shadow-[0_0.5rem_1rem_rgba(0,0,0,0.15)]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#dee2e6] px-4 py-3">
                <h2 id="giro-ayuda-titulo" className="text-base font-semibold tracking-normal text-[#212529]">
                  Giro principal
                </h2>
                <button
                  type="button"
                  className="inline-flex h-8 w-8 items-center justify-center rounded text-2xl leading-none text-black/50 hover:bg-black/5 hover:text-black"
                  aria-label="Cerrar"
                  onClick={() => setGiroAyuda(false)}
                >
                  ×
                </button>
              </div>
              <p className="px-4 py-4 text-[0.95rem] leading-relaxed text-[#212529]">
                la actividad central o que genera mayores ingresos para una persona o empresa
              </p>
              <div className="flex justify-end border-t border-[#dee2e6] bg-[#f8f9fa] px-4 py-3">
                <button
                  type="button"
                  className="rounded border border-[#6c757d] bg-white px-3 py-1.5 text-sm font-normal text-[#6c757d] hover:bg-[#6c757d] hover:text-white"
                  onClick={() => setGiroAyuda(false)}
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        ) : null}
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Email" value={form.email} error={errors.email} onChange={(v) => set("email", v)} />
          <Field label="Celular (8 o 9 dígitos)" value={form.phone} error={errors.phone} onChange={(v) => set("phone", v)} />
        </div>
        {form.kind === "empresa" ? (
          <div className="grid gap-3 md:grid-cols-2 md:items-end">
            <div>
              <p className="text-sm font-semibold">Fecha escritura / estatuto</p>
              <p className="mt-1 text-lg tracking-tight">{formatFecha(localToday())}</p>
            </div>
            <Field label="Sitio / notaría" value={form.sitioNotaria} onChange={(v) => set("sitioNotaria", v)} />
          </div>
        ) : null}
      </section>

      <label className="text-sm font-semibold">
        Observaciones
        <textarea className="field mt-1 min-h-20" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
      </label>
      <button className="btn-accent w-fit" type="submit">
        {submitLabel}
      </button>
    </form>
  );
}

function formatFecha(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return iso;
  return new Date(year, month - 1, day).toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" });
}

function previewVencimiento(form: Enrolamiento) {
  const lineas: string[] = [];
  if (form.incluyeServicio) {
    for (const line of form.services.filter((item) => item.name)) {
      const meses = catalogByName(line.name)?.vigenciaMeses ?? 0;
      lineas.push(
        meses > 0
          ? `${nombreLegible(line.name)}: hasta ${formatFecha(addMonths(form.fechaInicio, meses))}`
          : `${nombreLegible(line.name)}: trámite único, sin período`,
      );
    }
  }
  if (form.incluyeVehiculo) {
    const plazo = form.vehiculo.plazo.trim();
    const fin = /^[1-9]\d*$/.test(plazo) ? formatFecha(addMonths(form.fechaInicio, Number(plazo))) : "";
    lineas.push(`Vehículo: ${fin || "—"}`);
  }
  if (form.incluyeEstacionamiento) {
    const meses = Number(form.estacionamiento.mesesVigencia);
    const fin = Number.isFinite(meses) && meses > 0 ? addMonths(form.fechaInicio, meses) : "";
    lineas.push(`Estacionamiento: ${fin || "—"}`);
  }
  return lineas;
}

function ServiciosSection({
  web,
  fechaInicio,
  services,
  errors,
  onChoose,
  onAdd,
  onRemove,
}: {
  web: boolean;
  fechaInicio: string;
  services: ServiceLine[];
  errors: Record<string, string>;
  onChoose: (index: number, name: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}) {
  return (
    <section className={web ? "grid gap-5 rounded-2xl border border-line bg-white p-6 shadow-[0_12px_40px_rgba(28,31,36,0.05)]" : "grid gap-4 border border-line bg-white p-4"}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={web ? "text-lg font-semibold tracking-tight" : "text-sm font-bold uppercase tracking-wider text-accent"}>
          Servicios y pagos
        </h2>
        <button className="rounded-lg border border-line px-3 py-2 text-sm font-semibold" type="button" onClick={onAdd}>
          Agregar servicio
        </button>
      </div>
      {errors.servicio1 ? <p className="text-sm text-accent">{errors.servicio1}</p> : null}
      {services.map((line, index) => (
        <div key={index} className={web ? "grid gap-3 rounded-xl border border-line p-4" : "grid gap-2 border border-line p-3"}>
          {line.name || index > 0 ? (
            <div className="flex items-center justify-between gap-3">
              {line.name ? <span className="text-sm font-semibold">{nombreLegible(line.name)}</span> : <span />}
              {index > 0 ? (
                <button className="text-sm underline" type="button" onClick={() => onRemove(index)}>
                  Quitar
                </button>
              ) : null}
            </div>
          ) : null}
          <label>
            <select aria-label="Servicio" className={`field ${web ? "rounded-lg" : ""}`} value={line.name} onChange={(e) => onChoose(index, e.target.value)}>
              <option value="">{index === 0 ? "Seleccione" : "Sin servicio"}</option>
              {CATALOG.map((item) => (
                <option key={item.name} value={item.name}>
                  {nombreLegible(item.name)}
                </option>
              ))}
            </select>
          </label>
          {errors[`servicio${index}`] ? <p className="text-sm text-accent">{errors[`servicio${index}`]}</p> : null}
          {web && line.name ? (
            <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted">Precio fijo, más IVA</p>
                <p className="text-2xl font-semibold tracking-tight">{line.priceClp === null ? "—" : formatClp(line.priceClp)}</p>
              </div>
              <p className="rounded-full border border-line px-3 py-1 text-xs font-semibold">{line.cycle || "—"}</p>
            </div>
          ) : null}
          {!web ? (
            <div className="grid gap-2 md:grid-cols-2">
              <Field label="Precio, más IVA" value={line.priceClp === null ? "" : formatClp(line.priceClp)} readOnly onChange={() => undefined} />
              <Field label="Ciclo de pago" value={line.cycle || ""} readOnly onChange={() => undefined} />
            </div>
          ) : null}
          {line.name ? (
            <p className="text-sm leading-6 text-muted">
              {vigenciaTexto(line.name)}
              {(catalogByName(line.name)?.vigenciaMeses ?? 0) > 0
                ? ` Vence el ${formatFecha(addMonths(fechaInicio, catalogByName(line.name)?.vigenciaMeses ?? 0))}.`
                : ""}
            </p>
          ) : null}
          {line.description ? <p className="text-sm leading-6 text-muted">{line.description}</p> : null}
        </div>
      ))}
    </section>
  );
}

function Reglas({ items }: { items: readonly string[] }) {
  return (
    <div>
      <p className="text-sm font-semibold">Plazos del contrato</p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  error,
  placeholder,
  type = "text",
  required = false,
  readOnly = false,
  onBlur,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  placeholder?: string;
  type?: string;
  required?: boolean;
  readOnly?: boolean;
  onBlur?: (value: string) => void;
}) {
  return (
    <label className="text-sm font-semibold">
      {label}
      <input
        className={`field mt-1${readOnly ? " cursor-default bg-soft text-muted" : ""}`}
        type={type}
        required={required}
        readOnly={readOnly}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur ? (e) => onBlur(e.target.value) : undefined}
      />
      {error ? <span className="mt-1 block text-xs font-normal text-accent">{error}</span> : null}
    </label>
  );
}
