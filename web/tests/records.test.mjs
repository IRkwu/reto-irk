import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isAvailableInGame,
  isPlayed,
  itemsInGame,
  latestTame,
  pendingRounds,
  playerStats,
  progressOf,
  startIssue,
} from "../src/utils/records.js";
import { gameFilterFrom } from "../src/utils/gameLabels.js";

const assignment = (id, player_id, dino_id, tamed_at = null) => ({
  id, player_id, dino_id, is_tamed: Boolean(tamed_at), tamed_at,
});
const records = [
  {
    challenge: { id: 1, status: "active" },
    players: [{ id: 50, player_id: 7 }, { id: 51, player_id: 8 }],
    assignments: [
      assignment(1, 50, 100, "2026-12-20T10:00:00Z"),
      assignment(2, 50, 101),
      assignment(3, 51, 102, "2026-12-21T10:00:00Z"),
    ],
  },
  {
    challenge: { id: 2, status: "completed" },
    players: [{ id: 60, player_id: 7 }],
    assignments: [assignment(4, 60, 100, "2026-12-01T10:00:00Z")],
  },
  { challenge: { id: 3, status: "active" }, players: [{ id: 70, player_id: 7 }], assignments: [] },
];

test("las estadísticas usan la participación y no el id del jugador", () => {
  const stats = playerStats(records, 7);
  assert.equal(stats.history.length, 2);
  assert.equal(stats.tamed, 2);
  assert.equal(stats.total, 3);
  assert.equal(stats.percent, 67);
  assert.equal(stats.active, 1);
  assert.equal(stats.completed, 1);
  assert.equal(stats.pending, 1);
  assert.equal(stats.species, 1);
});

test("un jugador sin objetivos no muestra porcentaje", () => {
  assert.equal(playerStats(records, 99).percent, null);
  assert.deepEqual(progressOf([]), { tamed: 0, total: 0, percent: null });
});

test("el último tameo es el más reciente por fecha", () => {
  assert.equal(latestTame(records[0].assignments).id, 3);
  assert.equal(latestTame([assignment(9, 1, 1)]), null);
});

test("cuentan los retos que llegaron a empezar", () => {
  const started_at = "2026-12-20T10:00:00Z";
  assert.deepEqual(
    [
      { status: "draft", started_at: null },
      { status: "active", started_at },
      { status: "completed", started_at },
      { status: "cancelled", started_at },
      { status: "cancelled", started_at: null },
    ].map(isPlayed),
    [false, true, true, true, false]
  );
});

test("un reto cancelado suma tameos pero no cuenta como completado ni pendiente", () => {
  const cancelled = {
    challenge: { id: 4, status: "cancelled" },
    players: [{ id: 80, player_id: 7 }],
    assignments: [assignment(5, 80, 103, "2026-12-02T10:00:00Z"), assignment(6, 80, 104)],
  };
  const stats = playerStats([cancelled], 7);
  assert.deepEqual(
    [stats.history.length, stats.tamed, stats.total, stats.active, stats.completed, stats.pending],
    [1, 1, 2, 0, 0, 0]
  );
});

test("iniciar exige dinos para cada jugador y que sigan disponibles", () => {
  const { players, assignments } = records[0];
  assert.equal(startIssue(players, assignments.slice(0, 2), new Set([100, 101])), "playersWithoutDinos");
  assert.equal(startIssue(players, assignments, new Set([100, 101])), "unavailableDinos");
  assert.equal(startIssue(players, assignments, new Set([100, 101, 102])), null);
});

test("Evolved solo admite contenido de Evolved y Ascended admite las dos ediciones", () => {
  const evolved = "ark_survival_evolved";
  const ascended = "ark_survival_ascended";
  assert.equal(isAvailableInGame(evolved, evolved), true);
  assert.equal(isAvailableInGame(evolved, ascended), false);
  assert.equal(isAvailableInGame(ascended, evolved), true);
  assert.equal(isAvailableInGame(ascended, ascended), true);
});

test("Evolved deja solo lo de Evolved y Ascended lo deja todo", () => {
  const items = [
    { id: 1, game: "ark_survival_evolved" },
    { id: 2, game: "ark_survival_ascended" },
  ];
  assert.deepEqual(itemsInGame(items, "ark_survival_evolved").map((item) => item.id), [1]);
  assert.deepEqual(itemsInGame(items, "ark_survival_ascended").map((item) => item.id), [1, 2]);
});

test("un filtro guardado que ya no existe pasa a Ascended", () => {
  assert.equal(gameFilterFrom("ark_survival_evolved"), "ark_survival_evolved");
  assert.equal(gameFilterFrom(""), "ark_survival_ascended");
  assert.equal(gameFilterFrom(undefined), "ark_survival_ascended");
});

test("solo pendientes deja los retos activos con dinos sin tamear", () => {
  const entry = (id, status, tamedAt) => ({
    record: { challenge: { id, status } },
    objectives: [assignment(id, 1, 100, "2026-12-01T10:00:00Z"), assignment(id, 1, 101, tamedAt)],
  });
  const history = [
    entry(1, "active"),
    entry(2, "completed"),
    entry(3, "active", "2026-12-02T10:00:00Z"),
  ];
  assert.deepEqual(pendingRounds(history).map(({ record }) => record.challenge.id), [1]);
});
