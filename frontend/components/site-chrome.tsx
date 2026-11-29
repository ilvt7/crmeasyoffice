import Link from "next/link";
import { OFFICE_PHONE, OFFICE_PHONE_HREF } from "@/lib/office";

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/servicios/domicilio-tributario", label: "Domicilio tributario" },
  { href: "/contacto", label: "Contacto" },
];

export function ProtoBanner() {
  return (
    <p className="bg-accent px-4 py-2 text-center text-xs font-semibold uppercase tracking-[0.14em] text-white">
      Prototipo fase 2 — con Oracle local los datos salen del navegador
    </p>
  );
}

export function TopBar() {
  return (
    <div className="bg-[#e7f6ea] text-sm text-[#1c1f24]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
        <span>Más de 4686 emprendimientos exitosos</span>
        <a
          href={OFFICE_PHONE_HREF}
          className="shrink-0 rounded-full border border-[#21b55a] px-3 py-1 font-semibold text-[#189348]"
        >
          {OFFICE_PHONE}
        </a>
      </div>
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-white text-[#1c1f24]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-[#21b55a]">
          easy office
        </Link>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-[#21b55a]">
              {item.label}
            </Link>
          ))}
          <Link href="/contratar/domicilio-tributario" className="text-[#21b55a]">
            Contratar
          </Link>
          <Link href="/cuenta" className="hover:text-[#21b55a]">
            Mis contratos
          </Link>
          <Link href="/cuenta/crear" className="hover:text-[#21b55a]">
            Crear cuenta
          </Link>
          <Link href="/crm/login" className="btn-accent !px-4 !py-2">
            Acceso CRM
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-[#1c1f24] text-white/75">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-[#21b55a]">easy office</p>
          <p className="mt-3 text-sm leading-7">
            Centro de emprendimiento y servicios para crear, activar y operar una empresa.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Servicios</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {NAV.filter((item) => item.href.startsWith("/servicios")).map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-[#21b55a]">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/contratar/domicilio-tributario" className="hover:text-[#21b55a]">
                Contratar
              </Link>
            </li>
            <li>
              <Link href="/cuenta" className="hover:text-[#21b55a]">
                Mis contratos
              </Link>
            </li>
            <li>
              <Link href="/cuenta/crear" className="hover:text-[#21b55a]">
                Crear cuenta
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            <Link href="/contacto" className="hover:text-[#21b55a]">
              Contacto
            </Link>
          </h3>
          <p className="mt-3 text-sm leading-7">
            {OFFICE_PHONE}
            <br />
            pagos@easyoffice.cl
            <br />
            Vicuña Mackenna Poniente 7255, La Florida
            <br />
            Blanco 1215, oficina 405, Valparaíso
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs">
        © {new Date().getFullYear()} Easy Office
      </div>
    </footer>
  );
}

export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-public flex min-h-dvh flex-col">
      <ProtoBanner />
      <TopBar />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
