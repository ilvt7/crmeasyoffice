"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearSession, getSession, type Session } from "@/lib/mock/store";
import { ProtoBanner } from "./site-chrome";

export function CrmChrome({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    setSession(getSession());
  }, []);

  useEffect(() => {
    if (session === null) router.replace("/crm/login");
  }, [session, router]);

  if (session === undefined || session === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-soft text-muted">
        Cargando…
      </div>
    );
  }

  return (
    <div className="min-h-full bg-soft">
      <ProtoBanner />
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/crm" className="font-bold">
            Easy<span className="text-accent">Office</span>
            <span className="ml-2 text-xs font-semibold uppercase tracking-widest text-white/60">
              CRM
            </span>
          </Link>
          <nav className="flex items-center gap-5 text-sm font-semibold">
            <Link href="/crm" className="hover:text-accent">
              Dashboard
            </Link>
            <Link href="/crm/clientes" className="hover:text-accent">
              Clientes
            </Link>
            <Link href="/crm/alertas" className="hover:text-accent">
              Alertas
            </Link>
            <Link href="/" className="text-white/60 hover:text-white">
              Sitio
            </Link>
            <button
              className="text-accent"
              type="button"
              onClick={() => {
                clearSession();
                router.replace("/crm/login");
              }}
            >
              Salir
            </button>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>
    </div>
  );
}
