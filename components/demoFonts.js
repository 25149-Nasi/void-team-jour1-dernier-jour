import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";

// Mêmes polices que FLOW (app/workflows/layout.js, membre 2) :
// sérif pour les titres, sans empattement pour le texte, chasse fixe pour étiquettes et dates.
// Mêmes réglages => mêmes fichiers de police, téléchargés une seule fois.
export const display = Fraunces({ subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], variable: "--flow-font-display" });
export const body = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--flow-font-body" });
export const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--flow-font-mono" });
