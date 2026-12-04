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
    intro: "Le motif est inscrit dans l’historique et notifié au RH et au manager. La demande pourra être reprise plus tard.",
    motifs: MOTIFS_PAUSE,
    confirm: "Mettre en pause",
  },
  reject: {
    title: "Refuser la demande",
    intro: "Le refus clôt la demande : aucune autre étape n’est possible ensuite. Le RH devra en créer une nouvelle si besoin.",
    motifs: MOTIFS_REFUS,
    confirm: "Refuser la demande",
  },
};

/**
 * Dialogue modal natif (Échap pour annuler, focus piégé par le navigateur).
 * Pause : motif obligatoire ; « Matériel indisponible » exige au moins un
 * article vérifié INDISPONIBLE et propose la demande d'investissement (achat).
 * onConfirm(corps) reçoit le corps de POST /api/demandes/[id]/statut sans nouveauStatut.
 */
export default function ReasonDialog({ mode, demande, onCancel, onConfirm }) {
  const ref = useRef(null);
  const titleId = useId();
  const introId = useId();
  const indisponibles = demande.besoinMateriel.filter((a) => a.disponibilite === "INDISPONIBLE");
  const [choix, setChoix] = useState(mode === "pause" && indisponibles.length ? MOTIF_MATERIEL_INDISPONIBLE : "");
  const [texte, setTexte] = useState("");
  const [investissement, setInvestissement] = useState(true);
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

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!choix) next["flow-motif"] = "Choisissez un motif.";
    if (choix === AUTRE && texte.trim().length < 3) next["flow-motif-texte"] = "Précisez le motif (3 caractères minimum).";
    if (materiel && indisponibles.length === 0) next["flow-motif"] = "Aucun article n’est vérifié « Indisponible » : enregistrez d’abord la vérification du matériel.";
    setErrors(next);
    if (Object.keys(next).length) {
      ref.current.querySelector(`#${Object.keys(next)[0]}`)?.focus();
      return;
    }
    const corps = materiel
      ? { motif: MOTIF_MATERIEL_INDISPONIBLE, demandeInvestissement: investissement }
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
      aria-describedby={introId}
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
        <p className="dialog-intro" id={introId}>
          {copy.intro}
        </p>

        {erreurApi && (
          <p className="error" role="alert">
            <Icon name="alert" size={14} /> {erreurApi}
          </p>
        )}

        <Field
          id="flow-motif"
          label="Motif"
          required
          error={errors["flow-motif"]}
          hint={mode === "pause" ? "« Matériel indisponible » reprend les articles vérifiés indisponibles." : "Le motif sera visible par le RH et le manager."}
        >
          <select {...fieldProps("flow-motif", errors["flow-motif"], true)} aria-required="true" value={choix} onChange={(e) => setChoix(e.target.value)}>
            <option value="">Sélectionner un motif…</option>
            {mode === "pause" && <option value={MOTIF_MATERIEL_INDISPONIBLE}>Matériel indisponible</option>}
            {copy.motifs.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
            <option value={AUTRE}>Autre motif…</option>
          </select>
        </Field>

        {materiel ? (
          <fieldset className="fieldset invest-fields">
            <legend>Matériel indisponible</legend>
            {indisponibles.length ? (
              <ul className="tick-list is-block">
                {indisponibles.map((a) => (
                  <li key={a.id}>
                    {a.quantite} × {a.libelle}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="hint">Aucun article vérifié « Indisponible » pour le moment.</p>
            )}
            <label className="check-row">
              <input type="checkbox" checked={investissement} onChange={(e) => setInvestissement(e.target.checked)} aria-describedby="flow-invest-hint" />
              <span>Lancer une demande d’investissement (achat du matériel manquant)</span>
            </label>
            <p className="hint" id="flow-invest-hint">
              L’administration reçoit la demande d’achat en notification. Quand le matériel arrive, marquez-le « Disponible » puis reprenez la demande.
            </p>
          </fieldset>
        ) : (
          <Field
            id="flow-motif-texte"
            label={choix === AUTRE ? "Motif" : "Précisions (facultatif)"}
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
          <button type="submit" className={`btn ${mode === "reject" ? "btn-danger" : "btn-warn"}`} disabled={envoi}>
            {envoi ? "Envoi…" : copy.confirm}
          </button>
        </div>
      </form>
    </dialog>
  );
}
