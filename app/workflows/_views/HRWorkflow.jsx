"use client";

import { useRef, useState } from "react";
import { agir, useUtilisateurs, useVue } from "../_lib/store";
import { ACTEURS, TYPES_MATERIEL, nomComplet } from "../_lib/contrat";
import { PAYS } from "../_lib/seed";
import { diffDays, formatDate, jourUTC, relativeDays } from "../_lib/dates";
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
const ENTETE = { index: "1", kicker: "Arrivée · espace RH", title: "Préparer l’arrivée d’un collaborateur" };

const TYPES = Object.entries(TYPES_MATERIEL);
const MATERIEL_VIDE = Object.fromEntries(TYPES.map(([k]) => [k, { coche: false, quantite: "1", precision: "" }]));
const VIDE = { prenom: "", nom: "", email: "", poste: "", service: "", pays: "", managerId: "", dateArrivee: "", materiel: MATERIEL_VIDE };

const LIBELLES = {
  prenom: "Prénom",
  nom: "Nom",
  email: "E-mail professionnel",
  poste: "Poste",
  pays: "Pays",
  managerId: "Manager",
  dateArrivee: "Date d’arrivée",
  ...Object.fromEntries(TYPES.map(([k, l]) => [`mat-${k}`, `Quantité — ${l}`])),
  "mat-AUTRE-precision": "Précision du matériel « Autre »",
};

const FILTRES = [
  { id: "all", label: "Toutes", match: () => true },
  { id: "open", label: "En traitement", match: (s) => ["ENVOYEE", "EN_COURS", "VALIDEE"].includes(s) },
  { id: "block", label: "Bloquées", match: (s) => s === "EN_PAUSE" || s === "REFUSEE" },
  { id: "active", label: "Comptes actifs", match: (s) => s === "ACTIF" },
  { id: "out", label: "Départs", match: (s) => s === "DEPART_PROGRAMME" || s === "FERME" },
];

// Mêmes règles que POST /api/demandes (API.md), vérifiées avant l'envoi.
function valider(f, aujourdhui) {
  const e = {};
  for (const k of ["prenom", "nom", "poste"]) if (!f[k].trim()) e[k] = "Champ obligatoire.";
  if (!isEmail(f.email)) e.email = "Adresse e-mail invalide (ex. prenom.nom@flakt.example).";
  if (!f.pays) e.pays = "Choisissez le pays d’arrivée.";
  if (!f.managerId) e.managerId = "Choisissez le manager.";
  if (!f.dateArrivee) e.dateArrivee = "Choisissez une date.";
  else if (f.dateArrivee < aujourdhui) e.dateArrivee = "La date d’arrivée ne peut pas être passée.";
  for (const [k] of TYPES) {
    const m = f.materiel[k];
    if (!m.coche) continue;
    if (!/^[1-9]\d?$/.test(m.quantite)) e[`mat-${k}`] = "Quantité entre 1 et 99.";
    if (k === "AUTRE" && !m.precision.trim()) e["mat-AUTRE-precision"] = "Précisez le matériel demandé.";
  }
  return e;
}

export default function HRWorkflow() {
  const vue = useVue(ACTEUR);
  const utilisateurs = useUtilisateurs();
  const announce = useAnnounce();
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
    const suivant = valider(form, aujourdhui);
    setErrors(suivant);
    const cles = Object.keys(suivant);
    if (cles.length) {
      announce(`Le formulaire contient ${cles.length} erreur${cles.length > 1 ? "s" : ""}. La liste est en haut du formulaire.`, "warn");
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
      announce(`Demande envoyée pour ${nomComplet(demande.collaborateur)}. Statut : ${demande.libelleStatut}. L’IT et le manager sont prévenus.`);
      requestAnimationFrame(() => suiviRef.current?.focus());
    } catch (err) {
      setErreurApi(err.message);
      announce(`Demande refusée par le serveur : ${err.message}`, "warn");
    } finally {
      setEnvoi(false);
    }
  }

  const nbMateriel = TYPES.filter(([k]) => form.materiel[k].coche).length;

  return (
    <ViewFrame
      {...ENTETE}
      intro="Une seule saisie lance tout le parcours : l’IT vérifie le matériel et décide, puis active le compte ; le récapitulatif part au manager, au RH et à l’employé."
      aside={
        <>
          <div className="figures">
            <Figure value={bientot}>arrivée{bientot > 1 ? "s" : ""} en préparation dans les 14 jours</Figure>
            <Figure value={bloquees} tone={bloquees ? "block" : undefined}>
              demande{bloquees > 1 ? "s" : ""} bloquée{bloquees > 1 ? "s" : ""} (pause ou refus)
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
        <SheetHead id="rh-form-title" n="A" title="Nouvelle demande d’arrivée" sub="Les champs marqués d’un astérisque (*) sont obligatoires. Statut initial : « Envoyée »." />

        <form ref={formRef} onSubmit={soumettre} noValidate>
          <ErrorSummary errors={errors} labels={LIBELLES} idPrefix={P} />
          {erreurApi && (
            <p className="error-summary" role="alert">
              <Icon name="alert" size={16} /> {erreurApi}
            </p>
          )}

          <fieldset className="form-section">
            <legend>Identité</legend>
            <div className="fields">
              <Field id={`${P}prenom`} label="Prénom" required error={errors.prenom}>
                <input {...fieldProps(`${P}prenom`, errors.prenom)} aria-required="true" autoComplete="off" value={form.prenom} onChange={set("prenom")} />
              </Field>
              <Field id={`${P}nom`} label="Nom" required error={errors.nom}>
                <input {...fieldProps(`${P}nom`, errors.nom)} aria-required="true" autoComplete="off" value={form.nom} onChange={set("nom")} />
              </Field>
              <Field id={`${P}email`} label="E-mail professionnel" required error={errors.email} hint="Format : prenom.nom@flakt.example. Il servira à créer le compte." className="full">
                <input {...fieldProps(`${P}email`, errors.email, true)} aria-required="true" type="email" autoComplete="off" value={form.email} onChange={set("email")} />
              </Field>
            </div>
          </fieldset>

          <fieldset className="form-section">
            <legend>Poste</legend>
            <div className="fields">
              <Field id={`${P}poste`} label="Poste" required error={errors.poste} hint="Intitulé du poste, ex. Ingénieure R&D.">
                <input {...fieldProps(`${P}poste`, errors.poste, true)} aria-required="true" value={form.poste} onChange={set("poste")} />
              </Field>
              <Field id={`${P}service`} label="Service (facultatif)" hint="Ex. Recherche, Maintenance.">
                <input {...fieldProps(`${P}service`, null, true)} value={form.service} onChange={set("service")} />
              </Field>
              <Field id={`${P}pays`} label="Pays" required error={errors.pays} hint="Pays du site d’arrivée : il figure dans le récapitulatif.">
                <select {...fieldProps(`${P}pays`, errors.pays, true)} aria-required="true" value={form.pays} onChange={set("pays")}>
                  <option value="">Choisir un pays…</option>
                  {PAYS.map((p) => (
                    <option key={p.nom} value={p.nom}>
                      {p.nom}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id={`${P}managerId`} label="Manager" required error={errors.managerId} hint="Il recevra le récapitulatif d’activation et les rappels.">
                <select {...fieldProps(`${P}managerId`, errors.managerId, true)} aria-required="true" value={form.managerId} onChange={set("managerId")}>
                  <option value="">Choisir un manager…</option>
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {nomComplet(m)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id={`${P}dateArrivee`} label="Date d’arrivée (premier jour)" required error={errors.dateArrivee} hint="Aujourd’hui ou plus tard.">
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
            legend="Matériel"
            hint={`Cochez le matériel à préparer (${nbMateriel} article${nbMateriel > 1 ? "s" : ""} choisi${nbMateriel > 1 ? "s" : ""}). L’IT vérifiera la disponibilité de chaque article.`}
            className="form-section"
          >
            <ul className="mat-grid">
              {TYPES.map(([k, libelle]) => {
                const m = form.materiel[k];
                return (
                  <li key={k} className={m.coche ? "is-on" : ""}>
                    <label className="check-row">
                      <input type="checkbox" checked={m.coche} onChange={setMat(k, "coche")} />
                      <span>{libelle}</span>
                    </label>
                    {m.coche && (
                      <div className="mat-extra">
                        <Field id={`${P}mat-${k}`} label="Quantité" error={errors[`mat-${k}`]} className="qty">
                          <input {...fieldProps(`${P}mat-${k}`, errors[`mat-${k}`])} type="number" min="1" max="99" inputMode="numeric" value={m.quantite} onChange={setMat(k, "quantite")} />
                        </Field>
                        {k === "AUTRE" && (
                          <Field id={`${P}mat-AUTRE-precision`} label="Précision" required error={errors["mat-AUTRE-precision"]} hint="Ex. station d’accueil.">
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
              {envoi ? "Envoi…" : "Envoyer la demande à l’IT"} <Icon name="arrowRight" size={16} />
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
              Effacer le formulaire
            </button>
          </div>
        </form>
      </section>

      <section className="sheet" aria-labelledby="rh-track-title">
        <SheetHead id="rh-track-title" n="B" title="Suivi des demandes" sub={pays ? `Filtré sur : ${pays}` : "Tous les pays · mise à jour à chaque action"} />

        <div className="segmented" role="group" aria-label="Filtrer les demandes par état">
          {FILTRES.map((f) => (
            <button key={f.id} type="button" aria-pressed={filtre === f.id} onClick={() => setFiltre(f.id)}>
              {f.label} ({demandes.filter((d) => f.match(d.statut) && dansPays(d)).length})
            </button>
          ))}
        </div>

        <div className="split">
          {liste.length === 0 ? (
            <p className="empty">Aucune demande pour ce filtre.</p>
          ) : (
            <ul className="req-list" aria-label="Demandes">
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
                        {d.collaborateur.poste} · {d.collaborateur.pays} · arrivée {relativeDays(diffDays(aujourdhui, d.dateArrivee))}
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
                {selection.collaborateur.poste} · {selection.collaborateur.pays} · arrivée le {formatDate(selection.dateArrivee)}
              </p>
              <RequestTimeline acteur={ACTEUR} demande={selection} titreNiveau={4} />
              <h4 className="mini-title">Matériel demandé</h4>
              <MaterielList articles={selection.besoinMateriel} />
              {selection.recapitulatif && <Recapitulatif demande={selection} acteur={ACTEUR} titreNiveau={4} />}
            </div>
          )}
        </div>
      </section>
    </ViewFrame>
  );
}
