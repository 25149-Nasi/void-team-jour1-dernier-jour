import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import WorkflowShell from "./_components/WorkflowShell";
import "./flow.css";

// Polices propres aux workflows (membre 2) : un sérif pour les titres,
// un sans empattement pour le texte, une chasse fixe pour identifiants et dates.
const display = Fraunces({ subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], variable: "--flow-font-display" });
const body = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--flow-font-body" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--flow-font-mono" });

export const metadata = {
  title: { template: "%s — FLOW / People journey", default: "FLOW / People journey · Défi FläktGroup" },
  description: "Cycle de vie d’un compte collaborateur : arrivée RH, préparation IT, accueil manager et départ RGPD.",
};

export default function WorkflowsLayout({ children }) {
  return (
    <div lang="fr" className={`flow ${display.variable} ${body.variable} ${mono.variable}`}>
      <WorkflowShell>{children}</WorkflowShell>
    </div>
  );
}
