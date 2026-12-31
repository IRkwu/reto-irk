import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Avatar from "../../components/Expedition/Avatar.jsx";
import ChoiceCard from "../../components/Expedition/ChoiceCard.jsx";
import Dialog from "../../components/Expedition/Dialog.jsx";
import DialogActions from "../../components/Expedition/DialogActions.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import FormError from "../../components/Expedition/FormError.jsx";
import GameChoice from "../../components/Expedition/GameChoice.jsx";
import MapPicture from "../../components/Expedition/MapPicture.jsx";
import NameField from "../../components/Expedition/NameField.jsx";
import Note from "../../components/Expedition/Note.jsx";
import StateNotice from "../../components/Expedition/StateNotice.jsx";
import { useStaleRequestGuard } from "../../hooks/useStaleRequestGuard";
import { useI18n } from "../../i18n";
import { loadAllMapRelations } from "../../services/catalogRelations.js";
import {
  challengePlayerService,
  challengeService,
} from "../../services/challengeService";
import { playerService } from "../../services/playerService";
import { countLabel, mapCountsLabel } from "../../utils/countLabel.js";
import { byName, listAll } from "../../utils/listing.js";
import { isAvailableInGame, itemsInGame } from "../../utils/records.js";
import LineupSkeleton from "./LineupSkeleton.jsx";

const MAX_PLAYERS = 4;

function mapsForGame(maps, game) {
  return maps
    .filter((map) => map.is_active && isAvailableInGame(game, map.game))
    .sort(byName);
}

export default function NewChallengeDialog({ open, ...props }) {
  return open ? <NewRunDialog {...props} /> : null;
}

function NewRunDialog({ maps, defaultName, onClose }) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [name, setName] = useState(defaultName);
  const [game, setGame] = useState("ark_survival_evolved");
  const [chosenMapId, setChosenMapId] = useState(null);
  const [playerIds, setPlayerIds] = useState([]);
  const [players, setPlayers] = useState(null);
  const [playersError, setPlayersError] = useState(null);
  const [relations, setRelations] = useState(() => new Map());
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);
  const playersGuard = useStaleRequestGuard();
  const relationsGuard = useStaleRequestGuard();

  const availableMaps = mapsForGame(maps, game);
  const mapId = chosenMapId ?? availableMaps[0]?.id;
  const canSubmit = !creating && Boolean(name.trim() && mapId && playerIds.length);

  const loadPlayers = useCallback(async () => {
    const requestId = playersGuard.nextRequestId();
    setPlayers(null);
    setPlayersError(null);

    try {
      const playerData = await listAll(playerService.list, { is_active: true });
      if (playersGuard.isCurrentRequest(requestId)) {
        setPlayers(playerData);
      }
    } catch (err) {
      if (playersGuard.isCurrentRequest(requestId)) {
        setPlayersError(err.message || "");
      }
    }
  }, [playersGuard]);

  useEffect(() => {
    loadPlayers();
  }, [loadPlayers]);

  useEffect(() => {
    const requestId = relationsGuard.nextRequestId();
    loadAllMapRelations(maps.filter((map) => map.is_active)).then((loaded) => {
      if (relationsGuard.isCurrentRequest(requestId)) {
        setRelations(loaded);
      }
    });
  }, [maps, relationsGuard]);

  function mapCounts(id) {
    const loaded = relations.get(id);
    return loaded
      ? mapCountsLabel(t, {
          zones: loaded.zones,
          dinos: itemsInGame(loaded.dinos, game),
        })
      : null;
  }

  function selectGame(nextGame) {
    const nextMaps = mapsForGame(maps, nextGame);
    setGame(nextGame);
    setChosenMapId(nextMaps.some((map) => map.id === mapId) ? mapId : nextMaps[0]?.id ?? null);
  }

  function togglePlayer(playerId) {
    setPlayerIds((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId]
    );
  }

  async function createChallenge(event) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setCreating(true);
    setError(null);

    try {
      const challenge = await challengeService.create({
        name: name.trim(),
        map_id: mapId,
        game,
        player_count: playerIds.length,
      });
      const results = await Promise.allSettled(
        playerIds.map((playerId, index) =>
          challengePlayerService.create(challenge.id, {
            player_id: playerId,
            position: index + 1,
            is_active: true,
          })
        )
      );
      const failure = results.find((result) => result.status === "rejected");
      if (failure) {
        await challengeService.remove(challenge.id).catch(() => {});
        throw failure.reason;
      }
      navigate(`/challenges/${challenge.id}/edit`);
    } catch (err) {
      setError(err.message || t("challenges.modal.createError"));
      setCreating(false);
    }
  }

  function renderPlayers() {
    if (playersError !== null) {
      return (
        <StateNotice
          message={playersError || t("challenges.modal.playersError")}
          onRetry={loadPlayers}
        />
      );
    }

    if (!players) {
      return <LineupSkeleton />;
    }

    if (!players.length) {
      return (
        <Note
          icon="players"
          title={t("challenges.modal.noPlayers")}
          text={t("challenges.modal.noPlayersHint")}
        >
          <Link to="/players">{t("challenges.modal.goToPlayers")}</Link>
        </Note>
      );
    }

    return (
      <div className="lineup">
        {players.map((player) => {
          const selected = playerIds.includes(player.id);

          return (
            <ChoiceCard
              key={player.id}
              type="checkbox"
              name="players"
              value={player.id}
              checked={selected}
              disabled={!selected && playerIds.length >= MAX_PLAYERS}
              onChange={() => togglePlayer(player.id)}
            >
              <Avatar player={player} />
              {player.name}
            </ChoiceCard>
          );
        })}
      </div>
    );
  }

  return (
    <Dialog open title={t("challenges.newChallenge")} busy={creating} onClose={onClose}>
      <form className="editor newRun" onSubmit={createChallenge}>
        <div className="runSetup">
          <NameField
            label={t("challenges.modal.name")}
            placeholder={t("challenges.modal.namePlaceholder")}
            value={name}
            onChange={setName}
          />
          <GameChoice value={game} onChange={selectGame} />
          <fieldset>
            <legend>
              {t("challenges.modal.players")} <small>{t("challenges.modal.playerRange")}</small>
            </legend>
            {renderPlayers()}
          </fieldset>
        </div>
        <fieldset className="mapPicker">
          <legend>
            {t("challenges.modal.map")}{" "}
            <small>
              {countLabel(
                t,
                availableMaps.length,
                "challenges.modal.oneAvailable",
                "challenges.modal.manyAvailable"
              )}
            </small>
          </legend>
          {availableMaps.length ? (
            <div className="mapGrid">
              {availableMaps.map((map) => (
                <ChoiceCard
                  key={map.id}
                  name="map"
                  value={map.id}
                  checked={map.id === mapId}
                  onChange={() => setChosenMapId(map.id)}
                >
                  <MapPicture map={map} />
                  <span>
                    {map.name}
                    <small>{mapCounts(map.id)}</small>
                  </span>
                </ChoiceCard>
              ))}
            </div>
          ) : (
            <Note
              icon="maps"
              title={t("challenges.modal.noMaps")}
              text={t("challenges.modal.noMapsHint")}
            >
              <Link to="/maps">{t("dinosPage.goToMaps")}</Link>
            </Note>
          )}
        </fieldset>
        <DialogActions
          busy={creating}
          disabled={!canSubmit}
          confirmLabel={
            <>
              {creating ? t("challenges.modal.creating") : t("challenges.modal.submit")}{" "}
              <ExpeditionIcon name="go" />
            </>
          }
          onCancel={onClose}
        >
          <FormError>{error}</FormError>
        </DialogActions>
      </form>
    </Dialog>
  );
}
