"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loginWithPassword, regresoContratar } from "@/lib/mock/store";

export default function CuentaLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      <h1 className="mt-2 text-4xl font-extrabold">Entrar</h1>
      <p className="mt-3 text-sm leading-6 text-muted">Entre con el correo y la contraseña de su cuenta.</p>
      <form
        className="mt-8 grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!email.trim() || !password.trim()) {
            setError("Escriba el correo y la contraseña.");
            return;
          }
          void loginWithPassword(email, password)
            .then((session) => router.push(session.role === "cliente" ? next || "/cuenta" : "/crm"))
            .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "No se pudo entrar."));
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
        {error ? <p className="text-sm text-accent">{error}</p> : null}
        <button className="btn-accent w-fit" type="submit">
          Entrar
        </button>
      </form>
      <p className="mt-6 text-sm">
        ¿No tiene cuenta?{" "}
        <Link href={next ? `/cuenta/crear?next=${encodeURIComponent(next)}&email=${encodeURIComponent(email)}` : "/cuenta/crear"} className="font-semibold text-accent">
          Crear cuenta
        </Link>
      </p>
    </div>
  );
}
