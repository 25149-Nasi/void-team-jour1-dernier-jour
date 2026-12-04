"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { agir, useBoitesMail, useUtilisateurs, useVue } from "../_lib/store";
import { ACCES_PAR_DEFAUT, ACCES_PROPOSES, ACTEURS, nomComplet } from "../_lib/contrat";
import { paysInfo } from "../_lib/seed";
import { diffDays, jourUTC } from "../_lib/dates";
import { useLangue } from "../_lib/i18n";
import { localTime, utcOffset } from "../_lib/time";
import StatusBadge from "../_components/StatusBadge";
import RequestTimeline from "../_components/RequestTimeline";
import Recapitulatif from "../_components/Recapitulatif";
import MaterielList, { Dispo } from "../_components/Materiel";
import ReasonDialog from "../_components/ReasonDialog";
import SiteMap from "../_components/SiteMap";
import ViewFrame, { Figure, SheetHead, ViewSkeleton } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

const ACTEUR = ACTEURS.it;
// En-tête traduit dans le composant (clés it.kicker / it.titre).
const entete = (t) => ({ index: "2", kicker: t("it.kicker"), title: t("it.titre") });

// Libellé de chaque onglet : clé it.o_<id> du dictionnaire.
const ONGLETS = [
  { id: "new", match: (s) => s === "ENVOYEE" },
  { id: "doing", match: (s) => s === "EN_COURS" },
  { id: "paused", match: (s) => s === "EN_PAUSE" },
  { id: "activate", match: (s) => s === "VALIDEE" },
  { id: "closing", match: (s) => s === "DEPART_PROGRAMME" },
  { id: "done", match: (s) => ["ACTIF", "REFUSEE", "FERME"].includes(s) },
];

/** Vérification du matériel (PATCH /api/demandes/[id]/materiel). */
function VerificationMateriel({ demande, onSaved, erreurExterne, refFieldset }) {
  const announce = useAnnounce();
  const L = useLangue();
  const { t } = L;
  const [brouillon, setBrouillon] = useState(() => Object.fromEntries(demande.besoinMateriel.map((a) => [a.id, a.disponibilite])));
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const modifies = demande.besoinMateriel.filter((a) => brouillon[a.id] !== a.disponibilite && brouillon[a.id] !== "A_VERIFIER");
  const message = erreur || erreurExterne;

  async function enregistrer(e) {
    e.preventDefault();
    if (modifies.length === 0) {
      setErreur(t("it.errChoix"));
      refFieldset.current?.focus();
      return;
    }
    setEnvoi(true);
    setErreur("");
    try {
      const d = await agir((api) => api.verifierMateriel(ACTEUR, demande.id, modifies.map((a) => ({ id: a.id, disponibilite: brouillon[a.id] }))));
      const indispo = d.besoinMateriel.filter((a) => a.disponibilite === "INDISPONIBLE").length;
      const aVerifier = d.besoinMateriel.filter((a) => a.disponibilite === "A_VERIFIER").length;
      announce(t("it.verifOk", nomComplet(d.collaborateur), indispo, aVerifier));
      onSaved?.();
    } catch (err) {
      setErreur(L.tr(err.message));
      announce(L.tr(err.message), "warn");
    } finally {
      setEnvoi(false);
    }
  }

  if (demande.besoinMateriel.length === 0) return <p className="hint">{t("it.sansMateriel")}</p>;

  return (
    <form onSubmit={enregistrer} noValidate>
      <fieldset className={`fieldset mat-check ${message ? "has-error" : ""}`} ref={refFieldset} tabIndex={-1} aria-describedby="it-mat-hint it-mat-err">
        <legend>{t("it.verifTitre")}</legend>
        <p className="hint" id="it-mat-hint">
          {t("it.verifAide")}
        </p>
        <ul className="mat-check-list">
          {demande.besoinMateriel.map((a) => (
            <li key={a.id}>
              <span className="mat-name">
                {a.quantite} × {L.article(a)}
                <small>
                  {t("it.actuellement")}<Dispo valeur={a.disponibilite} />
                </small>
              </span>
              <span className="radio-pair" role="radiogroup" aria-label={t("it.dispoAria", L.article(a))}>
                {["DISPONIBLE", "INDISPONIBLE"].map((v) => (
                  <label key={v}>
                    <input type="radio" name={`it-${demande.id}-${a.id}`} value={v} checked={brouillon[a.id] === v} onChange={() => setBrouillon((b) => ({ ...b, [a.id]: v }))} />
                    <span>{L.dispo(v)}</span>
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
          <Icon name="box" size={16} /> {envoi ? t("it.enregistrement") : t("it.enregistrer")}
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
  const L = useLangue();
  const { t } = L;
  const ENTETE = entete(t);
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
      announce(`${succes} ${L.tr(demande.annonce)}`);
      apresAction(demande);
    } catch (e) {
      announce(L.tr(e.message), "warn");
      if (nouveauStatut === "VALIDEE") {
        setErreurValidation(L.tr(e.message));
        materielRef.current?.focus();
      }
    } finally {
      setEnvoi(false);
    }
  }

  function valider() {
    const pasPrets = selection.besoinMateriel.filter((a) => a.disponibilite !== "DISPONIBLE");
    if (pasPrets.length) {
      const msg = t("it.nonPret", pasPrets.map((a) => `${L.article(a)} (${a.disponibilite === "INDISPONIBLE" ? t("it.indispoMin") : t("it.aVerifierMin")})`).join(", "));
      setErreurValidation(msg);
      announce(msg, "warn");
      materielRef.current?.focus();
      return;
    }
    passer("VALIDEE", t("it.validee"));
  }

  async function confirmerMotif(corps) {
    const { mode, demande } = dialogue;
    const nouveauStatut = mode === "pause" ? "EN_PAUSE" : "REFUSEE";
    const r = await agir((api) => api.changerStatut(ACTEUR, demande.id, { nouveauStatut, ...corps }));
    setDialogue(null);
    announce(L.tr(r.demande.annonce), "warn");
    apresAction(r.demande);
  }

  const basculerAcces = (a) =>
    setAcces((x) => ({ ...x, [selection.id]: accesChoisis.includes(a) ? accesChoisis.filter((y) => y !== a) : [...accesChoisis, a] }));

  return (
    <ViewFrame
      {...ENTETE}
      intro={t("it.intro")}
      aside={
        <>
          <div className="figures">
            <Figure value={aTraiter.length}>
              {t("it.figATraiter", aTraiter.length, urgentes)}
            </Figure>
            <Figure value={enPause} tone={enPause ? "block" : undefined}>
              {t("it.figPause", enPause)}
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
        <SheetHead id="it-queue-title" n="A" title={t("it.fileTitre")} sub={`${onglet === "closing" ? t("it.trieeFermeture") : t("it.trieeArrivee")}${pays ? ` · ${L.pays(pays)}` : ""}`} />

        <div className="segmented" role="group" aria-label={t("it.filtrerAria")}>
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
              {t(`it.o_${o.id}`)} ({demandes.filter((d) => o.match(d.statut) && dansPays(d)).length})
            </button>
          ))}
        </div>

        <div className="split">
          {liste.length === 0 ? (
            <div className="empty">
              <Icon name="check" size={22} />
              <p>{t("it.fileVide")}</p>
            </div>
          ) : (
            <ul className="req-list" aria-label={t("rh.demandesAria")}>
              {liste.map((d) => {
                const cible = d.depart?.dateFermeture ?? d.dateArrivee;
                const j = diffDays(aujourdhui, cible);
                return (
                  <li key={d.id}>
                    <button type="button" className={`req-row ${selection?.id === d.id ? "is-selected" : ""}`} aria-pressed={selection?.id === d.id} onClick={() => choisir(d.id)}>
                      <span className="req-main">
                        <b>{nomComplet(d.collaborateur)}</b>
                        <small>
                          {d.collaborateur.poste} · {L.pays(d.collaborateur.pays)} · {d.depart ? t("it.fermeture") : t("it.arrivee")} {L.relativeDays(j)}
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
                  <dt>{t("it.arriveeDt")}</dt>
                  <dd>
                    {L.formatDate(selection.dateArrivee)} <small>{L.relativeDays(diffDays(aujourdhui, selection.dateArrivee))}</small>
                  </dd>
                </div>
                <div>
                  <dt>{t("commun.pays")}</dt>
                  <dd>
                    {L.pays(selection.collaborateur.pays)}
                    {info && (
                      <small>
                        {L.ville(info.ville)} · {localTime(info.tz)} ({utcOffset(info.tz)})
                      </small>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>{t("commun.manager")}</dt>
                  <dd>{nomComplet(utilisateurs.find((u) => u.id === selection.managerId))}</dd>
                </div>
                <div>
                  <dt>{t("commun.identifiant")}</dt>
                  <dd className="mono">{selection.recapitulatif?.identifiant ?? t("it.creeActivation")}</dd>
                </div>
              </dl>

              {selection.statut === "EN_PAUSE" && selection.pause && (
                <div className="callout callout-block">
                  <Icon name="pause" size={18} />
                  <div>
                    <p>
                      <b>{t("it.enPause", L.motif(selection.pause.motif))}</b>{" "}
                      {t("it.depuis", L.formatDate(selection.pause.depuis.slice(0, 10)))}
                    </p>
                    {selection.pause.articlesIndisponibles?.length > 0 && (
                      <p>{t("it.articlesIndispo", selection.pause.articlesIndisponibles.map((a) => `${a.quantite} × ${L.article(a)}`).join(", "))}</p>
                    )}
                    {selection.pause.motif === "MATERIEL_INDISPONIBLE" && (
                      <p className="invest-state">
                        <span className="sr-only">{t("it.etatDe")}</span>{t("it.investissement")}{" "}
                        <b>
                          {selection.pause.demandeInvestissement
                            ? selection.besoinMateriel.some((a) => a.disponibilite === "INDISPONIBLE")
                              ? t("it.investAttente")
                              : t("it.investRecu")
                            : t("it.investNon")}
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
                    <b>{t("it.refusee")}</b> {t("suivi.motif", L.motif(selection.motifRefus))}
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
                  <h4 className="mini-title">{t("rh.materiel")}</h4>
                  <MaterielList articles={selection.besoinMateriel} />
                </>
              )}

              {selection.statut === "ENVOYEE" && (
                <div className="action-bar">
                  <button type="button" className="btn btn-primary" disabled={envoi} onClick={() => passer("EN_COURS", t("it.priseEnCharge"))}>
                    <Icon name="play" size={16} /> {t("it.prendre")}
                  </button>
                  <p className="hint">{t("it.prendreAide")}</p>
                </div>
              )}

              {selection.statut === "EN_COURS" && (
                <div className="action-bar">
                  <button type="button" className="btn btn-primary" disabled={envoi} onClick={valider}>
                    <Icon name="check" size={16} /> {t("it.valider")}
                  </button>
                  <button type="button" className="btn btn-warn" onClick={() => setDialogue({ mode: "pause", demande: selection })}>
                    <Icon name="pause" size={16} /> {t("it.pause")}
                  </button>
                  <button type="button" className="btn btn-danger-ghost" onClick={() => setDialogue({ mode: "reject", demande: selection })}>
                    <Icon name="x" size={16} /> {t("it.refuser")}
                  </button>
                  <p className="hint">{t("it.actionsAide")}</p>
                </div>
              )}

              {selection.statut === "EN_PAUSE" && (
                <div className="action-bar">
                  <button type="button" className="btn btn-primary" disabled={envoi} onClick={() => passer("EN_COURS", t("it.reprise"))}>
                    <Icon name="play" size={16} /> {t("it.reprendre")}
                  </button>
                  <p className="hint">{t("it.reprendreAide")}</p>
                </div>
              )}

              {selection.statut === "VALIDEE" && (
                <fieldset className="fieldset">
                  <legend>{t("it.activation")}</legend>
                  <p className="hint" id="it-acces-hint">
                    {t("it.activationAide")}
                  </p>
                  <ul className="check-grid" aria-describedby="it-acces-hint">
                    {ACCES_PROPOSES.map((a) => (
                      <li key={a}>
                        <label className="check-row">
                          <input type="checkbox" checked={accesChoisis.includes(a)} onChange={() => basculerAcces(a)} />
                          <span>{L.terme(a)}</span>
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
                          announce(t("it.unAcces"), "warn");
                          return;
                        }
                        passer("ACTIF", t("it.activeOk"), { accesAccordes: ACCES_PROPOSES.filter((a) => accesChoisis.includes(a)) });
                      }}
                    >
                      <Icon name="key" size={16} /> {t("it.activer")}
                    </button>
                  </div>
                </fieldset>
              )}

              {selection.depart && (
                <div className={`callout ${selection.depart.rappelEnvoye && selection.statut === "DEPART_PROGRAMME" ? "callout-block" : "callout-info"}`}>
                  <Icon name={selection.depart.rappelEnvoye ? "bell" : "calendar"} size={18} />
                  <div>
                    <p>
                      <b>{t("it.fermetureLe", L.formatDate(selection.depart.dateFermeture))}</b>
                      {t("it.fermetureDetail", L.conservation(selection.depart.conservation, "label"), selection.depart.dureeConservationJours, selection.depart.rappelEnvoye)}
                    </p>
                    {boite && (
                      <p>
                        {t("it.boite")}<b>{L.etatBoite(boite.etatBoiteMail) ?? boite.libelleEtatBoiteMail}</b>. {L.tr(boite.annonce)}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {selection.statut === "DEPART_PROGRAMME" && (
                <div className="action-bar">
                  {confirmFermeture ? (
                    <>
                      <button type="button" className="btn btn-danger" autoFocus disabled={envoi} onClick={() => passer("FERME", t("it.fermeOk"))}>
                        {t("it.confirmerFermeture")}
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => setConfirmFermeture(false)}>
                        {t("commun.annuler")}
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-ghost" onClick={() => setConfirmFermeture(true)}>
                      <Icon name="archive" size={16} /> {t("it.fermerMaintenant")}
                    </button>
                  )}
                  <p className="hint">{t("it.fermetureAuto")}</p>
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
