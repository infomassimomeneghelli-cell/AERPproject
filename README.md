import "../styles/globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DAAA · Portale Normativo",
  description:
    "Piattaforma intelligente per lo studio della documentazione tecnica e normativa dell'Aeronautica Militare (AERP, PTA, SMA, Direttive, Circolari, Regolamenti).",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
