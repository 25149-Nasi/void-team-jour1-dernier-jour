import Link from "next/link";
import { DEFI } from "./_lib/seed";
import { VIEWS } from "./_lib/views";
import ViewFrame from "./_components/ViewFrame";

export const metadata = { title: "Accueil" };

/*
 * Page d'accueil des workflows (composant serveur, entièrement statique).
 * Remplace l'ancienne redirection vers /workflows/rh : la page est rendue
 * telle quelle, ce qui garde la navigation instantanée.
 */
export default function WorkflowsIndex() {
  return (
    <ViewFrame
      kicker="Démonstration · Nuit de l’Info"
      title={DEFI}
      intro="Un compte collaborateur suivi de bout en bout : la demande du RH, la vérification du matériel par l’IT, l’activation avec récapitulatif et guide, puis le départ avec conservation RGPD et rappel avant fermeture."
    >
      <section className="sheet" aria-labelledby="accueil-roles">
        <header className="sheet-head">
          <div>
            <h2 id="accueil-roles">Choisir un rôle de démonstration</h2>
            <p className="sheet-sub">Pas de vrai compte : chaque espace utilise un compte de démo. Vous pouvez changer de rôle à tout moment depuis l’en-tête.</p>
          </div>
        </header>
        <ol className="role-cards">
          {VIEWS.map((v) => (
            <li key={v.id}>
              <Link href={v.href} className="role-card">
                <span className="role-card-n" aria-hidden="true">
                  {v.n}
                </span>
                <span className="role-card-body">
                  <b>
                    {v.stage} — {v.role}
                  </b>
                  <span>{v.mission}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="sheet" aria-labelledby="accueil-choix">
        <header className="sheet-head">
          <div>
            <h2 id="accueil-choix">Choix de conception</h2>
          </div>
        </header>
        <ul className="rules rules-light">
          <li>
            <b>Statuts.</b> Envoyée → En cours → En pause → Validée ou Refusée → Compte actif → Départ programmé → Compte fermé : chaque étape est écrite en toutes
            lettres, avec l’historique des changements et leur motif.
          </li>
          <li>
            <b>Accessibilité.</b> Navigation complète au clavier, focus visible, contrastes WCAG AA (4,5:1 minimum), aides affichées sous les champs, annonces
            aria-live après chaque action, états jamais indiqués par la couleur seule.
          </li>
          <li>
            <b>RGPD.</b> Conservation Standard (30 jours) ou Longue (90 jours), suivi de la boîte mail pendant une durée choisie, rappel automatique à l’IT et au
            manager 7 jours avant la fermeture, puis anonymisation.
          </li>
        </ul>
      </section>
    </ViewFrame>
  );
}
