import Link from "next/link";

export function ProtoBanner() {
  return (
    <p className="bg-accent px-4 py-2 text-center text-xs font-semibold uppercase tracking-[0.14em] text-white">
      Prototipo etapa 1 — sin servidor ni integraciones
    </p>
  );
}

export function TopBar() {
  return (
    <div className="hidden bg-navy-2 text-sm text-white/80 md:block">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2">
        <span>Santiago, Chile · Atención lun–vie 9:00–18:00</span>
        <span>+56 2 2345 0000 · contacto@easyoffice.cl</span>
      </div>
    </div>
  );
}

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/servicios/domicilio-tributario", label: "Servicios" },
  { href: "/contratar/domicilio-tributario", label: "Contratar" },
  { href: "/contacto", label: "Contacto" },
];

export function SiteHeader() {
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="text-xl font-bold tracking-tight">
          Easy<span className="text-accent">Office</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-semibold uppercase tracking-wider md:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-accent">
              {item.label}
            </Link>
          ))}
          <Link href="/crm/login" className="btn-accent !py-2 !px-4">
            Acceso CRM
          </Link>
        </nav>
        <Link href="/crm/login" className="btn-accent !py-2 !px-3 text-xs md:hidden">
          CRM
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-navy text-white/75">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-white">
            Easy<span className="text-accent">Office</span>
          </p>
          <p className="mt-3 text-sm leading-7">
            Plataforma para centralizar clientes, domicilio tributario y
            vencimientos. Este prototipo no conecta pagos ni firma electrónica.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Servicios
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/servicios/domicilio-tributario" className="hover:text-accent">
                Domicilio tributario
              </Link>
            </li>
            <li>
              <Link href="/contratar/domicilio-tributario" className="hover:text-accent">
                Contratar en línea
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">
            Contacto
          </h3>
          <p className="mt-3 text-sm leading-7">
            Av. Providencia 1234, Santiago
            <br />
            contacto@easyoffice.cl
            <br />
            +56 2 2345 0000
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs">
        © {new Date().getFullYear()} Easy Office · Prototipo académico etapa 1
      </div>
    </footer>
  );
}

export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <ProtoBanner />
      <TopBar />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
