import { addDays, todayISO } from "./dates";

export const PRODUCT = { name: "FLOW", tagline: "People journey" };

export const MANAGERS = [
  { id: "cdurand", name: "Camille Durand", team: "Ingénierie projets", email: "camille.durand@flaktgroup.com" },
  { id: "ihaddad", name: "Inès Haddad", team: "Service client", email: "ines.haddad@flaktgroup.com" },
  { id: "lberg", name: "Lukas Berg", team: "R&D Ventilation", email: "lukas.berg@flaktgroup.com" },
  { id: "mfaure", name: "Marc Faure", team: "Supply chain", email: "marc.faure@flaktgroup.com" },
];
export const managerById = (id) => MANAGERS.find((m) => m.id === id);

/**
 * Sites de démonstration. x / y : position sur le schéma (0–100), pas une projection géographique.
 * lat / lon : utilisés pour la prévision météo d'accueil.
 */
export const SITES = [
  { id: "lille", city: "Lille", country: "France", tz: "Europe/Paris", lat: 50.63, lon: 3.06, x: 30, y: 40, hub: true },
  { id: "leeds", city: "Leeds", country: "Royaume-Uni", tz: "Europe/London", lat: 53.8, lon: -1.55, x: 13, y: 22 },
  { id: "madrid", city: "Madrid", country: "Espagne", tz: "Europe/Madrid", lat: 40.42, lon: -3.7, x: 12, y: 66 },
  { id: "munich", city: "Munich", country: "Allemagne", tz: "Europe/Berlin", lat: 48.14, lon: 11.58, x: 50, y: 50 },
  { id: "jonkoping", city: "Jönköping", country: "Suède", tz: "Europe/Stockholm", lat: 57.78, lon: 14.16, x: 50, y: 14 },
  { id: "dubai", city: "Dubaï", country: "Émirats arabes unis", tz: "Asia/Dubai", lat: 25.2, lon: 55.27, x: 72, y: 70 },
  { id: "bangalore", city: "Bangalore", country: "Inde", tz: "Asia/Kolkata", lat: 12.97, lon: 77.59, x: 88, y: 88 },
];
export const siteById = (id) => SITES.find((s) => s.id === id) ?? SITES[0];

export const EQUIPMENT = ["Ordinateur portable", "Poste fixe", "Ordinateur portable + téléphone"];
export const ACCESSES = ["Microsoft 365", "Portail collaborateur", "VPN", "SAP", "Outils CAO"];

export const PAUSE_REASONS = ["Matériel indisponible", "Informations manquantes", "Licence en attente d’approbation", "Autre"];
export const REJECT_REASONS = ["Doublon d’une demande existante", "Date d’arrivée incohérente", "Manager non habilité", "Autre"];

export const MANAGER_CHECKLIST = [
  { id: "desk", label: "Poste de travail et matériel vérifiés sur place" },
  { id: "badge", label: "Badge d’accès au site demandé" },
  { id: "buddy", label: "Parrain ou marraine désigné(e)" },
  { id: "meeting", label: "Réunion d’accueil planifiée la première semaine" },
  { id: "login", label: "Identifiant prêt à être remis le jour J" },
];

export const FOLLOW_OPTIONS = [30, 60, 90];

export const RETENTION = {
  standard: { label: "Standard", days: 90, duration: "90 jours", hint: "Boîte mail et fichiers conservés 90 jours après le départ, puis fermeture." },
  long: { label: "Longue", days: 365, duration: "1 an", hint: "Conservation 1 an : litiges, projets clients en cours, obligations légales." },
};

export const REMINDER_DAYS = 7;

export const USERS = {
  rh: { name: "Alex Morgan", role: "RH" },
  it: { name: "Samir Benali", role: "Support IT" },
  depart: { name: "Alex Morgan", role: "RH" },
};

const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

export function makeSeed() {
  const t = todayISO();
  return {
    seq: { arr: 1045, dep: 208 },
    requests: [
      {
        id: "ARR-1045", name: "Priya Raman", title: "Technicienne SAV", site: "bangalore",
        startDate: addDays(t, 6), managerId: "ihaddad", equipment: "Ordinateur portable + téléphone",
        accesses: ["Microsoft 365", "Portail collaborateur", "SAP"], notes: "", status: "pending_it",
        createdAt: hoursAgo(3), checklist: [],
        history: [{ at: hoursAgo(3), label: "Demande RH créée", by: "Alex Morgan" }],
      },
      {
        id: "ARR-1044", name: "Hugo Martins", title: "Ingénieur acoustique", site: "munich",
        startDate: addDays(t, 9), managerId: "lberg", equipment: "Poste fixe",
        accesses: ["Microsoft 365", "Outils CAO", "VPN"], notes: "Double écran demandé.", status: "paused",
        reason: "Matériel indisponible — poste CAO livré sous 5 jours ouvrés.", createdAt: hoursAgo(50), checklist: [],
        history: [
          { at: hoursAgo(50), label: "Demande RH créée", by: "Alex Morgan" },
          { at: hoursAgo(26), label: "Mise en pause par l’IT", by: "Samir Benali", detail: "Matériel indisponible — poste CAO livré sous 5 jours ouvrés." },
        ],
      },
      {
        id: "ARR-1043", name: "Camille Martin", title: "Ingénieure projet", site: "lille",
        startDate: addDays(t, 12), managerId: "cdurand", equipment: "Ordinateur portable",
        accesses: ["Microsoft 365", "Portail collaborateur", "VPN"], notes: "", status: "pending_it",
        createdAt: hoursAgo(20), checklist: [],
        history: [{ at: hoursAgo(20), label: "Demande RH créée", by: "Alex Morgan" }],
      },
      {
        id: "ARR-1042", name: "Oliver Grant", title: "Chargé d’affaires", site: "leeds",
        startDate: addDays(t, 4), managerId: "cdurand", equipment: "Ordinateur portable + téléphone",
        accesses: ["Microsoft 365", "Portail collaborateur", "SAP"], notes: "", status: "pending_manager",
        login: "oliver.grant", email: "oliver.grant@flaktgroup.com", createdAt: hoursAgo(96), checklist: ["desk"],
        history: [
          { at: hoursAgo(96), label: "Demande RH créée", by: "Alex Morgan" },
          { at: hoursAgo(30), label: "Validée par l’IT · compte créé", by: "Samir Benali" },
        ],
      },
      {
        id: "ARR-1041", name: "Elsa Lindqvist", title: "Acheteuse", site: "jonkoping",
        startDate: addDays(t, -2), managerId: "mfaure", equipment: "Ordinateur portable",
        accesses: ["Microsoft 365", "Portail collaborateur", "SAP"], notes: "", status: "confirmed",
        login: "elsa.lindqvist", email: "elsa.lindqvist@flaktgroup.com", createdAt: hoursAgo(260),
        checklist: ["desk", "badge", "buddy", "meeting", "login"],
        history: [
          { at: hoursAgo(260), label: "Demande RH créée", by: "Alex Morgan" },
          { at: hoursAgo(200), label: "Validée par l’IT · compte créé", by: "Samir Benali" },
          { at: hoursAgo(180), label: "Récapitulatif confirmé par le manager", by: "Marc Faure" },
        ],
      },
    ],
    departures: [
      {
        id: "DEP-208", name: "Thomas Girard", title: "Responsable méthodes", site: "munich", lastDay: addDays(t, -86),
        managerId: "lberg", delegate: "lukas.berg@flaktgroup.com", followDays: 60, autoReply: true,
        retention: "standard", reminder: true, reminderAck: false, status: "active", createdAt: hoursAgo(2300),
        history: [{ at: hoursAgo(2300), label: "Départ planifié", by: "Alex Morgan" }],
      },
      {
        id: "DEP-207", name: "Sophie Lambert", title: "Comptable fournisseurs", site: "lille", lastDay: addDays(t, -10),
        managerId: "mfaure", delegate: "marc.faure@flaktgroup.com", followDays: 30, autoReply: true,
        retention: "standard", reminder: true, reminderAck: false, status: "active", createdAt: hoursAgo(900),
        history: [{ at: hoursAgo(900), label: "Départ planifié", by: "Alex Morgan" }],
      },
      {
        id: "DEP-206", name: "Julien Perrin", title: "Chef de projet export", site: "dubai", lastDay: addDays(t, 14),
        managerId: "cdurand", delegate: "camille.durand@flaktgroup.com", followDays: 90, autoReply: false,
        retention: "long", reminder: true, reminderAck: false, status: "active", createdAt: hoursAgo(40),
        history: [{ at: hoursAgo(40), label: "Départ planifié", by: "Alex Morgan" }],
      },
    ],
  };
}
