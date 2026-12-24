import { useCallback, useEffect, useRef, useState } from "react";

const LEAVE_MS = 280;
const LIVES_MS = 4500;

export function useAlertQueue() {
  const [alerts, setAlerts] = useState([]);
  const [lives, setLives] = useState();
  const nextKeyRef = useRef(1);
  const timersRef = useRef(new Set());
  const livesTimerRef = useRef(null);

  const clear = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current.clear();
    window.clearTimeout(livesTimerRef.current);
    setAlerts([]);
    setLives(undefined);
  }, []);

  useEffect(() => clear, [clear]);

  const later = useCallback((callback, delay) => {
    const timer = window.setTimeout(() => {
      timersRef.current.delete(timer);
      callback();
    }, delay);
    timersRef.current.add(timer);
  }, []);

  const show = useCallback(
    (events, own) => {
      events
        .filter((event) => own.kinds[event.event_type])
        .forEach((event) => {
          const key = nextKeyRef.current;
          nextKeyRef.current += 1;
          const life = own.seconds * 1000;

          setAlerts((current) => [{ key, event, leaving: false }, ...current].slice(0, own.max));
          later(
            () =>
              setAlerts((current) =>
                current.map((alert) => (alert.key === key ? { ...alert, leaving: true } : alert))
              ),
            life - LEAVE_MS
          );
          later(() => setAlerts((current) => current.filter((alert) => alert.key !== key)), life);
        });
    },
    [later]
  );

  const showLives = useCallback((value) => {
    window.clearTimeout(livesTimerRef.current);
    setLives(value);
    livesTimerRef.current = window.setTimeout(() => setLives(undefined), LIVES_MS);
  }, []);

  return { alerts, lives, show, showLives, clear };
}
