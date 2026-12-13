import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Impacto Real — Painel de Operação",
  description: "AUTOMAÇÃO QUE DEVOLVE TEMPO",
  icons: { apple: "/brand/logo_impacto_real.png" },
};

export const viewport: Viewport = {
  themeColor: "#0B0C0B",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={GeistSans.variable}>
      <body className="bg-void font-sans text-14 text-fg antialiased">{children}</body>
    </html>
  );
}
