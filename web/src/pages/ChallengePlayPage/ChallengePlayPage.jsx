import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Navigate, useParams } from "react-router-dom";
import BackButton from "../../components/Expedition/BackButton.jsx";
import Button from "../../components/Expedition/Button.jsx";
import ConfirmPanel from "../../components/Expedition/ConfirmPanel.jsx";
import EditButton from "../../components/Expedition/EditButton.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import NotFoundNotice from "../../components/Expedition/NotFoundNotice.jsx";
import ObsButton from "../../components/Expedition/ObsButton.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import RunHeading from "../../components/Expedition/RunHeading.jsx";
import RunSkeleton from "../../components/Expedition/RunSkeleton.jsx";
import Squad from "../../components/Expedition/Squad.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useNotifications } from "../../components/Notifications";
import { useWatchedRoulette } from "../../components/Roulette/useWatchedRoulette.js";
import WatchedRoulette from "../../components/Roulette/WatchedRoulette.jsx";
import { useLatestLoad } from "../../hooks/useLatestLoad";
import { useLiveReload } from "../../hooks/useLiveReload";
import { useStaleRequestGuard } from "../../hooks/useStaleRequestGuard";
import { useI18n } from "../../i18n";
import { assignmentService } from "../../services/assignmentService";
import {
  challengePlayerService,
  challengeService,
} from "../../services/challengeService";
import { dinoService } from "../../services/dinoService";
import { gameplayService } from "../../services/gameplayService";
import { mapService } from "../../services/mapService";
import { isMissing } from "../../utils/apiErrors.js";
import { cancelReason, eventKind } from "../../utils/challengeEvents.js";
import { restoreFocus } from "../../utils/focus.js";
import { listAll, newestFirst } from "../../utils/listing.js";
import { statusOf } from "../../utils/records.js";
import ActivitySpotlight from "./ActivitySpotlight.jsx";
import HistoryDialog from "./HistoryDialog.jsx";
import SpotlightSkeleton from "./SpotlightSkeleton.jsx";

const FILTERS = ["all", "pending", "tamed"];

export default function ChallengePlayPage() {
  const { challengeId } = useParams();
  const { t } = useI18n();
  const { success, error: notifyError } = useNotifications();
  const [record, setRecord] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [filter, setFilter] = useState("all");
  const [busyAssignmentIds, setBusyAssignmentIds] = useState(() => new Set());
  const [pendingLives, setPendingLives] = useState(0);
  const [activity, setActivity] = useState({ events: null, error: null });
  const [removedDinos, setRemovedDinos] = useState(() => new Map());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [savingReopen, setSavingReopen] = useState(false);
  const [reopenError, setReopenError] = useState(null);
  const requestedDinoIdsRef = useRef(new Set());
  const { nextRequestId: nextActivityId, isCurrentRequest: isCurrentActivity } =
    useStaleRequestGuard();

  const loadActivity = useCallback(async () => {
    const requestId = nextActivityId();

    try {
      const events = await listAll((query) => gameplayService.listEvents(challengeId, query));

      if (isCurrentActivity(requestId)) {
        setActivity({ events: newestFirst(events), error: null });
      }
    } catch (err) {
      if (isCurrentActivity(requestId)) {
        setActivity((current) => ({ ...current, error: err.message || "" }));
      }
    }
  }, [challengeId, isCurrentActivity, nextActivityId]);

  const fetchRecord = useCallback(async () => {
    const [challenge, participants, assignments] = await Promise.all([
      challengeService.get(challengeId),
      challengePlayerService.list(challengeId),
      assignmentService.list(challengeId),
    ]);
    const map = await mapService.get(challenge.map_id);

    return {
      challenge,
      participants: participants.sort((a, b) => a.position - b.position),
      assignments,
      map,
    };
  }, [challengeId]);

  const showRecord = useCallback((nextRecord) => {
    setRecord(nextRecord);
    setLoadError(null);
    if (nextRecord.challenge.status === "active") {
      setReopening(false);
    }
    return nextRecord.challenge;
  }, []);

  const showLoadError = useCallback((err) => setLoadError(err), []);
  const loadRecord = useLatestLoad(fetchRecord, showRecord, showLoadError);

  const loadAll = useCallback(() => {
    loadActivity();
    return loadRecord();
  }, [loadActivity, loadRecord]);
  const { reload: load, reloadSoon: loadSoon } = useLiveReload(loadAll);

  useEffect(() => {
    load();
  }, [load]);

  const { watched, dismiss } = useWatchedRoulette(challengeId, loadSoon);

  const dinosById = useMemo(
    () =>
      new Map([
        ...removedDinos,
        ...(record?.assignments || []).map((assignment) => [assignment.dino_id, assignment.dino]),
      ]),
    [record, removedDinos]
  );

  useEffect(() => {
    if (!record || !activity.events) {
      return;
    }
    activity.events.forEach(({ dino_id: dinoId }) => {
      if (!dinoId || dinosById.has(dinoId) || requestedDinoIdsRef.current.has(dinoId)) {
        return;
      }
      requestedDinoIdsRef.current.add(dinoId);
      dinoService.get(dinoId).then(
        (dino) => setRemovedDinos((current) => new Map(current).set(dinoId, dino)),
        () => {}
      );
    });
  }, [activity.events, dinosById, record]);

  function announceEnding(challenge) {
    const ending = statusOf(challenge);
    setFilter("all");
    window.scrollTo(0, 0);
    if (ending === "completed" || ending === "lost") {
      success(t(`play.ended.${ending}`));
    }
  }

  async function changeLives(direction) {
    const trigger = document.activeElement;
    setPendingLives((count) => count + 1);

    try {
      const challenge =
        direction > 0
          ? await gameplayService.increaseLives(challengeId)
          : await gameplayService.decreaseLives(challengeId);
      setRecord((current) => ({ ...current, challenge }));
      load();
      if (challenge.status !== "active") {
        announceEnding(challenge);
      }
    } catch (err) {
      notifyError(err.message || t("play.livesError"));
    } finally {
      flushSync(() => setPendingLives((count) => count - 1));
      restoreFocus(trigger);
    }
  }

  async function toggleTame(assignment) {
    const trigger = document.activeElement;
    const names = {
      dino: assignment.dino.name,
      player:
        record.participants.find((participant) => participant.id === assignment.player_id)?.player
          .name || t("play.unassigned"),
    };
    setBusyAssignmentIds((current) => new Set(current).add(assignment.id));

    try {
      if (assignment.is_tamed) {
        await assignmentService.untame(challengeId, assignment.id);
      } else {
        await assignmentService.tame(challengeId, assignment.id, assignment.player_id);
      }
      const latest = await load();
      if (latest && latest.status !== "active") {
        announceEnding(latest);
      } else {
        success(t(assignment.is_tamed ? "play.untameNotice" : "play.tameNotice", names));
      }
    } catch (err) {
      notifyError(err.message || t("play.tameError"));
    } finally {
      flushSync(() =>
        setBusyAssignmentIds((current) => {
          const remaining = new Set(current);
          remaining.delete(assignment.id);
          return remaining;
        })
      );
      restoreFocus(trigger);
    }
  }

  function openReopening() {
    setReopenError(null);
    setReopening(true);
  }

  async function reopen() {
    setSavingReopen(true);
    setReopenError(null);

    try {
      await challengeService.reopen(challengeId);
      await load();
      setReopening(false);
      success(t("play.reopened"));
    } catch (err) {
      setReopenError(err.message || t("play.reopenError"));
    } finally {
      setSavingReopen(false);
    }
  }

  if (isMissing(loadError)) {
    return (
      <ExpeditionLayout>
        <NotFoundNotice
          title={t("play.missing.title")}
          text={t("play.missing.text")}
          to="/"
          icon="challenges"
          linkLabel={t("play.missing.action")}
        />
      </ExpeditionLayout>
    );
  }

  if (record?.challenge.status === "draft") {
    return <Navigate replace to={`/challenges/${challengeId}/edit`} />;
  }

  const challenge = record?.challenge;
  const active = challenge?.status === "active";
  const reopenable = !active && Boolean(challenge?.started_at);
  const endEvent = active
    ? null
    : activity.events?.find((event) => event.event_type === "challenge_cancelled");
  const endReason =
    cancelReason(endEvent) ||
    (endEvent && eventKind(endEvent) === "lost" ? t("activity.notes.outOfLives") : "");

  return (
    <ExpeditionLayout>
      <div className="runTop">
        <BackButton to="/">{t("nav.challenges")}</BackButton>
        <div className="actions">
          {active ? (
            <>
              <EditButton
                label={t("challenges.editName", { name: challenge.name })}
                to={`/challenges/${challengeId}/edit`}
              />
              <ObsButton challenge={challenge} />
            </>
          ) : null}
          {reopenable ? (
            <Button variant="outline" onClick={openReopening}>
              <ExpeditionIcon name="reset" /> {t("play.reopen")}
            </Button>
          ) : null}
        </div>
      </div>
      {loadError !== null ? (
        <StateNotice
          message={loadError.message || t("play.loadError")}
          onRetry={load}
        />
      ) : null}
      {!record && loadError === null ? <RunSkeleton /> : null}
      {record ? (
        <>
          <RunHeading
            challenge={challenge}
            map={record.map}
            assignments={record.assignments}
            busy={pendingLives > 0}
            onLife={changeLives}
            endReason={endReason}
          />
          <div className="runTools">
            <OptionGroup
              className="prefOptions"
              options={FILTERS.map((id) => ({ id, content: t(`play.filters.${id}`) }))}
              value={filter}
              onChange={setFilter}
            />
            <Button
              variant="outline"
              className="historyButton"
              disabled={!activity.events}
              onClick={() => setHistoryOpen(true)}
            >
              <ExpeditionIcon name="history" /> {t("activity.history")}
            </Button>
          </div>
          <Squad
            participants={record.participants}
            assignments={record.assignments}
            filter={filter}
            canPlay={active}
            busyAssignmentIds={busyAssignmentIds}
            onTame={toggleTame}
          />
          <div className="eventStrip">
            <h3>{t("activity.title")}</h3>
            {activity.error !== null ? (
              <StateNotice
                message={activity.error || t("activity.loadError")}
                onRetry={loadActivity}
              />
            ) : null}
            {!activity.events && activity.error === null ? <SpotlightSkeleton /> : null}
            {activity.events ? (
              <ActivitySpotlight
                events={activity.events}
                participants={record.participants}
                dinosById={dinosById}
                map={record.map}
              />
            ) : null}
          </div>
          <HistoryDialog
            open={historyOpen}
            events={activity.events || []}
            participants={record.participants}
            dinosById={dinosById}
            onClose={() => setHistoryOpen(false)}
          />
          {active && watched ? (
            <WatchedRoulette
              key={watched.id}
              roulette={watched}
              participants={record.participants}
              map={record.map}
              game={challenge.game}
              onClose={dismiss}
            />
          ) : null}
          {reopenable && reopening ? (
            <ConfirmPanel
              open
              title={t("play.reopen")}
              message={t(`play.reopenMessage.${statusOf(challenge)}`, { name: challenge.name })}
              confirmLabel={t("play.reopen")}
              busy={savingReopen}
              error={reopenError}
              onConfirm={reopen}
              onCancel={() => setReopening(false)}
            />
          ) : null}
        </>
      ) : null}
    </ExpeditionLayout>
  );
}
