"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PAUSE_REASONS, REJECT_REASONS } from "../_lib/seed";
import Field, { fieldProps } from "./Field";
import Icon from "./Icon";

const COPY = {
  pause: {
    title: "Mettre la demande en pause",
    intro: "Le motif sera visible par les RH dans le suivi du parcours.",
    reasons: PAUSE_REASONS,
    confirm: "Mettre en pause",
  },
  reject: {
    title: "Refuser la demande",
    intro: "Le refus clôt la demande. Les RH devront en créer une nouvelle si nécessaire.",
    reasons: REJECT_REASONS,
    confirm: "Refuser la demande",
  },
};

/**
 * Dialogue modal natif (<dialog>) : focus piégé, Échap pour annuler,
 * focus restitué au déclencheur à la fermeture.
 */
export default function ReasonDialog({ mode, request, onCancel, onConfirm }) {
  const ref = useRef(null);
  const titleId = useId();
  const [category, setCategory] = useState("");
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState({});
  const copy = COPY[mode];

  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);

  function submit(e) {
    e.preventDefault();
    const next = {};
    if (!category) next["reason-category"] = "Choisissez un motif.";
    if (category === "Autre" && details.trim().length < 5) next["reason-details"] = "Précisez le motif (5 caractères minimum).";
    setErrors(next);
    if (Object.keys(next).length) {
      ref.current.querySelector(`#${Object.keys(next)[0]}`)?.focus();
      return;
    }
    onConfirm(details.trim() ? `${category} — ${details.trim()}` : category);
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
              {request.id} · {request.name}
            </p>
          </div>
        </header>
        <p className="dialog-intro">{copy.intro}</p>

        <Field id="reason-category" label="Motif" required error={errors["reason-category"]}>
          <select
            {...fieldProps("reason-category", errors["reason-category"])}
            aria-required="true"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Sélectionner un motif…</option>
            {copy.reasons.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>

        <Field
          id="reason-details"
          label={category === "Autre" ? "Précisions" : "Précisions (optionnel)"}
          required={category === "Autre"}
          hint="Ex. date de livraison prévue, information attendue…"
          error={errors["reason-details"]}
        >
          <textarea
            {...fieldProps("reason-details", errors["reason-details"], true)}
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
        </Field>

        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Annuler
          </button>
          <button type="submit" className={`btn ${mode === "reject" ? "btn-danger" : "btn-warn"}`}>
            {copy.confirm}
          </button>
        </div>
      </form>
    </dialog>
  );
}
