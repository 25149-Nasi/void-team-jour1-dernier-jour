"use client";

import Icon from "./Icon";
import { useLangue } from "../_lib/i18n";

/** Props ARIA à étaler sur le contrôle d'un champ. */
export function fieldProps(id, error, hint) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return {
    id,
    name: id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  };
}

export default function Field({ id, label, error, hint, required, className = "", children }) {
  return (
    <div className={`field ${error ? "has-error" : ""} ${className}`}>
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="req" aria-hidden="true">
            {" "}*
          </span>
        )}
      </label>
      {children}
      {hint && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="error" id={`${id}-error`}>
          <Icon name="alert" size={14} /> {error}
        </p>
      )}
    </div>
  );
}

/** Groupe de cases / radios avec légende accessible. */
export function Fieldset({ id, legend, error, hint, required, className = "", children }) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <fieldset
      id={id}
      className={`fieldset ${error ? "has-error" : ""} ${className}`}
      aria-describedby={describedBy || undefined}
      tabIndex={-1}
    >
      <legend>
        {legend}
        {required && (
          <span className="req" aria-hidden="true">
            {" "}*
          </span>
        )}
      </legend>
      {hint && (
        <p className="hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p className="error" id={`${id}-error`}>
          <Icon name="alert" size={14} /> {error}
        </p>
      )}
    </fieldset>
  );
}

/** Résumé d'erreurs placé en tête de formulaire. */
export function ErrorSummary({ errors, labels, idPrefix = "" }) {
  const { t } = useLangue();
  const keys = Object.keys(errors);
  if (keys.length === 0) return null;
  return (
    <div className="error-summary" role="alert">
      <p>
        <Icon name="alert" size={16} /> {t("commun.champsACorriger", keys.length)}
      </p>
      <ul>
        {keys.map((k) => (
          <li key={k}>
            <a
              href={`#${idPrefix}${k}`}
              onClick={(e) => {
                // Le hash sert au routage des vues : on place le focus sans modifier l'URL.
                e.preventDefault();
                const el = document.getElementById(`${idPrefix}${k}`);
                el?.focus();
                el?.scrollIntoView({ block: "center" });
              }}
            >
              {labels[k]} : {errors[k]}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
