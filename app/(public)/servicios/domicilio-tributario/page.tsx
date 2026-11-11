import Link from "next/link";
import { PAYMENT_EMAIL } from "@/lib/easyoffice/catalog";
import { PRODUCT } from "@/lib/mock/data";
import { formatClp } from "@/lib/mock/store";

export default function ServicioPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Servicio</p>
      <h1 className="mt-3 text-4xl font-extrabold">{PRODUCT.name}</h1>
      <p className="mt-4 text-lg text-muted">{PRODUCT.blurb}</p>
      <p className="mt-6 text-2xl font-bold">
        {formatClp(PRODUCT.priceClp)}{" "}
        <span className="text-base font-normal text-muted">/ {PRODUCT.durationMonths} meses</span>
      </p>
      <ul className="mt-8 space-y-3 text-muted">
        <li>— Domicilio tributario, postal y comercial</li>
        <li>— Recepción y escaneo de correspondencia fiscal</li>
        <li>— Una ficha por RUT en el CRM</li>
        <li>— Pago por transferencia y aviso a {PAYMENT_EMAIL}</li>
        <li>— El contrato se activa cuando un ejecutivo confirma la transferencia</li>
      </ul>
      <Link href="/contratar/domicilio-tributario" className="btn-accent mt-10">
        Contratar
      </Link>
    </div>
  );
}
