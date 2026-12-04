"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { buzz, playChime } from "../_lib/feedback";
import Icon from "./Icon";

const AnnounceContext = createContext(() => {});
const SensoryContext = createContext({ enabled: false, setEnabled: () => {} });
const SENSORY_KEY = "flow-sensory";

/**
 * Région live unique : chaque message est lu par les lecteurs d'écran
 * et affiché sous forme de note visuelle. Le son et la vibration
 * (facultatifs, désactivés par défaut) ne font que doubler ce message.
 */
export function AnnouncerProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [sensory, setSensory] = useState(() => {
    if (typeof window === "undefined") return false; // prérendu serveur
    try {
      return localStorage.getItem(SENSORY_KEY) === "1";
    } catch {
      return false;
    }
  });
  const sensoryRef = useRef(sensory);
  const counter = useRef(0);

  useEffect(() => {
    sensoryRef.current = sensory;
    try {
      localStorage.setItem(SENSORY_KEY, sensory ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [sensory]);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const announce = useCallback(
    (message, tone = "success") => {
      const id = ++counter.current;
      setToasts((t) => [...t.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), 6500);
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
          {toasts.map((t) => (
            <div key={t.id} className={`toast toast-${t.tone}`}>
              <Icon name={t.tone === "warn" ? "alert" : t.tone === "info" ? "info" : "check"} size={18} />
              <span>{t.message}</span>
              <button type="button" className="toast-close" onClick={() => dismiss(t.id)} aria-label="Fermer la notification">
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
