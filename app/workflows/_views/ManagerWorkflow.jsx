"use client";

import { useRef, useState } from "react";
import { useWorkflowStore } from "../_lib/store";
import { MANAGERS, MANAGER_CHECKLIST, managerById, siteById } from "../_lib/seed";
import { diffDays, formatDate, formatLongDate, relativeDays, todayISO } from "../_lib/dates";
import Field, { fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import WelcomeWeather from "../_components/WelcomeWeather";
import ViewFrame, { Figure } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

export default function ManagerWorkflow() {
  const { state, dispatch } = useWorkflowStore();
  const managerId = state.managerId;
  const onManagerChange = (id) => dispatch({ type: "ui/manager", id });
  const announce = useAnnounce();
  const [selectedId, setSelectedId] = useState(null);
  const [ack, setAck] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const ackRef = useRef(null);

  const manager = managerById(managerId);
  const today = todayISO();
  const mine = state.requests.filter((r) => r.managerId === managerId);
  const pending = mine.filter((r) => r.status === "pending_manager");
  const upcoming = mine.filter((r) => r.status === "pending_it" || r.status === "paused");
  const confirmed = mine.filter((r) => r.status === "confirmed");
  const selected = pending.find((r) => r.id === selectedId) ?? pending[0];
  const site = selected ? siteById(selected.site) : null;
  const done = selected?.checklist ?? [];

  function resetForm() {
    setAck(false);
    setNote("");
    setError("");
  }

  function toggleItem(item) {
    dispatch({ type: "request/checklist", id: selected.id, item });
  }

  function confirm(e) {
    e.preventDefault();
    if (!ack) {
      setError("Cochez cette case pour confirmer la réception du récapitulatif.");
      ackRef.current?.focus();
      return;
    }
    dispatch({ type: "request/confirm", id: selected.id, note: note.trim(), by: manager.name });
    const left = MANAGER_CHECKLIST.length - done.length;
    announce(
      `Récapitulatif de ${selected.name} confirmé.${left ? ` ${left} élément${left > 1 ? "s" : ""} de checklist encore à préparer.` : " Tout est prêt pour le jour J."}`,
    );
    resetForm();
    setSelectedId(null);
  }

  return (
    <ViewFrame
      index="03"
      kicker="Accueil · Espace manager"
      title="Accueillir, c’est préparer."
      intro="L’IT a fait sa part. À vous de vérifier le récapitulatif et de préparer le premier jour."
      lede={
        <>
          <div className="ctl ctl-dark">
            <label htmlFor="manager-select">Vous consultez en tant que</label>
            <select
              id="manager-select"
              value={managerId}
              onChange={(e) => {
                onManagerChange(e.target.value);
                setSelectedId(null);
                resetForm();
              }}
            >
              {MANAGERS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.team}
                </option>
              ))}
            </select>
          </div>
          <div className="figures">
            <Figure value={pending.length}>récapitulatif{pending.length > 1 ? "s" : ""} à confirmer</Figure>
            <Figure value={upcoming.length}>en préparation chez l’IT</Figure>
          </div>
          {selected && <WelcomeWeather key={`${selected.site}-${selected.startDate}`} site={site} date={selected.startDate} />}
        </>
      }
    >
      <section className="sheet" aria-labelledby="mgr-pending-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            A
          </span>
          <div>
            <h2 id="mgr-pending-title">À confirmer</h2>
            <p className="sheet-sub">{manager.team}</p>
          </div>
        </header>

        {pending.length === 0 ? (
          <div className="empty">
            <Icon name="check" size={24} />
            <p>Aucun récapitulatif en attente. Ils apparaissent dès que l’IT valide une arrivée de votre équipe.</p>
          </div>
        ) : (
          <ul className="req-list inline-list">
            {pending.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className={`req-row ${selected?.id === r.id ? "is-selected" : ""}`}
                  aria-pressed={selected?.id === r.id}
                  onClick={() => {
                    setSelectedId(r.id);
                    resetForm();
                  }}
                >
                  <span className="req-main">
                    <b>{r.name}</b>
                    <small>
                      {r.title} · {siteById(r.site).city} · {relativeDays(diffDays(today, r.startDate))}
                    </small>
                  </span>
                  <Icon name="chevronRight" size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selected && (
        <section className="sheet recap" aria-labelledby="recap-title">
          <header className="sheet-head">
            <span className="sheet-n" aria-hidden="true">
              B
            </span>
            <div>
              <h2 id="recap-title">Récapitulatif · {selected.name}</h2>
              <p className="sheet-sub">
                <span className="mono">{selected.id}</span> · {selected.title} · {site.city}
              </p>
            </div>
          </header>

          <p className="recap-day">
            <span className="mono">Premier jour</span>
            <b>{formatLongDate(selected.startDate)}</b>
          </p>

          <dl className="spec">
            <div>
              <dt>Identifiant</dt>
              <dd className="mono">{selected.login}</dd>
            </div>
            <div>
              <dt>E-mail professionnel</dt>
              <dd className="mono">{selected.email}</dd>
            </div>
            <div>
              <dt>Matériel</dt>
              <dd>{selected.equipment}</dd>
            </div>
            <div>
              <dt>Accès ouverts</dt>
              <dd>{selected.accesses.join(" · ")}</dd>
            </div>
          </dl>

          <fieldset className="checklist">
            <legend>
              Checklist d’accueil{" "}
              <span className="mono legend-count">
                {done.length}/{MANAGER_CHECKLIST.length}
              </span>
            </legend>
            <div
              className="meter"
              role="progressbar"
              aria-label="Préparation de l’accueil"
              aria-valuemin={0}
              aria-valuemax={MANAGER_CHECKLIST.length}
              aria-valuenow={done.length}
              aria-valuetext={`${done.length} sur ${MANAGER_CHECKLIST.length} éléments prêts`}
            >
              <span style={{ width: `${(done.length / MANAGER_CHECKLIST.length) * 100}%` }} />
            </div>
            {MANAGER_CHECKLIST.map((c) => (
              <label key={c.id} className="check-row">
                <input type="checkbox" checked={done.includes(c.id)} onChange={() => toggleItem(c.id)} />
                <span>{c.label}</span>
              </label>
            ))}
            <p className="hint">Enregistrée automatiquement. Elle peut être complétée après la confirmation.</p>
          </fieldset>

          <form onSubmit={confirm} noValidate className="recap-form">
            <label className={`check-row ack ${error ? "has-error" : ""}`}>
              <input
                ref={ackRef}
                type="checkbox"
                checked={ack}
                aria-describedby={error ? "ack-error" : undefined}
                aria-invalid={error ? true : undefined}
                onChange={(e) => {
                  setAck(e.target.checked);
                  setError("");
                }}
              />
              <span>J’ai vérifié ce récapitulatif et je remettrai l’identifiant au collaborateur à son arrivée.</span>
            </label>
            {error && (
              <p className="error" id="ack-error">
                <Icon name="alert" size={14} /> {error}
              </p>
            )}
            <Field id="welcome-note" label="Mot pour les RH (optionnel)" hint="Ex. parrain désigné, réunion d’équipe le mardi.">
              <textarea {...fieldProps("welcome-note", null, true)} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                <Icon name="check" size={16} /> Confirmer la réception
              </button>
            </div>
          </form>
        </section>
      )}

      {(upcoming.length > 0 || confirmed.length > 0) && (
        <section className="sheet" aria-labelledby="mgr-other-title">
          <header className="sheet-head">
            <span className="sheet-n" aria-hidden="true">
              C
            </span>
            <div>
              <h2 id="mgr-other-title">Le reste de votre équipe</h2>
            </div>
          </header>
          <ul className="mini-list">
            {[...upcoming, ...confirmed].map((r) => (
              <li key={r.id}>
                <span>
                  {r.name} <small>· {siteById(r.site).city} · {formatDate(r.startDate)}</small>
                </span>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </ViewFrame>
  );
}
