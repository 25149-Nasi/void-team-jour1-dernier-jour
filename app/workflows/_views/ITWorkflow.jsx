"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useWorkflowStore } from "../_lib/store";
import { USERS, managerById, siteById } from "../_lib/seed";
import { diffDays, formatDate, relativeDays, todayISO } from "../_lib/dates";
import { makeLogin } from "../_lib/people";
import { localTime, utcOffset } from "../_lib/time";
import StatusBadge from "../_components/StatusBadge";
import RequestTimeline from "../_components/RequestTimeline";
import ReasonDialog from "../_components/ReasonDialog";
import SiteMap from "../_components/SiteMap";
import ViewFrame, { Figure } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

const TABS = [
  { id: "todo", label: "À traiter", match: (s) => s === "pending_it" },
  { id: "paused", label: "En pause", match: (s) => s === "paused" },
  { id: "done", label: "Traitées", match: (s) => s === "pending_manager" || s === "confirmed" || s === "rejected" },
];

const CHECKS = [
  { id: "hardware", label: "Matériel disponible et attribué", required: true },
  { id: "account", label: "Compte Active Directory créé", required: true },
  { id: "licenses", label: "Licences et accès applicatifs ouverts", required: false },
];

export default function ITWorkflow() {
  const { state, dispatch } = useWorkflowStore();
  const announce = useAnnounce();
  const [tab, setTab] = useState("todo");
  const [site, setSite] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [checks, setChecks] = useState({});
  const [checkError, setCheckError] = useState("");
  const [dialog, setDialog] = useState(null);
  const checklistRef = useRef(null);
  const detailHeadingRef = useRef(null);

  // La route reste montée (masquée) après navigation : on referme le dialogue de motif.
  useLayoutEffect(() => () => setDialog(null), []);

  const today = todayISO();
  const currentTab = TABS.find((t) => t.id === tab);
  const inScope = (r) => !site || r.site === site;
  const list = state.requests
    .filter((r) => currentTab.match(r.status) && inScope(r))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const selected = list.find((r) => r.id === selectedId) ?? list[0];
  const reqChecks = (selected && checks[selected.id]) || {};

  const queue = state.requests.filter((r) => r.status === "pending_it" || r.status === "paused");
  const pending = state.requests.filter((r) => r.status === "pending_it");
  const urgent = pending.filter((r) => diffDays(today, r.startDate) <= 7).length;
  const paused = state.requests.filter((r) => r.status === "paused").length;

  function toggleCheck(key) {
    setChecks((c) => ({ ...c, [selected.id]: { ...reqChecks, [key]: !reqChecks[key] } }));
    setCheckError("");
  }

  function afterDecision(id) {
    const rest = list.filter((r) => r.id !== id);
    setSelectedId(rest[0]?.id ?? null);
    setCheckError("");
    requestAnimationFrame(() => detailHeadingRef.current?.focus());
  }

  function approve() {
    const missing = CHECKS.filter((c) => c.required && !reqChecks[c.id]);
    if (missing.length) {
      setCheckError(`Avant de valider, cochez : ${missing.map((m) => m.label.toLowerCase()).join(" et ")}.`);
      checklistRef.current?.focus();
      return;
    }
    dispatch({ type: "request/it", id: selected.id, decision: "approve", by: USERS.it.name });
    announce(`${selected.name} : compte ${makeLogin(selected.name)} créé. Récapitulatif transmis à ${managerById(selected.managerId)?.name}.`);
    afterDecision(selected.id);
  }

  function resume() {
    dispatch({ type: "request/it", id: selected.id, decision: "resume", by: USERS.it.name });
    announce(`Demande ${selected.id} reprise : elle revient dans « À traiter ».`);
    afterDecision(selected.id);
  }

  function confirmReason(reason) {
    const { mode, request } = dialog;
    dispatch({ type: "request/it", id: request.id, decision: mode, reason, by: USERS.it.name });
    setDialog(null);
    announce(mode === "pause" ? `Demande ${request.id} en pause : ${reason}.` : `Demande ${request.id} refusée : ${reason}.`, "warn");
    afterDecision(request.id);
  }

  const selSite = selected ? siteById(selected.site) : null;

  return (
    <ViewFrame
      index="02"
      kicker="Préparation · Espace IT"
      title="Rien ne circule sans validation."
      intro="Contrôlez, décidez, motivez. Chaque pause ou refus remonte tel quel aux RH."
      lede={
        <>
          <div className="figures">
            <Figure value={pending.length}>à traiter, dont {urgent} avant J-7</Figure>
            <Figure value={paused} tone={paused ? "block" : undefined}>
              en pause, en attente d’un déblocage
            </Figure>
          </div>
          <h2 className="lede-label">File IT par site et fuseau</h2>
          <SiteMap items={queue} selected={site} onSelect={setSite} noun="demande" />
        </>
      }
    >
      <section className="sheet" aria-labelledby="it-queue-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            A
          </span>
          <div>
            <h2 id="it-queue-title">File de traitement</h2>
            <p className="sheet-sub">
              Triée par date d’arrivée{site && ` · ${siteById(site).city}`}
              {site && (
                <>
                  {" · "}
                  <button type="button" className="link-btn dark" onClick={() => setSite(null)}>
                    tous les sites
                  </button>
                </>
              )}
            </p>
          </div>
        </header>

        <div className="segmented" role="group" aria-label="Filtrer la file IT">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setSelectedId(null);
                setCheckError("");
              }}
            >
              {t.label}
              <span className="seg-count">{state.requests.filter((r) => t.match(r.status) && inScope(r)).length}</span>
            </button>
          ))}
        </div>

        <div className="split">
          {list.length === 0 ? (
            <div className="empty">
              <Icon name="check" size={24} />
              <p>Rien ici. Le flux est dégagé.</p>
            </div>
          ) : (
            <ul className="req-list">
              {list.map((r) => {
                const d = diffDays(today, r.startDate);
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      className={`req-row ${selected?.id === r.id ? "is-selected" : ""}`}
                      aria-pressed={selected?.id === r.id}
                      onClick={() => {
                        setSelectedId(r.id);
                        setCheckError("");
                      }}
                    >
                      <span className={`countdown ${d <= 7 && tab === "todo" ? "is-soon" : ""}`} aria-hidden="true">
                        J{d >= 0 ? `-${d}` : `+${-d}`}
                      </span>
                      <span className="req-main">
                        <b>{r.name}</b>
                        <small>
                          <span className="mono">{r.id}</span> · {siteById(r.site).city}
                        </small>
                        <span className="sr-only">Arrivée {relativeDays(d)}.</span>
                      </span>
                      <StatusBadge status={r.status} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {selected && (
            <div className="detail" aria-labelledby="it-detail-title">
              <p className="detail-kicker mono">{selected.id}</p>
              <h3 id="it-detail-title" className="detail-title" ref={detailHeadingRef} tabIndex={-1}>
                {selected.name}
              </h3>
              <p className="detail-sub">{selected.title}</p>

              <dl className="spec">
                <div>
                  <dt>Arrivée</dt>
                  <dd>
                    {formatDate(selected.startDate)} <small>{relativeDays(diffDays(today, selected.startDate))}</small>
                  </dd>
                </div>
                <div>
                  <dt>Site</dt>
                  <dd>
                    {selSite.city} <small className="mono">{localTime(selSite.tz)} · {utcOffset(selSite.tz)}</small>
                  </dd>
                </div>
                <div>
                  <dt>Manager</dt>
                  <dd>{managerById(selected.managerId)?.name}</dd>
                </div>
                <div>
                  <dt>Matériel</dt>
                  <dd>{selected.equipment}</dd>
                </div>
                <div>
                  <dt>Identifiant {selected.login ? "attribué" : "proposé"}</dt>
                  <dd className="mono">{selected.login ?? makeLogin(selected.name)}</dd>
                </div>
                <div>
                  <dt>Accès</dt>
                  <dd>{selected.accesses.join(" · ")}</dd>
                </div>
                {selected.notes && (
                  <div className="span-2">
                    <dt>Note RH</dt>
                    <dd>{selected.notes}</dd>
                  </div>
                )}
              </dl>

              {selected.status === "pending_it" && (
                <>
                  <fieldset
                    className={`checklist ${checkError ? "has-error" : ""}`}
                    ref={checklistRef}
                    tabIndex={-1}
                    aria-describedby={checkError ? "check-error" : undefined}
                  >
                    <legend>Contrôles avant validation</legend>
                    {CHECKS.map((c) => (
                      <label key={c.id} className="check-row">
                        <input type="checkbox" checked={!!reqChecks[c.id]} onChange={() => toggleCheck(c.id)} />
                        <span>
                          {c.label} <span className="tag">{c.required ? "requis" : "optionnel"}</span>
                        </span>
                      </label>
                    ))}
                    {checkError && (
                      <p className="error" id="check-error" role="alert">
                        <Icon name="alert" size={14} /> {checkError}
                      </p>
                    )}
                  </fieldset>
                  <div className="action-bar">
                    <button type="button" className="btn btn-primary" onClick={approve}>
                      <Icon name="check" size={16} /> Valider et créer le compte
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => setDialog({ mode: "pause", request: selected })}>
                      <Icon name="pause" size={16} /> Mettre en pause
                    </button>
                    <button type="button" className="btn btn-ghost btn-block-text" onClick={() => setDialog({ mode: "reject", request: selected })}>
                      <Icon name="x" size={16} /> Refuser
                    </button>
                  </div>
                </>
              )}

              {selected.status === "paused" && (
                <div className="action-bar">
                  <button type="button" className="btn btn-primary" onClick={resume}>
                    <Icon name="play" size={16} /> Reprendre le traitement
                  </button>
                  <button type="button" className="btn btn-ghost btn-block-text" onClick={() => setDialog({ mode: "reject", request: selected })}>
                    <Icon name="x" size={16} /> Refuser
                  </button>
                </div>
              )}

              <h4 className="mini-label">Parcours</h4>
              <RequestTimeline key={`${selected.id}-${selected.status}`} request={selected} />
            </div>
          )}
        </div>
      </section>

      {dialog && (
        <ReasonDialog
          key={`${dialog.mode}-${dialog.request.id}`}
          mode={dialog.mode}
          request={dialog.request}
          onCancel={() => setDialog(null)}
          onConfirm={confirmReason}
        />
      )}
    </ViewFrame>
  );
}
