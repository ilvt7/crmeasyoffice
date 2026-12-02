"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { crearCuenta, regresoContratar } from "@/lib/mock/store";

export default function CrearCuentaPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [next, setNext] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNext(regresoContratar(params.get("next")));
    const correo = params.get("email") ?? "";
    if (correo && correo !== "undefined") setEmail(correo);
  }, []);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Easy Office</p>
      <h1 className="mt-2 text-4xl font-extrabold">Crear cuenta</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        Use el correo del contrato y elija una contraseña de al menos 8 caracteres.
      </p>
      <form
        className="mt-8 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!email.trim() || !password.trim() || !confirm.trim()) {
            setError("Escriba el correo y la contraseña.");
            return;
          }
          if (password.length < 8) {
            setError("La contraseña debe tener al menos 8 caracteres.");
            return;
          }
          if (password !== confirm) {
            setError("Las contraseñas no coinciden.");
            return;
          }
          void crearCuenta(email, password)
            .then((session) => router.push(session.role === "cliente" ? next || "/cuenta" : "/crm"))
            .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "No se pudo crear la cuenta."));
        }}
      >
        <label className="text-sm font-semibold">
          Correo
          <input className="field mt-1" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="text-sm font-semibold">
          Contraseña
          <input className="field mt-1" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <label className="text-sm font-semibold">
          Confirmar contraseña
          <input className="field mt-1" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
        </label>
        {error ? <p className="text-sm text-accent">{error}</p> : null}
        <button className="btn-accent w-fit" type="submit">
          Crear cuenta
        </button>
      </form>
      <p className="mt-6 text-sm">
        ¿Ya tiene cuenta?{" "}
        <Link href={next ? `/cuenta/login?next=${encodeURIComponent(next)}&email=${encodeURIComponent(email)}` : "/cuenta/login"} className="font-semibold text-accent">
          Entrar
        </Link>
      </p>
    </div>
  );
}
