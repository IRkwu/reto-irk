import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import ChooserDialog from "../../components/Expedition/ChooserDialog.jsx";
import ConfirmPanel from "../../components/Expedition/ConfirmPanel.jsx";
import DinoOption from "../../components/Expedition/DinoOption.jsx";
import EndRunDialog from "../../components/Expedition/EndRunDialog.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import RunHeading from "../../components/Expedition/RunHeading.jsx";
import Squad from "../../components/Expedition/Squad.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import ZoneText from "../../components/Expedition/ZoneText.jsx";
import { useNotifications } from "../../components/Notifications";
import RouletteDialog from "../../components/Roulette/RouletteDialog.jsx";
import { useLatestLoad } from "../../hooks/useLatestLoad";
import { useStaleRequestGuard } from "../../hooks/useStaleRequestGuard";
import { useI18n } from "../../i18n";
import { assignmentService } from "../../services/assignmentService";
import { loadMapRelations } from "../../services/catalogRelations.js";
import {
  challengePlayerService,
  challengeService,
} from "../../services/challengeService";
import { mapService } from "../../services/mapService";
import { rouletteService } from "../../services/rouletteService";
import { restoreFocus } from "../../utils/focus.js";
import { byName } from "../../utils/listing.js";
import {
  assignmentsOf,
  isAvailableInGame,
  MAX_DINOS_PER_PLAYER,
  progressOf,
  startIssue,
} from "../../utils/records.js";
import { shouldConfirmDangerousActions } from "../../utils/settings";
import { freeZones } from "../../utils/zones.js";
import AssignmentTools from "./AssignmentTools.jsx";
import RenameDialog from "./RenameDialog.jsx";

const EDITABLE_STATUSES = ["draft", "active"];

function withItem(set, item) {
  return new Set(set).add(item);
}

function withoutItem(set, item) {
  const remaining = new Set(set);
  remaining.delete(item);
  return remaining;
}

export default function ChallengeEditorPage() {
  const { challengeId } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { success, error: notifyError } = useNotifications();
  const [record, setRecord] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [chooser, setChooser] = useState(null);
  const [pendingDinos, setPendingDinos] = useState(() => new Map());
  const [savingZoneIds, setSavingZoneIds] = useState(() => new Set());
  const [busyAssignmentIds, setBusyAssignmentIds] = useState(() => new Set());
  const [renaming, setRenaming] = useState(false);
  const [cancelTrigger, setCancelTrigger] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [ending, setEnding] = useState(false);
  const [roulette, setRoulette] = useState(null);
  const [rollingIds, setRollingIds] = useState(() => new Set());
  const returnFocusRef = useRef(null);
  const { nextRequestId, isCurrentRequest } = useStaleRequestGuard();

  const fetchRecord = useCallback(async () => {
    const [challenge, participants, assignments] = await Promise.all([
      challengeService.get(challengeId),
      challengePlayerService.list(challengeId),
      assignmentService.list(challengeId),
    ]);
    const [map, { zones, dinos }] = await Promise.all([
      mapService.get(challenge.map_id),
      loadMapRelations(challenge.map_id),
    ]);

    return {
      challenge,
      participants: participants.sort((a, b) => a.position - b.position),
      assignments,
      map,
      zones,
      dinos,
    };
  }, [challengeId]);

  const showRecord = useCallback((nextRecord) => {
    setRecord(nextRecord);
    setLoadError(null);
  }, []);

  const showLoadError = useCallback((err) => setLoadError(err.message || ""), []);
  const load = useLatestLoad(fetchRecord, showRecord, showLoadError);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    nextRequestId();
  }, [chooser, renaming, cancelTrigger, leaving, ending, nextRequestId]);

  useEffect(() => {
    const trigger = returnFocusRef.current;

    if (roulette || !trigger) {
      return;
    }
    returnFocusRef.current = null;
    if (document.activeElement === document.body || document.activeElement.disabled) {
      const tools = trigger.closest(".assignmentTools");
      const target = trigger.disabled ? tools?.querySelector("button:enabled") : trigger;
      target?.focus({ preventScroll: true });
    }
  }, [record, roulette, pendingDinos]);

  if (record && !EDITABLE_STATUSES.includes(record.challenge.status)) {
    return <Navigate replace to={`/challenges/${challengeId}`} />;
  }

  const challenge = record?.challenge;
  const draft = challenge?.status === "draft";
  const { tamed, total } = progressOf(record?.assignments || []);
  const allTamed = challenge?.status === "active" && total > 0 && tamed === total;
  const compatibleDinos = (record?.dinos || []).filter(
    (dino) => dino.is_active && isAvailableInGame(challenge.game, dino.game)
  );
  const takenDinoIds = new Set([
    ...(record?.assignments || []).map((assignment) => assignment.dino_id),
    ...[...pendingDinos.values()].flat(),
  ]);
  const availableDinos = compatibleDinos.filter((dino) => !takenDinoIds.has(dino.id)).sort(byName);
  const activeZones = (record?.zones || []).filter((zone) => zone.is_active);
  const issue = draft
    ? startIssue(
        record.participants,
        record.assignments,
        new Set(compatibleDinos.map((dino) => dino.id))
      )
    : null;
  const saving =
    leaving || pendingDinos.size > 0 || savingZoneIds.size > 0 || busyAssignmentIds.size > 0;
  const chosen = record?.participants.find(
    (participant) => participant.id === chooser?.participantId
  );

  function openChooser(kind, participant) {
    setChooser({ kind, participantId: participant.id, trigger: document.activeElement });
  }

  async function assignDinos(participant, dinos, trigger) {
    const failed = [];
    setPendingDinos((current) =>
      new Map(current).set(
        participant.id,
        dinos.map((dino) => dino.id)
      )
    );

    for (const dino of dinos) {
      try {
        await assignmentService.create(challengeId, {
          player_id: participant.id,
          dino_id: dino.id,
        });
      } catch (err) {
        failed.push({ dino, message: err.message });
      }
    }
    await load();
    returnFocusRef.current = trigger;
    setPendingDinos((current) => {
      const remaining = new Map(current);
      remaining.delete(participant.id);
      return remaining;
    });

    if (failed.length) {
      notifyError(
        t("editor.assignFailed", {
          names: failed.map(({ dino }) => dino.name).join(", "),
          message: failed[0].message,
        })
      );
    } else {
      const { name } = participant.player;
      success(
        dinos.length === 1
          ? t("editor.assignedOne", { dino: dinos[0].name, player: name })
          : t("editor.assignedMany", { count: dinos.length, player: name })
      );
    }
  }

  async function saveZone(participant, zoneId, trigger) {
    setSavingZoneIds((current) => withItem(current, participant.id));

    try {
      await challengePlayerService.update(challengeId, participant.id, { spawn_zone_id: zoneId });
      await load();
    } catch (err) {
      notifyError(err.message || t("editor.zoneError"));
      await load();
    } finally {
      flushSync(() => setSavingZoneIds((current) => withoutItem(current, participant.id)));
      restoreFocus(trigger);
    }
  }

  async function removeAssignment(assignment) {
    const pending = record.assignments.filter(
      (item) => !item.is_tamed && !busyAssignmentIds.has(item.id)
    );

    if (challenge.status === "active" && pending.length <= 1) {
      success(t("editor.lastPending"));
      return;
    }

    const trigger = document.activeElement;
    setBusyAssignmentIds((current) => withItem(current, assignment.id));

    try {
      await assignmentService.remove(challengeId, assignment.id);
      await load();
      success(t("editor.removed", { dino: assignment.dino.name }));
    } catch (err) {
      notifyError(err.message || t("editor.removeError"));
      await load();
    } finally {
      flushSync(() => setBusyAssignmentIds((current) => withoutItem(current, assignment.id)));
      restoreFocus(trigger);
    }
  }

  async function loadDinoPool(participant, trigger) {
    setRollingIds((current) => withItem(current, participant.id));

    try {
      return await rouletteService.listDinos(challengeId);
    } finally {
      flushSync(() => setRollingIds((current) => withoutItem(current, participant.id)));
      restoreFocus(trigger);
    }
  }

  async function openRoulette(kind, participant) {
    const requestId = nextRequestId();
    const trigger = document.activeElement;

    try {
      const pool =
        kind === "zone"
          ? freeZones(activeZones, record.participants, participant.id)
          : await loadDinoPool(participant, trigger);

      if (!isCurrentRequest(requestId)) {
        return;
      }
      if (pool.length) {
        setRoulette({ kind, participant, pool, trigger });
      } else {
        notifyError(t("editor.noDinosAvailable"));
        returnFocusRef.current = trigger;
        await load();
      }
    } catch (err) {
      if (isCurrentRequest(requestId)) {
        notifyError(err.message || t("roulette.openError"));
        await load();
      }
    }
  }

  async function rollRoulette() {
    const { kind, pool } = roulette;

    if (kind === "zone") {
      return pool[Math.floor(Math.random() * pool.length)];
    }

    try {
      const { dino } = await rouletteService.roll(challengeId);

      if (!pool.some((item) => item.id === dino.id)) {
        throw new Error(t("roulette.listChanged"));
      }
      return dino;
    } catch (err) {
      await load();
      throw err;
    }
  }

  function closeRoulette() {
    returnFocusRef.current = roulette.trigger;
    setRoulette(null);
  }

  async function assignFromRoulette(result) {
    const { kind, participant } = roulette;
    const { name } = participant.player;

    try {
      if (kind === "zone") {
        await challengePlayerService.update(challengeId, participant.id, {
          spawn_zone_id: result.id,
        });
      } else {
        await rouletteService.assign(challengeId, {
          dino_id: result.id,
          player_id: participant.id,
        });
      }
    } finally {
      await load();
    }
    closeRoulette();
    success(
      kind === "zone"
        ? t("editor.zoneAssigned", { name })
        : t("editor.assignedOne", { dino: result.name, player: name })
    );
  }

  async function rename(name) {
    await challengeService.update(challengeId, { name });
    await load();
  }

  async function recover(trigger) {
    await load();
    flushSync(() => setLeaving(false));
    restoreFocus(trigger);
  }

  async function startRun() {
    const trigger = document.activeElement;
    setLeaving(true);

    try {
      await challengeService.start(challengeId);
      navigate(`/challenges/${challengeId}`);
    } catch (err) {
      notifyError(err.message || t("editor.startError"));
      await recover(trigger);
    }
  }

  async function cancelRun(trigger) {
    setCancelTrigger(null);
    setLeaving(true);

    try {
      await challengeService.cancel(challengeId);
      success(t("editor.cancelled"));
      navigate("/");
    } catch (err) {
      notifyError(err.message || t("editor.cancelError"));
      await recover(trigger);
    }
  }

  function requestCancel() {
    const trigger = document.activeElement;

    if (shouldConfirmDangerousActions()) {
      setCancelTrigger(trigger);
      return;
    }

    cancelRun(trigger);
  }

  function showEnding(result) {
    success(t(`endRun.notices.${result}`));
    navigate(`/challenges/${challengeId}`);
  }

  function chooseDinos(dinos) {
    setChooser(null);
    assignDinos(chosen, dinos, chooser.trigger);
  }

  function chooseZone(zone) {
    setChooser(null);
    saveZone(chosen, zone.id, chooser.trigger);
  }

  return (
    <ExpeditionLayout>
      <div className="runTop">
        <Link className="return" to="/">
          <ExpeditionIcon name="back" /> {t("nav.challenges")}
        </Link>
        <b>{t("editor.title")}</b>
        {record ? (
          <div className="actions">
            {draft ? (
              <button type="button" className="cancelRun" disabled={saving} onClick={requestCancel}>
                {t("editor.cancelRun")}
              </button>
            ) : (
              <button
                type="button"
                className="cancelRun"
                disabled={saving}
                onClick={() => setEnding(true)}
              >
                <ExpeditionIcon name="flag" /> {t("endRun.action")}
              </button>
            )}
            {draft ? (
              <button
                type="button"
                className="primary"
                disabled={Boolean(issue) || saving}
                onClick={startRun}
              >
                {t("editor.start")} <ExpeditionIcon name="go" />
              </button>
            ) : (
              <Link className="primary" to={`/challenges/${challengeId}`}>
                {t("challenges.continue")} <ExpeditionIcon name="go" />
              </Link>
            )}
          </div>
        ) : null}
      </div>
      {loadError !== null ? (
        <StateNotice
          kind="error"
          message={loadError || t("play.loadError")}
          actionLabel={t("common.retry")}
          onAction={load}
        />
      ) : null}
      {!record && loadError === null ? <StateNotice kind="loading" /> : null}
      {record ? (
        <>
          <RunHeading
            challenge={challenge}
            map={record.map}
            assignments={record.assignments}
            editing
            onRename={() => setRenaming(true)}
          />
          <div className="runTools">
            <h2>{t("common.players")}</h2>
            <small>{t(issue ? `editor.issues.${issue}` : "editor.autosave")}</small>
          </div>
          <Squad
            participants={record.participants}
            assignments={record.assignments}
            editing
            busyAssignmentIds={
              leaving
                ? new Set(record.assignments.map((assignment) => assignment.id))
                : busyAssignmentIds
            }
            onDrop={removeAssignment}
            renderTools={(participant) => (
              <AssignmentTools
                participant={participant}
                dinoCount={assignmentsOf(record.assignments, participant.id).length}
                hasFreeZones={
                  freeZones(activeZones, record.participants, participant.id).length > 0
                }
                hasAvailableDinos={availableDinos.length > 0}
                allTamed={allTamed}
                zoneBusy={leaving || savingZoneIds.has(participant.id)}
                dinoBusy={leaving || pendingDinos.has(participant.id)}
                dinoRolling={rollingIds.has(participant.id)}
                onChooseZone={() => openChooser("zone", participant)}
                onAssignDinos={() => openChooser("dinos", participant)}
                onRollZone={() => openRoulette("zone", participant)}
                onRollDino={() => openRoulette("dino", participant)}
              />
            )}
          />
        </>
      ) : null}
      {roulette ? (
        <RouletteDialog
          open
          kind={roulette.kind}
          player={roulette.participant.player}
          map={record.map}
          pool={roulette.pool}
          onRoll={rollRoulette}
          onAssign={assignFromRoulette}
          onClose={closeRoulette}
        />
      ) : null}
      {chosen && chooser.kind === "dinos" ? (
        <ChooserDialog
          open
          multiple
          label={t("editor.dinosFor", { name: chosen.player.name })}
          hint={t("editor.searchDino")}
          verb={t("editor.assign")}
          limit={MAX_DINOS_PER_PLAYER - assignmentsOf(record.assignments, chosen.id).length}
          items={availableDinos}
          keywordsOf={(dino) => dino.name}
          renderItem={(dino) => <DinoOption dino={dino} />}
          onChoose={chooseDinos}
          onClose={() => setChooser(null)}
        />
      ) : null}
      {chosen && chooser.kind === "zone" ? (
        <ChooserDialog
          open
          label={t("editor.zoneOf", { name: chosen.player.name })}
          hint={t("editor.searchZone")}
          items={[{ id: null }, ...freeZones(activeZones, record.participants, chosen.id)]}
          selectedId={chosen.spawn_zone_id}
          keywordsOf={(zone) => (zone.id ? zone.name : t("play.noZone"))}
          renderItem={(zone) =>
            zone.id ? (
              <div className="zone">
                <ZoneText name={zone.name} />
              </div>
            ) : (
              t("play.noZone")
            )
          }
          onChoose={chooseZone}
          onClose={() => setChooser(null)}
        />
      ) : null}
      {renaming ? (
        <RenameDialog name={challenge.name} onSave={rename} onClose={() => setRenaming(false)} />
      ) : null}
      {ending ? (
        <EndRunDialog
          challenge={challenge}
          pending={total - tamed}
          onEnded={showEnding}
          onClose={() => setEnding(false)}
        />
      ) : null}
      <ConfirmPanel
        open={Boolean(cancelTrigger)}
        title={t("editor.cancelRun")}
        message={t("editor.cancelMessage", { name: challenge?.name })}
        cancelLabel={t("editor.back")}
        confirmLabel={t("editor.cancelRun")}
        danger
        onConfirm={() => cancelRun(cancelTrigger)}
        onCancel={() => setCancelTrigger(null)}
      />
    </ExpeditionLayout>
  );
}
