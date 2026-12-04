"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MOTIF_MATERIEL_INDISPONIBLE, nomComplet } from "../_lib/contrat";
import { MOTIFS_PAUSE, MOTIFS_REFUS } from "../_lib/seed";
import Field, { fieldProps } from "./Field";
import Icon from "./Icon";
import { useLangue } from "../_lib/i18n";

const AUTRE = "__autre";

// Clés du dictionnaire (i18n.js) ; les motifs proposés restent envoyés en français.
const COPY = {
  pause: { title: "dialogue.pauseTitre", intro: "dialogue.pauseIntro", motifs: MOTIFS_PAUSE, confirm: "dialogue.pauseOk" },
  reject: { title: "dialogue.refusTitre", intro: "dialogue.refusIntro", motifs: MOTIFS_REFUS, confirm: "dialogue.refusOk" },
};

/**
 * Dialogue modal natif (Échap pour annuler, focus piégé par le navigateur).
 * Pause : motif obligatoire ; « Matériel indisponible » exige au moins un
 * article vérifié INDISPONIBLE et propose la demande d'investissement (achat).
 * onConfirm(corps) reçoit le corps de POST /api/demandes/[id]/statut sans nouveauStatut.
 */
export default function ReasonDialog({ mode, demande, onCancel, onConfirm }) {
  const L = useLangue();
  const { t } = L;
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
    if (!choix) next["flow-motif"] = t("dialogue.choisirMotif");
    if (choix === AUTRE && texte.trim().length < 3) next["flow-motif-texte"] = t("dialogue.preciser");
    if (materiel && indisponibles.length === 0) next["flow-motif"] = t("dialogue.aucunIndispo");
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
            <h2 id={titleId}>{t(copy.title)}</h2>
            <p>
              {nomComplet(demande.collaborateur)} · {demande.collaborateur.poste}
            </p>
          </div>
        </header>
        <p className="dialog-intro" id={introId}>
          {t(copy.intro)}
        </p>

        {erreurApi && (
          <p className="error" role="alert">
            <Icon name="alert" size={14} /> {erreurApi}
          </p>
        )}

        <Field
          id="flow-motif"
          label={t("commun.motif")}
          required
          error={errors["flow-motif"]}
          hint={mode === "pause" ? t("dialogue.aidePause") : t("dialogue.aideRefus")}
        >
          <select {...fieldProps("flow-motif", errors["flow-motif"], true)} aria-required="true" value={choix} onChange={(e) => setChoix(e.target.value)}>
            <option value="">{t("dialogue.selectionner")}</option>
            {mode === "pause" && <option value={MOTIF_MATERIEL_INDISPONIBLE}>{t("dialogue.materielIndispo")}</option>}
            {copy.motifs.map((m) => (
              <option key={m} value={m}>
                {L.terme(m)}
              </option>
            ))}
            <option value={AUTRE}>{t("dialogue.autre")}</option>
          </select>
        </Field>

        {materiel ? (
          <fieldset className="fieldset invest-fields">
            <legend>{t("dialogue.materielIndispo")}</legend>
            {indisponibles.length ? (
              <ul className="tick-list is-block">
                {indisponibles.map((a) => (
                  <li key={a.id}>
                    {a.quantite} × {L.article(a)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="hint">{t("dialogue.aucunIndispoHint")}</p>
            )}
            <label className="check-row">
              <input type="checkbox" checked={investissement} onChange={(e) => setInvestissement(e.target.checked)} aria-describedby="flow-invest-hint" />
              <span>{t("dialogue.investir")}</span>
            </label>
            <p className="hint" id="flow-invest-hint">
              {t("dialogue.investirAide")}
            </p>
          </fieldset>
        ) : (
          <Field
            id="flow-motif-texte"
            label={choix === AUTRE ? t("commun.motif") : t("dialogue.precisions")}
            required={choix === AUTRE}
            hint={t("dialogue.precisionsAide")}
            error={errors["flow-motif-texte"]}
          >
            <textarea {...fieldProps("flow-motif-texte", errors["flow-motif-texte"], true)} rows={3} value={texte} onChange={(e) => setTexte(e.target.value)} />
          </Field>
        )}

        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {t("commun.annuler")}
          </button>
          <button type="submit" className={`btn ${mode === "reject" ? "btn-danger" : "btn-warn"}`} disabled={envoi}>
            {envoi ? t("commun.envoi") : t(copy.confirm)}
          </button>
        </div>
      </form>
    </dialog>
  );
}
