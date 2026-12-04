"use client";

import { useRef, useState } from "react";
import { agir, useUtilisateurs, useVue } from "../_lib/store";
import { ACTEURS, CONSERVATION, DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT, JOURS_RAPPEL_AVANT_FERMETURE, LIBELLES_CONSERVATION, nomComplet } from "../_lib/contrat";
import { LIBELLES_ETAT_BOITE_MAIL } from "../_lib/presentation";
import { addDays as ajouterJours, diffDays, formatDate, jourUTC, relativeDays } from "../_lib/dates";
import { isEmail } from "../_lib/people";
import Field, { ErrorSummary, Fieldset, fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import RequestTimeline from "../_components/RequestTimeline";
import ViewFrame, { Figure, SheetHead, ViewSkeleton } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

// Le départ est programmé par le RH (rôle autorisé avec MANAGER, API.md).
// Le rappel J-7 de démo passe par la route réservée à l'administration.
const ACTEUR = ACTEURS.rh;
const P = "dep-";
const ENTETE = { index: "4", kicker: "Départ · espace RH", title: "Programmer le dernier jour" };
const VIDE = { demandeId: "", dateFermeture: "", conservation: "STANDARD", suivi: "MANAGER", redirection: "", duree: String(DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT) };
const LIBELLES = {
  demandeId: "Collaborateur",
  dateFermeture: "Date d’échéance (fermeture du compte)",
  redirection: "Adresse de redirection",
  duree: "Durée du suivi de la boîte mail",
};

export default function DepartureWorkflow() {
  const vue = useVue(ACTEUR);
  const utilisateurs = useUtilisateurs();
  const announce = useAnnounce();
  const formRef = useRef(null);
  const [form, setForm] = useState(VIDE);
  const [errors, setErrors] = useState({});
  const [erreurApi, setErreurApi] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [simulation, setSimulation] = useState(false);
  const [resultatRappel, setResultatRappel] = useState("");
  const [suiviId, setSuiviId] = useState(null);

  if (!vue || !utilisateurs || vue.erreur) return <ViewSkeleton {...ENTETE} erreur={vue?.erreur} />;

  const aujourdhui = jourUTC();
  const actifs = vue.demandes.filter((d) => d.statut === "ACTIF");
  const departs = vue.demandes.filter((d) => d.depart).sort((a, b) => a.depart.dateFermeture.localeCompare(b.depart.dateFermeture));
  const programmes = departs.filter((d) => d.statut === "DEPART_PROGRAMME");
  const imminents = programmes.filter((d) => diffDays(aujourdhui, d.depart.dateFermeture) <= JOURS_RAPPEL_AVANT_FERMETURE);
  const choisi = actifs.find((d) => d.id === form.demandeId);
  const manager = choisi && utilisateurs.find((u) => u.id === choisi.managerId);
  const nomUtilisateur = (id) => nomComplet(utilisateurs.find((u) => u.id === id));
  const suivi = departs.find((d) => d.id === suiviId);

  const dureeMax = CONSERVATION[form.conservation];
  const duree = Number(form.duree);
  const apercu = form.dateFermeture
    ? {
        rappel: ajouterJours(form.dateFermeture, -JOURS_RAPPEL_AVANT_FERMETURE),
        finSuivi: Number.isInteger(duree) && duree >= 1 ? ajouterJours(form.dateFermeture, Math.min(duree, dureeMax)) : null,
        suppression: ajouterJours(form.dateFermeture, dureeMax),
      }
    : null;

  const set = (k) => (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k])
      setErrors((prev) => {
        const n = { ...prev };
        delete n[k];
        return n;
      });
  };

  async function programmer(e) {
    e.preventDefault();
    setErreurApi("");
    const suivant = {};
    if (!form.demandeId) suivant.demandeId = "Choisissez un collaborateur dont le compte est actif.";
    if (!form.dateFermeture) suivant.dateFermeture = "Choisissez une date.";
    else if (form.dateFermeture < aujourdhui) suivant.dateFermeture = "La date ne peut pas être dans le passé.";
    if (form.suivi === "REDIRECTION" && !isEmail(form.redirection)) suivant.redirection = "Adresse e-mail invalide (ex. prenom.nom@flakt.example).";
    if (!/^\d+$/.test(form.duree) || duree < 1 || duree > dureeMax) suivant.duree = `Nombre de jours entre 1 et ${dureeMax} (durée de conservation ${LIBELLES_CONSERVATION[form.conservation].label.toLowerCase()}).`;
    setErrors(suivant);
    const cles = Object.keys(suivant);
    if (cles.length) {
      announce(`Le formulaire contient ${cles.length} erreur${cles.length > 1 ? "s" : ""}. La liste est en haut du formulaire.`, "warn");
      formRef.current.querySelector(`#${P}${cles[0]}`)?.focus();
      return;
    }
    setEnvoi(true);
    try {
      const { demande } = await agir((api) =>
        api.changerStatut(ACTEUR, form.demandeId, {
          nouveauStatut: "DEPART_PROGRAMME",
          dateFermeture: form.dateFermeture,
          conservation: form.conservation,
          suiviPar: form.suivi === "MANAGER" ? "MANAGER" : form.redirection.trim(),
          dureeSuiviBoiteMail: duree,
        }),
      );
      setForm(VIDE);
      setSuiviId(demande.id);
      announce(`Départ programmé. ${demande.annonce} Rappel J-7 automatique à l’IT et au manager.`);
    } catch (err) {
      setErreurApi(err.message);
      announce(`Programmation refusée : ${err.message}`, "warn");
    } finally {
      setEnvoi(false);
    }
  }

  async function simulerRappel(demandeId) {
    setSimulation(true);
    try {
      const r = await agir((api) => api.simulerRappelJ7(ACTEURS.admin, demandeId));
      const d = vue.demandes.find((x) => x.id === r.demandeId);
      const texte = `Rappel J-7 simulé pour ${d ? nomComplet(d.collaborateur) : "la demande"} : ${r.notifications.length} notifications envoyées (équipe IT et manager), fermeture le ${formatDate(r.dateFermeture)}. Rappel normalement prévu le ${formatDate(r.dateRappelNormale)}.`;
      setResultatRappel(texte);
      setSuiviId(r.demandeId);
      announce(texte, "info");
    } catch (err) {
      setResultatRappel(err.message);
      announce(err.message, "warn");
    } finally {
      setSimulation(false);
    }
  }

  return (
    <ViewFrame
      {...ENTETE}
      intro="Choisissez la date de fermeture, la durée de conservation RGPD et qui suit la boîte mail. Le rappel J-7, la fermeture, la fin du suivi et l’anonymisation suivent automatiquement."
      aside={
        <>
          <div className="figures">
            <Figure value={programmes.length}>départ{programmes.length > 1 ? "s" : ""} programmé{programmes.length > 1 ? "s" : ""}, compte{programmes.length > 1 ? "s" : ""} encore ouvert{programmes.length > 1 ? "s" : ""}</Figure>
            <Figure value={imminents.length} tone={imminents.length ? "block" : undefined}>
              fermeture{imminents.length > 1 ? "s" : ""} de compte prévue{imminents.length > 1 ? "s" : ""} dans les {JOURS_RAPPEL_AVANT_FERMETURE} prochains jours
            </Figure>
          </div>
          <h2 className="side-title">Règles appliquées</h2>
          <ul className="rules">
            <li>Rappel {JOURS_RAPPEL_AVANT_FERMETURE} jours avant la fermeture à l’équipe IT et au manager.</li>
            <li>Fermeture automatique à la date prévue ; la boîte mail passe alors « Suivie ».</li>
            <li>
              Conservation Standard {CONSERVATION.STANDARD} jours ou Longue {CONSERVATION.LONGUE} jours, puis anonymisation (« Utilisateur supprimé »).
            </li>
          </ul>
        </>
      }
    >
      <section className="sheet" aria-labelledby="dep-form-title">
        <SheetHead id="dep-form-title" n="A" title="Programmer un départ" sub="Comptes actifs uniquement. Les champs marqués d’un astérisque (*) sont obligatoires." />

        <form ref={formRef} onSubmit={programmer} noValidate>
          <ErrorSummary errors={errors} labels={LIBELLES} idPrefix={P} />
          {erreurApi && (
            <p className="error-summary" role="alert">
              <Icon name="alert" size={16} /> {erreurApi}
            </p>
          )}

          <fieldset className="form-section">
            <legend>1. Collaborateur et dernier jour</legend>
            <div className="fields">
              <Field
                id={`${P}demandeId`}
                label="Collaborateur"
                required
                error={errors.demandeId}
                hint={choisi ? `Manager : ${nomComplet(manager)} · ${choisi.collaborateur.email}` : "Seuls les comptes actifs peuvent être programmés."}
                className="full"
              >
                <select {...fieldProps(`${P}demandeId`, errors.demandeId, true)} aria-required="true" value={form.demandeId} onChange={set("demandeId")}>
                  <option value="">{actifs.length ? "Choisir un compte actif…" : "Aucun compte actif"}</option>
                  {actifs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {nomComplet(d.collaborateur)} — {d.collaborateur.poste}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id={`${P}dateFermeture`} label="Date d’échéance (fermeture du compte)" required error={errors.dateFermeture} hint="Dernier jour du collaborateur : aujourd’hui ou plus tard. Le compte est fermé automatiquement à cette date.">
                <input {...fieldProps(`${P}dateFermeture`, errors.dateFermeture, true)} aria-required="true" type="date" min={aujourdhui} value={form.dateFermeture} onChange={set("dateFermeture")} />
              </Field>
            </div>
          </fieldset>

          <Fieldset id={`${P}conservation`} legend="2. Conservation des données (RGPD)" hint="Durée pendant laquelle les données restent conservées après la fermeture." className="form-section">
            <div className="radio-cards">
              {Object.keys(CONSERVATION).map((k) => (
                <label key={k}>
                  <input type="radio" name={`${P}conservation`} value={k} checked={form.conservation === k} onChange={set("conservation")} />
                  <span>
                    <b>
                      {LIBELLES_CONSERVATION[k].label} · {LIBELLES_CONSERVATION[k].duree}
                    </b>
                    <small>{LIBELLES_CONSERVATION[k].aide}</small>
                  </span>
                </label>
              ))}
            </div>
          </Fieldset>

          <Fieldset id={`${P}suivi`} legend="3. Suivi de la boîte mail" hint="Après la fermeture, les e-mails reçus restent suivis pendant la durée choisie." className="form-section">
            <div className="radio-cards">
              <label>
                <input type="radio" name={`${P}suivi`} value="MANAGER" checked={form.suivi === "MANAGER"} onChange={set("suivi")} />
                <span>
                  <b>Suivie par le manager{manager ? ` (${nomComplet(manager)})` : ""}</b>
                  <small>Le manager reçoit une notification à la fermeture.</small>
                </span>
              </label>
              <label>
                <input type="radio" name={`${P}suivi`} value="REDIRECTION" checked={form.suivi === "REDIRECTION"} onChange={set("suivi")} />
                <span>
                  <b>Redirigée vers une adresse</b>
                  <small>L’IT reçoit la consigne de redirection à la fermeture.</small>
                </span>
              </label>
            </div>
            <div className="fields">
              {form.suivi === "REDIRECTION" && (
                <Field id={`${P}redirection`} label="Adresse de redirection" required error={errors.redirection} hint="Ex. equipe.support@flakt.example">
                  <input {...fieldProps(`${P}redirection`, errors.redirection, true)} aria-required="true" type="email" value={form.redirection} onChange={set("redirection")} />
                </Field>
              )}
              <Field id={`${P}duree`} label="Durée du suivi (jours)" required error={errors.duree} hint={`Entre 1 et ${dureeMax} jours (au plus la durée de conservation).`}>
                <input {...fieldProps(`${P}duree`, errors.duree, true)} aria-required="true" type="number" min="1" max={dureeMax} inputMode="numeric" value={form.duree} onChange={set("duree")} />
              </Field>
            </div>
          </Fieldset>

          {apercu && (
            <div className="schedule-wrap">
              <h3 className="mini-title">Échéancier prévu</h3>
              <ol className="schedule">
                <li className={apercu.rappel <= aujourdhui ? "is-block" : ""}>
                  <span className="mono">{formatDate(apercu.rappel)}</span>
                  <span>
                    Rappel J-7 à l’IT et au manager
                    {apercu.rappel <= aujourdhui && " (envoyé dès la programmation : fermeture dans moins de 7 jours)"}
                  </span>
                </li>
                <li>
                  <span className="mono">{formatDate(form.dateFermeture)}</span>
                  <span>Fermeture du compte, boîte mail « Suivie »</span>
                </li>
                {apercu.finSuivi && (
                  <li>
                    <span className="mono">{formatDate(apercu.finSuivi)}</span>
                    <span>Fin du suivi, boîte mail « Fermée »</span>
                  </li>
                )}
                <li>
                  <span className="mono">{formatDate(apercu.suppression)}</span>
                  <span>Anonymisation des données ({dureeMax} jours)</span>
                </li>
              </ol>
            </div>
          )}

          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={envoi}>
              <Icon name="calendar" size={16} /> {envoi ? "Envoi…" : "Programmer le départ"}
            </button>
          </div>
        </form>
      </section>

      <section className="sheet" aria-labelledby="dep-sim-title">
        <SheetHead id="dep-sim-title" n="B" title="Rappel J-7 (démonstration)" sub="Déclenche tout de suite le rappel « fermeture dans 7 jours », sans attendre la date." />
        <div className="action-bar">
          <button type="button" className="btn btn-secondary" disabled={simulation || programmes.length === 0} onClick={() => simulerRappel()} aria-describedby="dep-sim-hint">
            <Icon name="bell" size={16} /> {simulation ? "Envoi…" : "Simuler rappel J-7"}
          </button>
          <p className="hint" id="dep-sim-hint">
            {programmes.length
              ? "Prend le départ programmé le plus proche. Action d’administration (démo jury). Le rappel apparaît ensuite dans les notifications de l’IT et du manager."
              : "Aucun départ programmé : programmez d’abord un départ."}
          </p>
        </div>
        <div aria-live="polite">
          {resultatRappel && (
            <p className={`callout ${resultatRappel.startsWith("Rappel J-7 simulé") ? "callout-done" : "callout-block"}`}>
              <Icon name={resultatRappel.startsWith("Rappel J-7 simulé") ? "check" : "alert"} size={18} />
              <span>{resultatRappel}</span>
            </p>
          )}
        </div>
      </section>

      <section className="sheet" aria-labelledby="dep-track-title">
        <SheetHead id="dep-track-title" n="C" title="Suivi des départs" sub="Triés par date de fermeture" />
        {departs.length === 0 ? (
          <p className="empty">Aucun départ programmé.</p>
        ) : (
          <div className="table-wrap" role="region" aria-labelledby="dep-track-title" tabIndex={0}>
            <table className="table">
              <caption className="sr-only">Départs programmés et comptes fermés</caption>
              <thead>
                <tr>
                  <th scope="col">Collaborateur</th>
                  <th scope="col">Fermeture</th>
                  <th scope="col">Conservation</th>
                  <th scope="col">Boîte mail</th>
                  <th scope="col">Rappel J-7</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {departs.map((d) => (
                  <tr key={d.id} className={suiviId === d.id ? "is-selected" : ""}>
                    <th scope="row">
                      {nomComplet(d.collaborateur)}
                      <small>programmé par {nomUtilisateur(d.depart.programmePar)}</small>
                    </th>
                    <td>
                      {formatDate(d.depart.dateFermeture)}
                      <small>{d.depart.compteDesactiveLe ? `fermé le ${formatDate(d.depart.compteDesactiveLe.slice(0, 10))}` : relativeDays(diffDays(aujourdhui, d.depart.dateFermeture))}</small>
                    </td>
                    <td>
                      {LIBELLES_CONSERVATION[d.depart.conservation]?.label} · {d.depart.dureeConservationJours} j
                      <small>{d.anonymise ? "données anonymisées" : `jusqu’au ${formatDate(d.depart.dateSuppressionPrevue)}`}</small>
                    </td>
                    <td>
                      {LIBELLES_ETAT_BOITE_MAIL[d.depart.etatBoiteMail]}
                      <small>
                        {d.depart.suiviPar.type === "MANAGER" ? "suivie par" : "redirigée vers"} {d.depart.suiviPar.libelle} · {d.depart.dureeSuiviBoiteMail} j (jusqu’au {formatDate(d.depart.suiviBoiteMailJusquau)})
                      </small>
                    </td>
                    <td>
                      {d.depart.rappelEnvoye ? "✓ Envoyé" : "Prévu"}
                      <small>{formatDate(ajouterJours(d.depart.dateFermeture, -JOURS_RAPPEL_AVANT_FERMETURE))}</small>
                    </td>
                    <td>
                      <StatusBadge status={d.statut} libelle={d.libelleStatut} motif={d.pause?.motif} anonymise={d.anonymise} />
                    </td>
                    <td className="cell-actions">
                      <button type="button" className="btn btn-sm btn-ghost" aria-pressed={suiviId === d.id} onClick={() => setSuiviId(suiviId === d.id ? null : d.id)}>
                        {suiviId === d.id ? "Masquer le suivi" : "Voir le suivi"}
                        <span className="sr-only"> de {nomComplet(d.collaborateur)}</span>
                      </button>
                      {d.statut === "DEPART_PROGRAMME" && (
                        <button type="button" className="btn btn-sm btn-ghost" disabled={simulation} onClick={() => simulerRappel(d.id)}>
                          <Icon name="bell" size={14} /> Simuler rappel J-7
                          <span className="sr-only"> pour {nomComplet(d.collaborateur)}</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {suivi && (
          <div className="detail detail-wide">
            <h3 className="detail-title">{nomComplet(suivi.collaborateur)}</h3>
            <RequestTimeline acteur={ACTEUR} demande={suivi} titreNiveau={4} />
          </div>
        )}
      </section>
    </ViewFrame>
  );
}
