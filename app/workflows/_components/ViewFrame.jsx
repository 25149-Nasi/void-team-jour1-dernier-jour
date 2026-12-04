"use client";

/**
 * Composition asymétrique : colonne éditoriale bleu nuit (étape, titre sérif,
 * consigne, chiffres, carte des sites) à gauche, surface de travail ivoire à droite.
 */
export default function ViewFrame({ index, kicker, title, intro, aside, children }) {
  const n = String(index ?? "").padStart(2, "0");
  return (
    <div className="frame">
      <div className="lede">
        <div className="lede-inner">
          <p className="lede-kicker">
            {index && (
              <span className="lede-index">
                <span className="sr-only">Étape </span>
                {n}
                <span className="sr-only"> sur 04 · </span>
              </span>
            )}
            {kicker}
          </p>
          <h1 tabIndex={-1}>{title}</h1>
          {intro && <p className="lede-intro">{intro}</p>}
          {aside && (
            <aside className="side" aria-label="Synthèse">
              {aside}
            </aside>
          )}
        </div>
      </div>
      <div className="work">{children}</div>
    </div>
  );
}

/** Chiffre clé : « 3 arrivées dans les 14 jours ». */
export function Figure({ value, children, tone }) {
  return (
    <p className={`figure ${tone ? `figure-${tone}` : ""}`}>
      <span className="figure-value">{value}</span>
      <span className="figure-text">{children}</span>
    </p>
  );
}

/** Squelette affiché pendant le chargement (pré-rendu serveur compris). */
export function ViewSkeleton({ index, kicker, title, erreur }) {
  return (
    <ViewFrame index={index} kicker={kicker} title={title}>
      {erreur ? (
        <p className="error-summary" role="alert">
          Impossible de charger les données : {erreur}
        </p>
      ) : (
        <div className="sheet" aria-busy="true">
          <p className="hint">Chargement des données…</p>
          <span className="skeleton" aria-hidden="true" />
          <span className="skeleton short" aria-hidden="true" />
        </div>
      )}
    </ViewFrame>
  );
}

/** En-tête de section (carte de travail). */
export function SheetHead({ id, n, title, sub }) {
  return (
    <header className="sheet-head">
      {n && (
        <span className="sheet-n" aria-hidden="true">
          {n}
        </span>
      )}
      <div>
        <h2 id={id}>{title}</h2>
        {sub && <p className="sheet-sub">{sub}</p>}
      </div>
    </header>
  );
}
