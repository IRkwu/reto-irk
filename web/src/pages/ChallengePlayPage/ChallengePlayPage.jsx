import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, Navigate, useParams } from "react-router-dom";
import EditButton from "../../components/Expedition/EditButton.jsx";
import EndRunDialog from "../../components/Expedition/EndRunDialog.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import ExpeditionLayout from "../../components/Expedition/ExpeditionLayout.jsx";
import NotFoundNotice from "../../components/Expedition/NotFoundNotice.jsx";
import ObsButton from "../../components/Expedition/ObsButton.jsx";
import OptionGroup from "../../components/Expedition/OptionGroup.jsx";
import RunHeading from "../../components/Expedition/RunHeading.jsx";
import Squad from "../../components/Expedition/Squad.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useNotifications } from "../../components/Notifications";
import { useWatchedRoulette } from "../../components/Roulette/useWatchedRoulette.js";
import WatchedRoulette from "../../components/Roulette/WatchedRoulette.jsx";
import { useLatestLoad } from "../../hooks/useLatestLoad";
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
import { progressOf } from "../../utils/records.js";
import ActivitySpotlight from "./ActivitySpotlight.jsx";
import HistoryDialog from "./HistoryDialog.jsx";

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
  const [ending, setEnding] = useState(false);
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
    return nextRecord.challenge;
  }, []);

  const showLoadError = useCallback((err) => setLoadError(err), []);
  const loadRecord = useLatestLoad(fetchRecord, showRecord, showLoadError);

  const load = useCallback(() => {
    loadActivity();
    return loadRecord();
  }, [loadActivity, loadRecord]);

  useEffect(() => {
    load();
  }, [load]);

  const { watched, dismiss } = useWatchedRoulette(challengeId, load);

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
      await load();
      success(t(assignment.is_tamed ? "play.untameNotice" : "play.tameNotice", names));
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

  async function showEnding(result) {
    await load();
    setEnding(false);
    setFilter("all");
    window.scrollTo(0, 0);
    success(t(`endRun.notices.${result}`));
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
  const { tamed, total } = progressOf(record?.assignments || []);
  const pending = total - tamed;

  return (
    <ExpeditionLayout>
      <div className="runTop">
        <Link className="return" to="/">
          <ExpeditionIcon name="back" /> {t("nav.challenges")}
        </Link>
        <div className="actions">
          {active ? (
            <>
              <button
                type="button"
                className={pending ? "cancelRun" : "primary"}
                onClick={() => setEnding(true)}
              >
                <ExpeditionIcon name="flag" /> {t("endRun.action")}
              </button>
              <EditButton
                label={t("challenges.editName", { name: challenge.name })}
                to={`/challenges/${challengeId}/edit`}
              />
              <ObsButton challenge={challenge} />
            </>
          ) : null}
        </div>
      </div>
      {loadError !== null ? (
        <StateNotice
          kind="error"
          message={loadError.message || t("play.loadError")}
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
            busy={pendingLives > 0}
            onLife={changeLives}
            endReason={cancelReason(
              activity.events?.find((event) => eventKind(event) === "cancel")
            )}
          />
          <div className="runTools">
            <OptionGroup
              options={FILTERS.map((id) => ({ id, content: t(`play.filters.${id}`) }))}
              value={filter}
              onChange={setFilter}
            />
            <button
              type="button"
              className="outline historyButton"
              disabled={!activity.events}
              onClick={() => setHistoryOpen(true)}
            >
              <ExpeditionIcon name="history" /> {t("activity.history")}
            </button>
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
                kind="error"
                message={activity.error || t("activity.loadError")}
                actionLabel={t("common.retry")}
                onAction={loadActivity}
              />
            ) : null}
            {!activity.events && activity.error === null ? <StateNotice kind="loading" /> : null}
            {activity.events ? (
              <ActivitySpotlight
                events={activity.events}
                participants={record.participants}
                dinosById={dinosById}
                map={record.map}
              />
            ) : null}
          </div>
          {active ? <p className="hint">{t("play.tameHint")}</p> : null}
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
          {active && ending ? (
            <EndRunDialog
              challenge={challenge}
              pending={pending}
              onEnded={showEnding}
              onClose={() => setEnding(false)}
            />
          ) : null}
        </>
      ) : null}
    </ExpeditionLayout>
  );
}
