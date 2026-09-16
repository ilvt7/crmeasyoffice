import Link from "next/link";
import { PRODUCT } from "@/lib/mock/data";
import { formatClp } from "@/lib/mock/store";

const services = [
  { title: "Domicilio tributario", text: PRODUCT.blurb },
  { title: "Gestión de vencimientos", text: "Alertas internas 60/30/15/7 días antes del término." },
  { title: "Ficha única de cliente", text: "Un RUT, una ficha: web y ejecutivos en el mismo registro." },
  { title: "Contratos y firma", text: "En etapas posteriores: pago en línea y firma electrónica." },
];

const faqs = [
  {
    q: "¿Este sitio cobra de verdad?",
    a: "No. El prototipo de etapa 1 simula la contratación. No hay pasarela de pago ni backend.",
  },
  {
    q: "¿Qué servicio está disponible?",
    a: "Solo Domicilio Tributario, como piloto. Otros documentos se incorporan después.",
  },
  {
    q: "¿Cómo entra un ejecutivo?",
    a: "Usa Acceso CRM. Cualquier email y clave no vacíos abren la sesión mock.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy px-4 py-24 text-white md:py-32">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(252,91,63,0.25),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(255,255,255,0.08),transparent_40%)]" />
        <div className="relative mx-auto max-w-6xl">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-accent">
            Easy Office · Santiago
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-tight text-white md:text-6xl">
            Domicilio tributario y gestión de clientes, en una sola plataforma.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/90">
            Contrata en línea y deja la ficha lista para el CRM. Sin redigitar.
            {` ${PRODUCT.name} desde ${formatClp(PRODUCT.priceClp)} / año.`}
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/contratar/domicilio-tributario" className="btn-accent">
              Contratar ahora
            </Link>
            <Link href="/servicios/domicilio-tributario" className="btn-outline">
              Ver servicio
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 md:grid-cols-4">
        {services.map((s) => (
          <article key={s.title} className="border border-line bg-white p-6 shadow-sm">
            <div className="mb-4 h-10 w-10 bg-accent" />
            <h3 className="text-lg font-bold">{s.title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{s.text}</p>
          </article>
        ))}
      </section>

      <section className="bg-soft">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Quiénes somos
            </p>
            <h2 className="mt-3 text-3xl font-extrabold md:text-4xl">
              Welcome to Easy Office
            </h2>
            <p className="mt-4 leading-7 text-muted">
              Reemplazamos planillas y macros por un flujo único: el cliente
              ingresa sus antecedentes, el ejecutivo ve la misma ficha y el
              vencimiento genera alertas internas.
            </p>
            <ul className="mt-6 space-y-3 text-sm font-semibold">
              <li>— Atención profesional para domicilio tributario</li>
              <li>— Seguimiento de renovaciones</li>
            </ul>
          </div>
          <div className="bg-navy p-10 text-white">
            <p className="text-sm uppercase tracking-widest text-accent">Piloto</p>
            <p className="mt-3 text-3xl font-extrabold">{PRODUCT.name}</p>
            <p className="mt-2 text-white/70">{formatClp(PRODUCT.priceClp)} · 12 meses</p>
            <Link href="/contratar/domicilio-tributario" className="btn-accent mt-8">
              Ir a contratar
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="text-center text-3xl font-extrabold">Preguntas frecuentes</h2>
        <div className="mt-8 divide-y divide-line border border-line bg-white">
          {faqs.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="cursor-pointer list-none font-bold">
                {f.q}
              </summary>
              <p className="mt-3 text-sm leading-6 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
