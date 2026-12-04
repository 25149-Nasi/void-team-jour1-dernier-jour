"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { agir, useAnnotations, useUtilisateurs, useVue } from "../_lib/store";
import { ACTEURS, LIBELLES_CONSERVATION, nomComplet } from "../_lib/contrat";
import { siteById, siteDe } from "../_lib/seed";
import { diffDays, formatDate, jourUTC, relativeDays } from "../_lib/dates";
import { localTime, utcOffset } from "../_lib/time";
import StatusBadge from "../_components/StatusBadge";
import RequestTimeline, { libelleMotif } from "../_components/RequestTimeline";
import ReasonDialog from "../_components/ReasonDialog";
import SiteMap from "../_components/SiteMap";
import ViewFrame, { Figure } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

const ACTEUR = ACTEURS.it;

const ONGLETS = [
  { id: "new", label: "À prendre", match: (s) => s === "ENVOYEE" },
  { id: "doing", label: "En cours", match: (s) => s === "EN_COURS" },
  { id: "paused", label: "En pause", match: (s) => s === "EN_PAUSE" },
  { id: "activate", label: "À activer", match: (s) => s === "VALIDEE" },
  { id: "closing", label: "Fermetures", match: (s) => s === "DEPART_PROGRAMME" },
  { id: "done", label: "Terminées", match: (s) => ["ACTIF", "REFUSEE", "FERME"].includes(s) },
];

const CONTROLES = [
  { id: "hardware", label: "Matériel disponible et attribué" },
  { id: "account", label: "Compte Active Directory prêt" },
];

export default function ITWorkflow() {
  const vue = useVue(ACTEUR);
  const utilisateurs = useUtilisateurs() ?? [];
  const annotations = useAnnotations();
  const announce = useAnnounce();
  const [onglet, setOnglet] = useState("new");
  const [site, setSite] = useState(null);
  const [selectionId, setSelectionId] = useState(null);
  const [controles, setControles] = useState({});
  const [erreurControle, setErreurControle] = useState("");
  const [dialogue, setDialogue] = useState(null);
  const [confirmFermeture, setConfirmFermeture] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const controlesRef = useRef(null);
  const titreDetailRef = useRef(null);

  // La route reste montée (masquée) après navigation : on referme dialogue et confirmations.
  useLayoutEffect(
    () => () => {
      setDialogue(null);
      setConfirmFermeture(false);
    },
    [],
  );

  if (!vue) return null;
  const aujourdhui = jourUTC();
  const demandes = vue.demandes.map((d) => ({ ...d, site: siteDe(d, annotations) }));
  const courant = ONGLETS.find((o) => o.id === onglet);
  const dansPerimetre = (d) => !site || d.site === site;
  const liste = demandes
    .filter((d) => courant.match(d.statut) && dansPerimetre(d))
    .sort((a, b) => (a.depart?.dateFermeture ?? a.dateArrivee).localeCompare(b.depart?.dateFermeture ?? b.dateArrivee));
  const selection = liste.find((d) => d.id === selectionId) ?? liste[0];
  const coches = (selection && controles[selection.id]) || {};
  const compte = selection && utilisateurs.find((u) => u.id === selection.utilisateurId);

  const file = demandes.filter((d) => ["ENVOYEE", "EN_COURS", "EN_PAUSE", "VALIDEE"].includes(d.statut));
  const aTraiter = demandes.filter((d) => ["ENVOYEE", "EN_COURS", "VALIDEE"].includes(d.statut));
  const urgentes = aTraiter.filter((d) => diffDays(aujourdhui, d.dateArrivee) <= 7).length;
  const enPause = demandes.filter((d) => d.statut === "EN_PAUSE").length;

  function apresAction(id) {
    const reste = liste.filter((d) => d.id !== id);
    setSelectionId(reste[0]?.id ?? null);
    setErreurControle("");
    setConfirmFermeture(false);
    requestAnimationFrame(() => titreDetailRef.current?.focus());
  }

  /** Transition sans motif ; message de succès annoncé, erreur API annoncée. */
  async function passer(nouveauStatut, succes) {
    setEnvoi(true);
    try {
      await agir((api) => api.changerStatut(ACTEUR, selection.id, { nouveauStatut }));
      announce(succes);
      apresAction(selection.id);
    } catch (e) {
      announce(e.message, "warn");
    } finally {
      setEnvoi(false);
    }
  }

  function valider() {
    const manquants = CONTROLES.filter((c) => !coches[c.id]);
    if (manquants.length) {
      setErreurControle(`Avant de valider, cochez : ${manquants.map((m) => m.label.toLowerCase()).join(" et ")}.`);
      controlesRef.current?.focus();
      return;
    }
    passer("VALIDEE", `${nomComplet(selection.collaborateur)} : demande validée. Elle passe dans « À activer ».`);
  }

  async function confirmerMotif(corps) {
    const { mode, demande } = dialogue;
    const nouveauStatut = mode === "pause" ? "EN_PAUSE" : "REFUSEE";
    // Une erreur API est relancée : le dialogue l'affiche et reste ouvert.
    await agir((api) => api.changerStatut(ACTEUR, demande.id, { nouveauStatut, ...corps }));
    setDialogue(null);
    announce(
      mode === "pause"
        ? `${nomComplet(demande.collaborateur)} en pause : ${libelleMotif(corps.motif)}.`
        : `Demande de ${nomComplet(demande.collaborateur)} refusée : ${corps.motif}.`,
      "warn",
    );
    apresAction(demande.id);
  }

  const selSite = selection ? siteById(selection.site) : null;

  return (
    <ViewFrame
      index="02"
      kicker="Préparation · Espace IT"
      title="Rien ne circule sans validation."
      intro="Prendre en charge, contrôler, décider. Chaque pause ou refus porte un motif, inscrit dans l’historique."
      lede={
        <>
          <div className="figures">
            <Figure value={aTraiter.length}>à traiter, dont {urgentes} arrivée{urgentes > 1 ? "s" : ""} avant J-7</Figure>
            <Figure value={enPause} tone={enPause ? "block" : undefined}>
              en pause, en attente d’un déblocage
            </Figure>
          </div>
          <h2 className="lede-label">File IT par site et fuseau</h2>
          <SiteMap
            items={file.map((d) => ({ id: d.id, site: d.site, name: nomComplet(d.collaborateur), status: d.statut }))}
            selected={site}
            onSelect={setSite}
            noun="demande"
          />
        </>
      }
    >
      <section className="sheet" aria-labelledby="it-queue-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            A
          </span>
          <div>
            <h2 id="it-queue-title">File de traitement</h2>
            <p className="sheet-sub">
              {onglet === "closing" ? "Triée par date de fermeture" : "Triée par date d’arrivée"}
              {site && ` · ${siteById(site).city} · `}
              {site && (
                <button type="button" className="link-btn dark" onClick={() => setSite(null)}>
                  tous les sites
                </button>
              )}
            </p>
          </div>
        </header>

        <div className="segmented" role="group" aria-label="Filtrer la file IT">
          {ONGLETS.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={onglet === o.id}
              onClick={() => {
                setOnglet(o.id);
                setSelectionId(null);
                setErreurControle("");
                setConfirmFermeture(false);
              }}
            >
              {o.label}
              <span className="seg-count">{demandes.filter((d) => o.match(d.statut) && dansPerimetre(d)).length}</span>
            </button>
          ))}
        </div>

        <div className="split">
          {liste.length === 0 ? (
            <div className="empty">
              <Icon name="check" size={24} />
              <p>Rien ici. Le flux est dégagé.</p>
            </div>
          ) : (
            <ul className="req-list">
              {liste.map((d) => {
                const cible = d.depart?.dateFermeture ?? d.dateArrivee;
                const j = diffDays(aujourdhui, cible);
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      className={`req-row ${selection?.id === d.id ? "is-selected" : ""}`}
                      aria-pressed={selection?.id === d.id}
                      onClick={() => {
                        setSelectionId(d.id);
                        setErreurControle("");
                        setConfirmFermeture(false);
                      }}
                    >
                      <span className={`countdown ${j <= 7 && onglet !== "done" ? "is-soon" : ""}`} aria-hidden="true">
                        J{j >= 0 ? `-${j}` : `+${-j}`}
                      </span>
                      <span className="req-main">
                        <b>{nomComplet(d.collaborateur)}</b>
                        <small>
                          {d.collaborateur.poste} · {siteById(d.site).city}
                        </small>
                        <span className="sr-only">
                          {d.depart ? "Fermeture" : "Arrivée"} {relativeDays(j)}.
                        </span>
                      </span>
                      <StatusBadge status={d.statut} imminent={d.depart?.rappelEnvoye} anonymise={d.anonymise} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {selection && (
            <div className="detail">
              <p className="detail-kicker mono">{selection.collaborateur.email}</p>
              <h3 className="detail-title" ref={titreDetailRef} tabIndex={-1}>
                {nomComplet(selection.collaborateur)}
              </h3>
              <p className="detail-sub">
                {selection.collaborateur.poste}
                {selection.collaborateur.service && ` · ${selection.collaborateur.service}`}
              </p>

              <dl className="spec">
                <div>
                  <dt>Arrivée</dt>
                  <dd>
                    {formatDate(selection.dateArrivee)} <small>{relativeDays(diffDays(aujourdhui, selection.dateArrivee))}</small>
                  </dd>
                </div>
                <div>
                  <dt>Site</dt>
                  <dd>
                    {selSite.city}{" "}
                    <small className="mono">
                      {localTime(selSite.tz)} · {utcOffset(selSite.tz)}
                    </small>
                  </dd>
                </div>
                <div>
                  <dt>Manager</dt>
                  <dd>{nomComplet(utilisateurs.find((u) => u.id === selection.managerId))}</dd>
                </div>
                <div>
                  <dt>Identifiant</dt>
                  <dd className="mono">{compte?.identifiant ?? "créé à l’activation"}</dd>
                </div>
                {selection.depart && (
                  <>
                    <div>
                      <dt>Fermeture du compte</dt>
                      <dd>
                        {formatDate(selection.depart.dateFermeture)}{" "}
                        <small>{relativeDays(diffDays(aujourdhui, selection.depart.dateFermeture))}</small>
                      </dd>
                    </div>
                    <div>
                      <dt>Conservation</dt>
                      <dd>
                        {LIBELLES_CONSERVATION[selection.depart.conservation]?.label} · {selection.depart.dureeConservationJours} j
                        <small>Suppression le {formatDate(selection.depart.dateSuppressionPrevue)}</small>
                      </dd>
                    </div>
                  </>
                )}
              </dl>

              {selection.statut === "EN_PAUSE" && selection.pause && (
                <div className="callout callout-block">
                  <Icon name="pause" size={18} />
                  <p>
                    <b>En pause depuis le {formatDate(selection.pause.depuis.slice(0, 10))} :</b> {libelleMotif(selection.pause.motif)}
                    {selection.pause.demandeInvestissement && (
                      <>
                        {" "}
                        — investissement demandé : {selection.pause.demandeInvestissement.quantite} × {selection.pause.demandeInvestissement.materiel}
                        {selection.pause.demandeInvestissement.montantEstime != null && ` (≈ ${selection.pause.demandeInvestissement.montantEstime} €)`}
                      </>
                    )}
                  </p>
                </div>
              )}
              {selection.statut === "REFUSEE" && (
                <div className="callout callout-block">
                  <Icon name="x" size={18} />
                  <p>
                    <b>Refusée :</b> {selection.motifRefus}
                  </p>
                </div>
              )}
              {selection.statut === "DEPART_PROGRAMME" && selection.depart?.rappelEnvoye && (
                <div className="callout callout-block">
                  <Icon name="bell" size={18} />
                  <p>
                    <b>Rappel J-7 envoyé.</b> Le compte sera fermé automatiquement le {formatDate(selection.depart.dateFermeture)} si personne ne
                    le ferme avant.
                  </p>
                </div>
              )}

              {selection.statut === "ENVOYEE" && (
                <div className="action-bar">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={envoi}
                    onClick={() => passer("EN_COURS", `${nomComplet(selection.collaborateur)} : demande prise en charge.`)}
                  >
                    <Icon name="play" size={16} /> Prendre en charge
                  </button>
                </div>
              )}

              {selection.statut === "EN_COURS" && (
                <>
                  <fieldset
                    className={`checklist ${erreurControle ? "has-error" : ""}`}
                    ref={controlesRef}
                    tabIndex={-1}
                    aria-describedby={erreurControle ? "it-controle-erreur" : undefined}
                  >
                    <legend>Contrôles avant validation</legend>
                    {CONTROLES.map((c) => (
                      <label key={c.id} className="check-row">
                        <input
                          type="checkbox"
                          checked={!!coches[c.id]}
                          onChange={() => {
                            setControles((x) => ({ ...x, [selection.id]: { ...coches, [c.id]: !coches[c.id] } }));
                            setErreurControle("");
                          }}
                        />
                        <span>{c.label}</span>
                      </label>
                    ))}
                    <p className="hint">Matériel manquant ? Mettez en pause avec le motif « Matériel indisponible » pour lancer une demande d’investissement.</p>
                    {erreurControle && (
                      <p className="error" id="it-controle-erreur" role="alert">
                        <Icon name="alert" size={14} /> {erreurControle}
                      </p>
                    )}
                  </fieldset>
                  <div className="action-bar">
                    <button type="button" className="btn btn-primary" disabled={envoi} onClick={valider}>
                      <Icon name="check" size={16} /> Valider
                    </button>
                    <button type="button" className="btn btn-ghost btn-block-text" onClick={() => setDialogue({ mode: "pause", demande: selection })}>
                      <Icon name="pause" size={16} /> Mettre en pause
                    </button>
                    <button type="button" className="btn btn-ghost btn-block-text" onClick={() => setDialogue({ mode: "reject", demande: selection })}>
                      <Icon name="x" size={16} /> Refuser
                    </button>
                  </div>
                </>
              )}

              {selection.statut === "EN_PAUSE" && (
                <div className="action-bar">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={envoi}
                    onClick={() => passer("EN_COURS", `${nomComplet(selection.collaborateur)} : traitement repris, la demande revient « En cours ».`)}
                  >
                    <Icon name="play" size={16} /> Reprendre le traitement
                  </button>
                </div>
              )}

              {selection.statut === "VALIDEE" && (
                <div className="action-bar">
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={envoi}
                    onClick={() =>
                      passer("ACTIF", `Compte de ${nomComplet(selection.collaborateur)} activé. Récapitulatif envoyé au manager.`)
                    }
                  >
                    <Icon name="check" size={16} /> Activer le compte
                  </button>
                  <p className="hint">Crée l’identifiant prénom.nom et envoie le récapitulatif au manager.</p>
                </div>
              )}

              {selection.statut === "DEPART_PROGRAMME" && (
                <div className="action-bar">
                  {confirmFermeture ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        autoFocus
                        disabled={envoi}
                        onClick={() => passer("FERME", `Compte de ${nomComplet(selection.collaborateur)} fermé. La boîte mail reste suivie pendant la conservation.`)}
                      >
                        Confirmer la fermeture
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => setConfirmFermeture(false)}>
                        Annuler
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-ghost" onClick={() => setConfirmFermeture(true)}>
                      <Icon name="archive" size={16} /> Fermer le compte maintenant
                    </button>
                  )}
                </div>
              )}

              <h4 className="mini-label">Parcours</h4>
              <RequestTimeline key={`${selection.id}-${selection.statut}`} acteur={ACTEUR} demande={selection} />
            </div>
          )}
        </div>
      </section>

      {dialogue && (
        <ReasonDialog
          key={`${dialogue.mode}-${dialogue.demande.id}`}
          mode={dialogue.mode}
          demande={dialogue.demande}
          onCancel={() => setDialogue(null)}
          onConfirm={confirmerMotif}
        />
      )}
    </ViewFrame>
  );
}
