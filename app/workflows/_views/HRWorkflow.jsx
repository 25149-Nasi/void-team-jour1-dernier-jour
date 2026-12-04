"use client";

import { useRef, useState } from "react";
import { agir, useAnnotations, useUtilisateurs, useVue } from "../_lib/store";
import { annoter } from "../_lib/annotations";
import { ACTEURS, nomComplet } from "../_lib/contrat";
import { SITES, SITE_PAR_DEFAUT, siteById, siteDe } from "../_lib/seed";
import { diffDays, formatDate, jourUTC, relativeDays } from "../_lib/dates";
import { isEmail } from "../_lib/people";
import { utcOffset } from "../_lib/time";
import Field, { ErrorSummary, Fieldset, fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import RequestTimeline from "../_components/RequestTimeline";
import SiteMap from "../_components/SiteMap";
import ViewFrame, { Figure } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

const ACTEUR = ACTEURS.rh;
const P = "rh-";

const VIDE = { prenom: "", nom: "", email: "", poste: "", service: "", managerId: "", dateArrivee: "", site: SITE_PAR_DEFAUT };

const LIBELLES = {
  prenom: "Prénom",
  nom: "Nom",
  email: "E-mail professionnel",
  poste: "Poste",
  managerId: "Manager",
  dateArrivee: "Date d’arrivée",
};

const FILTRES = [
  { id: "all", label: "Toutes", match: () => true },
  { id: "open", label: "En cours", match: (s) => ["ENVOYEE", "EN_COURS", "VALIDEE"].includes(s) },
  { id: "block", label: "Bloquées", match: (s) => s === "EN_PAUSE" || s === "REFUSEE" },
  { id: "active", label: "Actives", match: (s) => s === "ACTIF" },
  { id: "out", label: "Départs", match: (s) => s === "DEPART_PROGRAMME" || s === "FERME" },
];

// Mêmes règles que creerDemande (API.md) : erreurs détectées avant l'envoi.
function valider(f) {
  const e = {};
  for (const k of ["prenom", "nom", "poste"]) if (!f[k].trim()) e[k] = "Champ obligatoire.";
  if (!isEmail(f.email)) e.email = "Adresse e-mail invalide.";
  if (!f.managerId) e.managerId = "Sélectionnez le manager.";
  if (!f.dateArrivee) e.dateArrivee = "Choisissez une date.";
  return e;
}

export default function HRWorkflow() {
  const vue = useVue(ACTEUR);
  const utilisateurs = useUtilisateurs() ?? [];
  const annotations = useAnnotations();
  const announce = useAnnounce();
  const formRef = useRef(null);
  const [form, setForm] = useState(VIDE);
  const [errors, setErrors] = useState({});
  const [erreurApi, setErreurApi] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [filtre, setFiltre] = useState("all");
  const [site, setSite] = useState(null);
  const [selectionId, setSelectionId] = useState(null);

  if (!vue) return null;
  const aujourdhui = jourUTC();
  const managers = utilisateurs.filter((u) => u.role === "MANAGER" && u.actif);
  const demandes = vue.demandes;
  const avecSite = demandes.map((d) => ({ ...d, site: siteDe(d, annotations) }));
  const filtreCourant = FILTRES.find((f) => f.id === filtre);
  const liste = avecSite.filter((d) => filtreCourant.match(d.statut) && (!site || d.site === site));
  const selection = demandes.find((d) => d.id === selectionId) ?? liste[0] ?? demandes[0];

  const bientot = demandes.filter((d) => {
    const j = diffDays(aujourdhui, d.dateArrivee);
    return j >= 0 && j <= 14 && d.statut !== "REFUSEE";
  }).length;
  const bloquees = demandes.filter((d) => d.statut === "EN_PAUSE" || d.statut === "REFUSEE").length;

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

  async function soumettre(e) {
    e.preventDefault();
    setErreurApi("");
    const suivant = valider(form);
    setErrors(suivant);
    const cles = Object.keys(suivant);
    if (cles.length) {
      announce(`Le formulaire contient ${cles.length} erreur${cles.length > 1 ? "s" : ""}.`, "warn");
      formRef.current.querySelector(`#${P}${cles[0]}`)?.focus();
      return;
    }
    setEnvoi(true);
    try {
      const demande = await agir((api) =>
        api.creerDemande(ACTEUR, {
          collaborateur: { prenom: form.prenom, nom: form.nom, email: form.email, poste: form.poste, service: form.service },
          managerId: form.managerId,
          dateArrivee: form.dateArrivee,
        }),
      );
      annoter(demande.id, { site: form.site });
      setForm(VIDE);
      setFiltre("all");
      setSite(null);
      setSelectionId(demande.id);
      announce(`Arrivée de ${nomComplet(demande.collaborateur)} envoyée à l’IT. Le manager est prévenu.`);
    } catch (err) {
      setErreurApi(err.message);
      announce(`Demande refusée par le serveur : ${err.message}`, "warn");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <ViewFrame
      index="01"
      kicker="Arrivée · Espace RH"
      title="Le premier jour commence ici."
      intro="Une seule saisie lance tout le flux : l’IT prend en charge, valide, active ; le manager reçoit son récapitulatif."
      lede={
        <>
          <div className="figures">
            <Figure value={bientot}>arrivée{bientot > 1 ? "s" : ""} dans les 14 prochains jours</Figure>
            <Figure value={bloquees} tone={bloquees ? "block" : undefined}>
              demande{bloquees > 1 ? "s" : ""} bloquée{bloquees > 1 ? "s" : ""}
            </Figure>
          </div>
          <h2 className="lede-label">Arrivées par site</h2>
          <SiteMap
            items={avecSite.map((d) => ({ id: d.id, site: d.site, name: nomComplet(d.collaborateur), status: d.statut }))}
            selected={site}
            onSelect={setSite}
            noun="arrivée"
          />
        </>
      }
    >
      <section className="sheet" aria-labelledby="rh-form-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            A
          </span>
          <div>
            <h2 id="rh-form-title">Soumettre une arrivée</h2>
            <p className="sheet-sub">
              Statut initial « Envoyée » · les champs marqués <span aria-hidden="true">*</span>
              <span className="sr-only">d’un astérisque</span> sont obligatoires.
            </p>
          </div>
        </header>

        <form ref={formRef} onSubmit={soumettre} noValidate>
          <ErrorSummary errors={errors} labels={LIBELLES} idPrefix={P} />
          {erreurApi && (
            <p className="error-summary" role="alert">
              <Icon name="alert" size={16} /> {erreurApi}
            </p>
          )}
          <div className="fields">
            <Field id={`${P}prenom`} label="Prénom" required error={errors.prenom}>
              <input {...fieldProps(`${P}prenom`, errors.prenom)} aria-required="true" autoComplete="off" value={form.prenom} onChange={set("prenom")} />
            </Field>
            <Field id={`${P}nom`} label="Nom" required error={errors.nom}>
              <input {...fieldProps(`${P}nom`, errors.nom)} aria-required="true" autoComplete="off" value={form.nom} onChange={set("nom")} />
            </Field>
            <Field id={`${P}email`} label="E-mail professionnel" required error={errors.email} className="full">
              <input
                {...fieldProps(`${P}email`, errors.email)}
                aria-required="true"
                type="email"
                autoComplete="off"
                placeholder="prenom.nom@flakt.example"
                value={form.email}
                onChange={set("email")}
              />
            </Field>
            <Field id={`${P}poste`} label="Poste" required error={errors.poste}>
              <input {...fieldProps(`${P}poste`, errors.poste)} aria-required="true" placeholder="Ex. Ingénieure R&D" value={form.poste} onChange={set("poste")} />
            </Field>
            <Field id={`${P}service`} label="Service (optionnel)">
              <input {...fieldProps(`${P}service`)} placeholder="Ex. Recherche" value={form.service} onChange={set("service")} />
            </Field>
            <Field id={`${P}managerId`} label="Manager" required error={errors.managerId}>
              <select {...fieldProps(`${P}managerId`, errors.managerId)} aria-required="true" value={form.managerId} onChange={set("managerId")}>
                <option value="">Sélectionner…</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {nomComplet(m)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id={`${P}dateArrivee`} label="Date d’arrivée" required error={errors.dateArrivee}>
              <input
                {...fieldProps(`${P}dateArrivee`, errors.dateArrivee)}
                aria-required="true"
                type="date"
                min={aujourdhui}
                value={form.dateArrivee}
                onChange={set("dateArrivee")}
              />
            </Field>
            <Fieldset id={`${P}site`} legend="Site d’arrivée" hint="Sert à la carte, au fuseau horaire et à la météo d’accueil (non transmis à l’API)." className="full">
              <div className="radio-pills">
                {SITES.map((s) => (
                  <label key={s.id}>
                    <input type="radio" name={`${P}site`} value={s.id} checked={form.site === s.id} onChange={set("site")} />
                    <span>
                      {s.city} <small className="mono">{utcOffset(s.tz)}</small>
                    </span>
                  </label>
                ))}
              </div>
            </Fieldset>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={envoi}>
              {envoi ? "Envoi…" : "Lancer le flux"} <Icon name="arrowRight" size={16} />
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
              Effacer
            </button>
          </div>
        </form>
      </section>

      <section className="sheet" aria-labelledby="rh-track-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            B
          </span>
          <div>
            <h2 id="rh-track-title">Parcours en cours</h2>
            <p className="sheet-sub">
              {site ? (
                <>
                  Filtré sur {siteById(site).city} ·{" "}
                  <button type="button" className="link-btn dark" onClick={() => setSite(null)}>
                    retirer le filtre
                  </button>
                </>
              ) : (
                "Tous les sites"
              )}
            </p>
          </div>
        </header>

        <div className="segmented" role="group" aria-label="Filtrer les demandes">
          {FILTRES.map((f) => (
            <button key={f.id} type="button" aria-pressed={filtre === f.id} onClick={() => setFiltre(f.id)}>
              {f.label}
              <span className="seg-count">{avecSite.filter((d) => f.match(d.statut) && (!site || d.site === site)).length}</span>
            </button>
          ))}
        </div>

        <div className="split">
          {liste.length === 0 ? (
            <p className="empty">Aucune demande pour ce filtre.</p>
          ) : (
            <ul className="req-list">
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
                        {d.collaborateur.poste} · {siteById(d.site).city} · {relativeDays(diffDays(aujourdhui, d.dateArrivee))}
                      </small>
                    </span>
                    <StatusBadge status={d.statut} imminent={d.depart?.rappelEnvoye} anonymise={d.anonymise} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {selection && (
            <div className="detail">
              <h3 className="detail-title">{nomComplet(selection.collaborateur)}</h3>
              <p className="detail-sub">
                {selection.collaborateur.email} · arrivée le {formatDate(selection.dateArrivee)}
              </p>
              <RequestTimeline key={`${selection.id}-${selection.statut}`} acteur={ACTEUR} demande={selection} />
            </div>
          )}
        </div>
      </section>
    </ViewFrame>
  );
}
