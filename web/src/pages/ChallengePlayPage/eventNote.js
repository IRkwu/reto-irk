import { cancelReason, eventKind, livesNote } from "../../utils/challengeEvents.js";

export function eventNote(event, participant, t) {
  if (!participant) {
    const reason = cancelReason(event);

    if (reason) {
      return reason;
    }
    if (event.lives_after === null) {
      return "";
    }
    const { key, lives } = livesNote(event);
    return t(`activity.notes.${key}`, { lives });
  }
  const { name } = participant.player;
  return eventKind(event) === "untame" ? t("activity.untamedBy", { name }) : name;
}
