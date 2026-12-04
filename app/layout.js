import "./globals.css";
import { DemoProvider } from "@/lib/store";
import DemoPanel from "@/components/DemoPanel";

export const metadata = {
  title: "Void Team — Jour 1 → Dernier jour",
  description: "Gestion accessible du cycle de vie d'un compte (FläktGroup, Nuit de l'Info)",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" dir="ltr">
      <body className="min-h-screen antialiased">
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-[#6fe0d5] focus:px-3 focus:py-2 focus:font-bold focus:text-[#060f1a]"
        >
          Aller au contenu principal
        </a>
        <DemoProvider>
          <DemoPanel />
          <main id="contenu" className="mx-auto max-w-6xl">
            {children}
          </main>
        </DemoProvider>
      </body>
    </html>
  );
}
