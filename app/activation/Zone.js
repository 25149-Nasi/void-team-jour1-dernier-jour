"use client";

// Zones de l'espace employé et liens internes accessibles.
// Aller à une zone fait défiler la page ET place le focus sur son titre :
// l'utilisateur clavier ou lecteur d'écran sait où il est arrivé.

export function allerAZone(id) {
  const zone = document.getElementById(id);
  if (!zone) return;
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  zone.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "start" });
  const titre = zone.querySelector("[data-zone-titre]") ?? zone;
  titre.focus({ preventScroll: true });
  window.history.replaceState(null, "", `#${id}`);
}

export function LienZone({ zone, className, children, ...reste }) {
  return (
    <a
      href={`#${zone}`}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        allerAZone(zone);
      }}
      {...reste}
    >
      {children}
    </a>
  );
}

// Carte-zone : <section> nommée par son titre, titre focalisable, lien de retour au guide.
export function Zone({ id, titre, actions, className = "", retourGuide = true, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-titre`} className={`onb-card onb-zone ${className}`}>
      <div className="onb-card-head">
        <h2 id={`${id}-titre`} tabIndex={-1} data-zone-titre="">
          {titre}
        </h2>
        {actions}
      </div>
      {children}
      {retourGuide && (
        <p className="onb-back">
          <LienZone zone="zone-guide">Retour au guide</LienZone>
        </p>
      )}
    </section>
  );
}
