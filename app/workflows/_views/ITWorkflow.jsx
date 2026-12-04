"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { agir, useBoitesMail, useUtilisateurs, useVue } from "../_lib/store";
import { ACCES_PAR_DEFAUT, ACCES_PROPOSES, ACTEURS, LIBELLES_CONSERVATION, nomComplet } from "../_lib/contrat";
import { paysInfo } from "../_lib/seed";
import { diffDays, formatDate, jourUTC, relativeDays } from "../_lib/dates";
import { localTime, utcOffset } from "../_lib/time";
import StatusBadge from "../_components/StatusBadge";
import RequestTimeline, { libelleMotif } from "../_components/RequestTimeline";
import Recapitulatif from "../_components/Recapitulatif";
import MaterielList, { Dispo } from "../_components/Materiel";
import ReasonDialog from "../_components/ReasonDialog";
import SiteMap from "../_components/SiteMap";
import ViewFrame, { Figure, SheetHead, ViewSkeleton } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

const ACTEUR = ACTEURS.it;
const ENTETE = { index: "2", kicker: "Préparation · espace support IT", title: "Vérifier, décider, activer" };

const ONGLETS = [
  { id: "new", label: "À prendre en charge", match: (s) => s === "ENVOYEE" },
  { id: "doing", label: "En cours", match: (s) => s === "EN_COURS" },
  { id: "paused", label: "En pause", match: (s) => s === "EN_PAUSE" },
  { id: "activate", label: "À activer", match: (s) => s === "VALIDEE" },
  { id: "closing", label: "Fermetures", match: (s) => s === "DEPART_PROGRAMME" },
  { id: "done", label: "Terminées", match: (s) => ["ACTIF", "REFUSEE", "FERME"].includes(s) },
];

/** Vérification du matériel (PATCH /api/demandes/[id]/materiel). */
function VerificationMateriel({ demande, onSaved, erreurExterne, refFieldset }) {
  const announce = useAnnounce();
  const [brouillon, setBrouillon] = useState(() => Object.fromEntries(demande.besoinMateriel.map((a) => [a.id, a.disponibilite])));
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const modifies = demande.besoinMateriel.filter((a) => brouillon[a.id] !== a.disponibilite && brouillon[a.id] !== "A_VERIFIER");
  const message = erreur || erreurExterne;

  async function enregistrer(e) {
    e.preventDefault();
    if (modifies.length === 0) {
      setErreur("Choisissez « Disponible » ou « Indisponible » pour au moins un article.");
      refFieldset.current?.focus();
      return;
    }
    setEnvoi(true);
    setErreur("");
    try {
      const d = await agir((api) => api.verifierMateriel(ACTEUR, demande.id, modifies.map((a) => ({ id: a.id, disponibilite: brouillon[a.id] }))));
      const indispo = d.besoinMateriel.filter((a) => a.disponibilite === "INDISPONIBLE").length;
      const aVerifier = d.besoinMateriel.filter((a) => a.disponibilite === "A_VERIFIER").length;
      announce(
        `Vérification enregistrée pour ${nomComplet(d.collaborateur)}. ${indispo ? `${indispo} article(s) indisponible(s) : vous pouvez mettre la demande en pause.` : aVerifier ? `${aVerifier} article(s) encore à vérifier.` : "Tout le matériel est disponible."}`,
      );
      onSaved?.();
    } catch (err) {
      setErreur(err.message);
      announce(err.message, "warn");
    } finally {
      setEnvoi(false);
    }
  }

  if (demande.besoinMateriel.length === 0) return <p className="hint">Aucun matériel demandé : la demande peut être validée directement.</p>;

  return (
    <form onSubmit={enregistrer} noValidate>
      <fieldset className={`fieldset mat-check ${message ? "has-error" : ""}`} ref={refFieldset} tabIndex={-1} aria-describedby="it-mat-hint it-mat-err">
        <legend>Vérification du matériel</legend>
        <p className="hint" id="it-mat-hint">
          Indiquez pour chaque article s’il est disponible en stock. Validation possible quand tout est « Disponible ».
        </p>
        <ul className="mat-check-list">
          {demande.besoinMateriel.map((a) => (
            <li key={a.id}>
              <span className="mat-name">
                {a.quantite} × {a.libelle}
                <small>
                  Actuellement : <Dispo valeur={a.disponibilite} />
                </small>
              </span>
              <span className="radio-pair" role="radiogroup" aria-label={`Disponibilité : ${a.libelle}`}>
                {["DISPONIBLE", "INDISPONIBLE"].map((v) => (
                  <label key={v}>
                    <input type="radio" name={`it-${demande.id}-${a.id}`} value={v} checked={brouillon[a.id] === v} onChange={() => setBrouillon((b) => ({ ...b, [a.id]: v }))} />
                    <span>{v === "DISPONIBLE" ? "Disponible" : "Indisponible"}</span>
                  </label>
                ))}
              </span>
            </li>
          ))}
        </ul>
        <p className="error" id="it-mat-err" role={message ? "alert" : undefined} hidden={!message}>
          <Icon name="alert" size={14} /> {message}
        </p>
        <button type="submit" className="btn btn-secondary" disabled={envoi}>
          <Icon name="box" size={16} /> {envoi ? "Enregistrement…" : "Enregistrer la vérification"}
        </button>
      </fieldset>
    </form>
  );
}

export default function ITWorkflow() {
  const vue = useVue(ACTEUR);
  const utilisateurs = useUtilisateurs();
  const boites = useBoitesMail(ACTEUR);
  const announce = useAnnounce();
  const [onglet, setOnglet] = useState("new");
  const [pays, setPays] = useState(null);
  const [selectionId, setSelectionId] = useState(null);
  const [dialogue, setDialogue] = useState(null);
  const [confirmFermeture, setConfirmFermeture] = useState(false);
  const [acces, setAcces] = useState({});
  const [erreurValidation, setErreurValidation] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const titreDetailRef = useRef(null);
  const materielRef = useRef(null);

  // La route reste montée (masquée) après navigation : on referme dialogue et confirmations.
  useLayoutEffect(
    () => () => {
      setDialogue(null);
      setConfirmFermeture(false);
    },
    [],
  );

  if (!vue || !utilisateurs || vue.erreur) return <ViewSkeleton {...ENTETE} erreur={vue?.erreur} />;

  const aujourdhui = jourUTC();
  const demandes = vue.demandes;
  const courant = ONGLETS.find((o) => o.id === onglet);
  const dansPays = (d) => !pays || d.collaborateur.pays === pays;
  const liste = demandes
    .filter((d) => courant.match(d.statut) && dansPays(d))
    .sort((a, b) => (a.depart?.dateFermeture ?? a.dateArrivee).localeCompare(b.depart?.dateFermeture ?? b.dateArrivee));
  const selection = liste.find((d) => d.id === selectionId) ?? liste[0];
  const aTraiter = demandes.filter((d) => ["ENVOYEE", "EN_COURS", "VALIDEE"].includes(d.statut));
  const urgentes = aTraiter.filter((d) => diffDays(aujourdhui, d.dateArrivee) <= 7).length;
  const enPause = demandes.filter((d) => d.statut === "EN_PAUSE").length;
  const boite = selection && boites?.valeur?.find((b) => b.demandeId === selection.id);
  const accesChoisis = (selection && acces[selection.id]) ?? ACCES_PAR_DEFAUT;
  const info = selection ? paysInfo(selection.collaborateur.pays) : null;

  function choisir(id) {
    setSelectionId(id);
    setConfirmFermeture(false);
    setErreurValidation("");
  }

  /** Après une action, on suit la demande dans son nouvel onglet : son suivi reste à l'écran. */
  function apresAction(demande) {
    setOnglet(ONGLETS.find((o) => o.match(demande.statut))?.id ?? "done");
    setPays(null);
    setSelectionId(demande.id);
    setConfirmFermeture(false);
    setErreurValidation("");
    requestAnimationFrame(() => titreDetailRef.current?.focus());
  }

  async function passer(nouveauStatut, succes, extra = {}) {
    setEnvoi(true);
    try {
      const { demande } = await agir((api) => api.changerStatut(ACTEUR, selection.id, { nouveauStatut, ...extra }));
      announce(`${succes} ${demande.annonce}`);
      apresAction(demande);
    } catch (e) {
      announce(e.message, "warn");
      if (nouveauStatut === "VALIDEE") {
        setErreurValidation(e.message);
        materielRef.current?.focus();
      }
    } finally {
      setEnvoi(false);
    }
  }

  function valider() {
    const pasPrets = selection.besoinMateriel.filter((a) => a.disponibilite !== "DISPONIBLE");
    if (pasPrets.length) {
      const msg = `Impossible de valider : matériel non prêt — ${pasPrets.map((a) => `${a.libelle} (${a.disponibilite === "INDISPONIBLE" ? "indisponible" : "à vérifier"})`).join(", ")}.`;
      setErreurValidation(msg);
      announce(msg, "warn");
      materielRef.current?.focus();
      return;
    }
    passer("VALIDEE", "Demande validée.");
  }

  async function confirmerMotif(corps) {
    const { mode, demande } = dialogue;
    const nouveauStatut = mode === "pause" ? "EN_PAUSE" : "REFUSEE";
    const r = await agir((api) => api.changerStatut(ACTEUR, demande.id, { nouveauStatut, ...corps }));
    setDialogue(null);
    announce(r.demande.annonce, "warn");
    apresAction(r.demande);
  }

  const basculerAcces = (a) =>
    setAcces((x) => ({ ...x, [selection.id]: accesChoisis.includes(a) ? accesChoisis.filter((y) => y !== a) : [...accesChoisis, a] }));

  return (
    <ViewFrame
      {...ENTETE}
      intro="Prendre en charge, vérifier chaque article, puis valider, mettre en pause ou refuser. Chaque pause ou refus porte un motif, inscrit dans l’historique."
      aside={
        <>
          <div className="figures">
            <Figure value={aTraiter.length}>
              demande{aTraiter.length > 1 ? "s" : ""} à traiter (à prendre en charge, en cours ou à activer), dont {urgentes} arrivée{urgentes > 1 ? "s" : ""} dans moins de 7 jours
            </Figure>
            <Figure value={enPause} tone={enPause ? "block" : undefined}>
              demande{enPause > 1 ? "s" : ""} en pause (matériel indisponible ou information manquante)
            </Figure>
          </div>
          <SiteMap
            items={demandes
              .filter((d) => ["ENVOYEE", "EN_COURS", "EN_PAUSE", "VALIDEE", "DEPART_PROGRAMME"].includes(d.statut))
              .map((d) => ({ pays: d.collaborateur.pays, bloque: d.statut === "EN_PAUSE", nom: `${d.collaborateur.prenom} ${d.collaborateur.nom}`, statut: d.statut, motif: d.pause?.motif }))}
            selected={pays}
            onSelect={setPays}
          />
        </>
      }
    >
      <section className="sheet" aria-labelledby="it-queue-title">
        <SheetHead id="it-queue-title" n="A" title="File de traitement" sub={`${onglet === "closing" ? "Triée par date de fermeture" : "Triée par date d’arrivée"}${pays ? ` · ${pays}` : ""}`} />

        <div className="segmented" role="group" aria-label="Filtrer la file IT par état">
          {ONGLETS.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={onglet === o.id}
              onClick={() => {
                setOnglet(o.id);
                choisir(null);
              }}
            >
              {o.label} ({demandes.filter((d) => o.match(d.statut) && dansPays(d)).length})
            </button>
          ))}
        </div>

        <div className="split">
          {liste.length === 0 ? (
            <div className="empty">
              <Icon name="check" size={22} />
              <p>Aucune demande dans cette file.</p>
            </div>
          ) : (
            <ul className="req-list" aria-label="Demandes">
              {liste.map((d) => {
                const cible = d.depart?.dateFermeture ?? d.dateArrivee;
                const j = diffDays(aujourdhui, cible);
                return (
                  <li key={d.id}>
                    <button type="button" className={`req-row ${selection?.id === d.id ? "is-selected" : ""}`} aria-pressed={selection?.id === d.id} onClick={() => choisir(d.id)}>
                      <span className="req-main">
                        <b>{nomComplet(d.collaborateur)}</b>
                        <small>
                          {d.collaborateur.poste} · {d.collaborateur.pays} · {d.depart ? "fermeture" : "arrivée"} {relativeDays(j)}
                        </small>
                      </span>
                      <StatusBadge status={d.statut} libelle={d.libelleStatut} motif={d.pause?.motif} anonymise={d.anonymise} />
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
                  <dt>Pays</dt>
                  <dd>
                    {selection.collaborateur.pays}
                    {info && (
                      <small>
                        {info.ville} · {localTime(info.tz)} ({utcOffset(info.tz)})
                      </small>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Manager</dt>
                  <dd>{nomComplet(utilisateurs.find((u) => u.id === selection.managerId))}</dd>
                </div>
                <div>
                  <dt>Identifiant</dt>
                  <dd className="mono">{selection.recapitulatif?.identifiant ?? "créé à l’activation"}</dd>
                </div>
              </dl>

              {selection.statut === "EN_PAUSE" && selection.pause && (
                <div className="callout callout-block">
                  <Icon name="pause" size={18} />
                  <div>
                    <p>
                      <b>
                        En pause — {libelleMotif(selection.pause.motif).toLowerCase()}
                      </b>{" "}
                      depuis le {formatDate(selection.pause.depuis.slice(0, 10))}.
                    </p>
                    {selection.pause.articlesIndisponibles?.length > 0 && (
                      <p>Articles indisponibles : {selection.pause.articlesIndisponibles.map((a) => `${a.quantite} × ${a.libelle}`).join(", ")}.</p>
                    )}
                    {selection.pause.motif === "MATERIEL_INDISPONIBLE" && (
                      <p className="invest-state">
                        <span className="sr-only">État de la </span>Demande d’investissement :{" "}
                        <b>
                          {selection.pause.demandeInvestissement
                            ? selection.besoinMateriel.some((a) => a.disponibilite === "INDISPONIBLE")
                              ? "envoyée à l’administration — en attente du matériel"
                              : "matériel reçu — la demande peut être reprise"
                            : "non demandée"}
                        </b>
                      </p>
                    )}
                  </div>
                </div>
              )}
              {selection.statut === "REFUSEE" && (
                <div className="callout callout-block">
                  <Icon name="x" size={18} />
                  <p>
                    <b>Refusée.</b> Motif : {selection.motifRefus}
                  </p>
                </div>
              )}

              {["EN_COURS", "EN_PAUSE"].includes(selection.statut) ? (
                <VerificationMateriel
                  key={`${selection.id}-${selection.modifieLe}`}
                  demande={selection}
                  refFieldset={materielRef}
                  erreurExterne={erreurValidation}
                  onSaved={() => setErreurValidation("")}
                />
              ) : (
                <>
                  <h4 className="mini-title">Matériel</h4>
                  <MaterielList articles={selection.besoinMateriel} />
                </>
              )}

              {selection.statut === "ENVOYEE" && (
                <div className="action-bar">
                  <button type="button" className="btn btn-primary" disabled={envoi} onClick={() => passer("EN_COURS", "Demande prise en charge.")}>
                    <Icon name="play" size={16} /> Prendre en charge
                  </button>
                  <p className="hint">La demande passe « En cours » ; le RH et le manager le voient immédiatement.</p>
                </div>
              )}

              {selection.statut === "EN_COURS" && (
                <div className="action-bar">
                  <button type="button" className="btn btn-primary" disabled={envoi} onClick={valider}>
                    <Icon name="check" size={16} /> Valider la demande
                  </button>
                  <button type="button" className="btn btn-warn" onClick={() => setDialogue({ mode: "pause", demande: selection })}>
                    <Icon name="pause" size={16} /> Mettre en pause
                  </button>
                  <button type="button" className="btn btn-danger-ghost" onClick={() => setDialogue({ mode: "reject", demande: selection })}>
                    <Icon name="x" size={16} /> Refuser
                  </button>
                  <p className="hint">Matériel manquant ? Marquez-le « Indisponible », puis « Mettre en pause » avec le motif « Matériel indisponible » et une demande d’achat.</p>
                </div>
              )}

              {selection.statut === "EN_PAUSE" && (
                <div className="action-bar">
                  <button type="button" className="btn btn-primary" disabled={envoi} onClick={() => passer("EN_COURS", "Traitement repris.")}>
                    <Icon name="play" size={16} /> Reprendre le traitement
                  </button>
                  <p className="hint">Quand le matériel est arrivé, marquez-le « Disponible » puis reprenez la demande.</p>
                </div>
              )}

              {selection.statut === "VALIDEE" && (
                <fieldset className="fieldset">
                  <legend>Activation du compte : accès accordés</legend>
                  <p className="hint" id="it-acces-hint">
                    Les accès cochés figureront dans le récapitulatif envoyé au manager, au RH et à l’employé.
                  </p>
                  <ul className="check-grid" aria-describedby="it-acces-hint">
                    {ACCES_PROPOSES.map((a) => (
                      <li key={a}>
                        <label className="check-row">
                          <input type="checkbox" checked={accesChoisis.includes(a)} onChange={() => basculerAcces(a)} />
                          <span>{a}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  <div className="action-bar">
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={envoi}
                      onClick={() => {
                        if (accesChoisis.length === 0) {
                          announce("Cochez au moins un accès avant d’activer le compte.", "warn");
                          return;
                        }
                        passer("ACTIF", "Compte activé, récapitulatif envoyé au manager, au RH et à l’employé.", { accesAccordes: ACCES_PROPOSES.filter((a) => accesChoisis.includes(a)) });
                      }}
                    >
                      <Icon name="key" size={16} /> Activer le compte et envoyer le récapitulatif
                    </button>
                  </div>
                </fieldset>
              )}

              {selection.depart && (
                <div className={`callout ${selection.depart.rappelEnvoye && selection.statut === "DEPART_PROGRAMME" ? "callout-block" : "callout-info"}`}>
                  <Icon name={selection.depart.rappelEnvoye ? "bell" : "calendar"} size={18} />
                  <div>
                    <p>
                      <b>Fermeture le {formatDate(selection.depart.dateFermeture)}</b> · conservation {LIBELLES_CONSERVATION[selection.depart.conservation]?.label} ({selection.depart.dureeConservationJours} jours) · rappel J-7{" "}
                      {selection.depart.rappelEnvoye ? "envoyé" : "pas encore envoyé"}.
                    </p>
                    {boite && (
                      <p>
                        Boîte mail : <b>{boite.libelleEtatBoiteMail}</b>. {boite.annonce}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {selection.statut === "DEPART_PROGRAMME" && (
                <div className="action-bar">
                  {confirmFermeture ? (
                    <>
                      <button type="button" className="btn btn-danger" autoFocus disabled={envoi} onClick={() => passer("FERME", "Compte fermé, boîte mail passée en suivi.")}>
                        Confirmer la fermeture maintenant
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
                  <p className="hint">Sinon, la fermeture est automatique à la date prévue.</p>
                </div>
              )}

              <RequestTimeline acteur={ACTEUR} demande={selection} titreNiveau={4} />
              {selection.recapitulatif && <Recapitulatif demande={selection} acteur={ACTEUR} titreNiveau={4} />}
            </div>
          )}
        </div>
      </section>

      {dialogue && (
        <ReasonDialog key={`${dialogue.mode}-${dialogue.demande.id}`} mode={dialogue.mode} demande={dialogue.demande} onCancel={() => setDialogue(null)} onConfirm={confirmerMotif} />
      )}
    </ViewFrame>
  );
}
