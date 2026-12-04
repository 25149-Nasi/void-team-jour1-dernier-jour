"use client";

import { useId, useState } from "react";
import { MANAGER_CHECKLIST, managerById, siteById } from "../_lib/seed";
import { formatDate, formatDateTime } from "../_lib/dates";
import Icon from "./Icon";

const STATE_TEXT = { done: "terminée", current: "en cours", block: "bloquée", locked: "verrouillée" };

function stepsFor(r) {
  const s = r.status;
  const manager = managerById(r.managerId)?.name ?? "le manager";
  const site = siteById(r.site);
  const itDone = s === "pending_manager" || s === "confirmed";
  const itEntry = [...r.history].reverse().find((h) => h.label.startsWith("Validée"));
  const blocked = s === "paused" || s === "rejected";
  const checklistDone = (r.checklist ?? []).length;

  return [
    {
      key: "rh",
      label: "Demande RH",
      state: "done",
      summary: formatDateTime(r.createdAt),
      body: (
        <p>
          {r.title} · {site.city} · arrivée le {formatDate(r.startDate)}. Matériel : {r.equipment.toLowerCase()}.
        </p>
      ),
    },
    {
      key: "it",
      label: "Vérification IT",
      state: itDone ? "done" : blocked ? "block" : "current",
      summary: itDone ? formatDateTime(itEntry?.at) : blocked ? (s === "paused" ? "En pause" : "Refusée") : "En attente",
      body: blocked ? (
        <p className="journey-block">
          <Icon name={s === "paused" ? "pause" : "x"} size={16} />
          <span>
            <b>{s === "paused" ? "Motif de la pause" : "Motif du refus"} :</b> {r.reason}
          </span>
        </p>
      ) : itDone ? (
        <p>Matériel attribué, accès ouverts : {r.accesses.join(", ")}.</p>
      ) : (
        <p>L’équipe IT contrôle le matériel et ouvre les accès : {r.accesses.join(", ")}.</p>
      ),
    },
    {
      key: "account",
      label: "Compte créé",
      state: itDone ? "done" : "locked",
      lock: s === "rejected" ? "Flux interrompu par le refus." : "S’ouvre quand l’IT valide la demande.",
      summary: itDone ? r.login : "",
      body: (
        <p>
          Identifiant <span className="mono">{r.login}</span> · <span className="mono">{r.email}</span>
        </p>
      ),
    },
    {
      key: "welcome",
      label: "Accueil manager",
      state: s === "confirmed" ? "done" : s === "pending_manager" ? "current" : "locked",
      lock: s === "rejected" ? "Flux interrompu par le refus." : "S’ouvre quand le compte est créé.",
      summary: s === "confirmed" ? `Confirmé · ${manager}` : s === "pending_manager" ? `Chez ${manager}` : "",
      body: (
        <>
          <p>
            Checklist d’accueil : {checklistDone}/{MANAGER_CHECKLIST.length} éléments prêts.
          </p>
          {r.managerNote && <p className="journey-quote">« {r.managerNote} »</p>}
        </>
      ),
    },
  ];
}

/** Parcours d'une arrivée sous forme de flux continu. */
export default function RequestTimeline({ request }) {
  const uid = useId();
  const steps = stepsFor(request);
  const activeIdx = steps.findIndex((st) => st.state === "current" || st.state === "block");
  const reached = activeIdx === -1 ? steps.length - 1 : activeIdx;
  const progress = reached / (steps.length - 1);
  const [open, setOpen] = useState(() => new Set(activeIdx === -1 ? [steps[steps.length - 1].key] : [steps[activeIdx].key]));

  const toggle = (key) =>
    setOpen((o) => {
      const n = new Set(o);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  return (
    <>
      <ol
        className={`journey ${steps.some((s) => s.state === "block") ? "is-blocked" : ""}`}
        style={{ "--p": progress }}
        aria-label={`Parcours de ${request.name}`}
      >
        <span className="journey-fill" aria-hidden="true" />
        {steps.map((st) => {
          const isOpen = st.state !== "locked" && open.has(st.key);
          const panelId = `${uid}-${st.key}`;
          return (
            <li key={st.key} className={`jstep jstep-${st.state}`} aria-current={st.state === "current" ? "step" : undefined}>
              <span className="jstep-dot" aria-hidden="true" />
              {st.state === "locked" ? (
                <div className="jstep-head is-locked">
                  <span className="jstep-title">
                    {st.label}
                    <span className="sr-only"> — étape {STATE_TEXT.locked}</span>
                  </span>
                  <span className="jstep-lock">{st.lock}</span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className="jstep-head"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(st.key)}
                  >
                    <span className="jstep-title">
                      {st.label}
                      <span className="sr-only"> — étape {STATE_TEXT[st.state]}</span>
                    </span>
                    <span className="jstep-summary">{st.summary}</span>
                    <Icon name="chevronRight" size={14} className="jstep-chevron" />
                  </button>
                  <div id={panelId} className="jstep-body" hidden={!isOpen}>
                    {st.body}
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ol>

      <details className="history">
        <summary>Journal d’activité ({request.history.length})</summary>
        <ul>
          {[...request.history].reverse().map((h, i) => (
            <li key={i}>
              <time dateTime={h.at}>{formatDateTime(h.at)}</time>
              <span>
                <b>{h.label}</b> · {h.by}
                {h.detail && <em>« {h.detail} »</em>}
              </span>
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}
