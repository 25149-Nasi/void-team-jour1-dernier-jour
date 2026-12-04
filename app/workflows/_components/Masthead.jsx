"use client";

import { useRouter } from "next/navigation";
import { VIEWS, viewById } from "../_lib/views";
import { PRODUCT } from "../_lib/seed";
import { useSensory } from "./Announcer";
import FlowRail from "./FlowRail";
import Icon from "./Icon";

export default function Masthead({ view, counts, user, reminders, onShowReminders, onReset }) {
  const router = useRouter();
  const { enabled, setEnabled } = useSensory();

  return (
    <header className="masthead">
      <div className="mast-top">
        <p className="wordmark">
          <span className="wm-name">{PRODUCT.name}</span>
          <span className="wm-slash" aria-hidden="true">
            /
          </span>
          <span className="wm-tag">{PRODUCT.tagline}</span>
        </p>

        <div className="mast-controls">
          <div className="ctl">
            <label htmlFor="flow-role-select">Rôle</label>
            <select id="flow-role-select" value={view} onChange={(e) => router.push(viewById(e.target.value).href)}>
              {VIEWS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.role} — {v.stage}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-describedby="flow-sensory-hint"
            className="switch"
            onClick={() => setEnabled(!enabled)}
          >
            <span className="switch-track" aria-hidden="true">
              <span className="switch-thumb" />
            </span>
            <span className="switch-label">Son &amp; vibration</span>
          </button>
          <span id="flow-sensory-hint" className="sr-only">
            Son discret et vibration après une action réussie. Chaque action reste aussi confirmée par un message.
          </span>

          <button
            type="button"
            className={`icon-btn ${reminders ? "is-block" : ""}`}
            onClick={onShowReminders}
            aria-label={reminders ? `${reminders} rappel${reminders > 1 ? "s" : ""} de fermeture à traiter` : "Aucun rappel de fermeture"}
          >
            <Icon name="bell" size={18} />
            {reminders > 0 && (
              <span className="icon-btn-count" aria-hidden="true">
                {reminders}
              </span>
            )}
          </button>

          <button type="button" className="icon-btn" onClick={onReset} aria-label="Réinitialiser les données de démonstration">
            <Icon name="reset" size={18} />
          </button>

          <p className="session">
            <span className="sr-only">Session : </span>
            {user.name}
            <small>{user.role}</small>
          </p>
        </div>
      </div>

      <FlowRail view={view} counts={counts} />
    </header>
  );
}
