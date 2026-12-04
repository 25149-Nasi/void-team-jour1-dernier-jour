"use client";

import { useRef, useState } from "react";
import { agir, useAnnotations, useBoitesMail, useManagerCourant, useUtilisateurs, useVue } from "../_lib/store";
import { annoter, basculerChecklist } from "../_lib/annotations";
import { LIBELLES_NOTIFICATION, MANAGERS_DEMO, NOMS_DEMO, acteurManager, nomComplet } from "../_lib/contrat";
import { MANAGER_CHECKLIST, paysInfo } from "../_lib/seed";
import { formatDate, formatDateTime, jourUTC } from "../_lib/dates";
import Field, { fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import Recapitulatif from "../_components/Recapitulatif";
import WelcomeWeather from "../_components/WelcomeWeather";
import ViewFrame, { Figure, SheetHead, ViewSkeleton } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

const ENTETE = { index: "3", kicker: "Accueil · espace manager", title: "Accueillir son équipe et suivre les départs" };
const ALERTES = ["RAPPEL_FERMETURE", "SUIVI_BOITE_MAIL", "BOITE_MAIL_FERMEE", "GUIDE_TERMINE"];

function ChoixManager({ managerId, onChange }) {
  return (
    <div className="ctl">
      <label htmlFor="flow-manager-select">Manager de démo affiché</label>
      <select id="flow-manager-select" value={managerId} onChange={(e) => onChange(e.target.value)} aria-describedby="flow-manager-hint">
        {MANAGERS_DEMO.map((id) => (
          <option key={id} value={id}>
            {NOMS_DEMO[id]}
          </option>
        ))}
      </select>
      <p className="hint" id="flow-manager-hint">
        Chaque manager ne voit que son équipe.
      </p>
    </div>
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
      announce(e.message, "warn");
    }
  }

  async function confirmer(e) {
    e.preventDefault();
    if (!vu) {
      setErreur("Cochez cette case pour confirmer la réception du récapitulatif.");
      vuRef.current?.focus();
      return;
    }
    setEnvoi(true);
    try {
      await agir((api) => api.marquerNotificationLue(acteur, choix.notif.id));
      if (note.trim()) annoter(demande.id, { noteManager: note.trim() });
      const reste = MANAGER_CHECKLIST.length - faits.length;
      announce(
        `Récapitulatif de ${nomComplet(demande.collaborateur)} confirmé.${reste ? ` ${reste} élément${reste > 1 ? "s" : ""} d’accueil encore à préparer.` : " Tout est prêt pour le premier jour."}`,
      );
      reinitialiserFormulaire();
    } catch (err) {
      announce(err.message, "warn");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <ViewFrame
      {...ENTETE}
      intro="L’IT a activé le compte : relisez le récapitulatif (identifiant, accès, prochaines étapes), préparez l’accueil, suivez le guide de l’employé. Avant un départ, vous recevez le rappel J-7."
      aside={
        <>
          <ChoixManager
            managerId={managerId}
            onChange={(id) => {
              setManagerId(id);
              setSelectionId(null);
              reinitialiserFormulaire();
              announce(`Vous consultez maintenant l’espace de ${NOMS_DEMO[id]}.`, "info");
            }}
          />
          <div className="figures">
            <Figure value={aConfirmer.length}>récapitulatif{aConfirmer.length > 1 ? "s" : ""} à confirmer</Figure>
            <Figure value={rappels.length} tone={rappels.length ? "block" : undefined}>
              rappel{rappels.length > 1 ? "s" : ""} J-7 de fermeture non lu{rappels.length > 1 ? "s" : ""}
            </Figure>
            <Figure value={enPreparation.length}>arrivée{enPreparation.length > 1 ? "s" : ""} en préparation chez l’IT</Figure>
          </div>
          {demande && info && arriveeAVenir(aujourdhui, demande.dateArrivee) && (
            <WelcomeWeather key={`${info.nom}-${demande.dateArrivee}`} site={{ id: info.nom, city: info.ville, tz: info.tz, lat: info.lat, lon: info.lon }} date={demande.dateArrivee} />
          )}
        </>
      }
    >
      <section className="sheet" aria-labelledby="mgr-alert-title">
        <SheetHead id="mgr-alert-title" n="A" title="Rappels et alertes" sub="Rappels J-7 avant fermeture, suivi des boîtes mail, guides terminés." />
        {alertes.length === 0 ? (
          <p className="empty">Aucune alerte non lue.</p>
        ) : (
          <ul className="alert-list">
            {alertes.map((n) => (
              <li key={n.id} className={n.type === "RAPPEL_FERMETURE" ? "is-block" : ""}>
                <Icon name={n.type === "RAPPEL_FERMETURE" ? "bell" : n.type === "GUIDE_TERMINE" ? "check" : "mail"} size={18} />
                <div>
                  <p>
                    <b>{LIBELLES_NOTIFICATION[n.type]}</b> · <time dateTime={n.creeLe}>{formatDateTime(n.creeLe)}</time>
                  </p>
                  <p>{n.message}</p>
                </div>
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => marquer(n, "Alerte marquée comme lue.")}>
                  Marquer comme lue<span className="sr-only"> : {n.message}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="sheet" aria-labelledby="mgr-recap-list-title">
        <SheetHead id="mgr-recap-list-title" n="B" title="Récapitulatifs reçus" sub={`Équipe de ${NOMS_DEMO[managerId]}`} />
        {recaps.length === 0 ? (
          <p className="empty">Aucun récapitulatif pour le moment. Il arrive dès que l’IT active le compte d’un membre de votre équipe.</p>
        ) : (
          <ul className="req-list inline-list" aria-label="Récapitulatifs">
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
                      {d.collaborateur.poste} · reçu le {formatDateTime(notif.creeLe)}
                    </small>
                  </span>
                  <span className={`tag ${notif.lue ? "tag-done" : "tag-todo"}`}>{notif.lue ? "✓ Confirmé" : "● À confirmer"}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {demande && (
          <div className="detail detail-wide">
            <h3 className="detail-title">{nomComplet(demande.collaborateur)}</h3>
            <p className="detail-sub">
              <StatusBadge status={demande.statut} libelle={demande.libelleStatut} motif={demande.pause?.motif} anonymise={demande.anonymise} /> {demande.annonce}
            </p>
            <Recapitulatif demande={demande} acteur={acteur} titreNiveau={4} />

            <fieldset className="fieldset">
              <legend>
                Préparation de l’accueil ({faits.length} sur {MANAGER_CHECKLIST.length})
              </legend>
              <p className="hint" id="mgr-check-hint">
                Enregistrée automatiquement sur cet appareil.
              </p>
              {MANAGER_CHECKLIST.map((c) => (
                <label key={c.id} className="check-row">
                  <input type="checkbox" aria-describedby="mgr-check-hint" checked={faits.includes(c.id)} onChange={() => basculerChecklist(demande.id, c.id)} />
                  <span>{c.label}</span>
                </label>
              ))}
            </fieldset>

            {choix.notif.lue ? (
              <p className="callout callout-done">
                <Icon name="check" size={18} /> Réception du récapitulatif confirmée.
                {annotations?.[demande.id]?.noteManager && ` Note : ${annotations[demande.id].noteManager}`}
              </p>
            ) : (
              <form onSubmit={confirmer} noValidate className="recap-form">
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
                  <span>J’ai lu ce récapitulatif et je remettrai l’identifiant au collaborateur le premier jour.</span>
                </label>
                {erreur && (
                  <p className="error" id="mgr-ack-erreur">
                    <Icon name="alert" size={14} /> {erreur}
                  </p>
                )}
                <Field id="mgr-note" label="Note d’accueil (facultatif)" hint="Ex. parrain désigné, réunion d’équipe le mardi.">
                  <textarea {...fieldProps("mgr-note", null, true)} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
                </Field>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={envoi}>
                    <Icon name="check" size={16} /> {envoi ? "Envoi…" : "Confirmer la réception"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      <section className="sheet" aria-labelledby="mgr-mail-title">
        <SheetHead id="mgr-mail-title" n="C" title="Suivi des boîtes mail après départ" sub="Boîtes mail de votre équipe suivies après la fermeture du compte." />
        {!boites ? (
          <p className="hint">Chargement…</p>
        ) : boites.erreur ? (
          <p className="hint">{boites.erreur}</p>
        ) : boites.valeur.length === 0 ? (
          <p className="empty">Aucun départ dans votre équipe.</p>
        ) : (
          <ul className="mini-list">
            {boites.valeur.map((b) => (
              <li key={b.demandeId}>
                <span>
                  <b>{nomComplet(b.collaborateur)}</b> — boîte mail <b>{b.libelleEtatBoiteMail.toLowerCase()}</b>
                  <small>{b.annonce}</small>
                </span>
                <StatusBadge status={b.statut} libelle={b.libelleStatut} motif={b.pause?.motif} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="sheet" aria-labelledby="mgr-team-title">
        <SheetHead id="mgr-team-title" n="D" title="Votre équipe" sub="État de chaque demande, en texte." />
        {equipe.length === 0 ? (
          <p className="empty">Aucun membre d’équipe.</p>
        ) : (
          <ul className="mini-list">
            {equipe.map((d) => (
              <li key={d.id}>
                <span>
                  <b>{nomComplet(d.collaborateur)}</b> · {d.collaborateur.poste} ·{" "}
                  {d.depart ? `fermeture le ${formatDate(d.depart.dateFermeture)}` : `arrivée le ${formatDate(d.dateArrivee)}`}
                  <small>{d.annonce}</small>
                </span>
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
