"use client";

import { useRef, useState } from "react";
import { agir, useUtilisateurs, useVue } from "../_lib/store";
import { ACTEURS, TYPES_MATERIEL, nomComplet } from "../_lib/contrat";
import { PAYS } from "../_lib/seed";
import { diffDays, jourUTC } from "../_lib/dates";
import { useLangue } from "../_lib/i18n";
import { isEmail } from "../_lib/people";
import Field, { ErrorSummary, Fieldset, fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import RequestTimeline from "../_components/RequestTimeline";
import Recapitulatif from "../_components/Recapitulatif";
import MaterielList from "../_components/Materiel";
import SiteMap from "../_components/SiteMap";
import ViewFrame, { Figure, SheetHead, ViewSkeleton } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

const ACTEUR = ACTEURS.rh;
const P = "rh-";
// En-tête traduit dans le composant (clés rh.kicker / rh.titre).
const entete = (t) => ({ index: "1", kicker: t("rh.kicker"), title: t("rh.titre") });

const TYPES = Object.entries(TYPES_MATERIEL);
const MATERIEL_VIDE = Object.fromEntries(TYPES.map(([k]) => [k, { coche: false, quantite: "1", precision: "" }]));
const VIDE = { prenom: "", nom: "", email: "", poste: "", service: "", pays: "", managerId: "", dateArrivee: "", materiel: MATERIEL_VIDE };

/** Libellés du résumé d'erreurs, dans la langue choisie. */
const libelles = (L) => ({
  prenom: L.t("rh.prenom"),
  nom: L.t("rh.nom"),
  email: L.t("rh.emailPro"),
  poste: L.t("commun.poste"),
  pays: L.t("commun.pays"),
  managerId: L.t("commun.manager"),
  dateArrivee: L.t("rh.dateArrivee"),
  ...Object.fromEntries(TYPES.map(([k, l]) => [`mat-${k}`, L.t("rh.quantiteDe", L.terme(l))])),
  "mat-AUTRE-precision": L.t("rh.precisionAutre"),
});

const FILTRES = [
  // label : clé rh.f_<id> du dictionnaire
  { id: "all", match: () => true },
  { id: "open", match: (s) => ["ENVOYEE", "EN_COURS", "VALIDEE"].includes(s) },
  { id: "block", match: (s) => s === "EN_PAUSE" || s === "REFUSEE" },
  { id: "active", match: (s) => s === "ACTIF" },
  { id: "out", match: (s) => s === "DEPART_PROGRAMME" || s === "FERME" },
];

// Mêmes règles que POST /api/demandes (API.md), vérifiées avant l'envoi.
function valider(f, aujourdhui, t) {
  const e = {};
  for (const k of ["prenom", "nom", "poste"]) if (!f[k].trim()) e[k] = t("rh.errObligatoire");
  if (!isEmail(f.email)) e.email = t("commun.emailInvalide");
  if (!f.pays) e.pays = t("rh.errPays");
  if (!f.managerId) e.managerId = t("rh.errManager");
  if (!f.dateArrivee) e.dateArrivee = t("commun.choisirDate");
  else if (f.dateArrivee < aujourdhui) e.dateArrivee = t("rh.errPassee");
  for (const [k] of TYPES) {
    const m = f.materiel[k];
    if (!m.coche) continue;
    if (!/^[1-9]\d?$/.test(m.quantite)) e[`mat-${k}`] = t("rh.errQuantite");
    if (k === "AUTRE" && !m.precision.trim()) e["mat-AUTRE-precision"] = t("rh.errPrecision");
  }
  return e;
}

export default function HRWorkflow() {
  const vue = useVue(ACTEUR);
  const utilisateurs = useUtilisateurs();
  const announce = useAnnounce();
  const L = useLangue();
  const { t } = L;
  const ENTETE = entete(t);
  const formRef = useRef(null);
  const suiviRef = useRef(null);
  const [form, setForm] = useState(VIDE);
  const [errors, setErrors] = useState({});
  const [erreurApi, setErreurApi] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [filtre, setFiltre] = useState("all");
  const [pays, setPays] = useState(null);
  const [selectionId, setSelectionId] = useState(null);

  if (!vue || !utilisateurs || vue.erreur) return <ViewSkeleton {...ENTETE} erreur={vue?.erreur} />;

  const aujourdhui = jourUTC();
  const managers = utilisateurs.filter((u) => u.role === "MANAGER" && u.actif);
  const demandes = vue.demandes;
  const filtreCourant = FILTRES.find((f) => f.id === filtre);
  const dansPays = (d) => !pays || d.collaborateur.pays === pays;
  const liste = demandes.filter((d) => filtreCourant.match(d.statut) && dansPays(d));
  const selection = liste.find((d) => d.id === selectionId) ?? liste[0];

  const bientot = demandes.filter((d) => {
    const j = diffDays(aujourdhui, d.dateArrivee);
    return j >= 0 && j <= 14 && ["ENVOYEE", "EN_COURS", "EN_PAUSE", "VALIDEE"].includes(d.statut);
  }).length;
  const bloquees = demandes.filter((d) => d.statut === "EN_PAUSE" || d.statut === "REFUSEE").length;

  const effacerErreur = (k) =>
    setErrors((prev) => {
      if (!prev[k]) return prev;
      const n = { ...prev };
      delete n[k];
      return n;
    });
  const set = (k) => (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    effacerErreur(k);
  };
  const setMat = (k, champ) => (e) => {
    const v = champ === "coche" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, materiel: { ...f.materiel, [k]: { ...f.materiel[k], [champ]: v } } }));
    effacerErreur(`mat-${k}`);
    if (k === "AUTRE") effacerErreur("mat-AUTRE-precision");
  };

  async function soumettre(e) {
    e.preventDefault();
    setErreurApi("");
    const suivant = valider(form, aujourdhui, t);
    setErrors(suivant);
    const cles = Object.keys(suivant);
    if (cles.length) {
      announce(t("commun.erreursFormulaire", cles.length), "warn");
      formRef.current.querySelector(`#${P}${cles[0]}`)?.focus();
      return;
    }
    const besoinMateriel = TYPES.filter(([k]) => form.materiel[k].coche).map(([k]) => ({
      type: k,
      quantite: Number(form.materiel[k].quantite),
      ...(k === "AUTRE" && { precision: form.materiel[k].precision.trim() }),
    }));
    setEnvoi(true);
    try {
      const demande = await agir((api) =>
        api.creerDemande(ACTEUR, {
          collaborateur: { prenom: form.prenom, nom: form.nom, email: form.email, poste: form.poste, service: form.service, pays: form.pays },
          managerId: form.managerId,
          dateArrivee: form.dateArrivee,
          besoinMateriel,
        }),
      );
      setForm(VIDE);
      setFiltre("all");
      setPays(null);
      setSelectionId(demande.id);
      announce(t("rh.envoyee", nomComplet(demande.collaborateur), L.statut(demande.statut)));
      requestAnimationFrame(() => suiviRef.current?.focus());
    } catch (err) {
      setErreurApi(err.message);
      announce(t("rh.refuseeServeur", L.tr(err.message)), "warn");
    } finally {
      setEnvoi(false);
    }
  }

  const nbMateriel = TYPES.filter(([k]) => form.materiel[k].coche).length;

  return (
    <ViewFrame
      {...ENTETE}
      intro={t("rh.intro")}
      aside={
        <>
          <div className="figures">
            <Figure value={bientot}>{t("rh.figBientot", bientot)}</Figure>
            <Figure value={bloquees} tone={bloquees ? "block" : undefined}>
              {t("rh.figBloquees", bloquees)}
            </Figure>
          </div>
          <SiteMap
            items={demandes.map((d) => ({ pays: d.collaborateur.pays, bloque: d.statut === "EN_PAUSE" || d.statut === "REFUSEE", nom: `${d.collaborateur.prenom} ${d.collaborateur.nom}`, statut: d.statut, motif: d.pause?.motif }))}
            selected={pays}
            onSelect={setPays}
          />
        </>
      }
    >
      <section className="sheet" aria-labelledby="rh-form-title">
        <SheetHead id="rh-form-title" n="A" title={t("rh.formTitre")} sub={t("rh.formSub")} />

        <form ref={formRef} onSubmit={soumettre} noValidate>
          <ErrorSummary errors={errors} labels={libelles(L)} idPrefix={P} />
          {erreurApi && (
            <p className="error-summary" role="alert">
              <Icon name="alert" size={16} /> {L.tr(erreurApi)}
            </p>
          )}

          <fieldset className="form-section">
            <legend>{t("rh.identite")}</legend>
            <div className="fields">
              <Field id={`${P}prenom`} label={t("rh.prenom")} required error={errors.prenom}>
                <input {...fieldProps(`${P}prenom`, errors.prenom)} aria-required="true" autoComplete="off" value={form.prenom} onChange={set("prenom")} />
              </Field>
              <Field id={`${P}nom`} label={t("rh.nom")} required error={errors.nom}>
                <input {...fieldProps(`${P}nom`, errors.nom)} aria-required="true" autoComplete="off" value={form.nom} onChange={set("nom")} />
              </Field>
              <Field id={`${P}email`} label={t("rh.emailPro")} required error={errors.email} hint={t("rh.emailAide")} className="full">
                <input {...fieldProps(`${P}email`, errors.email, true)} aria-required="true" type="email" autoComplete="off" value={form.email} onChange={set("email")} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="form-section">
            <legend>{t("commun.poste")}</legend>
            <div className="fields">
              <Field id={`${P}poste`} label={t("commun.poste")} required error={errors.poste} hint={t("rh.posteAide")}>
                <input {...fieldProps(`${P}poste`, errors.poste, true)} aria-required="true" value={form.poste} onChange={set("poste")} />
              </Field>
              <Field id={`${P}service`} label={t("rh.service")} hint={t("rh.serviceAide")}>
                <input {...fieldProps(`${P}service`, null, true)} value={form.service} onChange={set("service")} />
              </Field>
              <Field id={`${P}pays`} label={t("commun.pays")} required error={errors.pays} hint={t("rh.paysAide")}>
                <select {...fieldProps(`${P}pays`, errors.pays, true)} aria-required="true" value={form.pays} onChange={set("pays")}>
                  <option value="">{t("rh.choisirPays")}</option>
                  {PAYS.map((p) => (
                    <option key={p.nom} value={p.nom}>
                      {L.pays(p.nom)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id={`${P}managerId`} label={t("commun.manager")} required error={errors.managerId} hint={t("rh.managerAide")}>
                <select {...fieldProps(`${P}managerId`, errors.managerId, true)} aria-required="true" value={form.managerId} onChange={set("managerId")}>
                  <option value="">{t("rh.choisirManager")}</option>
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {nomComplet(m)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id={`${P}dateArrivee`} label={t("rh.dateArriveeLong")} required error={errors.dateArrivee} hint={t("rh.dateAide")}>
                <input
                  {...fieldProps(`${P}dateArrivee`, errors.dateArrivee, true)}
                  aria-required="true"
                  type="date"
                  min={aujourdhui}
                  value={form.dateArrivee}
                  onChange={set("dateArrivee")}
                />
              </Field>
            </div>
          </fieldset>

          <Fieldset
            id={`${P}materiel`}
            legend={t("rh.materiel")}
            hint={t("rh.materielAide", nbMateriel)}
            className="form-section"
          >
            <ul className="mat-grid">
              {TYPES.map(([k, libelle]) => {
                const m = form.materiel[k];
                return (
                  <li key={k} className={m.coche ? "is-on" : ""}>
                    <label className="check-row">
                      <input type="checkbox" checked={m.coche} onChange={setMat(k, "coche")} />
                      <span>{L.terme(libelle)}</span>
                    </label>
                    {m.coche && (
                      <div className="mat-extra">
                        <Field id={`${P}mat-${k}`} label={t("rh.quantite")} error={errors[`mat-${k}`]} className="qty">
                          <input {...fieldProps(`${P}mat-${k}`, errors[`mat-${k}`])} type="number" min="1" max="99" inputMode="numeric" value={m.quantite} onChange={setMat(k, "quantite")} />
                        </Field>
                        {k === "AUTRE" && (
                          <Field id={`${P}mat-AUTRE-precision`} label={t("rh.precision")} required error={errors["mat-AUTRE-precision"]} hint={t("rh.precisionAide")}>
                            <input {...fieldProps(`${P}mat-AUTRE-precision`, errors["mat-AUTRE-precision"], true)} aria-required="true" value={m.precision} onChange={setMat(k, "precision")} />
                          </Field>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Fieldset>

          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={envoi}>
              {envoi ? t("commun.envoi") : t("rh.envoyer")} <Icon name="arrowRight" size={16} />
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setForm(VIDE);
                setErrors({});
                setErreurApi("");
              }}
            >
              {t("rh.effacer")}
            </button>
          </div>
        </form>
      </section>

      <section className="sheet" aria-labelledby="rh-track-title">
        <SheetHead id="rh-track-title" n="B" title={t("rh.suiviTitre")} sub={pays ? t("rh.filtreSur", L.pays(pays)) : t("rh.tousPays")} />

        <div className="segmented" role="group" aria-label={t("rh.filtrerAria")}>
          {FILTRES.map((f) => (
            <button key={f.id} type="button" aria-pressed={filtre === f.id} onClick={() => setFiltre(f.id)}>
              {t(`rh.f_${f.id}`)} ({demandes.filter((d) => f.match(d.statut) && dansPays(d)).length})
            </button>
          ))}
        </div>

        <div className="split">
          {liste.length === 0 ? (
            <p className="empty">{t("rh.aucuneFiltre")}</p>
          ) : (
            <ul className="req-list" aria-label={t("rh.demandesAria")}>
              {liste.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    className={`req-row ${selection?.id === d.id ? "is-selected" : ""}`}
                    aria-pressed={selection?.id === d.id}
                    onClick={() => setSelectionId(d.id)}
                  >
                    <span className="req-main">
                      <b>{nomComplet(d.collaborateur)}</b>
                      <small>
                        {d.collaborateur.poste} · {L.pays(d.collaborateur.pays)} · {t("rh.arrivee", L.relativeDays(diffDays(aujourdhui, d.dateArrivee)))}
                      </small>
                    </span>
                    <StatusBadge status={d.statut} libelle={d.libelleStatut} motif={d.pause?.motif} anonymise={d.anonymise} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {selection && (
            <div className="detail">
              <h3 className="detail-title" ref={suiviRef} tabIndex={-1}>
                {nomComplet(selection.collaborateur)}
              </h3>
              <p className="detail-sub">
                {selection.collaborateur.poste} · {L.pays(selection.collaborateur.pays)} · {t("rh.arriveeLe", L.formatDate(selection.dateArrivee))}
              </p>
              <RequestTimeline acteur={ACTEUR} demande={selection} titreNiveau={4} />
              <h4 className="mini-title">{t("rh.materielDemande")}</h4>
              <MaterielList articles={selection.besoinMateriel} />
              {selection.recapitulatif && <Recapitulatif demande={selection} acteur={ACTEUR} titreNiveau={4} />}
            </div>
          )}
        </div>
      </section>
    </ViewFrame>
  );
}
