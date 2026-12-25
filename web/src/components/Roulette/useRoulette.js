import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";

export function useRoulette({ onRoll, onAssign }) {
  const { t } = useI18n();
  const [spin, setSpin] = useState(null);
  const [rolledLists, setRolledLists] = useState(null);
  const [phase, setPhase] = useState("ready");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [resetCount, setResetCount] = useState(0);
  const assignButtonRef = useRef(null);
  const spinButtonRef = useRef(null);

  useEffect(() => {
    if (phase === "landed") {
      assignButtonRef.current.focus({ preventScroll: true });
    }
  }, [phase]);

  useEffect(() => {
    if (resetCount) {
      spinButtonRef.current.focus({ preventScroll: true });
    }
  }, [resetCount]);

  async function roll() {
    const again = Boolean(result);
    setError("");
    setResult(null);
    setPhase("rolling");
    try {
      const { result: item, pool, zones } = await onRoll();
      setRolledLists({ pool, zones });
      setSpin({ item, pool, again });
    } catch (err) {
      setError(err.message || t("roulette.rollError"));
      setSpin(null);
      setResetCount((count) => count + 1);
      setPhase("ready");
    }
  }

  function land(item) {
    setResult(item);
    setPhase("landed");
  }

  async function assign() {
    setError("");
    setPhase("assigning");
    try {
      await onAssign(result);
    } catch (err) {
      setError(err.message || t("roulette.assignError"));
      setPhase("landed");
    }
  }

  return {
    spin,
    rolledLists,
    phase,
    result,
    error,
    resetCount,
    isWorking: ["rolling", "assigning"].includes(phase),
    assignButtonRef,
    spinButtonRef,
    roll,
    land,
    assign,
  };
}
