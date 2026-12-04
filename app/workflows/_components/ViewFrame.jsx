"use client";

/**
 * Composition asymétrique : colonne éditoriale bleu nuit (contexte, chiffres, carte)
 * à gauche, surface de travail ivoire à droite.
 */
export default function ViewFrame({ index, kicker, title, intro, lede, children }) {
  return (
    <div className="frame">
      <div className="lede">
        <div className="lede-inner">
          <p className="lede-kicker">
            <span className="lede-index" aria-hidden="true">
              {index}
            </span>
            {kicker}
          </p>
          <h1 tabIndex={-1}>{title}</h1>
          {intro && <p className="lede-intro">{intro}</p>}
          {lede}
        </div>
      </div>
      <div className="work">{children}</div>
    </div>
  );
}

/** Chiffre éditorial dans une phrase : « 3 arrivées… ». */
export function Figure({ value, children, tone }) {
  return (
    <p className={`figure ${tone ? `figure-${tone}` : ""}`}>
      <span className="figure-value">{value}</span>
      <span className="figure-text">{children}</span>
    </p>
  );
}
