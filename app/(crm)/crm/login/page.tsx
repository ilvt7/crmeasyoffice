"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteChrome } from "@/components/site-chrome";
import { setSession } from "@/lib/mock/store";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("maria.soto@easyoffice.cl");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  return (
    <SiteChrome>
      <div className="mx-auto max-w-md px-4 py-16">
        <h1 className="text-3xl font-extrabold">Acceso CRM</h1>
        <p className="mt-2 text-sm text-muted">
          Prototipo: cualquier email y contraseña no vacíos. No hay Auth.js.
        </p>
        <form
          className="mt-8 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!email.trim() || !password.trim()) {
              setError("Completa email y contraseña.");
              return;
            }
            setSession({
              email,
              name: email.split("@")[0],
              role: email.includes("admin") ? "admin" : "ejecutivo",
            });
            router.push("/crm");
          }}
        >
          <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
          <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña" />
          {error ? <p className="text-sm text-accent">{error}</p> : null}
          <button className="btn-accent" type="submit">
            Entrar
          </button>
        </form>
      </div>
    </SiteChrome>
  );
}
