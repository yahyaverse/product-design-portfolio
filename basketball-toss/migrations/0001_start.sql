-- One row for each browser that has thrown a ball. id is made up by the browser and never shown to anyone.
CREATE TABLE players (
  id    TEXT PRIMARY KEY,
  name  TEXT,                       -- empty for people who play without one; they are counted, but not on the board
  best  INTEGER NOT NULL DEFAULT 0, -- most shots in a row
  since INTEGER NOT NULL,           -- first throw, in milliseconds
  at    INTEGER NOT NULL            -- when the best was reached: with the same best, whoever was first is higher
);
CREATE INDEX players_best ON players (best DESC, at);

CREATE TABLE feedback (
  n     INTEGER PRIMARY KEY,
  words TEXT NOT NULL,
  name  TEXT,
  at    INTEGER NOT NULL
);
