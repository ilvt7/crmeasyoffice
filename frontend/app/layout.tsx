import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const display = localFont({
  src: [
    { path: "../fonts/montserrat-latin-600.woff2", weight: "600", style: "normal" },
    { path: "../fonts/montserrat-latin-700.woff2", weight: "700", style: "normal" },
    { path: "../fonts/montserrat-latin-800.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-display",
  display: "swap",
});

const body = localFont({
  src: [
    { path: "../fonts/open-sans-latin-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/open-sans-latin-600.woff2", weight: "600", style: "normal" },
    { path: "../fonts/open-sans-latin-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Easy Office | Domicilio tributario y gestión de clientes",
  description:
    "Easy Office: contratación de domicilio tributario, CRM y documentos del cliente.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable} h-full`}>
      <body className="min-h-full font-sans antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
