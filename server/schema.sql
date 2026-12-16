CREATE TABLE IF NOT EXISTS access_sessions (token TEXT PRIMARY KEY, actor TEXT NOT NULL, role TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS classroom_state (scene TEXT NOT NULL, actor TEXT NOT NULL, vote INTEGER, labels TEXT, version INTEGER NOT NULL DEFAULT 0, changed INTEGER NOT NULL, touched INTEGER NOT NULL, PRIMARY KEY(scene,actor));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS scene_changes ON classroom_state(scene,changed);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS activity (seq INTEGER PRIMARY KEY AUTOINCREMENT, request_id TEXT UNIQUE, created INTEGER NOT NULL, actor TEXT NOT NULL, type TEXT NOT NULL, scene TEXT, step INTEGER, detail TEXT NOT NULL, device_at TEXT);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS activity_time ON activity(created);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS login_limits (bucket TEXT PRIMARY KEY, failures INTEGER NOT NULL, until_time INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS classroom_passes (
  id TEXT PRIMARY KEY,
  auth_marker TEXT NOT NULL,
  password_hash TEXT NOT NULL UNIQUE,
  created INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  one_use INTEGER NOT NULL,
  uses INTEGER NOT NULL DEFAULT 0,
  revoked INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS pass_sessions (
  token TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  pass_id TEXT NOT NULL REFERENCES classroom_passes(id) ON DELETE CASCADE,
  expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pass_sessions_by_pass ON pass_sessions(pass_id);
