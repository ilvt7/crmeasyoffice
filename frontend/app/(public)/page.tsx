import Link from "next/link";
import { HomeContact } from "@/components/home-contact";
import { PRODUCT } from "@easyoffice/domain";
import { formatClp } from "@/lib/mock/store";

const services = [
  { title: "Domicilio tributario", text: PRODUCT.blurb },
  { title: "Gestión de vencimientos", text: "El domicilio tributario avisa a 30, 15 y 5 días y se renueva por otro año, salvo aviso escrito." },
  { title: "Ficha única de cliente", text: "Un RUT, una ficha: la web y los ejecutivos escriben el mismo registro." },
  { title: "Contratos", text: "Contrato de servicios, acuerdo de accionistas y arriendos, desde la ficha." },
];

const faqs = [
  {
    q: "¿Este sitio cobra con tarjeta?",
    a: "No. El pago es una transferencia a Banco Estado o Mercado Pago. El cliente avisa a pagos@easyoffice.cl y un ejecutivo confirma el abono.",
  },
  {
    q: "¿Qué se puede contratar aquí?",
    a: "En el mismo formulario se elige un servicio con precio de catálogo o un arriendo de vehículo o de estacionamiento. El CRM genera el documento que corresponde a esa elección.",
  },
  {
    q: "¿Cómo entra un ejecutivo?",
    a: "Usa Acceso CRM. Con el servidor de datos: admin@easyoffice.cl / Admin-2026 o maria.soto@easyoffice.cl / Ejecutivo-2026. Sin ese servidor, cualquier clave no vacía abre la copia local.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="bg-[#1c1f24] px-4 py-16 text-white md:py-20">
        <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h1 className="max-w-xl text-4xl font-extrabold leading-tight text-white md:text-5xl">
              Hemos creado y activado más de 5.000 emprendimientos exitosos.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-white/85">
              En easy office, llevamos más de 15 años ayudando a las personas a hacer más fácil y eficiente la manera de
              emprender. Conviértase, usted también, en un emprendedor exitoso e inicie actividad sin trabas ni tropiezos.
            </p>
            <p className="mt-4 text-white/80">
              {PRODUCT.name} desde {formatClp(PRODUCT.priceClp)} al año, con pago por transferencia.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/contacto" className="btn-accent">
                ¿Reunámonos 30 minutos?
              </Link>
              <Link href="/contratar/domicilio-tributario" className="btn-outline">
                Contratar
              </Link>
            </div>
          </div>
          <HomeContact />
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
            <h2 className="mt-3 text-3xl font-extrabold text-[#21b55a] md:text-4xl">Sobre nosotros</h2>
            <p className="mt-4 leading-7 text-muted">
              Easy Office es un centro de emprendimiento, red de oficinas equipadas y servicios digitales. La plataforma
              provee servicios para la creación, activación y operación de emprendimientos.
            </p>
            <p className="mt-4 leading-7 text-muted">
              El cliente ingresa sus antecedentes una vez. El ejecutivo ve la misma ficha y el vencimiento genera alertas
              internas.
            </p>
            <ul className="mt-6 space-y-3 text-sm font-semibold">
              <li>— Atención profesional para domicilio tributario</li>
              <li>— Seguimiento de renovaciones</li>
            </ul>
          </div>
          <div className="bg-navy p-10 text-white">
            <p className="text-sm uppercase tracking-widest text-accent">Piloto</p>
            <p className="mt-3 text-3xl font-extrabold">{PRODUCT.name}</p>
            <p className="mt-2 text-white/70">{formatClp(PRODUCT.priceClp)} · 12 meses · transferencia</p>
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
