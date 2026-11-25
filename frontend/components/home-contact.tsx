"use client";

import { useState } from "react";

const OPTIONS = [
  "Contabilidad",
  "Firmas electrónicas",
  "Asesoría empresas",
  "Rebaja tributaria",
];

export function HomeContact() {
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="border border-line bg-white p-8 text-[#1c1f24]">
        <p className="text-sm leading-6">Recibimos tu mensaje en esta pantalla. No se envió correo.</p>
      </div>
    );
  }

  return (
    <form
      className="grid gap-3 border border-line bg-white p-8 text-[#1c1f24]"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(true);
      }}
    >
      <label className="text-sm font-semibold">
        Seleccione servicio
        <select className="field mt-1" name="servicio" defaultValue="Contabilidad">
          {OPTIONS.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
      <input className="field" required placeholder="Nombre completo" name="nombre" />
      <input className="field" required type="email" placeholder="Correo electrónico" name="correo" />
      <input className="field" required placeholder="Teléfono" name="telefono" />
      <textarea className="field min-h-28" required placeholder="Escriba su mensaje..." name="mensaje" />
      <button className="btn-accent" type="submit">
        Enviar
      </button>
    </form>
  );
}
