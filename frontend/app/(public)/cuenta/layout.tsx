"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSession, regresoContratar, type Session } from "@/lib/mock/store";

export default function CuentaLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const login = path === "/cuenta/login" || path === "/cuenta/crear";
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    setSession(getSession());
  }, [path]);

  useEffect(() => {
    if (session === undefined) return;
    if (login) {
      if (session?.role === "cliente") router.replace(regresoContratar(new URLSearchParams(window.location.search).get("next")) || "/cuenta");
      else if (session) router.replace("/crm");
      return;
    }
    if (!session) router.replace("/cuenta/login");
    else if (session.role !== "cliente") router.replace("/crm");
  }, [session, login, router]);

  if (!login && (session === undefined || !session || session.role !== "cliente")) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-muted">Cargando…</div>;
  }

  return children;
}
