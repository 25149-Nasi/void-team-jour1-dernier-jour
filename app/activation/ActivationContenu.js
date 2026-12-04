"use client";

import { useEffect, useState } from "react";
import { useDemo } from "@/lib/store";
import { appelerApi, formaterDate } from "./api";
import { adapterGuide } from "./guideEtapes";
import Icone from "./Icone";
import MesDemandes from "./MesDemandes";
import MesNotifications from "./MesNotifications";
import OnboardingGuide from "./OnboardingGuide";
import { LienZone, Zone } from "./Zone";

const LIBELLES_DESTINATAIRES = {
  MANAGER: "Manager",
  RH: "RH",
  EMPLOYE: "Vous",
};

const LIBELLES_ROLE = {
  EMPLOYE: "Nouvel employé",
  RH: "Ressources humaines",
  IT: "IT / Administrateur",
  MANAGER: "Manager",
  ADMIN: "Administrateur",
};

// Consignes de sécurité : un mot clé en gras + une explication courte.
const CONSIGNES_SECURITE = [
  { icone: "key", titre: "Mot de passe temporaire", texte: "transmis séparément par l'IT, jamais affiché sur cette page." },
  { icone: "lock", titre: "Première connexion", texte: "changez ce mot de passe tout de suite." },
  { icone: "shield", titre: "Double authentification (MFA)", texte: "activez-la sur votre téléphone." },
  { icone: "alert", titre: "Identifiants", texte: "ne les communiquez jamais : l'IT ne vous les demandera pas." },
];

// Les principales fonctionnalités de l'application (étape 5 du guide).
const FONCTIONNALITES = [
  { titre: "Arrivée", texte: "Les RH saisissent la demande : poste, pays, manager et matériel nécessaire." },
  { titre: "Préparation", texte: "L'IT vérifie chaque article, met la demande en pause s'il manque du matériel, puis la valide ou la refuse avec un motif." },
  { titre: "Activation", texte: "Le compte est créé : un récapitulatif part au manager, aux RH et à vous, et ce guide vous accompagne." },
  { titre: "Départ", texte: "La fermeture est programmée à une date, la durée de conservation des données est choisie (RGPD) et un rappel part 7 jours avant." },
  { titre: "Accessibilité", texte: "Tout se fait au clavier, les changements sont annoncés aux lecteurs d'écran et chaque état a une icône et un mot." },
];

// Résultat d'un appel secondaire : la valeur, ou null s'il a échoué (la zone l'indique).
const valeurOuNull = (r) => (r.status === "fulfilled" ? r.value : null);

// Charge la demande de l'employé, puis son guide, son profil, l'historique et ses notifications.
async function chargerDonnees() {
  const demandes = await appelerApi("/api/demandes");
  const demande = Array.isArray(demandes) ? demandes[0] : null;
  if (!demande?.recapitulatif) return { etat: "non-active" };
  const [guide, moi, detail, notifications] = await Promise.allSettled([
    appelerApi("/api/guide"),
    appelerApi("/api/moi"),
    appelerApi(`/api/demandes/${demande.id}`),
    appelerApi("/api/notifications"),
  ]);
  if (guide.status === "rejected") throw guide.reason;
  return {
    etat: "pret",
    demande: valeurOuNull(detail) ?? demande,
    guide: guide.value,
    moi: valeurOuNull(moi),
    notifications: valeurOuNull(notifications),
  };
}

// Lignes de « flux d'air » décoratives (identité FläktGroup, comme les workflows).
function FluxAir() {
  return (
    <svg className="onb-air" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 210 C 180 150, 320 260, 520 190 S 760 120, 800 140" />
      <path d="M0 250 C 200 200, 360 290, 560 230 S 760 180, 800 200" />
      <path d="M0 90 C 160 40, 340 140, 540 80 S 740 30, 800 50" />
    </svg>
  );
}

// Bandeau d'en-tête de la page : porte le seul <h1>.
function Bandeau({ titre, sousTitre, children }) {
  return (
    <header className="onb-hero">
      <FluxAir />
      <div>
        <p className="onb-eyebrow">
          <span className="onb-tag">Jour 1</span> FläktGroup · Mon espace
        </p>
        <h1>{titre}</h1>
        {sousTitre && <p className="onb-lead">{sousTitre}</p>}
      </div>
      {children}
    </header>
  );
}

// Le Mode Démo permet de choisir un rôle ; cette page est toujours l'espace du nouvel employé.
function AvisRole() {
  const { role } = useDemo();
  if (role === "employe") return null;
  return (
    <p className="onb-avis">
      <Icone nom="user" taille={16} />
      <span>
        Vous consultez l&apos;<strong>espace du nouvel employé</strong> (compte de démo).
        Le rôle choisi dans le Mode Démo ne change pas cette page.
      </span>
    </p>
  );
}

function initiales(p) {
  return `${p.prenom?.[0] ?? ""}${p.nom?.[0] ?? ""}`.toUpperCase();
}

export default function ActivationContenu() {
  const [donnees, setDonnees] = useState({ etat: "chargement" });
  const [tentative, setTentative] = useState(0);

  useEffect(() => {
    let annule = false;
    chargerDonnees()
      .then((resultat) => !annule && setDonnees(resultat))
      .catch((erreur) => {
        if (annule) return;
        setDonnees(
          erreur.statut === 409
            ? { etat: "non-active" }
            : { etat: "erreur", message: erreur.message },
        );
      });
    return () => {
      annule = true;
    };
  }, [tentative]);

  function reessayer() {
    setDonnees({ etat: "chargement" });
    setTentative((n) => n + 1);
  }

  if (donnees.etat !== "pret") {
    return (
      <div lang="fr">
        <Bandeau titre="Activation de votre compte" />
        {donnees.etat === "chargement" && (
          <p role="status" className="onb-loading">
            <span className="onb-spinner" aria-hidden="true" /> Chargement de votre espace…
          </p>
        )}

        {donnees.etat === "erreur" && (
          <div role="alert" className="onb-state onb-state--error">
            <Icone nom="alert" taille={24} />
            <h2>Impossible de charger votre espace</h2>
            <p>{donnees.message}</p>
            <button type="button" onClick={reessayer} className="onb-btn onb-btn--primary">
              <Icone nom="retry" /> Réessayer
            </button>
          </div>
        )}

        {donnees.etat === "non-active" && (
          <div role="status" className="onb-state onb-state--warn">
            <Icone nom="pause" taille={24} />
            <h2>Votre compte n&apos;est pas encore activé</h2>
            <p>
              Votre récapitulatif et votre guide de prise en main apparaîtront
              ici dès que l&apos;IT aura activé votre compte.
            </p>
          </div>
        )}
      </div>
    );
  }

  const { demande, guide, moi, notifications } = donnees;
  const { collaborateur, recapitulatif: recap } = demande;
  const personne = moi ?? collaborateur;
  const destinataires = (recap.envoyeA ?? []).map((d) => LIBELLES_DESTINATAIRES[d] ?? d);
  const progressionGuide = adapterGuide(guide).progression;
  const nonLues = notifications?.filter((n) => !n.lue).length ?? null;

  const majGuide = (g) => setDonnees((d) => ({ ...d, guide: g }));
  const majNotifications = (n) => setDonnees((d) => ({ ...d, notifications: n }));

  // Cartes du tableau de bord : un résumé + un lien vers la zone.
  const tuiles = [
    { zone: "zone-profil", icone: "user", titre: "Mon profil", valeur: `${personne.prenom} ${personne.nom}`, detail: `Identifiant : ${recap.identifiant}` },
    { zone: "zone-demandes", icone: "list", titre: "Ma demande", valeur: demande.libelleStatut, detail: `Arrivée le ${formaterDate(recap.dateArrivee)}` },
    {
      zone: "zone-notifications",
      icone: "bell",
      titre: "Notifications",
      valeur: nonLues === null ? "Indisponibles" : nonLues ? `${nonLues} non lue${nonLues > 1 ? "s" : ""}` : "Tout est lu",
      detail: `${notifications?.length ?? 0} au total`,
    },
    { zone: "zone-guide", icone: "flag", titre: "Guide", valeur: `${progressionGuide.terminees} / ${progressionGuide.total} étapes`, detail: `${progressionGuide.pourcentage} % terminé` },
  ];

  const menu = [
    { zone: "zone-dashboard", libelle: "Tableau de bord" },
    { zone: "zone-profil", libelle: "Mon profil" },
    { zone: "zone-demandes", libelle: "Mes demandes" },
    { zone: "zone-notifications", libelle: nonLues ? `Notifications (${nonLues})` : "Notifications" },
    { zone: "zone-fonctionnalites", libelle: "Fonctionnalités" },
    { zone: "zone-guide", libelle: "Guide" },
  ];

  return (
    <div lang="fr">
      <Bandeau
        titre={<>Bienvenue, <em>{personne.prenom}</em> !</>}
        sousTitre="Votre compte a été validé et créé. Retrouvez ici votre récapitulatif d'activation et un guide pour découvrir l'application."
      >
        {/* Carte d'identité du compte */}
        <section className="onb-badge" aria-label="Votre compte">
          <span className="onb-avatar" aria-hidden="true">{initiales(personne)}</span>
          <div>
            <p className="onb-badge-name">{personne.prenom} {personne.nom}</p>
            <p className="onb-badge-role">{recap.poste}</p>
          </div>
          <dl>
            <dt>Identifiant</dt>
            <dd>{recap.identifiant}</dd>
            <dt>État</dt>
            <dd>
              {/* Icône + mot : l'état n'est jamais porté par la couleur seule */}
              <span className="onb-chip onb-chip--ok">
                <Icone nom="check" taille={14} /> {demande.libelleStatut}
              </span>
            </dd>
          </dl>
        </section>
      </Bandeau>

      <nav aria-label="Mon espace" className="onb-menu">
        <ul>
          {menu.map((m) => (
            <li key={m.zone}>
              <LienZone zone={m.zone}>{m.libelle}</LienZone>
            </li>
          ))}
        </ul>
      </nav>

      <div className="onb-grid">
        <AvisRole />

        {/* Tableau de bord */}
        <section id="zone-dashboard" aria-labelledby="zone-dashboard-titre" className="onb-zone onb-dashboard">
          <h2 id="zone-dashboard-titre" tabIndex={-1} data-zone-titre="">
            <Icone nom="grid" /> Tableau de bord
          </h2>
          <ul className="onb-tiles">
            {tuiles.map((t) => (
              <li key={t.zone}>
                <LienZone zone={t.zone} className="onb-tile">
                  <span className="onb-tile-titre">
                    <Icone nom={t.icone} taille={16} /> {t.titre}
                  </span>
                  <span className="onb-tile-valeur">{t.valeur}</span>
                  <span className="onb-tile-detail">{t.detail}</span>
                </LienZone>
              </li>
            ))}
          </ul>
        </section>

        <div className="onb-col">
          <Zone id="zone-profil" titre="Mon profil">
            <dl className="onb-dl">
              <dt>Nom</dt>
              <dd>{personne.prenom} {personne.nom}</dd>
              <dt>Identifiant</dt>
              <dd className="onb-mono">{moi?.identifiant ?? recap.identifiant}</dd>
              <dt>E-mail</dt>
              <dd>{moi?.email ?? recap.email}</dd>
              <dt>Rôle</dt>
              <dd>{LIBELLES_ROLE[moi?.role] ?? LIBELLES_ROLE.EMPLOYE}</dd>
              <dt>Poste</dt>
              <dd>
                {recap.poste}
                {recap.service && <> — {recap.service}</>}
              </dd>
              <dt>Pays</dt>
              <dd>{recap.pays}</dd>
              {recap.manager && (
                <>
                  <dt>Manager</dt>
                  <dd>{recap.manager.prenom} {recap.manager.nom}</dd>
                </>
              )}
              <dt>Arrivée</dt>
              <dd><time dateTime={recap.dateArrivee}>{formaterDate(recap.dateArrivee)}</time></dd>
            </dl>
          </Zone>

          {/* Récapitulatif d'activation (EX-03) */}
          <section aria-labelledby="titre-recap" className="onb-card">
            <div className="onb-card-head">
              <h2 id="titre-recap">Récapitulatif d&apos;activation</h2>
              <span className="onb-chip onb-chip--ok-light">
                <Icone nom="check" taille={14} /> Envoyé
              </span>
            </div>
            <p className="onb-muted">
              Généré le {formaterDate(recap.genereLe, true)}
              {destinataires.length > 0 && <> et envoyé à : {destinataires.join(", ")}</>}.
            </p>

            <div className="onb-block">
              <h3>Identifiant</h3>
              <p className="onb-mono">{recap.identifiant}</p>
            </div>

            <div className="onb-block">
              <h3>Accès accordés</h3>
              <ul className="onb-tags">
                {(recap.accesAccordes ?? []).map((acces) => (
                  <li key={acces}>
                    <Icone nom="check" taille={14} /> {acces}
                  </li>
                ))}
              </ul>
            </div>

            <div className="onb-block">
              <h3>Matériel remis</h3>
              {recap.materielRemis?.length ? (
                <ul className="onb-tags">
                  {recap.materielRemis.map((article) => (
                    <li key={article}>
                      <Icone nom="device" taille={14} /> {article}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="onb-muted">Aucun matériel prévu.</p>
              )}
            </div>

            {recap.prochainesEtapes?.length > 0 && (
              <div className="onb-block">
                <h3>Prochaines étapes</h3>
                <ol className="onb-next">
                  {recap.prochainesEtapes.map((etape) => (
                    <li key={etape}>{etape}</li>
                  ))}
                </ol>
              </div>
            )}
          </section>

          <section aria-labelledby="titre-securite" className="onb-card onb-card--secure">
            <div className="onb-card-head">
              <h2 id="titre-securite">Accès sécurisé</h2>
            </div>
            <ul className="onb-checks">
              {CONSIGNES_SECURITE.map((c) => (
                <li key={c.titre}>
                  <Icone nom={c.icone} />
                  <span><strong>{c.titre}</strong> : {c.texte}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="onb-col">
          <OnboardingGuide guide={guide} onGuideChange={majGuide} />
          <MesDemandes demande={demande} />
          <MesNotifications notifications={notifications} onChange={majNotifications} />

          <Zone id="zone-fonctionnalites" titre="Les principales fonctionnalités">
            <p className="onb-muted">
              L&apos;application suit chaque compte du Jour 1 au Dernier jour, sans
              qu&apos;aucune étape ne soit oubliée entre les RH, l&apos;IT et le manager.
            </p>
            <ol className="onb-next onb-fonctions">
              {FONCTIONNALITES.map((f) => (
                <li key={f.titre}>
                  <span><strong>{f.titre}</strong> : {f.texte}</span>
                </li>
              ))}
            </ol>
          </Zone>
        </div>
      </div>
    </div>
  );
}
