"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MOTIF_MATERIEL_INDISPONIBLE, nomComplet } from "../_lib/contrat";
import { MOTIFS_PAUSE, MOTIFS_REFUS } from "../_lib/seed";
import Field, { fieldProps } from "./Field";
import Icon from "./Icon";

const AUTRE = "__autre";

const COPY = {
  pause: {
    title: "Mettre la demande en pause",
    intro: "Le motif est enregistré dans l’historique et notifié aux RH et au manager.",
    motifs: [{ value: MOTIF_MATERIEL_INDISPONIBLE, label: "Matériel indisponible (demande d’investissement)" }, ...MOTIFS_PAUSE.map((m) => ({ value: m, label: m }))],
    confirm: "Mettre en pause",
  },
  reject: {
    title: "Refuser la demande",
    intro: "Le refus clôt la demande (aucune transition possible ensuite). Les RH devront en créer une nouvelle si besoin.",
    motifs: MOTIFS_REFUS.map((m) => ({ value: m, label: m })),
    confirm: "Refuser la demande",
  },
};

/**
 * Dialogue modal natif : motif obligatoire (pause / refus), avec demande
 * d'investissement pour MATERIEL_INDISPONIBLE (contrat API.md).
 * onConfirm(corps) reçoit le corps à envoyer à POST /api/demandes/[id]/statut, sans nouveauStatut.
 * Renvoie une promesse : en cas d'erreur API, le message s'affiche dans le dialogue.
 */
export default function ReasonDialog({ mode, demande, onCancel, onConfirm }) {
  const ref = useRef(null);
  const titleId = useId();
  const [choix, setChoix] = useState("");
  const [texte, setTexte] = useState("");
  const [inv, setInv] = useState({ materiel: "", quantite: "1", montantEstime: "", justification: "" });
  const [errors, setErrors] = useState({});
  const [erreurApi, setErreurApi] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const copy = COPY[mode];
  const materiel = choix === MOTIF_MATERIEL_INDISPONIBLE;

  useEffect(() => {
    const dialog = ref.current;
    const declencheur = document.activeElement;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (declencheur instanceof HTMLElement && declencheur.isConnected) declencheur.focus();
    };
  }, []);

  const majInv = (k) => (e) => setInv((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!choix) next["flow-motif"] = "Choisissez un motif.";
    if (choix === AUTRE && texte.trim().length < 3) next["flow-motif-texte"] = "Précisez le motif.";
    if (materiel) {
      if (!inv.materiel.trim()) next["flow-inv-materiel"] = "Indiquez le matériel manquant.";
      if (!/^[1-9]\d*$/.test(inv.quantite)) next["flow-inv-quantite"] = "Entier supérieur ou égal à 1.";
      if (inv.montantEstime && !(Number(inv.montantEstime) >= 0)) next["flow-inv-montant"] = "Montant positif en euros.";
    }
    setErrors(next);
    if (Object.keys(next).length) {
      ref.current.querySelector(`#${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const corps = materiel
      ? {
          motif: MOTIF_MATERIEL_INDISPONIBLE,
          demandeInvestissement: {
            materiel: inv.materiel.trim(),
            quantite: Number(inv.quantite),
            ...(inv.montantEstime !== "" && { montantEstime: Number(inv.montantEstime) }),
            ...(inv.justification.trim() && { justification: inv.justification.trim() }),
          },
        }
      : { motif: choix === AUTRE ? texte.trim() : texte.trim() ? `${choix} — ${texte.trim()}` : choix };
    setEnvoi(true);
    setErreurApi("");
    try {
      await onConfirm(corps);
    } catch (err) {
      setErreurApi(err.message);
      setEnvoi(false);
    }
  }

  return (
    <dialog
      ref={ref}
      className={`dialog dialog-${mode}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <form onSubmit={submit} noValidate>
        <header className="dialog-head">
          <span className="dialog-icon" aria-hidden="true">
            <Icon name={mode === "pause" ? "pause" : "x"} size={18} />
          </span>
          <div>
            <h2 id={titleId}>{copy.title}</h2>
            <p>
              {nomComplet(demande.collaborateur)} · {demande.collaborateur.poste}
            </p>
          </div>
        </header>
        <p className="dialog-intro">{copy.intro}</p>

        {erreurApi && (
          <p className="error" role="alert">
            <Icon name="alert" size={14} /> {erreurApi}
          </p>
        )}

        <Field id="flow-motif" label="Motif" required error={errors["flow-motif"]}>
          <select {...fieldProps("flow-motif", errors["flow-motif"])} aria-required="true" value={choix} onChange={(e) => setChoix(e.target.value)}>
            <option value="">Sélectionner un motif…</option>
            {copy.motifs.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
            <option value={AUTRE}>Autre motif…</option>
          </select>
        </Field>

        {materiel ? (
          <fieldset className="fieldset invest-fields">
            <legend>Demande d’investissement</legend>
            <div className="fields">
              <Field id="flow-inv-materiel" label="Matériel" required error={errors["flow-inv-materiel"]} className="full">
                <input
                  {...fieldProps("flow-inv-materiel", errors["flow-inv-materiel"])}
                  aria-required="true"
                  placeholder="Ex. Ordinateur portable"
                  value={inv.materiel}
                  onChange={majInv("materiel")}
                />
              </Field>
              <Field id="flow-inv-quantite" label="Quantité" required error={errors["flow-inv-quantite"]}>
                <input {...fieldProps("flow-inv-quantite", errors["flow-inv-quantite"])} inputMode="numeric" value={inv.quantite} onChange={majInv("quantite")} />
              </Field>
              <Field id="flow-inv-montant" label="Montant estimé (€, optionnel)" error={errors["flow-inv-montant"]}>
                <input {...fieldProps("flow-inv-montant", errors["flow-inv-montant"])} inputMode="decimal" value={inv.montantEstime} onChange={majInv("montantEstime")} />
              </Field>
              <Field id="flow-inv-justif" label="Justification (optionnel)" className="full">
                <input {...fieldProps("flow-inv-justif")} placeholder="Ex. Plus de portable en stock" value={inv.justification} onChange={majInv("justification")} />
              </Field>
            </div>
            <p className="hint">L’administration reçoit la demande d’investissement en notification.</p>
          </fieldset>
        ) : (
          <Field
            id="flow-motif-texte"
            label={choix === AUTRE ? "Motif" : "Précisions (optionnel)"}
            required={choix === AUTRE}
            hint="Ex. date de livraison prévue, information attendue…"
            error={errors["flow-motif-texte"]}
          >
            <textarea {...fieldProps("flow-motif-texte", errors["flow-motif-texte"], true)} rows={3} value={texte} onChange={(e) => setTexte(e.target.value)} />
          </Field>
        )}

        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Annuler
          </button>
          <button type="submit" className="btn btn-danger" disabled={envoi}>
            {envoi ? "Envoi…" : copy.confirm}
          </button>
        </div>
      </form>
    </dialog>
  );
}
