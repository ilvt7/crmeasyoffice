"use client";

import { HomeContact } from "@/components/home-contact";
import { OFFICE_PHONE, OFFICE_PHONE_HREF, OFFICES } from "@/lib/office";

export default function ContactoPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-2">
      <div>
        <h1 className="text-4xl font-extrabold text-[#21b55a]">Contacto</h1>
        <p className="mt-4 leading-7 text-muted">
          Cuéntenos qué servicio necesita. El mensaje queda en esta pantalla.
        </p>
        <p className="mt-6 text-sm leading-7">
          <a href={OFFICE_PHONE_HREF} className="font-semibold text-[#189348]">
            {OFFICE_PHONE}
          </a>
        </p>
        <ul className="mt-4 space-y-2 text-sm leading-7 text-muted">
          {OFFICES.map((office) => (
            <li key={office.city}>
              {office.city}: {office.address}
            </li>
          ))}
        </ul>
      </div>
      <HomeContact />
    </div>
  );
}
