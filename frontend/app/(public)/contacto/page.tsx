"use client";

import { HomeContact } from "@/components/home-contact";

export default function ContactoPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 lg:grid-cols-2">
      <div>
        <h1 className="text-4xl font-extrabold text-[#21b55a]">Contacto</h1>
        <p className="mt-4 leading-7 text-muted">
          Cuéntenos qué servicio necesita. También puede llamar al +56 2 2277 7781.
        </p>
        <p className="mt-4 text-sm leading-7 text-muted">
          La Florida: Vicuña Mackenna Poniente 7255.
          <br />
          Valparaíso: Blanco 1215, oficina 405.
        </p>
      </div>
      <HomeContact />
    </div>
  );
}
