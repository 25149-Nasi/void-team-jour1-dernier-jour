"use client";

import { useRef, useState } from "react";
import { agir, useUtilisateurs, useVue } from "../_lib/store";
import { ACTEURS, CONSERVATION, DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT, JOURS_RAPPEL_AVANT_FERMETURE, nomComplet } from "../_lib/contrat";
import { addDays as ajouterJours, diffDays, jourUTC } from "../_lib/dates";
import { useLangue } from "../_lib/i18n";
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
// En-tête traduit dans le composant (clés depart.kicker / depart.titre).
const entete = (t) => ({ index: "4", kicker: t("depart.kicker"), title: t("depart.titre") });
const VIDE = { demandeId: "", dateFermeture: "", conservation: "STANDARD", suivi: "MANAGER", redirection: "", duree: String(DUREE_SUIVI_BOITE_MAIL_PAR_DEFAUT) };
/** Libellés du résumé d'erreurs, dans la langue choisie. */
const libelles = (t) => ({
  demandeId: t("depart.collaborateur"),
  dateFermeture: t("depart.dateFermeture"),
  redirection: t("depart.adresse"),
  duree: t("depart.dureeLong"),
});

export default function DepartureWorkflow() {
  const vue = useVue(ACTEUR);
  const utilisateurs = useUtilisateurs();
  const announce = useAnnounce();
  const L = useLangue();
  const { t } = L;
  const ENTETE = entete(t);
  const formRef = useRef(null);
  const [form, setForm] = useState(VIDE);
  const [errors, setErrors] = useState({});
  const [erreurApi, setErreurApi] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [simulation, setSimulation] = useState(false);
  const [resultatRappel, setResultatRappel] = useState(null); // { texte, ok }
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
    if (!form.demandeId) suivant.demandeId = t("depart.errCollab");
    if (!form.dateFermeture) suivant.dateFermeture = t("commun.choisirDate");
    else if (form.dateFermeture < aujourdhui) suivant.dateFermeture = t("depart.errPasse");
    if (form.suivi === "REDIRECTION" && !isEmail(form.redirection)) suivant.redirection = t("commun.emailInvalide");
    if (!/^\d+$/.test(form.duree) || duree < 1 || duree > dureeMax) suivant.duree = t("depart.errDuree", dureeMax, L.conservation(form.conservation, "label").toLowerCase());
    setErrors(suivant);
    const cles = Object.keys(suivant);
    if (cles.length) {
      announce(t("commun.erreursFormulaire", cles.length), "warn");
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
      announce(t("depart.programmeOk", L.tr(demande.annonce)));
    } catch (err) {
      setErreurApi(err.message);
      announce(t("depart.programmeKo", L.tr(err.message)), "warn");
    } finally {
      setEnvoi(false);
    }
  }

  async function simulerRappel(demandeId) {
    setSimulation(true);
    try {
      const r = await agir((api) => api.simulerRappelJ7(ACTEURS.admin, demandeId));
      const d = vue.demandes.find((x) => x.id === r.demandeId);
      const texte = t("depart.rappelSimule", d ? nomComplet(d.collaborateur) : t("depart.laDemande"), r.notifications.length, L.formatDate(r.dateFermeture), L.formatDate(r.dateRappelNormale));
      setResultatRappel({ texte, ok: true });
      setSuiviId(r.demandeId);
      announce(texte, "info");
    } catch (err) {
      setResultatRappel({ texte: L.tr(err.message), ok: false });
      announce(L.tr(err.message), "warn");
    } finally {
      setSimulation(false);
    }
  }

  return (
    <ViewFrame
      {...ENTETE}
      intro={t("depart.intro")}
      aside={
        <>
          <div className="figures">
            <Figure value={programmes.length}>{t("depart.figProgrammes", programmes.length)}</Figure>
            <Figure value={imminents.length} tone={imminents.length ? "block" : undefined}>
              {t("depart.figImminents", imminents.length, JOURS_RAPPEL_AVANT_FERMETURE)}
            </Figure>
          </div>
          <h2 className="side-title">{t("depart.regles")}</h2>
          <ul className="rules">
            <li>{t("depart.regle1", JOURS_RAPPEL_AVANT_FERMETURE)}</li>
            <li>{t("depart.regle2")}</li>
            <li>{t("depart.regle3", CONSERVATION.STANDARD, CONSERVATION.LONGUE)}</li>
          </ul>
        </>
      }
    >
      <section className="sheet" aria-labelledby="dep-form-title">
        <SheetHead id="dep-form-title" n="A" title={t("depart.formTitre")} sub={t("depart.formSub")} />

        <form ref={formRef} onSubmit={programmer} noValidate>
          <ErrorSummary errors={errors} labels={libelles(t)} idPrefix={P} />
          {erreurApi && (
            <p className="error-summary" role="alert">
              <Icon name="alert" size={16} /> {L.tr(erreurApi)}
            </p>
          )}

          <fieldset className="form-section">
            <legend>{t("depart.section1")}</legend>
            <div className="fields">
              <Field
                id={`${P}demandeId`}
                label={t("depart.collaborateur")}
                required
                error={errors.demandeId}
                hint={choisi ? t("depart.collabAide", nomComplet(manager), choisi.collaborateur.email) : t("depart.collabAideVide")}
                className="full"
              >
                <select {...fieldProps(`${P}demandeId`, errors.demandeId, true)} aria-required="true" value={form.demandeId} onChange={set("demandeId")}>
                  <option value="">{actifs.length ? t("depart.choisirActif") : t("depart.aucunActif")}</option>
                  {actifs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {nomComplet(d.collaborateur)} — {d.collaborateur.poste}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id={`${P}dateFermeture`} label={t("depart.dateFermeture")} required error={errors.dateFermeture} hint={t("depart.dateAide")}>
                <input {...fieldProps(`${P}dateFermeture`, errors.dateFermeture, true)} aria-required="true" type="date" min={aujourdhui} value={form.dateFermeture} onChange={set("dateFermeture")} />
              </Field>
            </div>
          </fieldset>

          <Fieldset id={`${P}conservation`} legend={t("depart.section2")} hint={t("depart.section2Aide")} className="form-section">
            <div className="radio-cards">
              {Object.keys(CONSERVATION).map((k) => (
                <label key={k}>
                  <input type="radio" name={`${P}conservation`} value={k} checked={form.conservation === k} onChange={set("conservation")} />
                  <span>
                    <b>
                      {L.conservation(k, "label")} · {L.conservation(k, "duree")}
                    </b>
                    <small>{L.conservation(k, "aide")}</small>
                  </span>
                </label>
              ))}
            </div>
          </Fieldset>

          <Fieldset id={`${P}suivi`} legend={t("depart.section3")} hint={t("depart.section3Aide")} className="form-section">
            <div className="radio-cards">
              <label>
                <input type="radio" name={`${P}suivi`} value="MANAGER" checked={form.suivi === "MANAGER"} onChange={set("suivi")} />
                <span>
                  <b>{t("depart.suiviManager", manager ? nomComplet(manager) : null)}</b>
                  <small>{t("depart.suiviManagerAide")}</small>
                </span>
              </label>
              <label>
                <input type="radio" name={`${P}suivi`} value="REDIRECTION" checked={form.suivi === "REDIRECTION"} onChange={set("suivi")} />
                <span>
                  <b>{t("depart.redirigee")}</b>
                  <small>{t("depart.redirigeeAide")}</small>
                </span>
              </label>
            </div>
            <div className="fields">
              {form.suivi === "REDIRECTION" && (
                <Field id={`${P}redirection`} label={t("depart.adresse")} required error={errors.redirection} hint={t("depart.adresseAide")}>
                  <input {...fieldProps(`${P}redirection`, errors.redirection, true)} aria-required="true" type="email" value={form.redirection} onChange={set("redirection")} />
                </Field>
              )}
              <Field id={`${P}duree`} label={t("depart.duree")} required error={errors.duree} hint={t("depart.dureeAide", dureeMax)}>
                <input {...fieldProps(`${P}duree`, errors.duree, true)} aria-required="true" type="number" min="1" max={dureeMax} inputMode="numeric" value={form.duree} onChange={set("duree")} />
              </Field>
            </div>
          </Fieldset>

          {apercu && (
            <div className="schedule-wrap">
              <h3 className="mini-title">{t("depart.echeancier")}</h3>
              <ol className="schedule">
                <li className={apercu.rappel <= aujourdhui ? "is-block" : ""}>
                  <span className="mono">{L.formatDate(apercu.rappel)}</span>
                  <span>
                    {t("depart.eRappel")}
                    {apercu.rappel <= aujourdhui && t("depart.eRappelTot")}
                  </span>
                </li>
                <li>
                  <span className="mono">{L.formatDate(form.dateFermeture)}</span>
                  <span>{t("depart.eFermeture")}</span>
                </li>
                {apercu.finSuivi && (
                  <li>
                    <span className="mono">{L.formatDate(apercu.finSuivi)}</span>
                    <span>{t("depart.eFinSuivi")}</span>
                  </li>
                )}
                <li>
                  <span className="mono">{L.formatDate(apercu.suppression)}</span>
                  <span>{t("depart.eAnon", dureeMax)}</span>
                </li>
              </ol>
            </div>
          )}

          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={envoi}>
              <Icon name="calendar" size={16} /> {envoi ? t("commun.envoi") : t("depart.programmer")}
            </button>
          </div>
        </form>
      </section>

      <section className="sheet" aria-labelledby="dep-sim-title">
        <SheetHead id="dep-sim-title" n="B" title={t("depart.simTitre")} sub={t("depart.simSub")} />
        <div className="action-bar">
          <button type="button" className="btn btn-secondary" disabled={simulation || programmes.length === 0} onClick={() => simulerRappel()} aria-describedby="dep-sim-hint">
            <Icon name="bell" size={16} /> {simulation ? t("commun.envoi") : t("depart.simuler")}
          </button>
          <p className="hint" id="dep-sim-hint">
            {programmes.length
              ? t("depart.simAide")
              : t("depart.simVide")}
          </p>
        </div>
        <div aria-live="polite">
          {resultatRappel && (
            <p className={`callout ${resultatRappel.ok ? "callout-done" : "callout-block"}`}>
              <Icon name={resultatRappel.ok ? "check" : "alert"} size={18} />
              <span>{resultatRappel.texte}</span>
            </p>
          )}
        </div>
      </section>

      <section className="sheet" aria-labelledby="dep-track-title">
        <SheetHead id="dep-track-title" n="C" title={t("depart.suiviTitre")} sub={t("depart.trie")} />
        {departs.length === 0 ? (
          <p className="empty">{t("depart.aucunDepart")}</p>
        ) : (
          <div className="table-wrap" role="region" aria-labelledby="dep-track-title" tabIndex={0}>
            <table className="table">
              <caption className="sr-only">{t("depart.caption")}</caption>
              <thead>
                <tr>
                  <th scope="col">{t("depart.collaborateur")}</th>
                  <th scope="col">{t("depart.cFermeture")}</th>
                  <th scope="col">{t("depart.cConservation")}</th>
                  <th scope="col">{t("depart.cBoite")}</th>
                  <th scope="col">{t("depart.cRappel")}</th>
                  <th scope="col">{t("commun.statut")}</th>
                  <th scope="col">{t("depart.cActions")}</th>
                </tr>
              </thead>
              <tbody>
                {departs.map((d) => (
                  <tr key={d.id} className={suiviId === d.id ? "is-selected" : ""}>
                    <th scope="row">
                      {nomComplet(d.collaborateur)}
                      <small>{t("depart.programmePar", nomUtilisateur(d.depart.programmePar))}</small>
                    </th>
                    <td>
                      {L.formatDate(d.depart.dateFermeture)}
                      <small>{d.depart.compteDesactiveLe ? t("depart.fermeLe", L.formatDate(d.depart.compteDesactiveLe.slice(0, 10))) : L.relativeDays(diffDays(aujourdhui, d.depart.dateFermeture))}</small>
                    </td>
                    <td>
                      {L.conservation(d.depart.conservation, "label")} · {t("commun.joursCourt", d.depart.dureeConservationJours)}
                      <small>{d.anonymise ? t("depart.anonymisees") : t("depart.jusquau", L.formatDate(d.depart.dateSuppressionPrevue))}</small>
                    </td>
                    <td>
                      {L.etatBoite(d.depart.etatBoiteMail)}
                      <small>
                        {d.depart.suiviPar.type === "MANAGER" ? t("depart.suiviePar") : t("depart.redirigeeVers")} {d.depart.suiviPar.libelle} · {t("commun.joursCourt", d.depart.dureeSuiviBoiteMail)} ({t("depart.jusquau", L.formatDate(d.depart.suiviBoiteMailJusquau))})
                      </small>
                    </td>
                    <td>
                      {d.depart.rappelEnvoye ? t("depart.envoye") : t("depart.prevu")}
                      <small>{L.formatDate(ajouterJours(d.depart.dateFermeture, -JOURS_RAPPEL_AVANT_FERMETURE))}</small>
                    </td>
                    <td>
                      <StatusBadge status={d.statut} libelle={d.libelleStatut} motif={d.pause?.motif} anonymise={d.anonymise} />
                    </td>
                    <td className="cell-actions">
                      <button type="button" className="btn btn-sm btn-ghost" aria-pressed={suiviId === d.id} onClick={() => setSuiviId(suiviId === d.id ? null : d.id)}>
                        {suiviId === d.id ? t("depart.masquerSuivi") : t("depart.voirSuivi")}
                        <span className="sr-only">{t("depart.de", nomComplet(d.collaborateur))}</span>
                      </button>
                      {d.statut === "DEPART_PROGRAMME" && (
                        <button type="button" className="btn btn-sm btn-ghost" disabled={simulation} onClick={() => simulerRappel(d.id)}>
                          <Icon name="bell" size={14} /> {t("depart.simuler")}
                          <span className="sr-only">{t("depart.pour", nomComplet(d.collaborateur))}</span>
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
