"use client";

import { useRef, useState } from "react";
import { agir, useAnnotations, useManagerCourant, useUtilisateurs, useVue } from "../_lib/store";
import { annoter, basculerChecklist } from "../_lib/annotations";
import { acteurManager, nomComplet } from "../_lib/contrat";
import { MANAGER_CHECKLIST, siteById, siteDe } from "../_lib/seed";
import { diffDays, formatDate, formatDateTime, formatLongDate, jourUTC, relativeDays } from "../_lib/dates";
import Field, { fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import WelcomeWeather from "../_components/WelcomeWeather";
import ViewFrame, { Figure } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

export default function ManagerWorkflow() {
  const [managerId, setManagerId] = useManagerCourant();
  const acteur = acteurManager(managerId);
  const vue = useVue(acteur);
  const utilisateurs = useUtilisateurs() ?? [];
  const annotations = useAnnotations();
  const announce = useAnnounce();
  const [selectionId, setSelectionId] = useState(null);
  const [vu, setVu] = useState(false);
  const [note, setNote] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const vuRef = useRef(null);

  if (!vue) return null;
  const aujourdhui = jourUTC();
  const managers = utilisateurs.filter((u) => u.role === "MANAGER");
  const manager = utilisateurs.find((u) => u.id === managerId);
  const equipe = vue.demandes; // l'API ne renvoie au manager que son équipe
  const recaps = vue.notifications.filter((n) => n.type === "RECAPITULATIF");
  const aConfirmer = recaps.filter((n) => !n.lue).map((n) => ({ notif: n, demande: equipe.find((d) => d.id === n.demandeId) })).filter((x) => x.demande);
  const enPreparation = equipe.filter((d) => ["ENVOYEE", "EN_COURS", "EN_PAUSE", "VALIDEE"].includes(d.statut));
  const autres = equipe.filter((d) => !aConfirmer.some((x) => x.demande.id === d.id));
  const choix = aConfirmer.find((x) => x.demande.id === selectionId) ?? aConfirmer[0];
  const demande = choix?.demande;
  const compte = demande && utilisateurs.find((u) => u.id === demande.utilisateurId);
  const site = demande ? siteById(siteDe(demande, annotations)) : null;
  const faits = (demande && annotations?.[demande.id]?.checklist) ?? [];

  function reinitialiserFormulaire() {
    setVu(false);
    setNote("");
    setErreur("");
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
        `Récapitulatif de ${nomComplet(demande.collaborateur)} confirmé.${reste ? ` ${reste} élément${reste > 1 ? "s" : ""} d’accueil encore à préparer.` : " Tout est prêt pour le jour J."}`,
      );
      reinitialiserFormulaire();
      setSelectionId(null);
    } catch (err) {
      announce(err.message, "warn");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <ViewFrame
      index="03"
      kicker="Accueil · Espace manager"
      title="Accueillir, c’est préparer."
      intro="L’IT a activé le compte : vérifiez le récapitulatif, cochez la préparation, confirmez la réception."
      lede={
        <>
          <div className="ctl ctl-dark">
            <label htmlFor="flow-manager-select">Vous consultez en tant que</label>
            <select
              id="flow-manager-select"
              value={managerId}
              onChange={(e) => {
                setManagerId(e.target.value);
                setSelectionId(null);
                reinitialiserFormulaire();
              }}
            >
              {managers.map((m) => (
                <option key={m.id} value={m.id}>
                  {nomComplet(m)}
                </option>
              ))}
            </select>
          </div>
          <div className="figures">
            <Figure value={aConfirmer.length}>récapitulatif{aConfirmer.length > 1 ? "s" : ""} à confirmer</Figure>
            <Figure value={enPreparation.length}>arrivée{enPreparation.length > 1 ? "s" : ""} en préparation chez l’IT</Figure>
          </div>
          {demande && <WelcomeWeather key={`${site.id}-${demande.dateArrivee}`} site={site} date={demande.dateArrivee} />}
        </>
      }
    >
      <section className="sheet" aria-labelledby="mgr-pending-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            A
          </span>
          <div>
            <h2 id="mgr-pending-title">Récapitulatifs à confirmer</h2>
            <p className="sheet-sub">Équipe de {nomComplet(manager)}</p>
          </div>
        </header>

        {aConfirmer.length === 0 ? (
          <div className="empty">
            <Icon name="check" size={24} />
            <p>Aucun récapitulatif en attente. Il arrive dès que l’IT active le compte d’un membre de votre équipe.</p>
          </div>
        ) : (
          <ul className="req-list inline-list">
            {aConfirmer.map(({ notif, demande: d }) => (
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
                      {d.collaborateur.poste} · arrivée {relativeDays(diffDays(aujourdhui, d.dateArrivee))} · reçu le {formatDateTime(notif.creeLe)}
                    </small>
                  </span>
                  <Icon name="chevronRight" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {demande && (
        <section className="sheet recap" aria-labelledby="mgr-recap-title">
          <header className="sheet-head">
            <span className="sheet-n" aria-hidden="true">
              B
            </span>
            <div>
              <h2 id="mgr-recap-title">Récapitulatif · {nomComplet(demande.collaborateur)}</h2>
              <p className="sheet-sub">
                {demande.collaborateur.poste}
                {demande.collaborateur.service && ` · ${demande.collaborateur.service}`} · {site.city}
              </p>
            </div>
          </header>

          <p className="recap-day">
            <span className="mono">Premier jour</span>
            <b>{formatLongDate(demande.dateArrivee)}</b>
          </p>

          <dl className="spec">
            <div>
              <dt>Identifiant</dt>
              <dd className="mono">{compte?.identifiant ?? "—"}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd className="mono">{demande.collaborateur.email}</dd>
            </div>
            <div>
              <dt>Statut</dt>
              <dd>
                <StatusBadge status={demande.statut} />
              </dd>
            </div>
            <div>
              <dt>Message reçu</dt>
              <dd>
                <small>{choix.notif.message}</small>
              </dd>
            </div>
          </dl>

          <fieldset className="checklist">
            <legend>
              Checklist d’accueil{" "}
              <span className="mono legend-count">
                {faits.length}/{MANAGER_CHECKLIST.length}
              </span>
            </legend>
            <div
              className="meter"
              role="progressbar"
              aria-label="Préparation de l’accueil"
              aria-valuemin={0}
              aria-valuemax={MANAGER_CHECKLIST.length}
              aria-valuenow={faits.length}
              aria-valuetext={`${faits.length} sur ${MANAGER_CHECKLIST.length} éléments prêts`}
            >
              <span style={{ width: `${(faits.length / MANAGER_CHECKLIST.length) * 100}%` }} />
            </div>
            {MANAGER_CHECKLIST.map((c) => (
              <label key={c.id} className="check-row">
                <input type="checkbox" checked={faits.includes(c.id)} onChange={() => basculerChecklist(demande.id, c.id)} />
                <span>{c.label}</span>
              </label>
            ))}
            <p className="hint">Enregistrée automatiquement sur cet appareil.</p>
          </fieldset>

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
              <span>J’ai vérifié ce récapitulatif et je remettrai l’identifiant au collaborateur à son arrivée.</span>
            </label>
            {erreur && (
              <p className="error" id="mgr-ack-erreur">
                <Icon name="alert" size={14} /> {erreur}
              </p>
            )}
            <Field id="mgr-note" label="Note d’accueil (optionnel)" hint="Ex. parrain désigné, réunion d’équipe le mardi.">
              <textarea {...fieldProps("mgr-note", null, true)} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={envoi}>
                <Icon name="check" size={16} /> {envoi ? "Envoi…" : "Confirmer la réception"}
              </button>
            </div>
          </form>
        </section>
      )}

      {autres.length > 0 && (
        <section className="sheet" aria-labelledby="mgr-team-title">
          <header className="sheet-head">
            <span className="sheet-n" aria-hidden="true">
              C
            </span>
            <div>
              <h2 id="mgr-team-title">Votre équipe</h2>
            </div>
          </header>
          <ul className="mini-list">
            {autres.map((d) => (
              <li key={d.id}>
                <span>
                  {nomComplet(d.collaborateur)}{" "}
                  <small>
                    · {d.collaborateur.poste} · {d.depart ? `fermeture ${formatDate(d.depart.dateFermeture)}` : `arrivée ${formatDate(d.dateArrivee)}`}
                  </small>
                </span>
                <StatusBadge status={d.statut} imminent={d.depart?.rappelEnvoye} anonymise={d.anonymise} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </ViewFrame>
  );
}
