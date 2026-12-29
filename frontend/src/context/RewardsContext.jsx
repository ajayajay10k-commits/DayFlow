import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useApp } from "./AppContext";
import { API_REQUEST_TIMEOUT, apiAvailable, apiRequest } from "../services/api";

const RewardsContext = createContext(null);
export const pendingInviteKey = "dayflow-pending-invite";
const post = (path, body = {}) => apiRequest("/rewards/" + path, {
  method: "POST", body: JSON.stringify(body), timeout: API_REQUEST_TIMEOUT,
});

export function RewardsProvider({ children }) {
  const { user, isGuest } = useApp();
  const [rewards, setRewards] = useState(null);
  const [error, setError] = useState("");
  const timer = useRef(null);
  const sequence = useRef(0);
  const enabled = Boolean(user?.id && !isGuest && apiAvailable());
  const refresh = useCallback(async () => {
    if (!enabled) return;
    const request = ++sequence.current;
    try {
      const data = await post("sync");
      if (request === sequence.current) { setRewards(data); setError(""); }
    } catch (e) {
      if (request === sequence.current) setError(e.message);
    }
  }, [enabled, user?.id]);

  useEffect(() => {
    setRewards(null);
    setError("");
    if (!enabled) return;
    let active = true;
    const start = async () => {
      let code;
      try { code = sessionStorage.getItem(pendingInviteKey); } catch {}
      if (code) {
        try {
          await post("referral", { code });
          sessionStorage.removeItem(pendingInviteKey);
        } catch (e) {
          if (e.status && e.status < 500) {
            sessionStorage.removeItem(pendingInviteKey);
            if (active) setError(e.message);
          }
        }
      }
      if (active) await refresh();
    };
    void start();
    const changed = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void refresh(), 1200);
    };
    window.addEventListener("dayflow-habit-saved", changed);
    const interval = setInterval(() => void refresh(), 60 * 60 * 1000);
    return () => {
      active = false; sequence.current++;
      clearTimeout(timer.current); clearInterval(interval);
      window.removeEventListener("dayflow-habit-saved", changed);
    };
  }, [enabled, refresh]);

  useEffect(() => {
    const root = document.documentElement;
    for (const type of ["theme", "frame", "background", "badge"]) {
      if (rewards?.equipped?.[type]) root.dataset["reward" + type[0].toUpperCase() + type.slice(1)] = rewards.equipped[type];
    }
    return () => {
      for (const type of ["Theme", "Frame", "Background", "Badge"]) delete root.dataset["reward" + type];
    };
  }, [rewards?.equipped]);

  const action = useCallback(async (path, body) => {
    if (!enabled) throw new Error("Sign in to use rewards.");
    const request = ++sequence.current;
    const data = await post(path, body);
    if (request === sequence.current) { setRewards(data); setError(""); }
    return data;
  }, [enabled]);
  return <RewardsContext.Provider value={{ rewards, error, enabled, refresh, action }}>{children}</RewardsContext.Provider>;
}
export function useRewards() { return useContext(RewardsContext); }
