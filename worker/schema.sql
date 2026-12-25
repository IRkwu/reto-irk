CREATE TABLE IF NOT EXISTS maps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  image_url TEXT,
  game TEXT NOT NULL DEFAULT 'ark_survival_evolved' CHECK (game IN ('ark_survival_evolved', 'ark_survival_ascended')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS dinos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  image_url TEXT,
  game TEXT NOT NULL DEFAULT 'ark_survival_evolved' CHECK (game IN ('ark_survival_evolved', 'ark_survival_ascended')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_DATE,
  updated_at TEXT NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS dino_maps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dino_id INTEGER NOT NULL REFERENCES dinos (id) ON DELETE CASCADE,
  map_id INTEGER NOT NULL REFERENCES maps (id) ON DELETE CASCADE,
  is_active INTEGER NOT NULL DEFAULT 1,
  UNIQUE (map_id, dino_id)
);
CREATE INDEX IF NOT EXISTS ix_dino_maps_dino ON dino_maps (dino_id);

CREATE TABLE IF NOT EXISTS spawn_zones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  map_id INTEGER NOT NULL REFERENCES maps (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  difficulty TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  point_x REAL,
  point_y REAL
);
CREATE INDEX IF NOT EXISTS ix_spawn_zones_map ON spawn_zones (map_id);

CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  icon_url TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_DATE,
  updated_at TEXT NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS player_banners (
  player_id INTEGER PRIMARY KEY REFERENCES players (id) ON DELETE CASCADE,
  tone TEXT NOT NULL,
  dino_id INTEGER REFERENCES dinos (id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_player_banners_dino ON player_banners (dino_id);

CREATE TABLE IF NOT EXISTS player_overlay_layouts (
  player_id INTEGER PRIMARY KEY REFERENCES players (id) ON DELETE CASCADE,
  revision INTEGER NOT NULL,
  layout TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS challenges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  map_id INTEGER NOT NULL REFERENCES maps (id),
  game TEXT NOT NULL CHECK (game IN ('ark_survival_evolved', 'ark_survival_ascended')),
  spawn_zone_id INTEGER REFERENCES spawn_zones (id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'completed', 'cancelled')),
  player_count INTEGER NOT NULL,
  current_lives INTEGER NOT NULL DEFAULT 0 CHECK (current_lives >= 0),
  started_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_DATE,
  updated_at TEXT NOT NULL DEFAULT CURRENT_DATE
);
CREATE INDEX IF NOT EXISTS ix_challenges_map ON challenges (map_id);
CREATE INDEX IF NOT EXISTS ix_challenges_spawn_zone ON challenges (spawn_zone_id);

CREATE TABLE IF NOT EXISTS challenge_players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  challenge_id INTEGER NOT NULL REFERENCES challenges (id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES players (id),
  spawn_zone_id INTEGER REFERENCES spawn_zones (id),
  position INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  UNIQUE (challenge_id, player_id),
  UNIQUE (challenge_id, position)
);
CREATE INDEX IF NOT EXISTS ix_challenge_players_player ON challenge_players (player_id);
CREATE INDEX IF NOT EXISTS ix_challenge_players_spawn_zone ON challenge_players (spawn_zone_id);

CREATE TABLE IF NOT EXISTS challenge_dino_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  challenge_id INTEGER NOT NULL REFERENCES challenges (id) ON DELETE CASCADE,
  player_id INTEGER REFERENCES challenge_players (id) ON DELETE CASCADE,
  dino_id INTEGER NOT NULL REFERENCES dinos (id),
  is_tamed INTEGER NOT NULL DEFAULT 0,
  tamed_by_player_id INTEGER REFERENCES challenge_players (id) ON DELETE SET NULL,
  tamed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE (challenge_id, dino_id)
);
CREATE INDEX IF NOT EXISTS ix_assignments_player ON challenge_dino_assignments (player_id);
CREATE INDEX IF NOT EXISTS ix_assignments_tamed_by ON challenge_dino_assignments (tamed_by_player_id);
CREATE INDEX IF NOT EXISTS ix_assignments_dino ON challenge_dino_assignments (dino_id);

CREATE TABLE IF NOT EXISTS challenge_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  challenge_id INTEGER NOT NULL REFERENCES challenges (id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  player_id INTEGER REFERENCES challenge_players (id) ON DELETE SET NULL,
  dino_id INTEGER REFERENCES dinos (id),
  lives_after INTEGER,
  message TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_events_challenge ON challenge_events (challenge_id, created_at, id);
CREATE INDEX IF NOT EXISTS ix_events_type ON challenge_events (challenge_id, event_type, created_at, id);
CREATE INDEX IF NOT EXISTS ix_events_player ON challenge_events (player_id);
CREATE INDEX IF NOT EXISTS ix_events_dino ON challenge_events (dino_id);

CREATE TABLE IF NOT EXISTS login_attempts (
  address TEXT PRIMARY KEY,
  failures INTEGER NOT NULL,
  last_failure INTEGER NOT NULL
);
