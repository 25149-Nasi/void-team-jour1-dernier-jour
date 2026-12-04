"use client";

import { useRef, useState } from "react";
import { agir, useAnnotations, useBoitesMail, useManagerCourant, useUtilisateurs, useVue } from "../_lib/store";
import { annoter, basculerChecklist } from "../_lib/annotations";
import { MANAGERS_DEMO, NOMS_DEMO, acteurManager, nomComplet } from "../_lib/contrat";
import { MANAGER_CHECKLIST, paysInfo } from "../_lib/seed";
import { jourUTC } from "../_lib/dates";
import { useLangue } from "../_lib/i18n";
import Field, { fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import Recapitulatif from "../_components/Recapitulatif";
import WelcomeWeather from "../_components/WelcomeWeather";
import ViewFrame, { Figure, SheetHead, ViewSkeleton } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

// En-tête traduit dans le composant (clés manager.kicker / manager.titre).
const entete = (t) => ({ index: "3", kicker: t("manager.kicker"), title: t("manager.titre") });
const ALERTES = ["RAPPEL_FERMETURE", "SUIVI_BOITE_MAIL", "BOITE_MAIL_FERMEE", "GUIDE_TERMINE"];

function ChoixManager({ managerId, onChange }) {
  const { t } = useLangue();
  return (
    <div className="ctl">
      <label htmlFor="flow-manager-select">{t("manager.choixManager")}</label>
      <select id="flow-manager-select" value={managerId} onChange={(e) => onChange(e.target.value)} aria-describedby="flow-manager-hint">
        {MANAGERS_DEMO.map((id) => (
          <option key={id} value={id}>
            {NOMS_DEMO[id]}
          </option>
        ))}
      </select>
      <p className="hint" id="flow-manager-hint">
        {t("manager.choixAide")}
      </p>
    </div>
  );
}

/** Prochaine action du manager pour la personne sélectionnée (affichage seulement). */
function prochaineEtape(confirme, faits, L) {
  const { t } = L;
  if (!confirme) return t("manager.pConfirmer");
  const reste = MANAGER_CHECKLIST.find((c) => !faits.includes(c.id));
  if (!reste) return t("manager.pPret");
  const label = L.checklist(reste.id);
  return t("manager.pPreparer", `${label.charAt(0).toLowerCase()}${label.slice(1)}`);
}

/** Fiche résumé de la personne sélectionnée, dans la colonne bleu nuit. */
function ResumeSelection({ demande, confirme, faits }) {
  const L = useLangue();
  const { t } = L;
  return (
    <section className="mgr-resume" aria-labelledby="mgr-resume-titre">
      <h2 id="mgr-resume-titre" className="side-title">
        {t("manager.selection")}
      </h2>
      {!demande ? (
        <p className="mgr-resume-vide">{t("manager.aucunRecu")}</p>
      ) : (
        <>
          <p className="mgr-resume-nom">{nomComplet(demande.collaborateur)}</p>
          <p className="mgr-resume-poste">
            {demande.collaborateur.poste} · {t("manager.arriveeLe", L.formatDate(demande.dateArrivee))}
          </p>
          <dl className="mgr-resume-spec">
            <div>
              <dt>{t("commun.statut")}</dt>
              <dd>
                <StatusBadge status={demande.statut} libelle={demande.libelleStatut} motif={demande.pause?.motif} anonymise={demande.anonymise} className="on-dark" />
              </dd>
            </div>
            <div>
              <dt>{t("manager.recapDt")}</dt>
              <dd>{confirme ? t("manager.receptionOk") : t("manager.aConfirmer")}</dd>
            </div>
            <div>
              <dt>{t("manager.prepaDt")}</dt>
              <dd>
                {t("manager.prepaDd", faits.length, MANAGER_CHECKLIST.length)}
              </dd>
            </div>
            <div>
              <dt>{t("manager.prochaineDt")}</dt>
              <dd className="mgr-resume-next">
                <Icon name="arrowRight" size={16} /> {prochaineEtape(confirme, faits, L)}
              </dd>
            </div>
          </dl>
        </>
      )}
    </section>
  );
}

export default function ManagerWorkflow() {
  const [managerId, setManagerId] = useManagerCourant();
  const acteur = acteurManager(managerId);
  const vue = useVue(acteur);
  const utilisateurs = useUtilisateurs();
  const boites = useBoitesMail(acteur);
  const annotations = useAnnotations();
  const announce = useAnnounce();
  const L = useLangue();
  const { t } = L;
  const ENTETE = entete(t);
  const [selectionId, setSelectionId] = useState(null);
  const [vu, setVu] = useState(false);
  const [note, setNote] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const vuRef = useRef(null);

  if (!vue || !utilisateurs || vue.erreur) return <ViewSkeleton {...ENTETE} erreur={vue?.erreur} />;

  const aujourdhui = jourUTC();
  const equipe = vue.demandes; // l'API ne renvoie au manager que son équipe
  const recaps = vue.notifications
    .filter((n) => n.type === "RECAPITULATIF")
    .map((n) => ({ notif: n, demande: equipe.find((d) => d.id === n.demandeId) }))
    .filter((x) => x.demande)
    .sort((a, b) => Number(a.notif.lue) - Number(b.notif.lue));
  const aConfirmer = recaps.filter((x) => !x.notif.lue);
  const alertes = vue.notifications.filter((n) => ALERTES.includes(n.type) && !n.lue);
  const rappels = alertes.filter((n) => n.type === "RAPPEL_FERMETURE");
  const enPreparation = equipe.filter((d) => ["ENVOYEE", "EN_COURS", "EN_PAUSE", "VALIDEE"].includes(d.statut));
  const choix = recaps.find((x) => x.demande.id === selectionId) ?? aConfirmer[0] ?? recaps[0];
  const demande = choix?.demande;
  const info = demande ? paysInfo(demande.collaborateur.pays) : null;
  const faits = (demande && annotations?.[demande.id]?.checklist) ?? [];

  function reinitialiserFormulaire() {
    setVu(false);
    setNote("");
    setErreur("");
  }

  async function marquer(n, message) {
    try {
      await agir((api) => api.marquerNotificationLue(acteur, n.id));
      announce(message, "info");
    } catch (e) {
      announce(L.tr(e.message), "warn");
    }
  }

  async function confirmer(e) {
    e.preventDefault();
    if (!vu) {
      setErreur(t("manager.errCocher"));
      vuRef.current?.focus();
      return;
    }
    setEnvoi(true);
    try {
      await agir((api) => api.marquerNotificationLue(acteur, choix.notif.id));
      if (note.trim()) annoter(demande.id, { noteManager: note.trim() });
      const reste = MANAGER_CHECKLIST.length - faits.length;
      announce(t("manager.confirmeOk", nomComplet(demande.collaborateur), reste));
      reinitialiserFormulaire();
    } catch (err) {
      announce(L.tr(err.message), "warn");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <ViewFrame
      {...ENTETE}
      className="frame-manager"
      intro={t("manager.intro")}
      aside={
        <>
          <ChoixManager
            managerId={managerId}
            onChange={(id) => {
              setManagerId(id);
              setSelectionId(null);
              reinitialiserFormulaire();
              announce(t("manager.changeManager", NOMS_DEMO[id]), "info");
            }}
          />
          <ResumeSelection demande={demande} confirme={Boolean(choix?.notif.lue)} faits={faits} />
          <div className="figures">
            <Figure value={aConfirmer.length}>{t("manager.figRecaps", aConfirmer.length)}</Figure>
            <Figure value={rappels.length} tone={rappels.length ? "block" : undefined}>
              {t("manager.figRappels", rappels.length)}
            </Figure>
            <Figure value={enPreparation.length}>{t("manager.figPrepa", enPreparation.length)}</Figure>
          </div>
          {demande && info && arriveeAVenir(aujourdhui, demande.dateArrivee) && (
            <WelcomeWeather key={`${info.nom}-${demande.dateArrivee}`} site={{ id: info.nom, city: info.ville, tz: info.tz, lat: info.lat, lon: info.lon }} date={demande.dateArrivee} />
          )}
        </>
      }
    >
      <section className="sheet" aria-labelledby="mgr-alert-title">
        <SheetHead id="mgr-alert-title" n="A" title={t("manager.alertesTitre")} sub={t("manager.alertesSub")} />
        {alertes.length === 0 ? (
          <p className="empty">{t("manager.aucuneAlerte")}</p>
        ) : (
          <ul className="alert-list">
            {alertes.map((n) => (
              <li key={n.id} className={n.type === "RAPPEL_FERMETURE" ? "is-block" : ""}>
                <Icon name={n.type === "RAPPEL_FERMETURE" ? "bell" : n.type === "GUIDE_TERMINE" ? "check" : "mail"} size={18} />
                <div>
                  <p>
                    <b>{L.typeNotif(n.type)}</b> · <time dateTime={n.creeLe}>{L.formatDateTime(n.creeLe)}</time>
                  </p>
                  <p>{L.tr(n.message)}</p>
                </div>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => marquer(n, t("manager.alerteLue"))}>
                  {t("commun.marquerLue")}<span className="sr-only"> : {L.tr(n.message)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="sheet" aria-labelledby="mgr-recap-list-title">
        <SheetHead id="mgr-recap-list-title" n="B" title={t("manager.recapsTitre")} sub={t("manager.equipeDe", NOMS_DEMO[managerId])} />
        {recaps.length === 0 ? (
          <p className="empty">{t("manager.aucunRecap")}</p>
        ) : (
          <ul className="req-list inline-list" aria-label={t("manager.recapsAria")}>
            {recaps.map(({ notif, demande: d }) => (
              <li key={notif.id}>
                <button
                  type="button"
                  className={`req-row ${demande?.id === d.id ? "is-selected" : ""}`}
                  aria-pressed={demande?.id === d.id}
                  onClick={() => {
                    setSelectionId(d.id);
                    reinitialiserFormulaire();
                  }}
                >
                  <span className="req-main">
                    <b>{nomComplet(d.collaborateur)}</b>
                    <small>
                      {d.collaborateur.poste} · {t("manager.recuLe", L.formatDateTime(notif.creeLe))}
                    </small>
                  </span>
                  <span className={`tag ${notif.lue ? "tag-done" : "tag-todo"}`}>{notif.lue ? t("manager.confirme") : t("manager.aConfirmer")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {demande && (
          <div className="detail detail-wide">
            <h3 className="detail-title">{nomComplet(demande.collaborateur)}</h3>
            <p className="detail-sub">
              <StatusBadge status={demande.statut} libelle={demande.libelleStatut} motif={demande.pause?.motif} anonymise={demande.anonymise} /> {L.tr(demande.annonce)}
            </p>
            <Recapitulatif demande={demande} acteur={acteur} titreNiveau={4} />

            <fieldset className="fieldset mgr-bloc">
              <legend className="mgr-bloc-titre">
                {t("manager.preparation", faits.length, MANAGER_CHECKLIST.length)}
              </legend>
              <p className="hint" id="mgr-check-hint">
                {t("manager.enregistreeAuto")}
              </p>
              {MANAGER_CHECKLIST.map((c) => (
                <label key={c.id} className="check-row">
                  <input type="checkbox" aria-describedby="mgr-check-hint" checked={faits.includes(c.id)} onChange={() => basculerChecklist(demande.id, c.id)} />
                  <span>{L.checklist(c.id)}</span>
                </label>
              ))}
            </fieldset>

            {choix.notif.lue ? (
              <p className="callout callout-done">
                <Icon name="check" size={18} /> {t("manager.receptionConfirmee")}
                {annotations?.[demande.id]?.noteManager && t("manager.note", annotations[demande.id].noteManager)}
              </p>
            ) : (
              <form onSubmit={confirmer} noValidate className="recap-form mgr-form">
                <div className="mgr-bloc">
                  <h4 className="mgr-bloc-titre">{t("manager.confirmationTitre")}</h4>
                  <label className={`check-row ack ${erreur ? "has-error" : ""}`}>
                    <input
                      ref={vuRef}
                      type="checkbox"
                      checked={vu}
                      aria-describedby={erreur ? "mgr-ack-erreur" : undefined}
                      aria-invalid={erreur ? true : undefined}
                      onChange={(e) => {
                        setVu(e.target.checked);
                        setErreur("");
                      }}
                    />
                    <span>{t("manager.jaiLu")}</span>
                  </label>
                  {erreur && (
                    <p className="error" id="mgr-ack-erreur">
                      <Icon name="alert" size={14} /> {erreur}
                    </p>
                  )}
                </div>
                <div className="mgr-bloc">
                  <h4 className="mgr-bloc-titre">{t("manager.noteTitre")}</h4>
                  <Field id="mgr-note" label={t("manager.noteLabel")} hint={t("manager.noteAide")}>
                    <textarea {...fieldProps("mgr-note", null, true)} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
                  </Field>
                </div>
                <div className="mgr-bloc mgr-bloc-action">
                  <h4 className="mgr-bloc-titre">{t("manager.validerTitre")}</h4>
                  <p className="hint" id="mgr-valider-hint">
                    {t("manager.validerAide")}
                  </p>
                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary" disabled={envoi} aria-describedby="mgr-valider-hint">
                      <Icon name="check" size={16} /> {envoi ? t("commun.envoi") : t("manager.confirmer")}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      <section className="sheet" aria-labelledby="mgr-mail-title">
        <SheetHead id="mgr-mail-title" n="C" title={t("manager.boitesTitre")} sub={t("manager.boitesSub")} />
        {!boites ? (
          <p className="hint">{t("commun.chargement")}</p>
        ) : boites.erreur ? (
          <p className="hint">{boites.erreur}</p>
        ) : boites.valeur.length === 0 ? (
          <p className="empty">{t("manager.aucunDepart")}</p>
        ) : (
          <ul className="mini-list mgr-list">
            {boites.valeur.map((b) => (
              <li key={b.demandeId}>
                <span className="mgr-list-texte">
                  <span>
                    <b>{nomComplet(b.collaborateur)}</b> — {t("manager.boite")} <b>{(L.etatBoite(b.etatBoiteMail) ?? b.libelleEtatBoiteMail ?? "").toLowerCase()}</b>
                  </span>
                  <small className="mgr-desc">{L.tr(b.annonce)}</small>
                </span>
                <StatusBadge status={b.statut} libelle={b.libelleStatut} motif={b.pause?.motif} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="sheet" aria-labelledby="mgr-team-title">
        <SheetHead id="mgr-team-title" n="D" title={t("manager.equipeTitre")} sub={t("manager.equipeSub")} />
        {equipe.length === 0 ? (
          <p className="empty">{t("manager.aucunMembre")}</p>
        ) : (
          <ul className="team-cards" aria-label={t("manager.membresAria")}>
            {equipe.map((d) => (
              <li key={d.id} className="team-card">
                <div className="team-card-texte">
                  <p className="team-card-nom">{nomComplet(d.collaborateur)}</p>
                  <p className="team-card-meta">
                    {d.collaborateur.poste} ·{" "}
                    {d.depart ? t("manager.fermetureLe", L.formatDate(d.depart.dateFermeture)) : t("manager.arriveeLe", L.formatDate(d.dateArrivee))}
                  </p>
                  {d.annonce && <p className="mgr-desc">{L.tr(d.annonce)}</p>}
                </div>
                <StatusBadge status={d.statut} libelle={d.libelleStatut} motif={d.pause?.motif} anonymise={d.anonymise} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </ViewFrame>
  );
}

/** La météo n'a de sens que pour une arrivée à venir (ou aujourd'hui). */
function arriveeAVenir(aujourdhui, date) {
  return date >= aujourdhui;
}
