"use client";

import { useRef, useState } from "react";
import { agir, useAnnotations, useUtilisateurs, useVue } from "../_lib/store";
import { annoter } from "../_lib/annotations";
import { ACTEURS, CONSERVATION, JOURS_RAPPEL_AVANT_FERMETURE, LIBELLES_CONSERVATION, nomComplet } from "../_lib/contrat";
import { ajouterJours } from "../_lib/backend-local";
import { diffDays, formatDate, jourUTC, relativeDays } from "../_lib/dates";
import { isEmail } from "../_lib/people";
import Field, { ErrorSummary, Fieldset, fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import ViewFrame, { Figure } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

// Le départ est programmé par les RH (rôle autorisé avec MANAGER, API.md).
const ACTEUR = ACTEURS.rh;
const P = "dep-";
const VIDE = { demandeId: "", dateFermeture: "", conservation: "STANDARD", delegation: "", reponseAuto: true };
const LIBELLES = { demandeId: "Collaborateur", dateFermeture: "Date de fermeture du compte", delegation: "Adresse de délégation" };

export default function DepartureWorkflow() {
  const vue = useVue(ACTEUR);
  const utilisateurs = useUtilisateurs() ?? [];
  const annotations = useAnnotations();
  const announce = useAnnounce();
  const formRef = useRef(null);
  const [form, setForm] = useState(VIDE);
  const [errors, setErrors] = useState({});
  const [erreurApi, setErreurApi] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [simulation, setSimulation] = useState(false);

  if (!vue) return null;
  const aujourdhui = jourUTC();
  const actifs = vue.demandes.filter((d) => d.statut === "ACTIF");
  const departs = vue.demandes
    .filter((d) => d.depart)
    .sort((a, b) => a.depart.dateFermeture.localeCompare(b.depart.dateFermeture));
  const programmes = departs.filter((d) => d.statut === "DEPART_PROGRAMME");
  const rappels = programmes.filter((d) => d.depart.rappelEnvoye);
  const choisi = actifs.find((d) => d.id === form.demandeId);
  const manager = choisi && utilisateurs.find((u) => u.id === choisi.managerId);

  // Échéancier calculé comme le backend (jours UTC).
  const duree = CONSERVATION[form.conservation];
  const apercu = form.dateFermeture
    ? {
        rappel: ajouterJours(form.dateFermeture, -JOURS_RAPPEL_AVANT_FERMETURE),
        suppression: ajouterJours(form.dateFermeture, duree),
      }
    : null;

  const set = (k) => (e) => {
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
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
    if (!form.demandeId) suivant.demandeId = "Choisissez un collaborateur au compte actif.";
    if (!form.dateFermeture) suivant.dateFermeture = "Choisissez une date.";
    else if (form.dateFermeture < aujourdhui) suivant.dateFermeture = "La date ne peut pas être dans le passé.";
    if (form.delegation && !isEmail(form.delegation)) suivant.delegation = "Adresse e-mail invalide.";
    setErrors(suivant);
    const cles = Object.keys(suivant);
    if (cles.length) {
      announce(`Le formulaire contient ${cles.length} erreur${cles.length > 1 ? "s" : ""}.`, "warn");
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
        }),
      );
      annoter(demande.id, { delegation: form.delegation.trim() || null, reponseAuto: form.reponseAuto });
      setForm(VIDE);
      announce(
        `Départ de ${nomComplet(demande.collaborateur)} programmé : fermeture le ${formatDate(demande.depart.dateFermeture)}, rappel J-7 automatique à l’IT et au manager.`,
      );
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
      announce(`Rappel J-7 simulé : ${r.notifications.length} notifications envoyées (fermeture le ${formatDate(r.dateFermeture)}).`, "warn");
    } catch (err) {
      announce(err.message, "warn");
    } finally {
      setSimulation(false);
    }
  }

  return (
    <ViewFrame
      index="04"
      kicker="Sortie · Départ"
      title="Partir proprement, sans rien oublier."
      intro="Programmer la fermeture, choisir la durée de conservation : le rappel J-7, la fermeture et l’anonymisation suivent seuls."
      lede={
        <>
          <div className="figures">
            <Figure value={programmes.length}>départ{programmes.length > 1 ? "s" : ""} programmé{programmes.length > 1 ? "s" : ""}</Figure>
            <Figure value={rappels.length} tone={rappels.length ? "block" : undefined}>
              fermeture{rappels.length > 1 ? "s" : ""} dans les {JOURS_RAPPEL_AVANT_FERMETURE} jours
            </Figure>
          </div>
          <h2 className="lede-label">Règles appliquées</h2>
          <ul className="rules">
            <li>Rappel envoyé {JOURS_RAPPEL_AVANT_FERMETURE} jours avant la fermeture à toute l’équipe IT et au manager.</li>
            <li>Fermeture automatique à la date prévue si personne ne l’a faite.</li>
            <li>
              Conservation standard {CONSERVATION.STANDARD} jours ou longue {CONSERVATION.LONGUE} jours, puis anonymisation (« Utilisateur supprimé »).
            </li>
          </ul>
        </>
      }
    >
      <section className="sheet" aria-labelledby="dep-form-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            A
          </span>
          <div>
            <h2 id="dep-form-title">Programmer un départ</h2>
            <p className="sheet-sub">Comptes actifs uniquement · statut « Départ programmé »</p>
          </div>
        </header>

        <form ref={formRef} onSubmit={programmer} noValidate>
          <ErrorSummary errors={errors} labels={LIBELLES} idPrefix={P} />
          {erreurApi && (
            <p className="error-summary" role="alert">
              <Icon name="alert" size={16} /> {erreurApi}
            </p>
          )}
          <div className="fields">
            <Field id={`${P}demandeId`} label="Collaborateur" required error={errors.demandeId} className="full">
              <select {...fieldProps(`${P}demandeId`, errors.demandeId)} aria-required="true" value={form.demandeId} onChange={set("demandeId")}>
                <option value="">{actifs.length ? "Sélectionner un compte actif…" : "Aucun compte actif"}</option>
                {actifs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {nomComplet(d.collaborateur)} — {d.collaborateur.poste}
                  </option>
                ))}
              </select>
            </Field>
            {choisi && (
              <p className="hint full">
                Manager : {nomComplet(manager)} · {choisi.collaborateur.email}
              </p>
            )}
            <Field id={`${P}dateFermeture`} label="Date de fermeture du compte" required error={errors.dateFermeture}>
              <input
                {...fieldProps(`${P}dateFermeture`, errors.dateFermeture)}
                aria-required="true"
                type="date"
                min={aujourdhui}
                value={form.dateFermeture}
                onChange={set("dateFermeture")}
              />
            </Field>
            <Fieldset id={`${P}conservation`} legend="Conservation des données" className="full">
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
            <Field
              id={`${P}delegation`}
              label="Délégation de la boîte mail (optionnel)"
              hint="Destinataire des e-mails pendant la conservation. Mémorisé sur cet appareil, non transmis à l’API."
              error={errors.delegation}
              className="full"
            >
              <input
                {...fieldProps(`${P}delegation`, errors.delegation, true)}
                type="email"
                placeholder="prenom.nom@flakt.example"
                value={form.delegation}
                onChange={set("delegation")}
              />
            </Field>
            <label className="check-row full">
              <input type="checkbox" checked={form.reponseAuto} onChange={set("reponseAuto")} />
              <span>Activer une réponse automatique indiquant le départ</span>
            </label>
          </div>

          {apercu && (
            <ol className="schedule" aria-label="Échéancier prévu">
              <li className={apercu.rappel <= aujourdhui ? "is-block" : ""}>
                <span className="mono">{formatDate(apercu.rappel)}</span> Rappel J-7 à l’IT et au manager
                {apercu.rappel <= aujourdhui && " (dès la programmation : la fermeture est dans moins de 7 jours)"}
              </li>
              <li>
                <span className="mono">{formatDate(form.dateFermeture)}</span> Fermeture du compte (automatique au plus tard)
              </li>
              <li>
                <span className="mono">{formatDate(apercu.suppression)}</span> Fin du suivi de la boîte mail et anonymisation ({duree} jours)
              </li>
            </ol>
          )}

          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={envoi}>
              <Icon name="calendar" size={16} /> {envoi ? "Envoi…" : "Programmer le départ"}
            </button>
          </div>
        </form>
      </section>

      <section className="sheet" aria-labelledby="dep-track-title" id="flow-reminders" tabIndex={-1}>
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            B
          </span>
          <div>
            <h2 id="dep-track-title">Suivi des départs</h2>
            <p className="sheet-sub">Triés par date de fermeture</p>
          </div>
        </header>

        {departs.length === 0 ? (
          <p className="empty">Aucun départ programmé.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <caption className="sr-only">Départs programmés et comptes fermés</caption>
              <thead>
                <tr>
                  <th scope="col">Collaborateur</th>
                  <th scope="col">Fermeture</th>
                  <th scope="col">Conservation</th>
                  <th scope="col">Rappel J-7</th>
                  <th scope="col">Statut</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {departs.map((d) => {
                  const a = annotations?.[d.id] ?? {};
                  return (
                    <tr key={d.id}>
                      <th scope="row">
                        {nomComplet(d.collaborateur)}
                        {a.delegation && <small className="mono">→ {a.delegation}</small>}
                      </th>
                      <td>
                        {formatDate(d.depart.dateFermeture)}
                        <small>
                          {d.depart.compteDesactiveLe ? `fermé le ${formatDate(d.depart.compteDesactiveLe.slice(0, 10))}` : relativeDays(diffDays(aujourdhui, d.depart.dateFermeture))}
                        </small>
                      </td>
                      <td>
                        {LIBELLES_CONSERVATION[d.depart.conservation]?.label} · {d.depart.dureeConservationJours} j
                        <small>{d.anonymise ? "données anonymisées" : `jusqu’au ${formatDate(d.depart.dateSuppressionPrevue)}`}</small>
                      </td>
                      <td>{d.depart.rappelEnvoye ? "Envoyé" : `Prévu le ${formatDate(ajouterJours(d.depart.dateFermeture, -JOURS_RAPPEL_AVANT_FERMETURE))}`}</td>
                      <td>
                        <StatusBadge status={d.statut} imminent={d.depart.rappelEnvoye} anonymise={d.anonymise} />
                      </td>
                      <td>
                        {d.statut === "DEPART_PROGRAMME" && !d.depart.rappelEnvoye && (
                          <button type="button" className="btn btn-sm btn-ghost" disabled={simulation} onClick={() => simulerRappel(d.id)}>
                            <Icon name="bell" size={14} /> Simuler le rappel
                            <span className="sr-only"> pour {nomComplet(d.collaborateur)}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="hint">« Simuler le rappel » appelle la route de démonstration réservée à l’administration (POST /api/simuler/rappel-j7).</p>
      </section>
    </ViewFrame>
  );
}
