/*
 * Étapes du suivi (EX-02), calculées à partir du statut de l'API.
 * Trois états seulement : done (« Terminé »), now (« En cours »), todo (« À venir »).
 */
import { outilsLangue } from "./i18n";

export const articles = (liste, L = outilsLangue("fr")) => liste?.map((a) => `${a.quantite} × ${L.article(a)}`).join(", ");

/**
 * Étapes du parcours, dérivées du statut de l'API. Une étape atteinte est
 * « Terminé » : quand le compte est actif, l'étape « Compte activé » est donc
 * terminée (texte et symbole). Un refus arrête la frise à l'étape « Refusée ».
 */
export function etapesParcours(d, L = outilsLangue("fr")) {
  const { t, dateLisible } = L;
  const s = d.statut;
  const rang = { ENVOYEE: 1, EN_COURS: 1, EN_PAUSE: 1, VALIDEE: 3, REFUSEE: 3, ACTIF: 4, DEPART_PROGRAMME: 5, FERME: 6 }[s] ?? 1;
  const enCours = { ENVOYEE: 1, EN_COURS: 1, EN_PAUSE: 1, VALIDEE: 3, DEPART_PROGRAMME: 5 }[s];
  const pause = s === "EN_PAUSE";

  const detailIT = {
    ENVOYEE: t("parcours.itEnvoyee"),
    EN_COURS: t("parcours.itEnCours"),
    EN_PAUSE: t("parcours.itPause", L.motif(d.pause?.motif) || t("parcours.motifNonPrecise"), articles(d.pause?.articlesIndisponibles, L), d.pause?.demandeInvestissement),
  }[s];

  const liste = [
    { id: "envoyee", label: t("parcours.envoyee"), detail: t("parcours.envoyeeD") },
    { id: "it", label: t("parcours.it"), detail: detailIT ?? t("parcours.itFait"), bloque: pause },
    s === "REFUSEE"
      ? { id: "refusee", label: t("parcours.refusee"), detail: t("parcours.refuseeD", L.motif(d.motifRefus)), bloque: true }
      : { id: "validee", label: t("parcours.validee"), detail: t("parcours.valideeD") },
    { id: "active", label: t("parcours.active"), detail: s === "VALIDEE" ? t("parcours.activeValidee") : t("parcours.activeD") },
    {
      id: "depart",
      label: t("parcours.depart"),
      detail: d.depart ? t("parcours.departD", dateLisible(d.depart.dateFermeture)) : t("parcours.departPlus"),
    },
    {
      id: "ferme",
      label: t("parcours.ferme"),
      detail:
        s === "DEPART_PROGRAMME"
          ? t("parcours.fermeProg", dateLisible(d.depart?.dateFermeture), d.depart?.rappelEnvoye)
          : s === "FERME"
            ? d.anonymise
              ? t("parcours.fermeAnon")
              : t("parcours.fermeAnonPrevue", dateLisible(d.depart?.dateSuppressionPrevue))
            : t("parcours.fermeDate"),
    },
  ].slice(0, s === "REFUSEE" ? 3 : 6);

  return liste.map((e, i) => {
    const etat = i === enCours ? "now" : i < rang ? "done" : "todo";
    return { ...e, etat, bloque: e.bloque && etat !== "todo" };
  });
}

