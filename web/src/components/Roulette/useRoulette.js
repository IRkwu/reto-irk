import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";

export function useRoulette({ kind, onRoll, onAssign, onBusyChange }) {
  const { t } = useI18n();
  const [spin, setSpin] = useState(null);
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

  function changePhase(next) {
    setPhase(next);
    onBusyChange(["rolling", "assigning"].includes(next));
  }

  async function roll() {
    const again = Boolean(result);
    setError("");
    setResult(null);
    changePhase("rolling");
    try {
      setSpin({ [kind]: await onRoll(), again });
    } catch (err) {
      setError(err.message || t("roulette.rollError"));
      setSpin(null);
      setResetCount((count) => count + 1);
      changePhase("ready");
    }
  }

  function land(item) {
    setResult(item);
    changePhase("landed");
  }

  async function assign() {
    setError("");
    changePhase("assigning");
    try {
      await onAssign(result);
    } catch (err) {
      setError(err.message || t("roulette.assignError"));
      changePhase("landed");
    }
  }

  return {
    spin,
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
