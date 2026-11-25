import Link from "next/link";

export function ServicioInfo({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Easy Office</p>
      <h1 className="mt-3 text-4xl font-extrabold">{title}</h1>
      <p className="mt-4 text-lg leading-8 text-muted">{text}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/contacto" className="btn-accent">
          Contacto
        </Link>
        <Link href="/contratar/domicilio-tributario" className="border border-navy px-5 py-3 text-sm font-bold">
          Contratar domicilio
        </Link>
      </div>
    </div>
  );
}
