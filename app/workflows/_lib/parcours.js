/*
 * Étapes du suivi (EX-02), calculées à partir du statut de l'API.
 * Trois états seulement : done (« Terminé »), now (« En cours »), todo (« À venir »).
 */
import { dateLisible, motifLisible } from "./presentation";

export const articles = (liste) => liste?.map((a) => `${a.quantite} × ${a.libelle}`).join(", ");

/**
 * Étapes du parcours, dérivées du statut de l'API. Une étape atteinte est
 * « Terminé » : quand le compte est actif, l'étape « Compte activé » est donc
 * terminée (texte et symbole). Un refus arrête la frise à l'étape « Refusée ».
 */
export function etapesParcours(d) {
  const s = d.statut;
  const rang = { ENVOYEE: 1, EN_COURS: 1, EN_PAUSE: 1, VALIDEE: 3, REFUSEE: 3, ACTIF: 4, DEPART_PROGRAMME: 5, FERME: 6 }[s] ?? 1;
  const enCours = { ENVOYEE: 1, EN_COURS: 1, EN_PAUSE: 1, VALIDEE: 3, DEPART_PROGRAMME: 5 }[s];
  const pause = s === "EN_PAUSE";

  const detailIT = {
    ENVOYEE: "En attente de prise en charge par l’IT.",
    EN_COURS: "L’IT vérifie le matériel demandé.",
    EN_PAUSE: `En pause — ${motifLisible(d.pause?.motif) || "motif non précisé"}${articles(d.pause?.articlesIndisponibles) ? ` : ${articles(d.pause.articlesIndisponibles)}` : ""}${d.pause?.demandeInvestissement ? ". Demande d’investissement lancée" : ""}.`,
  }[s];

  const liste = [
    { label: "Demande envoyée", detail: "Saisie par le RH." },
    { label: "Traitement par l’IT", detail: detailIT ?? "Matériel vérifié par l’IT.", bloque: pause },
    s === "REFUSEE"
      ? { label: "Refusée", detail: `Motif : ${motifLisible(d.motifRefus)}. Parcours interrompu.`, bloque: true }
      : { label: "Validée", detail: "Tout le matériel est disponible." },
    { label: "Compte activé", detail: s === "VALIDEE" ? "Activation du compte par l’IT." : "Récapitulatif envoyé au manager, au RH et à l’employé." },
    {
      label: "Départ programmé",
      detail: d.depart ? `Fermeture prévue le ${dateLisible(d.depart.dateFermeture)}.` : "Programmé par le RH ou le manager, le moment venu.",
    },
    {
      label: "Compte fermé",
      detail:
        s === "DEPART_PROGRAMME"
          ? `Fermeture le ${dateLisible(d.depart?.dateFermeture)} · rappel J-7 ${d.depart?.rappelEnvoye ? "envoyé" : "pas encore envoyé"}.`
          : s === "FERME"
            ? d.anonymise
              ? "Données personnelles anonymisées."
              : `Anonymisation prévue le ${dateLisible(d.depart?.dateSuppressionPrevue)}.`
            : "Fermeture à la date prévue.",
    },
  ].slice(0, s === "REFUSEE" ? 3 : 6);

  return liste.map((e, i) => {
    const etat = i === enCours ? "now" : i < rang ? "done" : "todo";
    return { ...e, etat, bloque: e.bloque && etat !== "todo" };
  });
}

