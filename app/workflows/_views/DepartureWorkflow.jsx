"use client";

import { useRef, useState } from "react";
import { departurePhase, departureSchedule, dueReminders, useWorkflowStore } from "../_lib/store";
import { FOLLOW_OPTIONS, MANAGERS, REMINDER_DAYS, RETENTION, SITES, USERS, managerById, siteById } from "../_lib/seed";
import { diffDays, formatDate, relativeDays, todayISO } from "../_lib/dates";
import { isEmail } from "../_lib/people";
import Field, { ErrorSummary, Fieldset, fieldProps } from "../_components/Field";
import StatusBadge from "../_components/StatusBadge";
import ViewFrame, { Figure } from "../_components/ViewFrame";
import { useAnnounce } from "../_components/Announcer";
import Icon from "../_components/Icon";

const EMPTY = {
  name: "",
  title: "",
  site: "lille",
  lastDay: "",
  managerId: "",
  delegate: "",
  followDays: 30,
  autoReply: true,
  retention: "standard",
  reminder: true,
};

const LABELS = { name: "Collaborateur", lastDay: "Dernier jour", managerId: "Manager", delegate: "Délégation e-mail" };

function validate(f) {
  const e = {};
  if (f.name.trim().split(/\s+/).length < 2) e.name = "Indiquez le prénom et le nom.";
  if (!f.lastDay) e.lastDay = "Choisissez le dernier jour.";
  else if (f.lastDay < todayISO()) e.lastDay = "La date ne peut pas être passée.";
  if (!f.managerId) e.managerId = "Sélectionnez le manager.";
  if (!isEmail(f.delegate)) e.delegate = "Saisissez une adresse e-mail valide.";
  return e;
}

export default function DepartureWorkflow() {
  const { state, dispatch } = useWorkflowStore();
  const announce = useAnnounce();
  const formRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [confirmClose, setConfirmClose] = useState(null);

  const today = todayISO();
  const preview = departureSchedule({ ...form, lastDay: form.lastDay || null });
  const reminders = dueReminders(state.departures, today);
  const active = state.departures.filter((d) => departurePhase(d, today) !== "closed");
  const employees = state.requests.filter((r) => r.status === "confirmed").map((r) => r.name);

  const set = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: value };
      // Délégation pré-remplie avec l'adresse du manager tant qu'elle n'a pas été modifiée à la main.
      if (key === "managerId") {
        const prev = managerById(f.managerId)?.email ?? "";
        if (!f.delegate || f.delegate === prev) next.delegate = managerById(value)?.email ?? "";
      }
      return next;
    });
    setErrors((prev) => {
      if (!prev[key] && !(key === "managerId" && prev.delegate)) return prev;
      const n = { ...prev };
      delete n[key];
      if (key === "managerId") delete n.delegate;
      return n;
    });
  };

  function submit(e) {
    e.preventDefault();
    const next = validate(form);
    setErrors(next);
    const keys = Object.keys(next);
    if (keys.length) {
      announce(`Le formulaire contient ${keys.length} erreur${keys.length > 1 ? "s" : ""}.`, "warn");
      formRef.current.querySelector(`#dep-${keys[0]}`)?.focus();
      return;
    }
    const id = `DEP-${state.seq.dep + 1}`;
    dispatch({
      type: "departure/create",
      data: { ...form, name: form.name.trim(), title: form.title.trim(), followDays: Number(form.followDays), delegate: form.delegate.trim() },
      by: USERS.depart.name,
    });
    announce(
      `Départ ${id} planifié pour ${form.name.trim()}. Fermeture du compte le ${formatDate(preview.closure)}${
        form.reminder ? `, rappel le ${formatDate(preview.reminder)}` : ""
      }.`,
    );
    setForm(EMPTY);
  }

  function update(dep, patch, label, message, tone = "success") {
    dispatch({ type: "departure/update", id: dep.id, patch, label, by: USERS.depart.name });
    announce(message, tone);
  }

  const extend = (dep) =>
    update(
      dep,
      { retention: "long", reminderAck: false },
      "Conservation prolongée à 1 an",
      `${dep.name} : conservation prolongée. Nouvelle fermeture le ${formatDate(departureSchedule({ ...dep, retention: "long" }).closure)}.`,
    );

  // Positions sur la ligne d'échéances (0–100 %), proportionnelles au temps.
  const span = preview ? Math.max(1, diffDays(preview.lastDay, preview.closure)) : 1;
  const pos = (iso) => (preview ? (diffDays(preview.lastDay, iso) / span) * 100 : 0);

  return (
    <ViewFrame
      index="04"
      kicker="Sortie · Départs"
      title="Le dernier jour mérite un flux propre."
      intro="Délégation de la boîte mail, conservation des données, rappel avant fermeture : rien ne se perd."
      lede={
        <>
          <div className="figures">
            <Figure value={active.length}>départ{active.length > 1 ? "s" : ""} suivi{active.length > 1 ? "s" : ""}</Figure>
            <Figure value={reminders.length} tone={reminders.length ? "block" : undefined}>
              fermeture{reminders.length > 1 ? "s" : ""} dans moins de {REMINDER_DAYS} jours
            </Figure>
          </div>

          <section className="lede-reminders" id="flow-reminders" aria-labelledby="reminders-title" tabIndex={-1}>
            <h2 id="reminders-title" className="lede-label">
              Rappels avant fermeture
            </h2>
            {reminders.length === 0 ? (
              <p className="lede-quiet">Aucun rappel en attente. Les rappels apparaissent ici {REMINDER_DAYS} jours avant chaque fermeture.</p>
            ) : (
              <ul>
                {reminders.map(({ dep, daysLeft }) => (
                  <li key={dep.id} className="reminder">
                    <p>
                      <span className="reminder-flag">Fermeture {relativeDays(daysLeft)}</span>
                      <b>{dep.name}</b>
                      <small>
                        {formatDate(departureSchedule(dep).closure)} · conservation {RETENTION[dep.retention].label.toLowerCase()}
                      </small>
                    </p>
                    <div className="reminder-actions">
                      {dep.retention === "standard" && (
                        <button type="button" className="btn btn-sm btn-on-dark" onClick={() => extend(dep)}>
                          Prolonger à 1 an
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-on-dark-ghost"
                        onClick={() => update(dep, { reminderAck: true }, "Rappel pris en compte", `Rappel pour ${dep.name} pris en compte.`)}
                      >
                        Pris en compte
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      }
    >
      <section className="sheet" aria-labelledby="dep-form-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            A
          </span>
          <div>
            <h2 id="dep-form-title">Planifier un départ</h2>
            <p className="sheet-sub">
              Prochain numéro <span className="mono">DEP-{state.seq.dep + 1}</span>
            </p>
          </div>
        </header>

        <form ref={formRef} onSubmit={submit} noValidate>
          <ErrorSummary errors={errors} labels={LABELS} idPrefix="dep-" />
          <div className="fields">
            <Field id="dep-name" label="Collaborateur" required error={errors.name}>
              <input {...fieldProps("dep-name", errors.name)} aria-required="true" list="dep-employees" autoComplete="off" placeholder="Ex. Thomas Girard" value={form.name} onChange={set("name")} />
              <datalist id="dep-employees">
                {employees.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </Field>
            <Field id="dep-lastDay" label="Dernier jour" required error={errors.lastDay}>
              <input {...fieldProps("dep-lastDay", errors.lastDay)} aria-required="true" type="date" min={today} value={form.lastDay} onChange={set("lastDay")} />
            </Field>
            <Field id="dep-title" label="Poste (optionnel)">
              <input {...fieldProps("dep-title")} value={form.title} onChange={set("title")} placeholder="Ex. Responsable méthodes" />
            </Field>
            <Field id="dep-site" label="Site">
              <select {...fieldProps("dep-site")} value={form.site} onChange={set("site")}>
                {SITES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.city} ({s.country})
                  </option>
                ))}
              </select>
            </Field>
            <Field id="dep-managerId" label="Manager" required error={errors.managerId} className="full">
              <select {...fieldProps("dep-managerId", errors.managerId)} aria-required="true" value={form.managerId} onChange={set("managerId")}>
                <option value="">Sélectionner…</option>
                {MANAGERS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {m.team}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <h3 className="form-section">
            <Icon name="mail" size={18} /> Délégation e-mail
          </h3>
          <div className="fields">
            <Field id="dep-delegate" label="Déléguer la boîte mail à" required error={errors.delegate} hint="Pré-rempli avec l’adresse du manager." className="full">
              <input {...fieldProps("dep-delegate", errors.delegate, true)} aria-required="true" type="email" autoComplete="off" placeholder="nom@flaktgroup.com" value={form.delegate} onChange={set("delegate")} />
            </Field>
            <Fieldset id="dep-followDays" legend="Durée de la délégation" className="full">
              <div className="radio-pills">
                {FOLLOW_OPTIONS.map((d) => (
                  <label key={d}>
                    <input type="radio" name="dep-followDays" value={d} checked={Number(form.followDays) === d} onChange={set("followDays")} />
                    <span>{d} jours</span>
                  </label>
                ))}
              </div>
            </Fieldset>
            <label className="check-row full">
              <input type="checkbox" checked={form.autoReply} onChange={set("autoReply")} />
              <span>Réponse automatique indiquant le nouveau contact</span>
            </label>
          </div>

          <h3 className="form-section">
            <Icon name="archive" size={18} /> Conservation des données
          </h3>
          <Fieldset id="dep-retention" legend="Durée de conservation" className="sr-legend">
            <div className="option-cards">
              {Object.entries(RETENTION).map(([key, r]) => (
                <label key={key} className="option-card">
                  <input type="radio" name="dep-retention" value={key} checked={form.retention === key} onChange={set("retention")} />
                  <span className="option-body">
                    <b>
                      {r.label} <em>{r.duration}</em>
                    </b>
                    <small>{r.hint}</small>
                  </span>
                </label>
              ))}
            </div>
          </Fieldset>

          <label className="check-row reminder-toggle">
            <input type="checkbox" checked={form.reminder} onChange={set("reminder")} aria-describedby="reminder-hint" />
            <span>
              <b>Rappel {REMINDER_DAYS} jours avant la fermeture</b>
              <small id="reminder-hint">Le rappel apparaît dans la cloche et dans la colonne de gauche de cet espace.</small>
            </span>
          </label>

          <div className="timeline-h" aria-live="polite">
            <p className="mini-label">Échéancier</p>
            {!preview ? (
              <p className="hint">Choisissez le dernier jour pour tracer les échéances.</p>
            ) : (
              <>
                <div className="th-track" aria-hidden="true">
                  <span className="th-follow" style={{ width: `${pos(preview.followEnd)}%` }} />
                  {form.reminder && <span className="th-mark th-reminder" style={{ left: `${pos(preview.reminder)}%` }} />}
                  <span className="th-mark th-start" style={{ left: "0%" }} />
                  <span className="th-mark th-end" style={{ left: "100%" }} />
                </div>
                <ol className="th-legend">
                  <li>
                    <b>Dernier jour</b> {formatDate(preview.lastDay)}
                  </li>
                  <li>
                    <b>Fin de délégation</b> {formatDate(preview.followEnd)}
                  </li>
                  {form.reminder && (
                    <li>
                      <b>Rappel</b> {formatDate(preview.reminder)}
                    </li>
                  )}
                  <li>
                    <b>Fermeture</b> {formatDate(preview.closure)} · {RETENTION[form.retention].duration}
                  </li>
                </ol>
              </>
            )}
          </div>

          <div className="form-actions">
            <button className="btn btn-primary" type="submit">
              Planifier le départ <Icon name="arrowRight" size={16} />
            </button>
          </div>
        </form>
      </section>

      <section className="sheet" aria-labelledby="dep-list-title">
        <header className="sheet-head">
          <span className="sheet-n" aria-hidden="true">
            B
          </span>
          <div>
            <h2 id="dep-list-title">Départs suivis</h2>
          </div>
        </header>
        <div className="table-wrap" tabIndex={0} role="region" aria-labelledby="dep-list-title">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Collaborateur</th>
                <th scope="col">Dernier jour</th>
                <th scope="col">Délégation</th>
                <th scope="col">Conservation</th>
                <th scope="col">Fermeture</th>
                <th scope="col">État</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {state.departures.map((d) => {
                const s = departureSchedule(d);
                const phase = departurePhase(d, today);
                return (
                  <tr key={d.id}>
                    <th scope="row">
                      <b>{d.name}</b>
                      <small>
                        <span className="mono">{d.id}</span> · {siteById(d.site).city}
                      </small>
                    </th>
                    <td>{formatDate(d.lastDay)}</td>
                    <td>
                      <span className="mono small">{d.delegate}</span>
                      <small>
                        {d.followDays} j · jusqu’au {formatDate(s.followEnd)}
                      </small>
                    </td>
                    <td>
                      {RETENTION[d.retention].label}
                      <small>{RETENTION[d.retention].duration}</small>
                    </td>
                    <td>
                      {formatDate(s.closure)}
                      {phase !== "closed" && <small>{relativeDays(diffDays(today, s.closure))}</small>}
                      {d.reminder && phase !== "closed" && (
                        <small>
                          Rappel {formatDate(s.reminder)}
                          {d.reminderAck && " · pris en compte"}
                        </small>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={phase} />
                    </td>
                    <td className="row-actions">
                      {phase !== "closed" && d.retention === "standard" && (
                        <button type="button" className="btn btn-sm btn-ghost" aria-label={`Prolonger la conservation de ${d.name} à 1 an`} onClick={() => extend(d)}>
                          Prolonger
                        </button>
                      )}
                      {phase !== "closed" &&
                        (confirmClose === d.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              autoFocus
                              onClick={() => {
                                update(d, { status: "closed" }, "Compte fermé", `Compte de ${d.name} fermé.`);
                                setConfirmClose(null);
                              }}
                            >
                              Confirmer la fermeture
                            </button>
                            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirmClose(null)}>
                              Annuler
                            </button>
                          </>
                        ) : (
                          <button type="button" className="btn btn-sm btn-ghost" aria-label={`Fermer le compte de ${d.name}`} onClick={() => setConfirmClose(d.id)}>
                            Fermer
                          </button>
                        ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </ViewFrame>
  );
}
