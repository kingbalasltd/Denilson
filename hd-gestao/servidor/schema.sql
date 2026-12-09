-- HD Gestão — base de dados do servidor de sincronização (Cloudflare D1)
CREATE TABLE IF NOT EXISTS grupos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  codigo_hash TEXT NOT NULL UNIQUE,
  seq INTEGER NOT NULL DEFAULT 0,        -- versão: sobe a cada registo gravado
  prox_disp INTEGER NOT NULL DEFAULT 1,  -- número do próximo computador ligado
  criado INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS dispositivos (
  token_hash TEXT PRIMARY KEY,
  grupo INTEGER NOT NULL,
  disp INTEGER NOT NULL,
  nome TEXT,
  criado INTEGER,
  visto INTEGER,
  revogado INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS disp_grupo ON dispositivos (grupo);
CREATE TABLE IF NOT EXISTS registos (
  grupo INTEGER NOT NULL,
  tabela TEXT NOT NULL,
  id TEXT NOT NULL,
  dados TEXT,                -- JSON do registo (NULL quando apagado)
  m INTEGER NOT NULL,        -- quando foi alterado (ms) — ganha o mais recente
  apagado INTEGER NOT NULL DEFAULT 0,
  v INTEGER NOT NULL,        -- versão no servidor, para cada computador pedir "o que mudou desde v"
  disp INTEGER,              -- computador que fez a última alteração
  PRIMARY KEY (grupo, tabela, id)
);
CREATE INDEX IF NOT EXISTS reg_versao ON registos (grupo, v);
