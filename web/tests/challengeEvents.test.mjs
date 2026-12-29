import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cancelReason, dayOf, eventKind, filterEvents, groupByDay, livesNote, minutesAgo, recentEvents,
} from "../src/utils/challengeEvents.js";
import { newestFirst } from "../src/utils/listing.js";

const now = new Date(2026, 11, 23, 12, 0);
const at = (day, hour) => new Date(2026, 11, day, hour, 0).toISOString();
const events = newestFirst([
  { id: 1, event_type: "challenge_started", player_id: null, created_at: at(22, 9), lives_after: 3 },
  { id: 2, event_type: "dino_tamed", player_id: 50, created_at: at(22, 20), lives_after: 4 },
  { id: 3, event_type: "life_decreased", player_id: null, created_at: at(23, 10), lives_after: 3 },
  { id: 4, event_type: "dino_tamed", player_id: 51, created_at: at(23, 11), lives_after: 4 },
]);

test("los eventos se agrupan por día, del más nuevo al más antiguo", () => {
  const days = groupByDay(events, now);
  assert.deepEqual(days.map(({ day }) => day), ["today", "yesterday"]);
  assert.deepEqual(days.map((group) => group.events.map(({ id }) => id)), [[4, 3], [2, 1]]);
  assert.equal(dayOf(at(20, 9), now), "older");
});

test("los filtros separan jugador y vidas", () => {
  assert.deepEqual(filterEvents(events, 50).map(({ id }) => id), [2]);
  assert.deepEqual(filterEvents(events, "lives").map(({ id }) => id), [3]);
  assert.equal(filterEvents(events, "all").length, 4);
});

test("la actividad reciente son los cuatro últimos eventos, sean del tipo que sean", () => {
  const undone = { id: 5, event_type: "dino_untamed", player_id: 51, created_at: at(23, 12), lives_after: 3 };
  assert.deepEqual(recentEvents([undone, ...events]).map(({ id }) => id), [5, 4, 3, 2]);
  assert.deepEqual(recentEvents(events.slice(3)).map(({ id }) => id), [1]);
  assert.deepEqual(recentEvents([]), []);
});

test("las notas de vida distinguen cero, una y varias", () => {
  const down = (lives_after) => livesNote({ event_type: "life_decreased", lives_after }).key;
  assert.deepEqual([down(0), down(1), down(3)], ["noLives", "oneLifeLeft", "livesLeft"]);
  assert.equal(livesNote({ event_type: "life_increased", lives_after: 1 }).key, "nowOneLife");
  assert.equal(livesNote({ event_type: "challenge_completed", lives_after: 9 }).key, "allTamed");
  assert.equal(eventKind({ event_type: "dino_untamed" }), "untame");
});

test("los minutos solo se muestran durante la primera hora", () => {
  assert.equal(minutesAgo(new Date(now - 5 * 60000), now), 5);
  assert.equal(minutesAgo(new Date(now - 61 * 60000), now), null);
  assert.equal(minutesAgo(new Date(now.getTime() + 5000), now), 0);
});

test("el motivo de cancelación solo aparece si alguien lo escribió", () => {
  const cancelled = (message) => ({ event_type: "challenge_cancelled", message });
  assert.equal(cancelReason(cancelled("Nos quedamos sin vidas")), "Nos quedamos sin vidas");
  assert.equal(cancelReason(cancelled("Desafio cancelado")), "");
  assert.equal(cancelReason(cancelled(null)), "");
  assert.equal(cancelReason({ event_type: "dino_tamed", message: "Dino tameado" }), "");
  assert.equal(cancelReason(undefined), "");
});

test("un reto cancelado sin vidas se muestra como perdido", () => {
  const ended = (lives_after, message) => ({ event_type: "challenge_cancelled", lives_after, message });
  assert.deepEqual([ended(0), ended(2), ended(null)].map(eventKind), ["lost", "cancel", "cancel"]);
  assert.equal(livesNote(ended(0)).key, "outOfLives");
  assert.equal(cancelReason(ended(0, "Nos ganó el Rex")), "Nos ganó el Rex");
  assert.equal(cancelReason(ended(0, "Desafio cancelado")), "");
});
