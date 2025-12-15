import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lotofacil Master",
  description: "Sistema completo de geracao de apostas da Lotofacil com fechamentos, desdobramentos e filtros inteligentes."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="bg-slate-950 text-slate-50">
        <main className="min-h-screen">
          {children}
        </main>
      </body>
    </html>
  );
}
