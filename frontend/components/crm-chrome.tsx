"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearSession, getSession, type Session } from "@/lib/mock/store";
import { ProtoBanner, SiteFooter } from "./site-chrome";

export function CrmChrome({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    setSession(getSession());
  }, []);

  useEffect(() => {
    if (session?.role === "cliente") router.replace("/cuenta");
    else if (session === null) router.replace("/crm/login");
  }, [session, router]);

  if (session === undefined || session === null || session.role === "cliente") {
    return (
      <div className="site-public flex min-h-screen items-center justify-center bg-soft text-muted">
        Cargando…
      </div>
    );
  }

  return (
    <div className="site-public flex min-h-dvh flex-col bg-soft">
      <ProtoBanner />
      <header className="border-b border-line bg-white text-[#1c1f24]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <Link href="/crm" className="text-xl font-extrabold tracking-tight text-[#21b55a]">
            easy office
            <span className="ml-2 text-xs font-semibold uppercase tracking-widest text-[#6b6f76]">CRM</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold">
            <Link href="/crm" className="hover:text-[#21b55a]">
              Dashboard
            </Link>
            <Link href="/crm/clientes" className="hover:text-[#21b55a]">
              Clientes
            </Link>
            {session.role === "admin" ? (
              <Link href="/crm/usuarios" className="hover:text-[#21b55a]">
                Usuarios
              </Link>
            ) : null}
            <Link href="/crm/alertas" className="hover:text-[#21b55a]">
              Alertas
            </Link>
            <Link href="/" className="hover:text-[#21b55a]">
              Sitio
            </Link>
            <button
              className="text-[#21b55a]"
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
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</div>
      <SiteFooter />
    </div>
  );
}
