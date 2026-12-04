import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./activation.css";

// Mêmes polices que les workflows (Membre 2), pour une identité visuelle commune.
const display = Fraunces({ subsets: ["latin"], axes: ["opsz"], variable: "--onb-font-display" });
const body = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--onb-font-body" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--onb-font-mono" });

export const metadata = {
  title: "Activation du compte — FläktGroup",
  description: "Récapitulatif d'activation du compte et guide de prise en main du Jour 1.",
};

export default function ActivationLayout({ children }) {
  return (
    <div className={`onb ${display.variable} ${body.variable} ${mono.variable}`}>
      {children}
    </div>
  );
}
