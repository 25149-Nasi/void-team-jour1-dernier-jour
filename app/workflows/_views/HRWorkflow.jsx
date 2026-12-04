"use client";

import { useRef, useState } from "react";
import { useWorkflowStore } from "../_lib/store";
import { ACCESSES, EQUIPMENT, MANAGERS, SITES, USERS, managerById, siteById } from "../_lib/seed";
import { diffDays, formatDate, relativeDays, todayISO } from "../_lib/dates";
import { utcOffset } from "../_lib/time";
import Field, { ErrorSummary, Fieldset, fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import RequestTimeline from "../_components/RequestTimeline";
import SiteMap from "../_components/SiteMap";
import ViewFrame, { Figure } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

const EMPTY = {
  name: "",
  title: "",
  site: "lille",
  startDate: "",
  managerId: "",
  equipment: EQUIPMENT[0],
  accesses: ["Microsoft 365", "Portail collaborateur"],
  notes: "",
};

const LABELS = { name: "Nom complet", title: "Poste", startDate: "Date d’arrivée", managerId: "Manager", accesses: "Accès" };

const FILTERS = [
  { id: "all", label: "Toutes" },
  { id: "open", label: "En cours" },
  { id: "block", label: "Bloquées" },
  { id: "ready", label: "Prêtes" },
];

function matches(filter, status) {
  if (filter === "open") return status === "pending_it" || status === "pending_manager";
  if (filter === "block") return status === "paused" || status === "rejected";
  if (filter === "ready") return status === "confirmed";
  return true;
}

function validate(f) {
  const e = {};
  if (f.name.trim().split(/\s+/).length < 2) e.name = "Indiquez le prénom et le nom.";
  if (!f.title.trim()) e.title = "Indiquez l’intitulé du poste.";
  if (!f.startDate) e.startDate = "Choisissez une date.";
  else if (f.startDate < todayISO()) e.startDate = "La date ne peut pas être passée.";
  if (!f.managerId) e.managerId = "Sélectionnez le manager.";
  if (f.accesses.length === 0) e.accesses = "Cochez au moins un accès.";
  return e;
}

export default function HRWorkflow() {
  const { state, dispatch } = useWorkflowStore();
  const announce = useAnnounce();
  const formRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [filter, setFilter] = useState("all");
  const [site, setSite] = useState(null);
  const [selectedId, setSelectedId] = useState(state.requests[0]?.id);
  const today = todayISO();

  const clearError = (key) =>
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const n = { ...prev };
      delete n[key];
      return n;
    });

  const set = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    clearError(key);
  };

  function toggleAccess(a) {
    setForm((f) => ({ ...f, accesses: f.accesses.includes(a) ? f.accesses.filter((x) => x !== a) : [...f.accesses, a] }));
    clearError("accesses");
  }

  function submit(e) {
    e.preventDefault();
    const next = validate(form);
    setErrors(next);
    const keys = Object.keys(next);
    if (keys.length) {
      announce(`Le formulaire contient ${keys.length} erreur${keys.length > 1 ? "s" : ""}.`, "warn");
      formRef.current.querySelector(`#rh-${keys[0]}`)?.focus();
      return;
    }
    const id = `ARR-${state.seq.arr + 1}`;
    dispatch({ type: "request/create", data: { ...form, name: form.name.trim(), title: form.title.trim(), checklist: [] }, by: USERS.rh.name });
    setForm(EMPTY);
    setFilter("all");
    setSite(null);
    setSelectedId(id);
    announce(`Arrivée ${id} soumise pour ${form.name.trim()} à ${siteById(form.site).city}. L’IT peut la vérifier.`);
  }

  const list = state.requests.filter((r) => matches(filter, r.status) && (!site || r.site === site));
  const selected = state.requests.find((r) => r.id === selectedId) ?? state.requests[0];
  const soon = state.requests.filter((r) => {
    const d = diffDays(today, r.startDate);
    return d >= 0 && d <= 14 && r.status !== "rejected";
  }).length;
  const blocked = state.requests.filter((r) => r.status === "paused" || r.status === "rejected").length;

  return (
    <ViewFrame
      index="01"
      kicker="Arrivée · Espace RH"
      title="Le premier jour commence ici."
      intro="Une seule saisie lance tout le flux : l’IT prépare, le manager accueille."
      lede={
        <>
          <div className="figures">
            <Figure value={soon}>arrivée{soon > 1 ? "s" : ""} dans les 14 prochains jours</Figure>
            <Figure value={blocked} tone={blocked ? "block" : undefined}>
              demande{blocked > 1 ? "s" : ""} bloquée{blocked > 1 ? "s" : ""}
            </Figure>
          </div>
          <h2 className="lede-label">Arrivées par site</h2>
          <SiteMap items={state.requests} selected={site} onSelect={setSite} noun="arrivée" />
        </>
      }
    >
      <section className="sheet" aria-labelledby="hr-form-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            A
          </span>
          <div>
            <h2 id="hr-form-title">Soumettre une arrivée</h2>
            <p className="sheet-sub">
              Prochain numéro <span className="mono">ARR-{state.seq.arr + 1}</span> · les champs marqués{" "}
              <span aria-hidden="true">*</span>
              <span className="sr-only">d’un astérisque</span> sont obligatoires.
            </p>
          </div>
        </header>

        <form ref={formRef} onSubmit={submit} noValidate>
          <ErrorSummary errors={errors} labels={LABELS} idPrefix="rh-" />
          <div className="fields">
            <Field id="rh-name" label="Nom complet" required error={errors.name}>
              <input {...fieldProps("rh-name", errors.name)} aria-required="true" autoComplete="off" placeholder="Ex. Camille Martin" value={form.name} onChange={set("name")} />
            </Field>
            <Field id="rh-title" label="Poste" required error={errors.title}>
              <input {...fieldProps("rh-title", errors.title)} aria-required="true" placeholder="Ex. Ingénieure projet" value={form.title} onChange={set("title")} />
            </Field>
            <Field id="rh-startDate" label="Date d’arrivée" required error={errors.startDate}>
              <input {...fieldProps("rh-startDate", errors.startDate)} aria-required="true" type="date" min={today} value={form.startDate} onChange={set("startDate")} />
            </Field>
            <Field id="rh-site" label="Site d’arrivée">
              <select {...fieldProps("rh-site")} value={form.site} onChange={set("site")}>
                {SITES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.city} ({s.country}) · {utcOffset(s.tz)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="rh-managerId" label="Manager" required error={errors.managerId}>
              <select {...fieldProps("rh-managerId", errors.managerId)} aria-required="true" value={form.managerId} onChange={set("managerId")}>
                <option value="">Sélectionner…</option>
                {MANAGERS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.team}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="rh-equipment" label="Matériel requis">
              <select {...fieldProps("rh-equipment")} value={form.equipment} onChange={set("equipment")}>
                {EQUIPMENT.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            <Fieldset id="rh-accesses" legend="Accès à ouvrir" required error={errors.accesses} className="full">
              <div className="chips">
                {ACCESSES.map((a) => (
                  <label key={a} className="chip-check">
                    <input type="checkbox" checked={form.accesses.includes(a)} onChange={() => toggleAccess(a)} />
                    <span>{a}</span>
                  </label>
                ))}
              </div>
            </Fieldset>
            <Field id="rh-notes" label="Note pour l’IT (optionnel)" className="full" hint="Ex. double écran, logiciel spécifique.">
              <textarea {...fieldProps("rh-notes", null, true)} rows={2} value={form.notes} onChange={set("notes")} />
            </Field>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit">
              Lancer le flux <Icon name="arrowRight" size={16} />
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setForm(EMPTY);
                setErrors({});
              }}
            >
              Effacer
            </button>
          </div>
        </form>
      </section>

      <section className="sheet" aria-labelledby="hr-track-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            B
          </span>
          <div>
            <h2 id="hr-track-title">Parcours en cours</h2>
            <p className="sheet-sub">
              {site ? (
                <>
                  Filtré sur {siteById(site).city} ·{" "}
                  <button type="button" className="link-btn dark" onClick={() => setSite(null)}>
                    retirer le filtre
                  </button>
                </>
              ) : (
                "Tous les sites"
              )}
            </p>
          </div>
        </header>

        <div className="segmented" role="group" aria-label="Filtrer les demandes">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
              <span className="seg-count">{state.requests.filter((r) => matches(f.id, r.status) && (!site || r.site === site)).length}</span>
            </button>
          ))}
        </div>

        <div className="split">
          {list.length === 0 ? (
            <p className="empty">Aucune demande pour ce filtre.</p>
          ) : (
            <ul className="req-list">
              {list.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    className={`req-row ${selected?.id === r.id ? "is-selected" : ""}`}
                    aria-pressed={selected?.id === r.id}
                    onClick={() => setSelectedId(r.id)}
                  >
                    <span className="req-main">
                      <b>{r.name}</b>
                      <small>
                        <span className="mono">{r.id}</span> · {siteById(r.site).city} · {relativeDays(diffDays(today, r.startDate))}
                      </small>
                    </span>
                    <StatusBadge status={r.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {selected && (
            <div className="detail">
              <h3 className="detail-title">{selected.name}</h3>
              <p className="detail-sub">
                {selected.title} · {siteById(selected.site).city} · {formatDate(selected.startDate)} · {managerById(selected.managerId)?.name}
              </p>
              <RequestTimeline key={`${selected.id}-${selected.status}`} request={selected} />
            </div>
          )}
        </div>
      </section>
    </ViewFrame>
  );
}
