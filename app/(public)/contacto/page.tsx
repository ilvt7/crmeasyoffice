"use client";

import { useState } from "react";

export default function ContactoPage() {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-extrabold">Mensaje simulado</h1>
        <p className="mt-3 text-muted">No se envió correo: este prototipo no tiene backend.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <h1 className="text-3xl font-extrabold">Contacto</h1>
      <p className="mt-2 text-muted">Formulario de demostración.</p>
      <form
        className="mt-8 grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          setSent(true);
        }}
      >
        <input className="field" required placeholder="Nombre" />
        <input className="field" required type="email" placeholder="Email" />
        <textarea className="field min-h-28" required placeholder="Mensaje" />
        <button className="btn-accent w-fit" type="submit">
          Enviar
        </button>
      </form>
    </div>
  );
}
