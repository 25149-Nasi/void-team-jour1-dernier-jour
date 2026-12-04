import { useSyncExternalStore } from "react";
import { makeSeed, MANAGERS, RETENTION, REMINDER_DAYS } from "./seed";
import { addDays, diffDays, todayISO } from "./dates";
import { makeLogin } from "./people";

/*
 * Store des workflows (membre 2) — données simulées côté navigateur.
 *
 * Point d'intégration backend (membre 1) : remplacer load() / persist()
 * et les actions de dispatch() par des appels API. Les composants
 * ne dépendent que de useWorkflowStore() et des actions ci-dessous.
 *
 * Côté serveur, l'instantané vaut null : la page pré-rendue n'affiche
 * qu'un squelette, puis l'état est chargé au premier rendu client
 * (pas de date ni de localStorage pendant le prérendu → pas d'écart d'hydratation).
 */

const STORAGE_KEY = "flow-people-journey-v1";
const now = () => new Date().toISOString();

let state = null;
const listeners = new Set();

function withLog(entity, label, by, detail) {
  return { ...entity, history: [...entity.history, { at: now(), label, by, detail }] };
}

/** Dates clés d'un départ, calculées à partir du dernier jour et des options choisies. */
export function departureSchedule({ lastDay, followDays, retention }) {
  if (!lastDay) return null;
  const closure = addDays(lastDay, RETENTION[retention].days);
  return {
    lastDay,
    followEnd: addDays(lastDay, Number(followDays)),
    reminder: addDays(closure, -REMINDER_DAYS),
    closure,
  };
}

/** planned → following → closing → closed */
export function departurePhase(dep, today = todayISO()) {
  if (dep.status === "closed") return "closed";
  const s = departureSchedule(dep);
  if (today >= s.reminder) return "closing";
  if (today > dep.lastDay) return "following";
  return "planned";
}

export function dueReminders(departures, today = todayISO()) {
  return departures
    .filter((d) => d.reminder && !d.reminderAck && departurePhase(d, today) === "closing")
    .map((d) => ({ dep: d, daysLeft: diffDays(today, departureSchedule(d).closure) }));
}

function reducer(s, action) {
  switch (action.type) {
    case "request/create": {
      const n = s.seq.arr + 1;
      const req = {
        id: `ARR-${n}`,
        ...action.data,
        status: "pending_it",
        createdAt: now(),
        history: [{ at: now(), label: "Demande RH créée", by: action.by }],
      };
      return { ...s, seq: { ...s.seq, arr: n }, requests: [req, ...s.requests] };
    }

    case "request/it": {
      const { id, decision, reason, by } = action;
      return {
        ...s,
        requests: s.requests.map((r) => {
          if (r.id !== id) return r;
          switch (decision) {
            case "approve": {
              const login = makeLogin(r.name);
              return withLog(
                { ...r, status: "pending_manager", login, email: `${login}@flaktgroup.com`, reason: null },
                "Validée par l’IT · compte créé",
                by,
              );
            }
            case "pause":
              return withLog({ ...r, status: "paused", reason }, "Mise en pause par l’IT", by, reason);
            case "reject":
              return withLog({ ...r, status: "rejected", reason }, "Refusée par l’IT", by, reason);
            case "resume":
              return withLog({ ...r, status: "pending_it", reason: null }, "Reprise du traitement par l’IT", by);
            default:
              return r;
          }
        }),
      };
    }

    case "request/checklist":
      return {
        ...s,
        requests: s.requests.map((r) => {
          if (r.id !== action.id) return r;
          const list = r.checklist ?? [];
          return { ...r, checklist: list.includes(action.item) ? list.filter((x) => x !== action.item) : [...list, action.item] };
        }),
      };

    case "request/confirm":
      return {
        ...s,
        requests: s.requests.map((r) =>
          r.id === action.id
            ? withLog({ ...r, status: "confirmed", managerNote: action.note }, "Récapitulatif confirmé par le manager", action.by, action.note || undefined)
            : r,
        ),
      };

    case "departure/create": {
      const n = s.seq.dep + 1;
      const dep = {
        id: `DEP-${n}`,
        ...action.data,
        reminderAck: false,
        status: "active",
        createdAt: now(),
        history: [{ at: now(), label: "Départ planifié", by: action.by }],
      };
      return { ...s, seq: { ...s.seq, dep: n }, departures: [dep, ...s.departures] };
    }

    case "departure/update":
      return {
        ...s,
        departures: s.departures.map((d) => (d.id === action.id ? withLog({ ...d, ...action.patch }, action.label, action.by) : d)),
      };

    case "ui/manager":
      return { ...s, managerId: action.id };

    case "reset":
      return { ...makeSeed(), managerId: s.managerId };

    default:
      return s;
  }
}

function freshState() {
  return { ...makeSeed(), managerId: MANAGERS[0].id };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* stockage indisponible ou corrompu : données de démonstration */
  }
  return freshState();
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function emit() {
  listeners.forEach((l) => l());
}

/** Synchronise les onglets : RH dans l'un, IT dans l'autre. */
function onStorage(e) {
  if (e.key !== STORAGE_KEY) return;
  try {
    state = e.newValue ? JSON.parse(e.newValue) : freshState();
    emit();
  } catch {
    /* ignore */
  }
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  if (state === null) state = load();
  return state;
}

function getServerSnapshot() {
  return null;
}

export function dispatch(action) {
  state = reducer(getSnapshot(), action);
  persist();
  emit();
}

/** État des workflows (null tant que le navigateur n'a pas hydraté). */
export function useWorkflowStore() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { state: snapshot, dispatch };
}
