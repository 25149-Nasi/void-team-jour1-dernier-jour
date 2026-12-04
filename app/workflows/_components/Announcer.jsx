"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { buzz, playChime } from "../_lib/feedback";
import Icon from "./Icon";
import { useLangue } from "../_lib/i18n";

const AnnounceContext = createContext(() => {});
const SensoryContext = createContext({ enabled: false, setEnabled: () => {} });
const SENSORY_KEY = "flow-sensory";

/**
 * Région live unique : chaque message est lu par les lecteurs d'écran
 * (aria-live="polite") et affiché sous forme de note visuelle refermable.
 * Le son et la vibration (facultatifs, désactivés par défaut) ne font que
 * doubler ce message : ils ne sont jamais le seul signal.
 */
export function AnnouncerProvider({ children }) {
  const { t } = useLangue();
  const [toasts, setToasts] = useState([]);
  const [sensory, setSensory] = useState(false);
  const sensoryRef = useRef(false);
  const charge = useRef(false);
  const counter = useRef(0);

  // Préférence relue après le montage (le serveur pré-rend toujours « désactivé »).
  useEffect(() => {
    let actif = false;
    try {
      actif = localStorage.getItem(SENSORY_KEY) === "1";
    } catch {
      /* stockage indisponible */
    }
    charge.current = true;
    sensoryRef.current = actif;
    if (actif) setSensory(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);

  useEffect(() => {
    sensoryRef.current = sensory;
    if (!charge.current) return;
    try {
      localStorage.setItem(SENSORY_KEY, sensory ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [sensory]);

  const dismiss = useCallback((id) => setToasts((liste) => liste.filter((x) => x.id !== id)), []);

  const announce = useCallback(
    (message, tone = "success") => {
      const id = ++counter.current;
      setToasts((liste) => [...liste.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), 8000);
      if (tone === "success" && sensoryRef.current) {
        playChime();
        buzz();
      }
    },
    [dismiss],
  );

  return (
    <SensoryContext.Provider value={{ enabled: sensory, setEnabled: setSensory }}>
      <AnnounceContext.Provider value={announce}>
        {children}
        <div className="toasts" role="status" aria-live="polite" aria-atomic="false">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast toast-${toast.tone}`}>
              <Icon name={toast.tone === "warn" ? "alert" : toast.tone === "info" ? "info" : "check"} size={18} />
              <span>{toast.message}</span>
              <button type="button" className="toast-close" onClick={() => dismiss(toast.id)} aria-label={t("commun.fermerMessage")}>
                <Icon name="x" size={14} />
              </button>
            </div>
          ))}
        </div>
      </AnnounceContext.Provider>
    </SensoryContext.Provider>
  );
}

export const useAnnounce = () => useContext(AnnounceContext);
export const useSensory = () => useContext(SensoryContext);
