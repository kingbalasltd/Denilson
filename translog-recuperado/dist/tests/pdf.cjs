"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// tests/pdf.ts
var import_electron2 = require("electron");
var import_node_fs6 = require("node:fs");
var import_node_os2 = require("node:os");
var import_node_path6 = require("node:path");

// electron/db/connection.ts
var import_better_sqlite3 = __toESM(require("better-sqlite3"));
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");

// electron/db/schema.ts
var MIGRACOES = [
  /* ---------------------------------------------------------------- */
  /* v1 - esquema inicial                                             */
  /* ---------------------------------------------------------------- */
  `
  CREATE TABLE companies (
    id            INTEGER PRIMARY KEY CHECK (id = 1),
    nome          TEXT    NOT NULL,
    nuit          TEXT,
    telefone      TEXT,
    email         TEXT,
    endereco      TEXT,
    cidade        TEXT,
    provincia     TEXT,
    logotipo      TEXT,
    created_at    TEXT    NOT NULL,
    updated_at    TEXT    NOT NULL
  );

  CREATE TABLE users (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    nome           TEXT    NOT NULL,
    username       TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    password_hash  TEXT    NOT NULL,
    password_salt  TEXT    NOT NULL,
    papel          TEXT    NOT NULL CHECK (papel IN ('ADMINISTRADOR','GESTOR','OPERADOR','FINANCEIRO')),
    activo         INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0,1)),
    ultimo_acesso  TEXT,
    created_at     TEXT    NOT NULL,
    updated_at     TEXT    NOT NULL
  );

  CREATE TABLE settings (
    chave      TEXT PRIMARY KEY,
    valor      TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE vehicles (
    id                     INTEGER PRIMARY KEY AUTOINCREMENT,
    matricula              TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    marca                  TEXT    NOT NULL,
    modelo                 TEXT    NOT NULL,
    ano                    INTEGER CHECK (ano IS NULL OR (ano >= 1950 AND ano <= 2100)),
    tipo                   TEXT    NOT NULL DEFAULT 'CAMIAO',
    cor                    TEXT,
    chassis                TEXT,
    quilometragem          REAL    NOT NULL DEFAULT 0 CHECK (quilometragem >= 0),
    capacidade_carga       REAL    CHECK (capacidade_carga IS NULL OR capacidade_carga >= 0),
    capacidade_passageiros INTEGER CHECK (capacidade_passageiros IS NULL OR capacidade_passageiros >= 0),
    tipo_combustivel       TEXT    NOT NULL DEFAULT 'DIESEL' CHECK (tipo_combustivel IN ('DIESEL','GASOLINA','GAS','ELECTRICO')),
    consumo_medio          REAL    CHECK (consumo_medio IS NULL OR consumo_medio >= 0),
    estado                 TEXT    NOT NULL DEFAULT 'DISPONIVEL' CHECK (estado IN ('DISPONIVEL','EM_VIAGEM','MANUTENCAO','INACTIVO')),
    notas                  TEXT,
    demo                   INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado              INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at             TEXT    NOT NULL,
    updated_at             TEXT    NOT NULL
  );
  CREATE INDEX idx_vehicles_estado ON vehicles(estado) WHERE eliminado = 0;
  CREATE INDEX idx_vehicles_demo   ON vehicles(demo);

  CREATE TABLE drivers (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    nome             TEXT    NOT NULL,
    bi               TEXT,
    nuit             TEXT,
    telefone         TEXT,
    data_nascimento  TEXT,
    numero_carta     TEXT,
    categoria_carta  TEXT,
    validade_carta   TEXT,
    endereco         TEXT,
    data_contratacao TEXT,
    salario          REAL CHECK (salario IS NULL OR salario >= 0),
    estado           TEXT    NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO','INACTIVO','FERIAS','SUSPENSO')),
    notas            TEXT,
    demo             INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado        INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at       TEXT    NOT NULL,
    updated_at       TEXT    NOT NULL
  );
  CREATE INDEX idx_drivers_estado ON drivers(estado) WHERE eliminado = 0;
  CREATE INDEX idx_drivers_demo   ON drivers(demo);

  CREATE TABLE clients (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    nome       TEXT    NOT NULL,
    nuit       TEXT,
    contacto   TEXT,
    telefone   TEXT,
    email      TEXT,
    endereco   TEXT,
    cidade     TEXT,
    provincia  TEXT,
    notas      TEXT,
    demo       INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado  INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at TEXT    NOT NULL,
    updated_at TEXT    NOT NULL
  );
  CREATE INDEX idx_clients_nome ON clients(nome) WHERE eliminado = 0;
  CREATE INDEX idx_clients_demo ON clients(demo);

  CREATE TABLE suppliers (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    nome       TEXT    NOT NULL,
    nuit       TEXT,
    telefone   TEXT,
    email      TEXT,
    endereco   TEXT,
    categoria  TEXT,
    notas      TEXT,
    demo       INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado  INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at TEXT    NOT NULL,
    updated_at TEXT    NOT NULL
  );
  CREATE INDEX idx_suppliers_demo ON suppliers(demo);

  CREATE TABLE documents (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    entidade    TEXT    NOT NULL CHECK (entidade IN ('VEICULO','MOTORISTA','EMPRESA')),
    entidade_id INTEGER NOT NULL,
    tipo        TEXT    NOT NULL,
    numero      TEXT,
    emissao     TEXT,
    validade    TEXT,
    ficheiro    TEXT,
    notas       TEXT,
    demo        INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado   INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at  TEXT    NOT NULL,
    updated_at  TEXT    NOT NULL
  );
  CREATE INDEX idx_documents_entidade ON documents(entidade, entidade_id) WHERE eliminado = 0;
  CREATE INDEX idx_documents_validade ON documents(validade) WHERE eliminado = 0;
  CREATE INDEX idx_documents_demo     ON documents(demo);

  CREATE TABLE trips (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    numero        TEXT    NOT NULL UNIQUE COLLATE NOCASE,
    data          TEXT    NOT NULL,
    data_fim      TEXT,
    cliente_id    INTEGER REFERENCES clients(id)  ON DELETE SET NULL,
    veiculo_id    INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
    motorista_id  INTEGER REFERENCES drivers(id)  ON DELETE SET NULL,
    origem        TEXT    NOT NULL,
    destino       TEXT    NOT NULL,
    carga         TEXT,
    peso_carga    REAL    CHECK (peso_carga IS NULL OR peso_carga >= 0),
    distancia     REAL    CHECK (distancia IS NULL OR distancia >= 0),
    km_inicial    REAL    CHECK (km_inicial IS NULL OR km_inicial >= 0),
    km_final      REAL    CHECK (km_final IS NULL OR km_final >= 0),
    preco         REAL    NOT NULL DEFAULT 0 CHECK (preco >= 0),
    adiantamento  REAL    NOT NULL DEFAULT 0 CHECK (adiantamento >= 0),
    estado        TEXT    NOT NULL DEFAULT 'PLANEADA' CHECK (estado IN ('PLANEADA','EM_ANDAMENTO','CONCLUIDA','CANCELADA')),
    notas         TEXT,
    demo          INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado     INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at    TEXT    NOT NULL,
    updated_at    TEXT    NOT NULL,
    CHECK (km_final IS NULL OR km_inicial IS NULL OR km_final >= km_inicial)
  );
  CREATE INDEX idx_trips_data     ON trips(data)               WHERE eliminado = 0;
  CREATE INDEX idx_trips_estado   ON trips(estado)             WHERE eliminado = 0;
  CREATE INDEX idx_trips_veiculo  ON trips(veiculo_id)         WHERE eliminado = 0;
  CREATE INDEX idx_trips_motorista ON trips(motorista_id)      WHERE eliminado = 0;
  CREATE INDEX idx_trips_cliente  ON trips(cliente_id)         WHERE eliminado = 0;
  CREATE INDEX idx_trips_demo     ON trips(demo);

  CREATE TABLE trip_expenses (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    viagem_id  INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    categoria  TEXT    NOT NULL,
    descricao  TEXT,
    valor      REAL    NOT NULL CHECK (valor >= 0),
    data       TEXT    NOT NULL,
    documento  TEXT,
    created_at TEXT    NOT NULL,
    updated_at TEXT    NOT NULL
  );
  CREATE INDEX idx_trip_expenses_viagem ON trip_expenses(viagem_id);

  CREATE TABLE fuel_records (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    data             TEXT    NOT NULL,
    veiculo_id       INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    motorista_id     INTEGER REFERENCES drivers(id) ON DELETE SET NULL,
    viagem_id        INTEGER REFERENCES trips(id)   ON DELETE SET NULL,
    posto            TEXT,
    litros           REAL    NOT NULL CHECK (litros > 0),
    preco_litro      REAL    NOT NULL CHECK (preco_litro >= 0),
    total            REAL    NOT NULL CHECK (total >= 0),
    odometro         REAL    CHECK (odometro IS NULL OR odometro >= 0),
    metodo_pagamento TEXT,
    recibo           TEXT,
    notas            TEXT,
    demo             INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado        INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at       TEXT    NOT NULL,
    updated_at       TEXT    NOT NULL
  );
  CREATE INDEX idx_fuel_veiculo_data ON fuel_records(veiculo_id, data) WHERE eliminado = 0;
  CREATE INDEX idx_fuel_data         ON fuel_records(data)             WHERE eliminado = 0;
  CREATE INDEX idx_fuel_demo         ON fuel_records(demo);

  CREATE TABLE maintenance_records (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id     INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
    data           TEXT    NOT NULL,
    odometro       REAL    CHECK (odometro IS NULL OR odometro >= 0),
    tipo           TEXT    NOT NULL CHECK (tipo IN ('PREVENTIVA','CORRECTIVA')),
    descricao      TEXT    NOT NULL,
    oficina        TEXT,
    mecanico       TEXT,
    custo_pecas    REAL    NOT NULL DEFAULT 0 CHECK (custo_pecas >= 0),
    custo_mao_obra REAL    NOT NULL DEFAULT 0 CHECK (custo_mao_obra >= 0),
    total          REAL    NOT NULL DEFAULT 0 CHECK (total >= 0),
    proxima_data   TEXT,
    proxima_km     REAL    CHECK (proxima_km IS NULL OR proxima_km >= 0),
    estado         TEXT    NOT NULL DEFAULT 'AGENDADA' CHECK (estado IN ('AGENDADA','EM_ANDAMENTO','CONCLUIDA')),
    notas          TEXT,
    demo           INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado      INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at     TEXT    NOT NULL,
    updated_at     TEXT    NOT NULL
  );
  CREATE INDEX idx_maint_veiculo ON maintenance_records(veiculo_id) WHERE eliminado = 0;
  CREATE INDEX idx_maint_estado  ON maintenance_records(estado)     WHERE eliminado = 0;
  CREATE INDEX idx_maint_data    ON maintenance_records(data)       WHERE eliminado = 0;
  CREATE INDEX idx_maint_demo    ON maintenance_records(demo);

  CREATE TABLE maintenance_items (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    manutencao_id  INTEGER NOT NULL REFERENCES maintenance_records(id) ON DELETE CASCADE,
    categoria      TEXT    NOT NULL,
    descricao      TEXT,
    quantidade     REAL    NOT NULL DEFAULT 1 CHECK (quantidade > 0),
    custo_unitario REAL    NOT NULL DEFAULT 0 CHECK (custo_unitario >= 0),
    total          REAL    NOT NULL DEFAULT 0 CHECK (total >= 0)
  );
  CREATE INDEX idx_maint_items_manutencao ON maintenance_items(manutencao_id);

  CREATE TABLE vehicle_assignments (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    veiculo_id   INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    motorista_id INTEGER NOT NULL REFERENCES drivers(id)  ON DELETE CASCADE,
    viagem_id    INTEGER REFERENCES trips(id) ON DELETE CASCADE,
    inicio       TEXT    NOT NULL,
    fim          TEXT,
    activo       INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0,1)),
    demo         INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    created_at   TEXT    NOT NULL
  );
  CREATE INDEX idx_assign_veiculo ON vehicle_assignments(veiculo_id, activo);

  CREATE TABLE expenses (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    data             TEXT    NOT NULL,
    categoria        TEXT    NOT NULL,
    descricao        TEXT    NOT NULL,
    valor            REAL    NOT NULL CHECK (valor >= 0),
    veiculo_id       INTEGER REFERENCES vehicles(id)  ON DELETE SET NULL,
    motorista_id     INTEGER REFERENCES drivers(id)   ON DELETE SET NULL,
    viagem_id        INTEGER REFERENCES trips(id)     ON DELETE SET NULL,
    fornecedor_id    INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
    metodo_pagamento TEXT,
    documento        TEXT,
    notas            TEXT,
    origem           TEXT    NOT NULL DEFAULT 'MANUAL' CHECK (origem IN ('MANUAL','COMBUSTIVEL','MANUTENCAO','VIAGEM')),
    origem_id        INTEGER,
    demo             INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado        INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at       TEXT    NOT NULL,
    updated_at       TEXT    NOT NULL
  );
  CREATE INDEX idx_expenses_data      ON expenses(data)       WHERE eliminado = 0;
  CREATE INDEX idx_expenses_categoria ON expenses(categoria)  WHERE eliminado = 0;
  CREATE INDEX idx_expenses_veiculo   ON expenses(veiculo_id) WHERE eliminado = 0;
  CREATE INDEX idx_expenses_viagem    ON expenses(viagem_id)  WHERE eliminado = 0;
  CREATE UNIQUE INDEX idx_expenses_origem ON expenses(origem, origem_id) WHERE origem <> 'MANUAL' AND origem_id IS NOT NULL;
  CREATE INDEX idx_expenses_demo      ON expenses(demo);

  CREATE TABLE revenues (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    data             TEXT    NOT NULL,
    cliente_id       INTEGER REFERENCES clients(id) ON DELETE SET NULL,
    viagem_id        INTEGER REFERENCES trips(id)   ON DELETE SET NULL,
    descricao        TEXT    NOT NULL,
    valor            REAL    NOT NULL CHECK (valor >= 0),
    metodo_pagamento TEXT,
    estado           TEXT    NOT NULL DEFAULT 'PENDENTE' CHECK (estado IN ('PENDENTE','PARCIAL','PAGO')),
    referencia       TEXT,
    notas            TEXT,
    demo             INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    eliminado        INTEGER NOT NULL DEFAULT 0 CHECK (eliminado IN (0,1)),
    created_at       TEXT    NOT NULL,
    updated_at       TEXT    NOT NULL
  );
  CREATE INDEX idx_revenues_data    ON revenues(data)       WHERE eliminado = 0;
  CREATE INDEX idx_revenues_cliente ON revenues(cliente_id) WHERE eliminado = 0;
  CREATE INDEX idx_revenues_estado  ON revenues(estado)     WHERE eliminado = 0;
  CREATE INDEX idx_revenues_viagem  ON revenues(viagem_id)  WHERE eliminado = 0;
  CREATE INDEX idx_revenues_demo    ON revenues(demo);

  CREATE TABLE payments (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    receita_id       INTEGER NOT NULL REFERENCES revenues(id) ON DELETE CASCADE,
    data             TEXT    NOT NULL,
    valor            REAL    NOT NULL CHECK (valor > 0),
    metodo_pagamento TEXT,
    referencia       TEXT,
    notas            TEXT,
    demo             INTEGER NOT NULL DEFAULT 0 CHECK (demo IN (0,1)),
    created_at       TEXT    NOT NULL
  );
  CREATE INDEX idx_payments_receita ON payments(receita_id);
  CREATE INDEX idx_payments_data    ON payments(data);

  CREATE TABLE notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    tipo       TEXT    NOT NULL,
    titulo     TEXT    NOT NULL,
    mensagem   TEXT    NOT NULL,
    severidade TEXT    NOT NULL DEFAULT 'INFO' CHECK (severidade IN ('INFO','AVISO','CRITICO')),
    lida       INTEGER NOT NULL DEFAULT 0 CHECK (lida IN (0,1)),
    created_at TEXT    NOT NULL
  );

  CREATE TABLE audit_logs (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    utilizador_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
    utilizador_nome TEXT,
    accao          TEXT    NOT NULL,
    entidade       TEXT    NOT NULL,
    entidade_id    INTEGER,
    detalhes       TEXT,
    created_at     TEXT    NOT NULL
  );
  CREATE INDEX idx_audit_created ON audit_logs(created_at);
  CREATE INDEX idx_audit_entidade ON audit_logs(entidade, entidade_id);
  `
];
var VERSAO_ESQUEMA = MIGRACOES.length;
function migrar(db2) {
  const actual = db2.pragma("user_version", { simple: true });
  if (actual >= VERSAO_ESQUEMA) return 0;
  if (actual > VERSAO_ESQUEMA) {
    throw new Error(
      `A base de dados foi criada por uma vers\xE3o mais recente do TransLog MZ (esquema ${actual}, esta vers\xE3o suporta ${VERSAO_ESQUEMA}). Actualize a aplica\xE7\xE3o.`
    );
  }
  let aplicadas = 0;
  for (let versao = actual; versao < VERSAO_ESQUEMA; versao++) {
    const sql = MIGRACOES[versao];
    const executar = db2.transaction(() => {
      db2.exec(sql);
      db2.pragma(`user_version = ${versao + 1}`);
    });
    executar();
    aplicadas++;
  }
  return aplicadas;
}

// electron/db/connection.ts
var db = null;
var caminhoBase = "";
var pastas = null;
function prepararPastas(raiz) {
  const p = {
    raiz,
    base_dados: (0, import_node_path.join)(raiz, "dados"),
    ficheiros: (0, import_node_path.join)(raiz, "ficheiros"),
    backups: (0, import_node_path.join)(raiz, "backups"),
    registos: (0, import_node_path.join)(raiz, "registos")
  };
  for (const dir of Object.values(p)) {
    if (!(0, import_node_fs.existsSync)(dir)) (0, import_node_fs.mkdirSync)(dir, { recursive: true });
  }
  pastas = p;
  return p;
}
function obterPastas() {
  if (!pastas) throw new Error("As pastas da aplica\xE7\xE3o ainda n\xE3o foram preparadas.");
  return pastas;
}
function configurarLigacao(ligacao) {
  ligacao.pragma("journal_mode = WAL");
  ligacao.pragma("synchronous = FULL");
  ligacao.pragma("foreign_keys = ON");
  ligacao.pragma("busy_timeout = 5000");
}
function abrirBaseDados(pastasApp) {
  if (db) return db;
  caminhoBase = (0, import_node_path.join)(pastasApp.base_dados, "translog.db");
  const ligacao = new import_better_sqlite3.default(caminhoBase);
  configurarLigacao(ligacao);
  migrar(ligacao);
  db = ligacao;
  return db;
}
function obterBD() {
  if (!db) throw new Error("A base de dados ainda n\xE3o foi aberta.");
  return db;
}
function fecharBaseDados() {
  if (db) {
    try {
      db.pragma("wal_checkpoint(TRUNCATE)");
    } catch {
    }
    db.close();
    db = null;
  }
}

// electron/util/erros.ts
var import_node_fs2 = require("node:fs");
var import_node_path2 = require("node:path");
var ErroNegocio = class extends Error {
  campo;
  codigo;
  constructor(mensagem, opcoes = {}) {
    super(mensagem);
    this.name = "ErroNegocio";
    this.campo = opcoes.campo;
    this.codigo = opcoes.codigo;
  }
};
var pastaRegistos = "";
function configurarRegistos(pasta) {
  pastaRegistos = pasta;
}
function ficheiroRegistoHoje() {
  const hoje = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  return (0, import_node_path2.join)(pastaRegistos, `translog-${hoje}.log`);
}
function registar(nivel, mensagem, extra) {
  const linha = `[${(/* @__PURE__ */ new Date()).toISOString()}] ${nivel} ${mensagem}` + (extra ? ` :: ${typeof extra === "string" ? extra : JSON.stringify(extra)}` : "") + "\n";
  if (!pastaRegistos) {
    if (nivel === "ERRO") console.error(linha.trim());
    return;
  }
  try {
    (0, import_node_fs2.appendFileSync)(ficheiroRegistoHoje(), linha, "utf8");
  } catch {
  }
}

// electron/util/datas.ts
function hojeISO() {
  return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
}
function agoraISO() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function adicionarDias(iso, dias) {
  const d = /* @__PURE__ */ new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
var NOMES_MES = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez"
];
function etiquetaMes(chave) {
  const ano = chave.slice(2, 4);
  const mes = Number(chave.slice(5, 7));
  return `${NOMES_MES[mes - 1] ?? "?"} ${ano}`;
}

// electron/services/autenticacao.ts
var import_node_crypto = require("node:crypto");

// electron/util/validacao.ts
function textoObrigatorio(valor, campo, etiqueta, max = 200) {
  const s = typeof valor === "string" ? valor.trim() : "";
  if (!s) throw new ErroNegocio(`${etiqueta} \xE9 obrigat\xF3rio.`, { campo });
  if (s.length > max) throw new ErroNegocio(`${etiqueta} n\xE3o pode ter mais de ${max} caracteres.`, { campo });
  return s;
}
function textoOpcional(valor, max = 500) {
  const s = typeof valor === "string" ? valor.trim() : "";
  if (!s) return null;
  return s.slice(0, max);
}
function numeroNaoNegativo(valor, campo, etiqueta) {
  const n = typeof valor === "number" ? valor : Number(String(valor ?? "").replace(",", "."));
  if (!Number.isFinite(n)) throw new ErroNegocio(`${etiqueta} deve ser um n\xFAmero.`, { campo });
  if (n < 0) throw new ErroNegocio(`${etiqueta} n\xE3o pode ser negativo.`, { campo });
  return n;
}
function numeroOpcional(valor, campo, etiqueta) {
  if (valor === null || valor === void 0 || valor === "") return null;
  return numeroNaoNegativo(valor, campo, etiqueta);
}
function inteiroOpcional(valor, campo, etiqueta) {
  const n = numeroOpcional(valor, campo, etiqueta);
  if (n === null) return null;
  return Math.round(n);
}
function dataObrigatoria(valor, campo, etiqueta) {
  const s = typeof valor === "string" ? valor.trim().slice(0, 10) : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new ErroNegocio(`${etiqueta} \xE9 obrigat\xF3ria.`, { campo });
  const d = /* @__PURE__ */ new Date(`${s}T00:00:00`);
  if (Number.isNaN(d.getTime())) throw new ErroNegocio(`${etiqueta} n\xE3o \xE9 uma data v\xE1lida.`, { campo });
  return s;
}
function dataOpcional(valor, campo, etiqueta) {
  if (valor === null || valor === void 0 || valor === "") return null;
  return dataObrigatoria(valor, campo, etiqueta);
}
function umDe(valor, permitidos, campo, etiqueta, omissao) {
  const s = String(valor ?? "").trim().toUpperCase();
  if (!s && omissao) return omissao;
  if (!permitidos.includes(s)) {
    throw new ErroNegocio(`${etiqueta} n\xE3o \xE9 v\xE1lido.`, { campo });
  }
  return s;
}
function umDeOpcional(valor, permitidos, campo, etiqueta) {
  if (valor === null || valor === void 0 || valor === "") return null;
  return umDe(valor, permitidos, campo, etiqueta);
}
function matricula(valor) {
  const s = textoObrigatorio(valor, "matricula", "A matr\xEDcula", 20).toUpperCase();
  if (s.length < 4) throw new ErroNegocio("A matr\xEDcula parece demasiado curta.", { campo: "matricula" });
  return s;
}
function nuitOpcional(valor, campo = "nuit") {
  const s = typeof valor === "string" ? valor.replace(/\s/g, "") : "";
  if (!s) return null;
  if (!/^\d{9}$/.test(s)) throw new ErroNegocio("O NUIT deve ter 9 d\xEDgitos.", { campo });
  return s;
}
function emailOpcional(valor, campo = "email") {
  const s = typeof valor === "string" ? valor.trim() : "";
  if (!s) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new ErroNegocio("O email n\xE3o \xE9 v\xE1lido.", { campo });
  return s;
}
function dinheiro(valor) {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

// electron/services/base.ts
var POR_PAGINA_OMISSAO = 25;
var POR_PAGINA_MAXIMO = 200;
function clausulaFrom(origem) {
  return /^\s*FROM\b/i.test(origem) ? origem : `FROM ${origem}`;
}
function listar(db2, consulta, opcoes) {
  const condicoes = [...opcoes.condicoes ?? []];
  const parametros = { ...opcoes.parametros ?? {} };
  const termo = typeof consulta.pesquisa === "string" ? consulta.pesquisa.trim() : "";
  if (termo && opcoes.colunasPesquisa.length > 0) {
    const alvo = opcoes.colunasPesquisa.map((coluna2) => `COALESCE(${coluna2},'') LIKE :termo_pesquisa`).join(" OR ");
    condicoes.push(`(${alvo})`);
    parametros.termo_pesquisa = `%${termo}%`;
  }
  const de = clausulaFrom(opcoes.origem);
  const onde = condicoes.length ? `WHERE ${condicoes.join(" AND ")}` : "";
  const agrupar = opcoes.agrupar ? `GROUP BY ${opcoes.agrupar}` : "";
  const totalSql = opcoes.agrupar ? `SELECT COUNT(*) AS total FROM (SELECT 1 ${de} ${onde} ${agrupar})` : `SELECT COUNT(*) AS total ${de} ${onde}`;
  const total = db2.prepare(totalSql).get(parametros).total;
  const porPagina = Math.min(
    Math.max(1, Number(consulta.por_pagina) || POR_PAGINA_OMISSAO),
    POR_PAGINA_MAXIMO
  );
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const pagina = Math.min(Math.max(1, Number(consulta.pagina) || 1), totalPaginas);
  const pedida = String(consulta.ordenar_por ?? "");
  const coluna = opcoes.ordenacaoPermitida.includes(pedida) ? pedida : opcoes.ordenacaoOmissao;
  const direccao = String(consulta.ordem ?? "").toUpperCase() === "ASC" ? "ASC" : "DESC";
  const linhas = db2.prepare(
    `SELECT ${opcoes.colunas} ${de} ${onde} ${agrupar}
       ORDER BY ${coluna} ${direccao}
       LIMIT :limite OFFSET :salto`
  ).all({ ...parametros, limite: porPagina, salto: (pagina - 1) * porPagina });
  return { linhas, total, pagina, por_pagina: porPagina, total_paginas: totalPaginas };
}
function filtroIgual(condicoes, parametros, coluna, chave, valor) {
  if (valor === void 0 || valor === null || valor === "" || valor === "TODOS") return;
  condicoes.push(`${coluna} = :${chave}`);
  parametros[chave] = valor;
}
function filtroPeriodo(condicoes, parametros, coluna, inicio, fim) {
  if (typeof inicio === "string" && inicio) {
    condicoes.push(`${coluna} >= :periodo_inicio`);
    parametros.periodo_inicio = inicio;
  }
  if (typeof fim === "string" && fim) {
    condicoes.push(`${coluna} <= :periodo_fim`);
    parametros.periodo_fim = fim;
  }
}

// electron/services/auditoria.ts
function registarAccao(sessao, accao, entidade, entidadeId, detalhes) {
  try {
    obterBD().prepare(
      `INSERT INTO audit_logs (utilizador_id, utilizador_nome, accao, entidade, entidade_id, detalhes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(sessao?.id ?? null, sessao?.nome ?? null, accao, entidade, entidadeId, detalhes ?? null, agoraISO());
  } catch {
  }
}

// shared/types.ts
var PAPEIS = ["ADMINISTRADOR", "GESTOR", "OPERADOR", "FINANCEIRO"];
var ESTADOS_VEICULO = ["DISPONIVEL", "EM_VIAGEM", "MANUTENCAO", "INACTIVO"];
var TIPOS_COMBUSTIVEL = ["DIESEL", "GASOLINA", "GAS", "ELECTRICO"];
var TIPOS_VEICULO = [
  "CAMIAO",
  "CAMIAO_ARTICULADO",
  "CARRINHA",
  "AUTOCARRO",
  "MINIBUS",
  "LIGEIRO",
  "REBOQUE",
  "CISTERNA",
  "BASCULANTE",
  "OUTRO"
];
var ESTADOS_MOTORISTA = ["ACTIVO", "INACTIVO", "FERIAS", "SUSPENSO"];
var TIPOS_DOCUMENTO = [
  "LIVRETE",
  "SEGURO",
  "INSPECCAO",
  "MANIFESTO",
  "LICENCA",
  "CARTA_CONDUCAO",
  "BI",
  "OUTRO"
];
var ENTIDADES_DOCUMENTO = ["VEICULO", "MOTORISTA", "EMPRESA"];
var ESTADOS_VIAGEM = ["PLANEADA", "EM_ANDAMENTO", "CONCLUIDA", "CANCELADA"];
var CATEGORIAS_DESPESA_VIAGEM = [
  "COMBUSTIVEL",
  "PORTAGENS",
  "ALIMENTACAO",
  "ALOJAMENTO",
  "MANUTENCAO",
  "MULTAS",
  "OUTROS"
];
var METODOS_PAGAMENTO = [
  "DINHEIRO",
  "MPESA",
  "EMOLA",
  "TRANSFERENCIA",
  "CARTAO",
  "CHEQUE",
  "CREDITO"
];
var TIPOS_MANUTENCAO = ["PREVENTIVA", "CORRECTIVA"];
var ESTADOS_MANUTENCAO = ["AGENDADA", "EM_ANDAMENTO", "CONCLUIDA"];
var CATEGORIAS_ITEM_MANUTENCAO = [
  "OLEO",
  "FILTROS",
  "TRAVOES",
  "PNEUS",
  "SUSPENSAO",
  "MOTOR",
  "CAIXA",
  "ELECTRICA",
  "OUTROS"
];
var CATEGORIAS_DESPESA = [
  "COMBUSTIVEL",
  "MANUTENCAO",
  "SALARIOS",
  "PORTAGENS",
  "ALIMENTACAO",
  "ALOJAMENTO",
  "SEGUROS",
  "DOCUMENTACAO",
  "IMPOSTOS",
  "MULTAS",
  "PNEUS",
  "PECAS",
  "ADMINISTRATIVO",
  "OUTROS"
];
var ORIGENS_DESPESA = ["MANUAL", "COMBUSTIVEL", "MANUTENCAO", "VIAGEM"];

// electron/services/autenticacao.ts
var CUSTO_SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
var TAMANHO_CHAVE = 64;
function derivar(password, sal) {
  return (0, import_node_crypto.scryptSync)(password, sal, TAMANHO_CHAVE, CUSTO_SCRYPT);
}
function criarHash(password) {
  const sal = (0, import_node_crypto.randomBytes)(16);
  return { hash: derivar(password, sal).toString("hex"), sal: sal.toString("hex") };
}
function verificarPassword(password, hashHex, salHex) {
  try {
    const esperado = Buffer.from(hashHex, "hex");
    const obtido = derivar(password, Buffer.from(salHex, "hex"));
    if (esperado.length !== obtido.length) return false;
    return (0, import_node_crypto.timingSafeEqual)(esperado, obtido);
  } catch {
    return false;
  }
}
function validarPassword(password, campo = "password") {
  const s = typeof password === "string" ? password : "";
  if (s.length < 4) {
    throw new ErroNegocio("A palavra-passe deve ter pelo menos 4 caracteres.", { campo });
  }
  if (s.length > 200) {
    throw new ErroNegocio("A palavra-passe \xE9 demasiado longa.", { campo });
  }
  return s;
}
function validarUsername(valor) {
  const s = textoObrigatorio(valor, "username", "O nome de acesso", 40).toLowerCase();
  if (!/^[a-z0-9._-]+$/.test(s)) {
    throw new ErroNegocio("O nome de acesso s\xF3 pode ter letras, n\xFAmeros, ponto, h\xEDfen ou underscore.", {
      campo: "username"
    });
  }
  return s;
}
function iniciarSessao(username, password) {
  const user = String(username ?? "").trim().toLowerCase();
  const pass = String(password ?? "");
  if (!user || !pass) {
    throw new ErroNegocio("Introduza o nome de acesso e a palavra-passe.");
  }
  const linha = obterBD().prepare("SELECT * FROM users WHERE username = ? COLLATE NOCASE").get(user);
  if (!linha || !verificarPassword(pass, linha.password_hash, linha.password_salt)) {
    registarAccao(null, "LOGIN_FALHADO", "users", null, `tentativa: ${user}`);
    throw new ErroNegocio("Nome de acesso ou palavra-passe incorrectos.");
  }
  if (!linha.activo) {
    throw new ErroNegocio("Esta conta est\xE1 desactivada. Contacte o administrador.");
  }
  obterBD().prepare("UPDATE users SET ultimo_acesso = ?, updated_at = ? WHERE id = ?").run(agoraISO(), agoraISO(), linha.id);
  const sessao = {
    id: linha.id,
    nome: linha.nome,
    username: linha.username,
    papel: linha.papel
  };
  registarAccao(sessao, "LOGIN", "users", linha.id);
  return sessao;
}
function criarUtilizador(sessao, dados) {
  const nome = textoObrigatorio(dados.nome, "nome", "O nome");
  const username = validarUsername(dados.username);
  const password = validarPassword(dados.password);
  const papel = umDe(dados.papel, PAPEIS, "papel", "O papel");
  const { hash, sal } = criarHash(password);
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO users (nome, username, password_hash, password_salt, papel, activo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
  ).run(nome, username, hash, sal, papel, agora, agora);
  registarAccao(sessao, "CRIAR", "users", Number(info.lastInsertRowid), `${username} (${papel})`);
  return obterUtilizador(Number(info.lastInsertRowid));
}
function obterUtilizador(id) {
  const linha = obterBD().prepare("SELECT id, nome, username, papel, activo, ultimo_acesso, created_at, updated_at FROM users WHERE id = ?").get(id);
  if (!linha) throw new ErroNegocio("Utilizador n\xE3o encontrado.");
  return linha;
}

// electron/services/empresa.ts
var import_node_fs3 = require("node:fs");
var import_node_path3 = require("node:path");
var DEFINICOES_OMISSAO = {
  moeda: "MZN",
  formato_data: "dd/MM/yyyy",
  prefixo_viagem: "VG",
  proximo_numero_viagem: "1",
  alerta_documentos_dias: "30",
  backup_automatico: "1",
  backup_pasta: "",
  tamanho_texto: "100",
  rodape_impressao: ""
};
function obterEmpresa() {
  const linha = obterBD().prepare("SELECT * FROM companies WHERE id = 1").get();
  return linha ?? null;
}
function guardarLogotipo(origem) {
  if (!(0, import_node_fs3.existsSync)(origem)) throw new ErroNegocio("O ficheiro do logotipo n\xE3o foi encontrado.", { campo: "logotipo" });
  const ext = (0, import_node_path3.extname)(origem).toLowerCase();
  if (![".png", ".jpg", ".jpeg"].includes(ext)) {
    throw new ErroNegocio("O logotipo deve ser uma imagem PNG ou JPG.", { campo: "logotipo" });
  }
  const destino = (0, import_node_path3.join)(obterPastas().ficheiros, `logotipo${ext}`);
  (0, import_node_fs3.copyFileSync)(origem, destino);
  return destino;
}
function guardarEmpresa(sessao, dados) {
  const nome = textoObrigatorio(dados.nome, "nome", "O nome da empresa");
  const nuit = nuitOpcional(dados.nuit);
  const email = emailOpcional(dados.email);
  const telefone = textoOpcional(dados.telefone, 40);
  const endereco = textoOpcional(dados.endereco, 300);
  const cidade = textoOpcional(dados.cidade, 80);
  const provincia = textoOpcional(dados.provincia, 80);
  const existente = obterEmpresa();
  let logotipo = existente?.logotipo ?? null;
  if (dados.logotipo === null) {
    logotipo = null;
  } else if (typeof dados.logotipo === "string" && dados.logotipo && dados.logotipo !== existente?.logotipo) {
    logotipo = guardarLogotipo(dados.logotipo);
  }
  const agora = agoraISO();
  if (existente) {
    obterBD().prepare(
      `UPDATE companies SET nome=?, nuit=?, telefone=?, email=?, endereco=?, cidade=?, provincia=?, logotipo=?, updated_at=?
         WHERE id = 1`
    ).run(nome, nuit, telefone, email, endereco, cidade, provincia, logotipo, agora);
    registarAccao(sessao, "ACTUALIZAR", "companies", 1, nome);
  } else {
    obterBD().prepare(
      `INSERT INTO companies (id, nome, nuit, telefone, email, endereco, cidade, provincia, logotipo, created_at, updated_at)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(nome, nuit, telefone, email, endereco, cidade, provincia, logotipo, agora, agora);
    registarAccao(sessao, "CRIAR", "companies", 1, nome);
  }
  return obterEmpresa();
}
function obterDefinicoes() {
  const linhas = obterBD().prepare("SELECT chave, valor FROM settings").all();
  const mapa = { ...DEFINICOES_OMISSAO };
  for (const l of linhas) mapa[l.chave] = l.valor;
  return mapa;
}
function obterDefinicao(chave) {
  return obterDefinicoes()[chave] ?? "";
}
function guardarDefinicoes(sessao, valores) {
  const db2 = obterBD();
  const stmt = db2.prepare(
    `INSERT INTO settings (chave, valor, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = excluded.updated_at`
  );
  const agora = agoraISO();
  const gravar = db2.transaction((entradas2) => {
    for (const [chave, valor] of entradas2) stmt.run(chave, valor, agora);
  });
  const entradas = Object.entries(valores).filter(([chave]) => /^[a-z0-9_]+$/.test(chave)).map(([chave, valor]) => [chave, String(valor ?? "")]);
  gravar(entradas);
  registarAccao(sessao, "ACTUALIZAR", "settings", null, entradas.map(([c]) => c).join(", "));
  return obterDefinicoes();
}
function semearDefinicoes() {
  const db2 = obterBD();
  const stmt = db2.prepare("INSERT OR IGNORE INTO settings (chave, valor, updated_at) VALUES (?, ?, ?)");
  const agora = agoraISO();
  const gravar = db2.transaction(() => {
    for (const [chave, valor] of Object.entries(DEFINICOES_OMISSAO)) stmt.run(chave, valor, agora);
  });
  gravar();
}
function proximoNumeroViagem() {
  const db2 = obterBD();
  const definicoes = obterDefinicoes();
  const prefixo = definicoes.prefixo_viagem || "VG";
  const ano = (/* @__PURE__ */ new Date()).getFullYear();
  let numero = Number(definicoes.proximo_numero_viagem) || 1;
  let candidato = "";
  for (let tentativa = 0; tentativa < 1e4; tentativa++) {
    candidato = `${prefixo}${ano}-${String(numero).padStart(4, "0")}`;
    const existe = db2.prepare("SELECT 1 FROM trips WHERE numero = ? COLLATE NOCASE").get(candidato);
    if (!existe) break;
    numero++;
  }
  db2.prepare(
    `INSERT INTO settings (chave, valor, updated_at) VALUES ('proximo_numero_viagem', ?, ?)
     ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = excluded.updated_at`
  ).run(String(numero + 1), agoraISO());
  return candidato;
}

// electron/services/clientes.ts
function obterCliente(id) {
  const linha = obterBD().prepare("SELECT * FROM clients WHERE id = ?").get(id);
  if (!linha) throw new ErroNegocio("Cliente n\xE3o encontrado.");
  return linha;
}
function validarCliente(dados) {
  return {
    nome: textoObrigatorio(dados.nome, "nome", "O nome do cliente", 150),
    nuit: nuitOpcional(dados.nuit),
    contacto: textoOpcional(dados.contacto, 120),
    telefone: textoOpcional(dados.telefone, 40),
    email: emailOpcional(dados.email),
    endereco: textoOpcional(dados.endereco, 300),
    cidade: textoOpcional(dados.cidade, 80),
    provincia: textoOpcional(dados.provincia, 80),
    notas: textoOpcional(dados.notas, 1e3)
  };
}
function criarCliente(sessao, dados, demo = 0) {
  const c = validarCliente(dados);
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO clients (nome, nuit, contacto, telefone, email, endereco, cidade, provincia, notas, demo, eliminado, created_at, updated_at)
       VALUES (@nome, @nuit, @contacto, @telefone, @email, @endereco, @cidade, @provincia, @notas, @demo, 0, @created_at, @updated_at)`
  ).run({ ...c, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao, "CRIAR", "clients", Number(info.lastInsertRowid), c.nome);
  return obterCliente(Number(info.lastInsertRowid));
}
function obterFornecedor(id) {
  const linha = obterBD().prepare("SELECT * FROM suppliers WHERE id = ?").get(id);
  if (!linha) throw new ErroNegocio("Fornecedor n\xE3o encontrado.");
  return linha;
}
function criarFornecedor(sessao, dados, demo = 0) {
  const f = {
    nome: textoObrigatorio(dados.nome, "nome", "O nome do fornecedor", 150),
    nuit: nuitOpcional(dados.nuit),
    telefone: textoOpcional(dados.telefone, 40),
    email: emailOpcional(dados.email),
    endereco: textoOpcional(dados.endereco, 300),
    categoria: textoOpcional(dados.categoria, 80),
    notas: textoOpcional(dados.notas, 1e3)
  };
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO suppliers (nome, nuit, telefone, email, endereco, categoria, notas, demo, eliminado, created_at, updated_at)
       VALUES (@nome, @nuit, @telefone, @email, @endereco, @categoria, @notas, @demo, 0, @created_at, @updated_at)`
  ).run({ ...f, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao, "CRIAR", "suppliers", Number(info.lastInsertRowid), f.nome);
  return obterFornecedor(Number(info.lastInsertRowid));
}

// electron/services/despesas.ts
var ORIGEM_SQL = `
  FROM expenses e
  LEFT JOIN vehicles  v ON v.id = e.veiculo_id
  LEFT JOIN drivers   m ON m.id = e.motorista_id
  LEFT JOIN trips     t ON t.id = e.viagem_id
  LEFT JOIN suppliers f ON f.id = e.fornecedor_id
`;
var COLUNAS_SQL = `
  e.*, v.matricula AS veiculo_matricula, m.nome AS motorista_nome,
  t.numero AS viagem_numero, f.nome AS fornecedor_nome
`;
function obterDespesa(id) {
  const linha = obterBD().prepare(`SELECT ${COLUNAS_SQL} ${ORIGEM_SQL} WHERE e.id = ?`).get(id);
  if (!linha) throw new ErroNegocio("Despesa n\xE3o encontrada.");
  return linha;
}
function validarDespesa(dados) {
  return {
    data: dataObrigatoria(dados.data, "data", "A data"),
    categoria: umDe(dados.categoria, CATEGORIAS_DESPESA, "categoria", "A categoria"),
    descricao: textoObrigatorio(dados.descricao, "descricao", "A descri\xE7\xE3o", 300),
    valor: numeroNaoNegativo(dados.valor, "valor", "O valor"),
    veiculo_id: inteiroOpcional(dados.veiculo_id, "veiculo_id", "O ve\xEDculo"),
    motorista_id: inteiroOpcional(dados.motorista_id, "motorista_id", "O motorista"),
    viagem_id: inteiroOpcional(dados.viagem_id, "viagem_id", "A viagem"),
    fornecedor_id: inteiroOpcional(dados.fornecedor_id, "fornecedor_id", "O fornecedor"),
    metodo_pagamento: umDeOpcional(dados.metodo_pagamento, METODOS_PAGAMENTO, "metodo_pagamento", "O m\xE9todo de pagamento"),
    documento: textoOpcional(dados.documento, 80),
    notas: textoOpcional(dados.notas, 1e3)
  };
}
function criarDespesa(sessao, dados, demo = 0) {
  const d = validarDespesa(dados);
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO expenses (data, categoria, descricao, valor, veiculo_id, motorista_id, viagem_id,
         fornecedor_id, metodo_pagamento, documento, notas, origem, origem_id, demo, eliminado, created_at, updated_at)
       VALUES (@data, @categoria, @descricao, @valor, @veiculo_id, @motorista_id, @viagem_id,
         @fornecedor_id, @metodo_pagamento, @documento, @notas, 'MANUAL', NULL, @demo, 0, @created_at, @updated_at)`
  ).run({ ...d, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao, "CRIAR", "expenses", Number(info.lastInsertRowid), `${d.categoria} ${d.valor}`);
  return obterDespesa(Number(info.lastInsertRowid));
}
function sincronizarDespesa(entrada) {
  const origem = umDe(entrada.origem, ORIGENS_DESPESA, "origem", "A origem");
  const agora = agoraISO();
  const db2 = obterBD();
  const existente = db2.prepare("SELECT id FROM expenses WHERE origem = ? AND origem_id = ?").get(origem, entrada.origem_id);
  const valores = {
    data: entrada.data,
    categoria: entrada.categoria,
    descricao: entrada.descricao.slice(0, 300),
    valor: entrada.valor,
    veiculo_id: entrada.veiculo_id ?? null,
    motorista_id: entrada.motorista_id ?? null,
    viagem_id: entrada.viagem_id ?? null,
    fornecedor_id: entrada.fornecedor_id ?? null,
    metodo_pagamento: entrada.metodo_pagamento ?? null,
    documento: entrada.documento ?? null,
    origem,
    origem_id: entrada.origem_id,
    demo: entrada.demo ?? 0,
    updated_at: agora
  };
  if (existente) {
    db2.prepare(
      `UPDATE expenses SET data=@data, categoria=@categoria, descricao=@descricao, valor=@valor,
        veiculo_id=@veiculo_id, motorista_id=@motorista_id, viagem_id=@viagem_id, fornecedor_id=@fornecedor_id,
        metodo_pagamento=@metodo_pagamento, documento=@documento, eliminado=0, updated_at=@updated_at
       WHERE id=@id`
    ).run({ ...valores, id: existente.id });
  } else {
    db2.prepare(
      `INSERT INTO expenses (data, categoria, descricao, valor, veiculo_id, motorista_id, viagem_id,
         fornecedor_id, metodo_pagamento, documento, notas, origem, origem_id, demo, eliminado, created_at, updated_at)
       VALUES (@data, @categoria, @descricao, @valor, @veiculo_id, @motorista_id, @viagem_id,
         @fornecedor_id, @metodo_pagamento, @documento, NULL, @origem, @origem_id, @demo, 0, @created_at, @updated_at)`
    ).run({ ...valores, created_at: agora });
  }
}
function removerDespesaOrigem(origem, origemId) {
  obterBD().prepare("UPDATE expenses SET eliminado = 1, updated_at = ? WHERE origem = ? AND origem_id = ?").run(agoraISO(), origem, origemId);
}
function totalDespesas(inicio, fim) {
  const linha = obterBD().prepare("SELECT COALESCE(SUM(valor),0) AS total FROM expenses WHERE eliminado = 0 AND data BETWEEN ? AND ?").get(inicio, fim);
  return linha.total;
}
function despesasPorCategoria(inicio, fim) {
  return obterBD().prepare(
    `SELECT categoria AS etiqueta, SUM(valor) AS valor FROM expenses
       WHERE eliminado = 0 AND data BETWEEN ? AND ?
       GROUP BY categoria ORDER BY valor DESC`
  ).all(inicio, fim);
}

// electron/services/combustivel.ts
var DESVIO_ANOMALIA = 0.35;
var ORIGEM_SQL2 = `
  FROM (
    SELECT f.*,
           LAG(f.odometro) OVER (PARTITION BY f.veiculo_id ORDER BY f.data, f.id) AS odometro_anterior
    FROM fuel_records f
    WHERE f.eliminado = 0
  ) f
  LEFT JOIN vehicles v ON v.id = f.veiculo_id
  LEFT JOIN drivers  m ON m.id = f.motorista_id
`;
var COLUNAS_SQL2 = `
  f.*,
  v.matricula AS veiculo_matricula,
  m.nome      AS motorista_nome,
  CASE WHEN f.odometro IS NOT NULL AND f.odometro_anterior IS NOT NULL AND f.odometro > f.odometro_anterior
       THEN f.odometro - f.odometro_anterior ELSE NULL END AS km_desde_ultimo,
  CASE WHEN f.odometro IS NOT NULL AND f.odometro_anterior IS NOT NULL AND f.odometro > f.odometro_anterior AND f.litros > 0
       THEN ROUND((f.odometro - f.odometro_anterior) / f.litros, 2) ELSE NULL END AS consumo,
  CASE WHEN f.odometro IS NOT NULL AND f.odometro_anterior IS NOT NULL AND f.odometro > f.odometro_anterior AND f.litros > 0
       THEN ROUND(f.litros * 100.0 / (f.odometro - f.odometro_anterior), 2) ELSE NULL END AS litros_100km,
  CASE WHEN f.odometro IS NOT NULL AND f.odometro_anterior IS NOT NULL AND f.odometro > f.odometro_anterior
       THEN ROUND(f.total / (f.odometro - f.odometro_anterior), 2) ELSE NULL END AS custo_por_km,
  CASE
    WHEN f.odometro IS NULL OR f.odometro_anterior IS NULL OR f.odometro <= f.odometro_anterior OR f.litros <= 0 THEN 0
    WHEN v.consumo_medio IS NOT NULL AND v.consumo_medio > 0
         AND ABS(((f.odometro - f.odometro_anterior) / f.litros) - v.consumo_medio) / v.consumo_medio > ${DESVIO_ANOMALIA}
    THEN 1 ELSE 0
  END AS anomalia
`;
function obterRegistoCombustivel(id) {
  const linha = obterBD().prepare(`SELECT ${COLUNAS_SQL2} ${ORIGEM_SQL2} WHERE f.id = ?`).get(id);
  if (!linha) throw new ErroNegocio("Registo de combust\xEDvel n\xE3o encontrado.");
  return linha;
}
function validarCombustivel(dados) {
  const litros = numeroNaoNegativo(dados.litros, "litros", "Os litros");
  if (litros <= 0) throw new ErroNegocio("Os litros devem ser maiores que zero.", { campo: "litros" });
  const preco_litro = numeroNaoNegativo(dados.preco_litro, "preco_litro", "O pre\xE7o por litro");
  const veiculo_id = inteiroOpcional(dados.veiculo_id, "veiculo_id", "O ve\xEDculo");
  if (!veiculo_id) throw new ErroNegocio("Escolha o ve\xEDculo abastecido.", { campo: "veiculo_id" });
  const totalDigitado = numeroOpcional(dados.total, "total", "O total");
  const total = dinheiro(totalDigitado !== null && totalDigitado > 0 ? totalDigitado : litros * preco_litro);
  return {
    data: dataObrigatoria(dados.data, "data", "A data"),
    veiculo_id,
    motorista_id: inteiroOpcional(dados.motorista_id, "motorista_id", "O motorista"),
    viagem_id: inteiroOpcional(dados.viagem_id, "viagem_id", "A viagem"),
    posto: textoOpcional(dados.posto, 120),
    litros,
    preco_litro,
    total,
    odometro: numeroOpcional(dados.odometro, "odometro", "O od\xF3metro"),
    metodo_pagamento: umDeOpcional(dados.metodo_pagamento, METODOS_PAGAMENTO, "metodo_pagamento", "O m\xE9todo de pagamento"),
    recibo: textoOpcional(dados.recibo, 80),
    notas: textoOpcional(dados.notas, 1e3)
  };
}
function criarRegistoCombustivel(sessao, dados, demo = 0) {
  const f = validarCombustivel(dados);
  const db2 = obterBD();
  const veiculo = db2.prepare("SELECT matricula, quilometragem FROM vehicles WHERE id = ? AND eliminado = 0").get(f.veiculo_id);
  if (!veiculo) throw new ErroNegocio("Ve\xEDculo n\xE3o encontrado.", { campo: "veiculo_id" });
  const gravar = db2.transaction(() => {
    const agora = agoraISO();
    const info = db2.prepare(
      `INSERT INTO fuel_records (data, veiculo_id, motorista_id, viagem_id, posto, litros, preco_litro,
           total, odometro, metodo_pagamento, recibo, notas, demo, eliminado, created_at, updated_at)
         VALUES (@data, @veiculo_id, @motorista_id, @viagem_id, @posto, @litros, @preco_litro,
           @total, @odometro, @metodo_pagamento, @recibo, @notas, @demo, 0, @created_at, @updated_at)`
    ).run({ ...f, demo, created_at: agora, updated_at: agora });
    const id2 = Number(info.lastInsertRowid);
    if (f.odometro !== null) {
      db2.prepare("UPDATE vehicles SET quilometragem = MAX(quilometragem, ?), updated_at = ? WHERE id = ?").run(f.odometro, agora, f.veiculo_id);
    }
    sincronizarDespesa({
      origem: "COMBUSTIVEL",
      origem_id: id2,
      data: f.data,
      categoria: "COMBUSTIVEL",
      descricao: `Abastecimento ${veiculo.matricula}${f.posto ? ` - ${f.posto}` : ""} (${f.litros} L)`,
      valor: f.total,
      veiculo_id: f.veiculo_id,
      motorista_id: f.motorista_id,
      viagem_id: f.viagem_id,
      metodo_pagamento: f.metodo_pagamento,
      documento: f.recibo,
      demo
    });
    return id2;
  });
  const id = gravar();
  registarAccao(sessao, "CRIAR", "fuel_records", id, `${veiculo.matricula} ${f.litros}L`);
  return obterRegistoCombustivel(id);
}
function resumoCombustivel(inicio, fim, veiculoId) {
  const db2 = obterBD();
  const filtro = veiculoId ? "AND veiculo_id = :veiculo" : "";
  const base = db2.prepare(
    `SELECT COALESCE(SUM(litros),0) AS litros, COALESCE(SUM(total),0) AS custo, COUNT(*) AS abastecimentos
       FROM fuel_records WHERE eliminado = 0 AND data BETWEEN :inicio AND :fim ${filtro}`
  ).get({ inicio, fim, veiculo: veiculoId ?? null });
  const medido = db2.prepare(
    `SELECT COALESCE(SUM(km), 0) AS km,
              COALESCE(SUM(CASE WHEN km IS NOT NULL THEN litros END), 0) AS litros,
              COALESCE(SUM(CASE WHEN km IS NOT NULL THEN total END), 0) AS custo
       FROM (
         SELECT data, veiculo_id, litros, total,
                CASE WHEN odometro IS NOT NULL
                      AND odometro > LAG(odometro) OVER (PARTITION BY veiculo_id ORDER BY data, id)
                     THEN odometro - LAG(odometro) OVER (PARTITION BY veiculo_id ORDER BY data, id)
                END AS km
         FROM fuel_records
         WHERE eliminado = 0
       )
       WHERE data BETWEEN :inicio AND :fim ${filtro}`
  ).get({ inicio, fim, veiculo: veiculoId ?? null });
  return {
    litros: base.litros,
    custo: base.custo,
    abastecimentos: base.abastecimentos,
    km: medido.km,
    consumo_medio: medido.km > 0 && medido.litros > 0 ? dinheiro(medido.km / medido.litros) : null,
    custo_por_km: medido.km > 0 ? dinheiro(medido.custo / medido.km) : null,
    preco_medio_litro: base.litros > 0 ? dinheiro(base.custo / base.litros) : null
  };
}
function combustivelPorVeiculo(inicio, fim) {
  return obterBD().prepare(
    `SELECT v.id AS veiculo_id, v.matricula, COALESCE(SUM(f.litros),0) AS litros,
              COALESCE(SUM(f.total),0) AS custo, COUNT(f.id) AS abastecimentos
       FROM vehicles v
       LEFT JOIN fuel_records f ON f.veiculo_id = v.id AND f.eliminado = 0 AND f.data BETWEEN ? AND ?
       WHERE v.eliminado = 0
       GROUP BY v.id HAVING COUNT(f.id) > 0
       ORDER BY custo DESC`
  ).all(inicio, fim);
}

// electron/services/documentos.ts
var import_node_fs4 = require("node:fs");
var import_node_path4 = require("node:path");
var NOME_ENTIDADE_SQL = `
  CASE d.entidade
    WHEN 'VEICULO'   THEN COALESCE((SELECT matricula FROM vehicles WHERE id = d.entidade_id), '(veiculo removido)')
    WHEN 'MOTORISTA' THEN COALESCE((SELECT nome      FROM drivers  WHERE id = d.entidade_id), '(motorista removido)')
    ELSE COALESCE((SELECT nome FROM companies WHERE id = 1), 'Empresa')
  END
`;
function classificarValidade(dias) {
  if (dias === null) return "VALIDO";
  if (dias < 0) return "VENCIDO";
  if (dias === 0) return "VENCE_HOJE";
  if (dias <= 7) return "VENCE_7";
  if (dias <= 30) return "VENCE_30";
  return "VALIDO";
}
function guardarAnexo(origem, entidade, entidadeId) {
  if (!(0, import_node_fs4.existsSync)(origem)) throw new ErroNegocio("O ficheiro seleccionado n\xE3o foi encontrado.", { campo: "ficheiro" });
  const pasta = (0, import_node_path4.join)(obterPastas().ficheiros, "documentos", `${entidade.toLowerCase()}-${entidadeId}`);
  (0, import_node_fs4.mkdirSync)(pasta, { recursive: true });
  const nome = `${Date.now()}-${(0, import_node_path4.basename)(origem).replace(/[^\w.\-]/g, "_")}`;
  const destino = (0, import_node_path4.join)(pasta, nome);
  (0, import_node_fs4.copyFileSync)(origem, destino);
  return destino;
}
function validarDocumento(dados) {
  const entidade = umDe(dados.entidade, ENTIDADES_DOCUMENTO, "entidade", "A entidade");
  const entidade_id = inteiroOpcional(dados.entidade_id, "entidade_id", "O registo associado");
  if (entidade !== "EMPRESA" && !entidade_id) {
    throw new ErroNegocio("Escolha o ve\xEDculo ou motorista a que o documento pertence.", { campo: "entidade_id" });
  }
  const emissao = dataOpcional(dados.emissao, "emissao", "A data de emiss\xE3o");
  const validade = dataOpcional(dados.validade, "validade", "A data de validade");
  if (emissao && validade && validade < emissao) {
    throw new ErroNegocio("A validade n\xE3o pode ser anterior a emiss\xE3o.", { campo: "validade" });
  }
  return {
    entidade,
    entidade_id: entidade === "EMPRESA" ? 1 : entidade_id,
    tipo: umDe(dados.tipo, TIPOS_DOCUMENTO, "tipo", "O tipo de documento"),
    numero: textoOpcional(dados.numero, 80),
    emissao,
    validade,
    notas: textoOpcional(dados.notas, 1e3)
  };
}
function criarDocumento(sessao, dados, demo = 0) {
  const d = validarDocumento(dados);
  const ficheiro = typeof dados.ficheiro === "string" && dados.ficheiro ? guardarAnexo(dados.ficheiro, d.entidade, d.entidade_id) : null;
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO documents (entidade, entidade_id, tipo, numero, emissao, validade, ficheiro, notas, demo, eliminado, created_at, updated_at)
       VALUES (@entidade, @entidade_id, @tipo, @numero, @emissao, @validade, @ficheiro, @notas, @demo, 0, @created_at, @updated_at)`
  ).run({ ...d, ficheiro, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao, "CRIAR", "documents", Number(info.lastInsertRowid), `${d.tipo} ${d.entidade}`);
  return obterDocumento(Number(info.lastInsertRowid));
}
function obterDocumento(id) {
  const linha = obterBD().prepare(
    `SELECT d.*, ${NOME_ENTIDADE_SQL} AS entidade_nome,
              CASE WHEN d.validade IS NULL THEN NULL
                   ELSE CAST(julianday(d.validade) - julianday(:hoje) AS INTEGER) END AS dias_restantes
       FROM documents d WHERE d.id = :id`
  ).get({ hoje: hojeISO(), id });
  if (!linha) throw new ErroNegocio("Documento n\xE3o encontrado.");
  linha.estado_validade = classificarValidade(linha.dias_restantes ?? null);
  return linha;
}
function alertasValidade(diasJanela = 30) {
  const hoje = hojeISO();
  const linhas = obterBD().prepare(
    `SELECT 'DOCUMENTO' AS origem, d.id, d.entidade, d.entidade_id,
              ${NOME_ENTIDADE_SQL} AS entidade_nome,
              d.tipo, d.numero, d.validade,
              CAST(julianday(d.validade) - julianday(:hoje) AS INTEGER) AS dias_restantes
       FROM documents d
       WHERE d.eliminado = 0 AND d.validade IS NOT NULL
         AND date(d.validade) <= date(:hoje, '+' || :janela || ' days')

       UNION ALL

       SELECT 'CARTA' AS origem, m.id, 'MOTORISTA' AS entidade, m.id AS entidade_id,
              m.nome AS entidade_nome,
              'CARTA_CONDUCAO' AS tipo, m.numero_carta AS numero, m.validade_carta AS validade,
              CAST(julianday(m.validade_carta) - julianday(:hoje) AS INTEGER) AS dias_restantes
       FROM drivers m
       WHERE m.eliminado = 0 AND m.validade_carta IS NOT NULL
         AND date(m.validade_carta) <= date(:hoje, '+' || :janela || ' days')

       ORDER BY dias_restantes`
  ).all({ hoje, janela: diasJanela });
  return linhas.map((l) => {
    const estado = classificarValidade(l.dias_restantes);
    return { ...l, estado_validade: estado, mensagem: construirMensagem(l.origem, l.entidade_nome, l.tipo, l.dias_restantes) };
  });
}
var NOMES_TIPO = {
  LIVRETE: "Livrete",
  SEGURO: "Seguro",
  INSPECCAO: "Inspec\xE7\xE3o",
  MANIFESTO: "Manifesto",
  LICENCA: "Licen\xE7a",
  CARTA_CONDUCAO: "Carta de condu\xE7\xE3o",
  BI: "Bilhete de identidade",
  OUTRO: "Documento"
};
function construirMensagem(origem, nome, tipo, dias) {
  const etiquetaTipo = NOMES_TIPO[tipo] ?? "Documento";
  const alvo = origem === "CARTA" ? `do motorista ${nome}` : `de ${nome}`;
  if (dias < 0) return `${etiquetaTipo} ${alvo} venceu h\xE1 ${Math.abs(dias)} dia(s).`;
  if (dias === 0) return `${etiquetaTipo} ${alvo} vence hoje.`;
  return `${etiquetaTipo} ${alvo} vence em ${dias} dia(s).`;
}

// electron/services/manutencao.ts
var ORIGEM_SQL3 = `
  FROM maintenance_records r
  LEFT JOIN vehicles v ON v.id = r.veiculo_id
`;
var COLUNAS_SQL3 = `
  r.*, v.matricula AS veiculo_matricula, v.marca || ' ' || v.modelo AS veiculo_descricao
`;
function obterManutencao(id) {
  const linha = obterBD().prepare(`SELECT ${COLUNAS_SQL3} ${ORIGEM_SQL3} WHERE r.id = ?`).get(id);
  if (!linha) throw new ErroNegocio("Manuten\xE7\xE3o n\xE3o encontrada.");
  linha.itens = obterBD().prepare("SELECT * FROM maintenance_items WHERE manutencao_id = ? ORDER BY id").all(id);
  return linha;
}
function validarItens(entrada) {
  if (!Array.isArray(entrada)) return [];
  return entrada.filter((i) => typeof i === "object" && i !== null).map((i) => {
    const quantidade = numeroNaoNegativo(i.quantidade ?? 1, "quantidade", "A quantidade");
    if (quantidade <= 0) throw new ErroNegocio("A quantidade de um item deve ser maior que zero.", { campo: "quantidade" });
    const custo_unitario = numeroNaoNegativo(i.custo_unitario ?? 0, "custo_unitario", "O custo unit\xE1rio");
    return {
      categoria: umDe(i.categoria, CATEGORIAS_ITEM_MANUTENCAO, "categoria", "A categoria do item"),
      descricao: textoOpcional(i.descricao, 200),
      quantidade,
      custo_unitario,
      total: dinheiro(quantidade * custo_unitario)
    };
  });
}
function validarManutencao(dados) {
  const veiculo_id = inteiroOpcional(dados.veiculo_id, "veiculo_id", "O ve\xEDculo");
  if (!veiculo_id) throw new ErroNegocio("Escolha o ve\xEDculo.", { campo: "veiculo_id" });
  const itens = validarItens(dados.itens);
  const custoItens = dinheiro(itens.reduce((soma, i) => soma + i.total, 0));
  const custo_pecas = itens.length > 0 ? custoItens : dinheiro(numeroNaoNegativo(dados.custo_pecas ?? 0, "custo_pecas", "O custo das pe\xE7as"));
  const custo_mao_obra = dinheiro(numeroNaoNegativo(dados.custo_mao_obra ?? 0, "custo_mao_obra", "O custo da m\xE3o-de-obra"));
  return {
    campos: {
      veiculo_id,
      data: dataObrigatoria(dados.data, "data", "A data"),
      odometro: numeroOpcional(dados.odometro, "odometro", "O od\xF3metro"),
      tipo: umDe(dados.tipo, TIPOS_MANUTENCAO, "tipo", "O tipo", "PREVENTIVA"),
      descricao: textoObrigatorio(dados.descricao, "descricao", "A descri\xE7\xE3o", 300),
      oficina: textoOpcional(dados.oficina, 120),
      mecanico: textoOpcional(dados.mecanico, 120),
      custo_pecas,
      custo_mao_obra,
      total: dinheiro(custo_pecas + custo_mao_obra),
      proxima_data: dataOpcional(dados.proxima_data, "proxima_data", "A pr\xF3xima data"),
      proxima_km: numeroOpcional(dados.proxima_km, "proxima_km", "A pr\xF3xima quilometragem"),
      estado: umDe(dados.estado, ESTADOS_MANUTENCAO, "estado", "O estado", "AGENDADA"),
      notas: textoOpcional(dados.notas, 1e3)
    },
    itens
  };
}
function reflectirEstadoVeiculo(veiculoId, estado) {
  const db2 = obterBD();
  if (estado === "EM_ANDAMENTO") {
    db2.prepare("UPDATE vehicles SET estado = 'MANUTENCAO', updated_at = ? WHERE id = ? AND estado <> 'EM_VIAGEM'").run(agoraISO(), veiculoId);
  } else if (estado === "CONCLUIDA") {
    const outras = db2.prepare(
      `SELECT COUNT(*) AS total FROM maintenance_records
         WHERE veiculo_id = ? AND eliminado = 0 AND estado = 'EM_ANDAMENTO'`
    ).get(veiculoId);
    if (outras.total === 0) {
      db2.prepare("UPDATE vehicles SET estado = 'DISPONIVEL', updated_at = ? WHERE id = ? AND estado = 'MANUTENCAO'").run(agoraISO(), veiculoId);
    }
  }
}
function gravarItens(manutencaoId, itens) {
  const db2 = obterBD();
  db2.prepare("DELETE FROM maintenance_items WHERE manutencao_id = ?").run(manutencaoId);
  const stmt = db2.prepare(
    `INSERT INTO maintenance_items (manutencao_id, categoria, descricao, quantidade, custo_unitario, total)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  for (const i of itens) {
    stmt.run(manutencaoId, i.categoria, i.descricao, i.quantidade, i.custo_unitario, i.total);
  }
}
function lancarDespesaManutencao(id) {
  const m = obterBD().prepare(
    `SELECT r.id, r.veiculo_id, r.data, r.descricao, r.total, r.estado, r.demo, v.matricula
       FROM maintenance_records r JOIN vehicles v ON v.id = r.veiculo_id WHERE r.id = ?`
  ).get(id);
  if (!m) return;
  if (m.estado === "AGENDADA" || m.total <= 0) {
    removerDespesaOrigem("MANUTENCAO", id);
    return;
  }
  sincronizarDespesa({
    origem: "MANUTENCAO",
    origem_id: id,
    data: m.data,
    categoria: "MANUTENCAO",
    descricao: `Manuten\xE7\xE3o ${m.matricula}: ${m.descricao}`,
    valor: m.total,
    veiculo_id: m.veiculo_id,
    demo: m.demo
  });
}
function criarManutencao(sessao, dados, demo = 0) {
  const { campos, itens } = validarManutencao(dados);
  const db2 = obterBD();
  const veiculo = db2.prepare("SELECT matricula FROM vehicles WHERE id = ? AND eliminado = 0").get(campos.veiculo_id);
  if (!veiculo) throw new ErroNegocio("Ve\xEDculo n\xE3o encontrado.", { campo: "veiculo_id" });
  const gravar = db2.transaction(() => {
    const agora = agoraISO();
    const info = db2.prepare(
      `INSERT INTO maintenance_records (veiculo_id, data, odometro, tipo, descricao, oficina, mecanico,
           custo_pecas, custo_mao_obra, total, proxima_data, proxima_km, estado, notas, demo, eliminado, created_at, updated_at)
         VALUES (@veiculo_id, @data, @odometro, @tipo, @descricao, @oficina, @mecanico,
           @custo_pecas, @custo_mao_obra, @total, @proxima_data, @proxima_km, @estado, @notas, @demo, 0, @created_at, @updated_at)`
    ).run({ ...campos, demo, created_at: agora, updated_at: agora });
    const id2 = Number(info.lastInsertRowid);
    gravarItens(id2, itens);
    reflectirEstadoVeiculo(campos.veiculo_id, campos.estado);
    if (campos.odometro !== null) {
      db2.prepare("UPDATE vehicles SET quilometragem = MAX(quilometragem, ?), updated_at = ? WHERE id = ?").run(campos.odometro, agora, campos.veiculo_id);
    }
    lancarDespesaManutencao(id2);
    return id2;
  });
  const id = gravar();
  registarAccao(sessao, "CRIAR", "maintenance_records", id, `${veiculo.matricula} ${campos.tipo}`);
  return obterManutencao(id);
}
function custoManutencaoPorVeiculo(inicio, fim) {
  return obterBD().prepare(
    `SELECT v.id AS veiculo_id, v.matricula, COUNT(r.id) AS intervencoes, COALESCE(SUM(r.total),0) AS custo
       FROM vehicles v
       LEFT JOIN maintenance_records r ON r.veiculo_id = v.id AND r.eliminado = 0 AND r.data BETWEEN ? AND ?
       WHERE v.eliminado = 0
       GROUP BY v.id HAVING COUNT(r.id) > 0
       ORDER BY custo DESC`
  ).all(inicio, fim);
}

// electron/services/motoristas.ts
function obterMotorista(id) {
  const linha = obterBD().prepare("SELECT * FROM drivers WHERE id = ?").get(id);
  if (!linha) throw new ErroNegocio("Motorista n\xE3o encontrado.");
  return linha;
}
function validarMotorista(dados) {
  return {
    nome: textoObrigatorio(dados.nome, "nome", "O nome completo", 120),
    bi: textoOpcional(dados.bi, 40),
    nuit: nuitOpcional(dados.nuit),
    telefone: textoOpcional(dados.telefone, 40),
    data_nascimento: dataOpcional(dados.data_nascimento, "data_nascimento", "A data de nascimento"),
    numero_carta: textoOpcional(dados.numero_carta, 40),
    categoria_carta: textoOpcional(dados.categoria_carta, 20),
    validade_carta: dataOpcional(dados.validade_carta, "validade_carta", "A validade da carta"),
    endereco: textoOpcional(dados.endereco, 300),
    data_contratacao: dataOpcional(dados.data_contratacao, "data_contratacao", "A data de contrata\xE7\xE3o"),
    salario: numeroOpcional(dados.salario, "salario", "O sal\xE1rio"),
    estado: umDe(dados.estado, ESTADOS_MOTORISTA, "estado", "O estado", "ACTIVO"),
    notas: textoOpcional(dados.notas, 1e3)
  };
}
function criarMotorista(sessao, dados, demo = 0) {
  const m = validarMotorista(dados);
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO drivers (nome, bi, nuit, telefone, data_nascimento, numero_carta, categoria_carta,
         validade_carta, endereco, data_contratacao, salario, estado, notas, demo, eliminado, created_at, updated_at)
       VALUES (@nome, @bi, @nuit, @telefone, @data_nascimento, @numero_carta, @categoria_carta,
         @validade_carta, @endereco, @data_contratacao, @salario, @estado, @notas, @demo, 0, @created_at, @updated_at)`
  ).run({ ...m, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao, "CRIAR", "drivers", Number(info.lastInsertRowid), m.nome);
  return obterMotorista(Number(info.lastInsertRowid));
}

// electron/services/receitas.ts
var ORIGEM_SQL4 = `
  FROM revenues r
  LEFT JOIN clients c ON c.id = r.cliente_id
  LEFT JOIN trips   t ON t.id = r.viagem_id
  LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
`;
var COLUNAS_SQL4 = `
  r.*, c.nome AS cliente_nome, t.numero AS viagem_numero,
  COALESCE(p.pago, 0) AS total_pago,
  ROUND(r.valor - COALESCE(p.pago, 0), 2) AS saldo
`;
function recalcularEstadoReceita(receitaId) {
  const db2 = obterBD();
  const linha = db2.prepare(
    `SELECT r.valor, COALESCE(SUM(p.valor), 0) AS pago
       FROM revenues r LEFT JOIN payments p ON p.receita_id = r.id
       WHERE r.id = ? GROUP BY r.id`
  ).get(receitaId);
  if (!linha) throw new ErroNegocio("Receita n\xE3o encontrada.");
  const estado = linha.pago >= linha.valor - 0.01 && linha.valor > 0 ? "PAGO" : linha.pago > 0 ? "PARCIAL" : "PENDENTE";
  db2.prepare("UPDATE revenues SET estado = ?, updated_at = ? WHERE id = ?").run(estado, agoraISO(), receitaId);
  return estado;
}
function obterReceita(id) {
  const linha = obterBD().prepare(`SELECT ${COLUNAS_SQL4} ${ORIGEM_SQL4} WHERE r.id = ?`).get(id);
  if (!linha) throw new ErroNegocio("Receita n\xE3o encontrada.");
  return linha;
}
function registarPagamento(sessao, dados, demo = 0) {
  const receitaId = Number(dados.receita_id);
  const receita = obterReceita(receitaId);
  const data = dataObrigatoria(dados.data, "data", "A data");
  const valor = dinheiro(numeroNaoNegativo(dados.valor, "valor", "O valor"));
  if (valor <= 0) throw new ErroNegocio("O valor do pagamento deve ser maior que zero.", { campo: "valor" });
  const emFalta = dinheiro(receita.valor - receita.total_pago);
  if (valor > emFalta + 0.01) {
    throw new ErroNegocio(
      `O pagamento excede o saldo em d\xEDvida (${emFalta.toLocaleString("pt-PT")}).`,
      { campo: "valor" }
    );
  }
  const db2 = obterBD();
  const gravar = db2.transaction(() => {
    db2.prepare(
      `INSERT INTO payments (receita_id, data, valor, metodo_pagamento, referencia, notas, demo, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      receitaId,
      data,
      valor,
      umDeOpcional(dados.metodo_pagamento, METODOS_PAGAMENTO, "metodo_pagamento", "O m\xE9todo de pagamento"),
      textoOpcional(dados.referencia, 80),
      textoOpcional(dados.notas, 500),
      demo,
      agoraISO()
    );
    recalcularEstadoReceita(receitaId);
  });
  gravar();
  registarAccao(sessao, "PAGAMENTO", "revenues", receitaId, String(valor));
  return obterReceita(receitaId);
}
function garantirReceitaDaViagem(sessao, viagem) {
  const db2 = obterBD();
  const existe = db2.prepare("SELECT id FROM revenues WHERE viagem_id = ? AND eliminado = 0").get(viagem.id);
  if (existe || viagem.preco <= 0) return;
  const agora = agoraISO();
  const info = db2.prepare(
    `INSERT INTO revenues (data, cliente_id, viagem_id, descricao, valor, metodo_pagamento, estado,
         referencia, notas, demo, eliminado, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NULL, 'PENDENTE', ?, NULL, ?, 0, ?, ?)`
  ).run(viagem.data, viagem.cliente_id, viagem.id, `Viagem ${viagem.numero}`, viagem.preco, viagem.numero, viagem.demo, agora, agora);
  const receitaId = Number(info.lastInsertRowid);
  if (viagem.adiantamento > 0) {
    db2.prepare(
      `INSERT INTO payments (receita_id, data, valor, metodo_pagamento, referencia, notas, demo, created_at)
       VALUES (?, ?, ?, NULL, ?, 'Adiantamento da viagem', ?, ?)`
    ).run(receitaId, viagem.data, Math.min(viagem.adiantamento, viagem.preco), viagem.numero, viagem.demo, agora);
  }
  recalcularEstadoReceita(receitaId);
  registarAccao(sessao, "CRIAR", "revenues", receitaId, `autom\xE1tica da viagem ${viagem.numero}`);
}
function totalReceitas(inicio, fim) {
  const linha = obterBD().prepare("SELECT COALESCE(SUM(valor),0) AS total FROM revenues WHERE eliminado = 0 AND data BETWEEN ? AND ?").get(inicio, fim);
  return linha.total;
}
function contasAReceber() {
  const linha = obterBD().prepare(
    `SELECT COALESCE(SUM(r.valor - COALESCE(p.pago,0)), 0) AS total
       FROM revenues r
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.eliminado = 0 AND r.estado <> 'PAGO'`
  ).get();
  return linha.total;
}

// electron/services/veiculos.ts
function obterVeiculo(id) {
  const linha = obterBD().prepare("SELECT * FROM vehicles WHERE id = ?").get(id);
  if (!linha) throw new ErroNegocio("Ve\xEDculo n\xE3o encontrado.");
  return linha;
}
function validarVeiculo(dados) {
  return {
    matricula: matricula(dados.matricula),
    marca: textoObrigatorio(dados.marca, "marca", "A marca", 60),
    modelo: textoObrigatorio(dados.modelo, "modelo", "O modelo", 60),
    ano: inteiroOpcional(dados.ano, "ano", "O ano"),
    tipo: umDe(dados.tipo, TIPOS_VEICULO, "tipo", "O tipo", "CAMIAO"),
    cor: textoOpcional(dados.cor, 40),
    chassis: textoOpcional(dados.chassis, 60),
    quilometragem: numeroNaoNegativo(dados.quilometragem ?? 0, "quilometragem", "A quilometragem"),
    capacidade_carga: numeroOpcional(dados.capacidade_carga, "capacidade_carga", "A capacidade de carga"),
    capacidade_passageiros: inteiroOpcional(dados.capacidade_passageiros, "capacidade_passageiros", "A capacidade de passageiros"),
    tipo_combustivel: umDe(dados.tipo_combustivel, TIPOS_COMBUSTIVEL, "tipo_combustivel", "O tipo de combust\xEDvel", "DIESEL"),
    consumo_medio: numeroOpcional(dados.consumo_medio, "consumo_medio", "O consumo m\xE9dio"),
    estado: umDe(dados.estado, ESTADOS_VEICULO, "estado", "O estado", "DISPONIVEL"),
    notas: textoOpcional(dados.notas, 1e3)
  };
}
function garantirMatriculaLivre(matriculaNova, excluirId) {
  const existente = obterBD().prepare("SELECT id, eliminado FROM vehicles WHERE matricula = ? COLLATE NOCASE").get(matriculaNova);
  if (!existente || existente.id === excluirId) return;
  throw new ErroNegocio(
    existente.eliminado ? "J\xE1 existe um ve\xEDculo eliminado com essa matr\xEDcula. Restaure-o em vez de criar outro." : "J\xE1 existe um ve\xEDculo com essa matr\xEDcula.",
    { campo: "matricula" }
  );
}
function criarVeiculo(sessao, dados, demo = 0) {
  const v = validarVeiculo(dados);
  garantirMatriculaLivre(v.matricula);
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO vehicles (matricula, marca, modelo, ano, tipo, cor, chassis, quilometragem,
         capacidade_carga, capacidade_passageiros, tipo_combustivel, consumo_medio, estado, notas,
         demo, eliminado, created_at, updated_at)
       VALUES (@matricula, @marca, @modelo, @ano, @tipo, @cor, @chassis, @quilometragem,
         @capacidade_carga, @capacidade_passageiros, @tipo_combustivel, @consumo_medio, @estado, @notas,
         @demo, 0, @created_at, @updated_at)`
  ).run({ ...v, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao, "CRIAR", "vehicles", Number(info.lastInsertRowid), v.matricula);
  return obterVeiculo(Number(info.lastInsertRowid));
}
function rentabilidadeVeiculos(periodo) {
  const inicio = periodo?.inicio ?? "0000-01-01";
  const fim = periodo?.fim ?? "9999-12-31";
  const linhas = obterBD().prepare(
    `SELECT
         v.id                AS veiculo_id,
         v.matricula         AS matricula,
         v.marca || ' ' || v.modelo AS descricao,
         v.estado            AS estado,
         COALESCE(t.receita, 0)      AS receita,
         COALESCE(t.viagens, 0)      AS viagens,
         COALESCE(t.km, 0)           AS km_percorridos,
         COALESCE(d.combustivel, 0)  AS custo_combustivel,
         COALESCE(d.manutencao, 0)   AS custo_manutencao,
         COALESCE(d.outras, 0)       AS outras_despesas
       FROM vehicles v
       LEFT JOIN (
         SELECT veiculo_id,
                SUM(preco) AS receita,
                COUNT(*)   AS viagens,
                SUM(CASE WHEN km_final IS NOT NULL AND km_inicial IS NOT NULL
                         THEN km_final - km_inicial ELSE COALESCE(distancia, 0) END) AS km
         FROM trips
         -- So viagens concluidas: a receita so e ganha quando o servico esta feito.
         WHERE eliminado = 0 AND estado = 'CONCLUIDA' AND data BETWEEN :inicio AND :fim
         GROUP BY veiculo_id
       ) t ON t.veiculo_id = v.id
       LEFT JOIN (
         SELECT veiculo_id,
                SUM(CASE WHEN categoria = 'COMBUSTIVEL' THEN valor ELSE 0 END) AS combustivel,
                SUM(CASE WHEN categoria IN ('MANUTENCAO','PNEUS','PECAS') THEN valor ELSE 0 END) AS manutencao,
                SUM(CASE WHEN categoria NOT IN ('COMBUSTIVEL','MANUTENCAO','PNEUS','PECAS') THEN valor ELSE 0 END) AS outras
         FROM expenses
         WHERE eliminado = 0 AND veiculo_id IS NOT NULL AND data BETWEEN :inicio AND :fim
         GROUP BY veiculo_id
       ) d ON d.veiculo_id = v.id
       WHERE v.eliminado = 0
       ORDER BY v.matricula`
  ).all({ inicio, fim });
  return linhas.map((l) => {
    const custo_total = l.custo_combustivel + l.custo_manutencao + l.outras_despesas;
    const lucro = l.receita - custo_total;
    return {
      ...l,
      custo_total,
      lucro,
      margem: l.receita > 0 ? lucro / l.receita * 100 : 0,
      receita_por_km: l.km_percorridos > 0 ? l.receita / l.km_percorridos : null,
      custo_por_km: l.km_percorridos > 0 ? custo_total / l.km_percorridos : null
    };
  });
}

// electron/services/viagens.ts
var ORIGEM_SQL5 = `
  FROM trips t
  LEFT JOIN clients  c ON c.id = t.cliente_id
  LEFT JOIN vehicles v ON v.id = t.veiculo_id
  LEFT JOIN drivers  m ON m.id = t.motorista_id
  LEFT JOIN (
    SELECT viagem_id, SUM(valor) AS despesas FROM expenses
    WHERE eliminado = 0 AND viagem_id IS NOT NULL GROUP BY viagem_id
  ) d ON d.viagem_id = t.id
`;
var COLUNAS_SQL5 = `
  t.*,
  c.nome AS cliente_nome,
  v.matricula AS veiculo_matricula,
  CASE WHEN v.id IS NULL THEN NULL ELSE v.marca || ' ' || v.modelo END AS veiculo_descricao,
  m.nome AS motorista_nome,
  COALESCE(d.despesas, 0) AS total_despesas,
  ROUND(t.preco - COALESCE(d.despesas, 0), 2) AS lucro,
  CASE WHEN t.preco > 0 THEN ROUND((t.preco - COALESCE(d.despesas,0)) * 100.0 / t.preco, 2) ELSE 0 END AS margem,
  ROUND(t.preco - t.adiantamento, 2) AS saldo,
  CASE WHEN t.km_final IS NOT NULL AND t.km_inicial IS NOT NULL THEN t.km_final - t.km_inicial ELSE NULL END AS km_percorridos,
  CASE WHEN t.km_final IS NOT NULL AND t.km_inicial IS NOT NULL AND t.km_final > t.km_inicial
       THEN ROUND(COALESCE(d.despesas,0) / (t.km_final - t.km_inicial), 2) ELSE NULL END AS custo_por_km,
  CASE WHEN t.km_final IS NOT NULL AND t.km_inicial IS NOT NULL AND t.km_final > t.km_inicial
       THEN ROUND(t.preco / (t.km_final - t.km_inicial), 2) ELSE NULL END AS receita_por_km
`;
function verificarConflitos(veiculoId, motoristaId, inicio, fim, excluirViagemId) {
  const db2 = obterBD();
  const fimEfectivo = fim ?? inicio;
  const resultado = { veiculo: null, motorista: null };
  const sql = (coluna) => `
    SELECT numero, data, COALESCE(data_fim, data) AS fim FROM trips
    WHERE ${coluna} = :id
      AND eliminado = 0
      AND estado IN ('PLANEADA','EM_ANDAMENTO')
      AND (:excluir IS NULL OR id <> :excluir)
      AND date(data) <= date(:fim)
      AND date(COALESCE(data_fim, data)) >= date(:inicio)
    LIMIT 1`;
  if (veiculoId) {
    const conflito = db2.prepare(sql("veiculo_id")).get({
      id: veiculoId,
      inicio,
      fim: fimEfectivo,
      excluir: excluirViagemId ?? null
    });
    if (conflito) resultado.veiculo = conflito.numero;
  }
  if (motoristaId) {
    const conflito = db2.prepare(sql("motorista_id")).get({
      id: motoristaId,
      inicio,
      fim: fimEfectivo,
      excluir: excluirViagemId ?? null
    });
    if (conflito) resultado.motorista = conflito.numero;
  }
  return resultado;
}
function garantirSemConflitos(veiculoId, motoristaId, inicio, fim, excluir) {
  const c = verificarConflitos(veiculoId, motoristaId, inicio, fim, excluir);
  if (c.veiculo) {
    throw new ErroNegocio(`Este ve\xEDculo j\xE1 est\xE1 afecto \xE0 viagem ${c.veiculo} nesse per\xEDodo.`, { campo: "veiculo_id" });
  }
  if (c.motorista) {
    throw new ErroNegocio(`Este motorista j\xE1 est\xE1 afecto \xE0 viagem ${c.motorista} nesse per\xEDodo.`, { campo: "motorista_id" });
  }
}
function listarViagens(consulta) {
  const condicoes = ["t.eliminado = 0"];
  const parametros = {};
  filtroIgual(condicoes, parametros, "t.estado", "estado", consulta.estado);
  filtroIgual(condicoes, parametros, "t.veiculo_id", "veiculo_id", consulta.veiculo_id);
  filtroIgual(condicoes, parametros, "t.motorista_id", "motorista_id", consulta.motorista_id);
  filtroIgual(condicoes, parametros, "t.cliente_id", "cliente_id", consulta.cliente_id);
  filtroPeriodo(condicoes, parametros, "t.data", consulta.inicio, consulta.fim);
  return listar(obterBD(), consulta, {
    origem: ORIGEM_SQL5,
    colunas: COLUNAS_SQL5,
    colunasPesquisa: ["t.numero", "t.origem", "t.destino", "t.carga", "c.nome", "v.matricula", "m.nome"],
    condicoes,
    parametros,
    ordenacaoPermitida: ["t.data", "t.numero", "t.preco", "t.estado", "t.created_at"],
    ordenacaoOmissao: "t.data"
  });
}
function obterViagem(id) {
  const linha = obterBD().prepare(`SELECT ${COLUNAS_SQL5} ${ORIGEM_SQL5} WHERE t.id = ?`).get(id);
  if (!linha) throw new ErroNegocio("Viagem n\xE3o encontrada.");
  return linha;
}
function validarViagem(dados) {
  const data = dataObrigatoria(dados.data, "data", "A data");
  const data_fim = dataOpcional(dados.data_fim, "data_fim", "A data de regresso");
  if (data_fim && data_fim < data) {
    throw new ErroNegocio("A data de regresso n\xE3o pode ser anterior a data de partida.", { campo: "data_fim" });
  }
  const km_inicial = numeroOpcional(dados.km_inicial, "km_inicial", "A quilometragem inicial");
  const km_final = numeroOpcional(dados.km_final, "km_final", "A quilometragem final");
  if (km_inicial !== null && km_final !== null && km_final < km_inicial) {
    throw new ErroNegocio("A quilometragem final n\xE3o pode ser inferior a inicial.", { campo: "km_final" });
  }
  const preco = numeroNaoNegativo(dados.preco ?? 0, "preco", "O pre\xE7o da viagem");
  const adiantamento = numeroNaoNegativo(dados.adiantamento ?? 0, "adiantamento", "O adiantamento");
  if (adiantamento > preco) {
    throw new ErroNegocio("O adiantamento n\xE3o pode ser superior ao pre\xE7o da viagem.", { campo: "adiantamento" });
  }
  return {
    data,
    data_fim,
    cliente_id: inteiroOpcional(dados.cliente_id, "cliente_id", "O cliente"),
    veiculo_id: inteiroOpcional(dados.veiculo_id, "veiculo_id", "O ve\xEDculo"),
    motorista_id: inteiroOpcional(dados.motorista_id, "motorista_id", "O motorista"),
    origem: textoObrigatorio(dados.origem, "origem", "A origem", 120),
    destino: textoObrigatorio(dados.destino, "destino", "O destino", 120),
    carga: textoOpcional(dados.carga, 200),
    peso_carga: numeroOpcional(dados.peso_carga, "peso_carga", "O peso da carga"),
    distancia: numeroOpcional(dados.distancia, "distancia", "A dist\xE2ncia"),
    km_inicial,
    km_final,
    preco: dinheiro(preco),
    adiantamento: dinheiro(adiantamento),
    estado: umDe(dados.estado, ESTADOS_VIAGEM, "estado", "O estado", "PLANEADA"),
    notas: textoOpcional(dados.notas, 1e3)
  };
}
function criarViagem(sessao, dados, demo = 0) {
  const v = validarViagem(dados);
  const db2 = obterBD();
  const criar = db2.transaction(() => {
    garantirSemConflitos(v.veiculo_id, v.motorista_id, v.data, v.data_fim, null);
    const numero2 = typeof dados.numero === "string" && dados.numero.trim() ? dados.numero.trim() : proximoNumeroViagem();
    const agora = agoraISO();
    const info = db2.prepare(
      `INSERT INTO trips (numero, data, data_fim, cliente_id, veiculo_id, motorista_id, origem, destino,
           carga, peso_carga, distancia, km_inicial, km_final, preco, adiantamento, estado, notas,
           demo, eliminado, created_at, updated_at)
         VALUES (@numero, @data, @data_fim, @cliente_id, @veiculo_id, @motorista_id, @origem, @destino,
           @carga, @peso_carga, @distancia, @km_inicial, @km_final, @preco, @adiantamento, @estado, @notas,
           @demo, 0, @created_at, @updated_at)`
    ).run({ ...v, numero: numero2, demo, created_at: agora, updated_at: agora });
    const id2 = Number(info.lastInsertRowid);
    if (v.estado === "EM_ANDAMENTO") aplicarEstadoOperacional(id2, v.veiculo_id, v.motorista_id, demo);
    return { id: id2, numero: numero2 };
  });
  const { id, numero } = criar();
  registarAccao(sessao, "CRIAR", "trips", id, numero);
  return obterViagem(id);
}
function aplicarEstadoOperacional(viagemId, veiculoId, motoristaId, demo) {
  const db2 = obterBD();
  if (veiculoId) {
    db2.prepare("UPDATE vehicles SET estado = 'EM_VIAGEM', updated_at = ? WHERE id = ? AND estado <> 'MANUTENCAO'").run(agoraISO(), veiculoId);
  }
  if (veiculoId && motoristaId) {
    const jaExiste = db2.prepare("SELECT 1 FROM vehicle_assignments WHERE viagem_id = ? AND activo = 1").get(viagemId);
    if (!jaExiste) {
      db2.prepare(
        `INSERT INTO vehicle_assignments (veiculo_id, motorista_id, viagem_id, inicio, fim, activo, demo, created_at)
         VALUES (?, ?, ?, ?, NULL, 1, ?, ?)`
      ).run(veiculoId, motoristaId, viagemId, hojeISO(), demo, agoraISO());
    }
  }
}
function iniciarViagem(sessao, id, kmInicial) {
  const viagem = obterViagem(id);
  if (viagem.estado !== "PLANEADA") {
    throw new ErroNegocio("S\xF3 \xE9 poss\xEDvel iniciar uma viagem que esteja planeada.");
  }
  if (!viagem.veiculo_id || !viagem.motorista_id) {
    throw new ErroNegocio("Atribua um ve\xEDculo e um motorista antes de iniciar a viagem.");
  }
  const db2 = obterBD();
  const km = kmInicial === void 0 || kmInicial === "" ? viagem.km_inicial : numeroNaoNegativo(kmInicial, "km_inicial", "A quilometragem inicial");
  const iniciar = db2.transaction(() => {
    garantirSemConflitos(viagem.veiculo_id, viagem.motorista_id, viagem.data, viagem.data_fim, id);
    db2.prepare("UPDATE trips SET estado = 'EM_ANDAMENTO', km_inicial = ?, updated_at = ? WHERE id = ?").run(km, agoraISO(), id);
    aplicarEstadoOperacional(id, viagem.veiculo_id, viagem.motorista_id, viagem.demo);
  });
  iniciar();
  registarAccao(sessao, "INICIAR", "trips", id, viagem.numero);
  return obterViagem(id);
}
function concluirViagem(sessao, id, dados = {}) {
  const viagem = obterViagem(id);
  if (viagem.estado === "CONCLUIDA") throw new ErroNegocio("Esta viagem j\xE1 est\xE1 conclu\xEDda.");
  if (viagem.estado === "CANCELADA") throw new ErroNegocio("N\xE3o \xE9 poss\xEDvel concluir uma viagem cancelada.");
  const preco = dados.preco === void 0 ? viagem.preco : dinheiro(numeroNaoNegativo(dados.preco, "preco", "O pre\xE7o da viagem"));
  if (preco <= 0) {
    throw new ErroNegocio("Indique o pre\xE7o da viagem antes de concluir.", { campo: "preco" });
  }
  const kmFinal = dados.km_final === void 0 || dados.km_final === "" ? viagem.km_final : numeroNaoNegativo(dados.km_final, "km_final", "A quilometragem final");
  if (kmFinal === null) {
    throw new ErroNegocio("Indique a quilometragem final para concluir a viagem.", { campo: "km_final" });
  }
  if (viagem.km_inicial !== null && kmFinal < viagem.km_inicial) {
    throw new ErroNegocio("A quilometragem final n\xE3o pode ser inferior a inicial.", { campo: "km_final" });
  }
  const dataFim = dados.data_fim === void 0 || dados.data_fim === "" ? viagem.data_fim ?? hojeISO() : dataObrigatoria(dados.data_fim, "data_fim", "A data de regresso");
  const db2 = obterBD();
  const concluir = db2.transaction(() => {
    db2.prepare(
      `UPDATE trips SET estado = 'CONCLUIDA', km_final = ?, data_fim = ?, preco = ?, updated_at = ? WHERE id = ?`
    ).run(kmFinal, dataFim, preco, agoraISO(), id);
    if (viagem.veiculo_id) {
      db2.prepare("UPDATE vehicles SET quilometragem = MAX(quilometragem, ?), updated_at = ? WHERE id = ?").run(kmFinal, agoraISO(), viagem.veiculo_id);
      db2.prepare("UPDATE vehicles SET estado = 'DISPONIVEL', updated_at = ? WHERE id = ? AND estado = 'EM_VIAGEM'").run(agoraISO(), viagem.veiculo_id);
    }
    db2.prepare("UPDATE vehicle_assignments SET activo = 0, fim = ? WHERE viagem_id = ? AND activo = 1").run(dataFim, id);
    if (dados.criar_receita !== false) {
      garantirReceitaDaViagem(sessao, {
        id,
        numero: viagem.numero,
        cliente_id: viagem.cliente_id,
        preco,
        adiantamento: viagem.adiantamento,
        data: dataFim,
        demo: viagem.demo
      });
    }
  });
  concluir();
  registarAccao(sessao, "CONCLUIR", "trips", id, viagem.numero);
  return obterViagem(id);
}
function despesasDaViagem(viagemId) {
  return obterBD().prepare(
    `SELECT id, viagem_id, categoria, descricao, valor, data, documento, origem, origem_id, created_at, updated_at
       FROM expenses WHERE viagem_id = ? AND eliminado = 0
       ORDER BY data DESC, id DESC`
  ).all(viagemId);
}
function adicionarDespesaViagem(sessao, viagemId, dados) {
  const viagem = obterViagem(viagemId);
  const categoria = umDe(dados.categoria, CATEGORIAS_DESPESA_VIAGEM, "categoria", "A categoria");
  const valor = dinheiro(numeroNaoNegativo(dados.valor, "valor", "O valor"));
  const data = dataObrigatoria(dados.data ?? viagem.data, "data", "A data");
  const descricao = textoOpcional(dados.descricao, 300);
  const documento = textoOpcional(dados.documento, 80);
  const db2 = obterBD();
  const gravar = db2.transaction(() => {
    const agora = agoraISO();
    const info = db2.prepare(
      `INSERT INTO trip_expenses (viagem_id, categoria, descricao, valor, data, documento, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(viagemId, categoria, descricao, valor, data, documento, agora, agora);
    sincronizarDespesa({
      origem: "VIAGEM",
      origem_id: Number(info.lastInsertRowid),
      data,
      categoria,
      descricao: descricao ?? `Despesa da viagem ${viagem.numero}`,
      valor,
      veiculo_id: viagem.veiculo_id,
      motorista_id: viagem.motorista_id,
      viagem_id: viagemId,
      documento,
      demo: viagem.demo
    });
  });
  gravar();
  registarAccao(sessao, "DESPESA_VIAGEM", "trips", viagemId, `${categoria} ${valor}`);
  return obterViagem(viagemId);
}
function rentabilidadeViagens(inicio, fim) {
  const linhas = obterBD().prepare(
    `SELECT
         t.id AS viagem_id, t.numero, t.data,
         c.nome AS cliente_nome, v.matricula AS veiculo_matricula,
         t.origem || ' -> ' || t.destino AS rota,
         t.preco AS receita,
         COALESCE(SUM(CASE WHEN e.categoria = 'COMBUSTIVEL'  THEN e.valor END), 0) AS combustivel,
         COALESCE(SUM(CASE WHEN e.categoria = 'PORTAGENS'    THEN e.valor END), 0) AS portagens,
         COALESCE(SUM(CASE WHEN e.categoria = 'ALIMENTACAO'  THEN e.valor END), 0) AS alimentacao,
         COALESCE(SUM(CASE WHEN e.categoria = 'ALOJAMENTO'   THEN e.valor END), 0) AS alojamento,
         COALESCE(SUM(CASE WHEN e.categoria NOT IN ('COMBUSTIVEL','PORTAGENS','ALIMENTACAO','ALOJAMENTO') THEN e.valor END), 0) AS outros,
         COALESCE(SUM(e.valor), 0) AS total_despesas
       FROM trips t
       LEFT JOIN clients  c ON c.id = t.cliente_id
       LEFT JOIN vehicles v ON v.id = t.veiculo_id
       LEFT JOIN expenses e ON e.viagem_id = t.id AND e.eliminado = 0
       WHERE t.eliminado = 0 AND t.estado <> 'CANCELADA' AND t.data BETWEEN ? AND ?
       GROUP BY t.id
       ORDER BY t.data DESC`
  ).all(inicio, fim);
  return linhas.map((l) => {
    const lucro = dinheiro(l.receita - l.total_despesas);
    return { ...l, lucro, margem: l.receita > 0 ? dinheiro(lucro / l.receita * 100) : 0 };
  });
}

// electron/services/dados-demo.ts
var TABELAS_DEMO = [
  "payments",
  "revenues",
  "expenses",
  "trip_expenses",
  "fuel_records",
  "maintenance_items",
  "maintenance_records",
  "vehicle_assignments",
  "documents",
  "trips",
  "clients",
  "suppliers",
  "drivers",
  "vehicles"
];
function existemDadosDemo() {
  const db2 = obterBD();
  for (const tabela of ["vehicles", "drivers", "clients", "trips"]) {
    const linha = db2.prepare(`SELECT COUNT(*) AS total FROM ${tabela} WHERE demo = 1`).get();
    if (linha.total > 0) return true;
  }
  return false;
}
function contarDadosDemo() {
  const db2 = obterBD();
  const resultado = {};
  for (const tabela of TABELAS_DEMO) {
    try {
      const linha = db2.prepare(`SELECT COUNT(*) AS total FROM ${tabela} WHERE demo = 1`).get();
      if (linha.total > 0) resultado[tabela] = linha.total;
    } catch {
    }
  }
  return resultado;
}
var GUIAO = [
  { v: 0, cliente: 0, origem: "Maputo", destino: "Beira", km: 1190, preco: 185e3, carga: "Cimento a granel", peso: 28e3, inicio: -100, duracao: 3, estado: "CONCLUIDA" },
  { v: 1, cliente: 1, origem: "Beira", destino: "Tete", km: 590, preco: 98e3, carga: "Material de constru\xE7\xE3o", peso: 22e3, inicio: -92, duracao: 2, estado: "CONCLUIDA", adiantamento: 0.4 },
  { v: 2, cliente: 4, origem: "Maputo", destino: "Xai-Xai", km: 210, preco: 18500, carga: "Mercadoria diversa", peso: 1100, inicio: -84, duracao: 1, estado: "CONCLUIDA" },
  { v: 0, cliente: 3, origem: "Maputo", destino: "Nampula", km: 2050, preco: 31e4, carga: "Bens alimentares", peso: 29e3, inicio: -70, duracao: 4, estado: "CONCLUIDA", adiantamento: 0.5, factorCombustivel: 1.6 },
  { v: 1, cliente: 0, origem: "Maputo", destino: "Inhambane", km: 470, preco: 78e3, carga: "Cimento ensacado", peso: 24e3, inicio: -55, duracao: 2, estado: "CONCLUIDA", multa: { valor: 2500, descricao: "Multa por excesso de peso" } },
  { v: 2, cliente: 1, origem: "Beira", destino: "Chimoio", km: 200, preco: 16e3, carga: "Encomendas", peso: 900, inicio: -40, duracao: 1, estado: "CONCLUIDA" },
  { v: 0, cliente: 2, origem: "Nampula", destino: "Lichinga", km: 700, preco: 125e3, carga: "Fertilizantes", peso: 26e3, inicio: -30, duracao: 2, estado: "CONCLUIDA" },
  { v: 1, cliente: 4, origem: "Maputo", destino: "Beira", km: 1190, preco: 185e3, carga: "Var\xE3o de a\xE7o", peso: 25e3, inicio: -9, duracao: 3, estado: "CONCLUIDA", adiantamento: 0.3 },
  { v: 0, cliente: 3, origem: "Tete", destino: "Maputo", km: 1550, preco: 24e4, carga: "Carv\xE3o ensacado", peso: 29e3, inicio: -2, duracao: 3, estado: "EM_ANDAMENTO", adiantamento: 0.4 },
  { v: 2, cliente: 2, origem: "Maputo", destino: "Maxixe", km: 450, preco: 32e3, carga: "Equipamento agr\xEDcola", peso: 1150, inicio: 2, duracao: 2, estado: "PLANEADA" }
];
var PRECO_DIESEL = 82.5;
function criarDadosDemo(sessao) {
  if (existemDadosDemo()) return contarDadosDemo();
  const hoje = hojeISO();
  const dia = (relativo) => adicionarDias(hoje, relativo);
  const D = 1;
  const criar = obterBD().transaction(() => {
    const veiculos = [
      criarVeiculo(sessao, {
        matricula: "AAA-123-MC",
        marca: "Scania",
        modelo: "R440",
        ano: 2018,
        tipo: "CAMIAO_ARTICULADO",
        cor: "Branco",
        chassis: "DEMO9X1TR440A2018",
        quilometragem: 396800,
        capacidade_carga: 3e4,
        tipo_combustivel: "DIESEL",
        consumo_medio: 2.8,
        estado: "DISPONIVEL",
        notas: "Registo de demonstra\xE7\xE3o."
      }, D),
      criarVeiculo(sessao, {
        matricula: "ABC-456-MP",
        marca: "Mercedes-Benz",
        modelo: "Actros 2645",
        ano: 2020,
        tipo: "CAMIAO",
        cor: "Azul",
        chassis: "DEMO7K2ACT2645B20",
        quilometragem: 226300,
        capacidade_carga: 25e3,
        tipo_combustivel: "DIESEL",
        consumo_medio: 3.1,
        estado: "DISPONIVEL",
        notas: "Registo de demonstra\xE7\xE3o."
      }, D),
      criarVeiculo(sessao, {
        matricula: "ADE-789-MC",
        marca: "Toyota",
        modelo: "Hiace",
        ano: 2019,
        tipo: "CARRINHA",
        cor: "Prata",
        chassis: "DEMO3H4HIACE2019C",
        quilometragem: 151200,
        capacidade_carga: 1200,
        capacidade_passageiros: 3,
        tipo_combustivel: "DIESEL",
        consumo_medio: 9.5,
        estado: "DISPONIVEL",
        notas: "Registo de demonstra\xE7\xE3o."
      }, D)
    ];
    const motoristas = [
      criarMotorista(sessao, {
        nome: "Joaquim Manuel Chissano",
        bi: "110100234567B",
        nuit: "100234567",
        telefone: "84 512 3344",
        data_nascimento: "1985-04-12",
        numero_carta: "MZ-0234-567",
        categoria_carta: "C+E",
        validade_carta: dia(240),
        endereco: "Bairro Central, Maputo",
        data_contratacao: "2019-03-01",
        salario: 32e3,
        estado: "ACTIVO",
        notas: "Registo de demonstra\xE7\xE3o."
      }, D),
      criarMotorista(sessao, {
        nome: "Armando Sitoe",
        bi: "110100987654A",
        nuit: "100987654",
        telefone: "82 447 8890",
        data_nascimento: "1990-09-23",
        numero_carta: "MZ-0987-654",
        categoria_carta: "C+E",
        validade_carta: dia(18),
        endereco: "Matola, Maputo Prov\xEDncia",
        data_contratacao: "2021-06-15",
        salario: 28500,
        estado: "ACTIVO",
        notas: "Registo de demonstra\xE7\xE3o."
      }, D),
      criarMotorista(sessao, {
        nome: "Carlos Alberto Nhamirre",
        bi: "110100445566C",
        nuit: "100445566",
        telefone: "87 233 1120",
        data_nascimento: "1982-01-30",
        numero_carta: "MZ-0445-566",
        categoria_carta: "C",
        validade_carta: dia(520),
        endereco: "Beira, Sofala",
        data_contratacao: "2018-11-20",
        salario: 3e4,
        estado: "ACTIVO",
        notas: "Registo de demonstra\xE7\xE3o."
      }, D),
      criarMotorista(sessao, {
        nome: "Fernando Machava",
        bi: "110100778899D",
        nuit: "100778899",
        telefone: "84 909 2210",
        data_nascimento: "1993-07-08",
        numero_carta: "MZ-0778-899",
        categoria_carta: "B",
        validade_carta: dia(-12),
        endereco: "Nampula",
        data_contratacao: "2022-02-01",
        salario: 24e3,
        estado: "FERIAS",
        notas: "Registo de demonstra\xE7\xE3o."
      }, D)
    ];
    const clientes = [
      criarCliente(sessao, { nome: "Cimentos de Mo\xE7ambique, SA", nuit: "400112233", contacto: "Eng. Rui Baptista", telefone: "21 400 110", email: "logistica@cimentosdemz.co.mz", cidade: "Matola", provincia: "Maputo Prov\xEDncia", notas: "Registo de demonstra\xE7\xE3o." }, D),
      criarCliente(sessao, { nome: "Distribuidora Zambeze, Lda", nuit: "400556677", contacto: "Sra. Ana Cumbe", telefone: "82 330 4455", email: "geral@zambezedist.co.mz", cidade: "Beira", provincia: "Sofala", notas: "Registo de demonstra\xE7\xE3o." }, D),
      criarCliente(sessao, { nome: "Agro Niassa, Lda", nuit: "400889900", contacto: "Sr. Paulo Matola", telefone: "86 771 2233", cidade: "Lichinga", provincia: "Niassa", notas: "Registo de demonstra\xE7\xE3o." }, D),
      criarCliente(sessao, { nome: "Mercado Grossista Nampula", nuit: "400223344", contacto: "Sr. Ibrahimo Sale", telefone: "84 220 9911", cidade: "Nampula", provincia: "Nampula", notas: "Registo de demonstra\xE7\xE3o." }, D),
      criarCliente(sessao, { nome: "Construtora Limpopo, SA", nuit: "400667788", contacto: "Eng.a Marta Nhaca", telefone: "21 990 220", email: "obras@limpopo.co.mz", cidade: "Xai-Xai", provincia: "Gaza", notas: "Registo de demonstra\xE7\xE3o." }, D)
    ];
    criarFornecedor(sessao, { nome: "Petromoc", nuit: "400010101", telefone: "21 720 100", categoria: "Combust\xEDvel", notas: "Registo de demonstra\xE7\xE3o." }, D);
    const oficina = criarFornecedor(sessao, { nome: "Oficina Central Maputo", nuit: "400020202", telefone: "21 310 455", categoria: "Manuten\xE7\xE3o", notas: "Registo de demonstra\xE7\xE3o." }, D);
    const documentos = [
      [0, "SEGURO", "EMOSE-2026-0451", 12],
      [0, "INSPECCAO", "INS-2026-8891", 95],
      [0, "LIVRETE", "LIV-AAA123MC", 900],
      [1, "SEGURO", "EMOSE-2026-0777", 140],
      [1, "INSPECCAO", "INS-2026-9120", -5],
      [2, "SEGURO", "HOLLARD-2026-311", 26],
      [2, "MANIFESTO", "MAN-2026-0088", 5],
      [2, "INSPECCAO", "INS-2026-4410", 210]
    ];
    for (const [v, tipo, numero, dias] of documentos) {
      criarDocumento(sessao, {
        entidade: "VEICULO",
        entidade_id: veiculos[v].id,
        tipo,
        numero,
        emissao: dia(dias - 365),
        validade: dia(dias),
        notas: "Registo de demonstra\xE7\xE3o."
      }, D);
    }
    const odometro = veiculos.map((v) => v.quilometragem);
    const historico = veiculos.map((v, i) => ({ v: i, dia: -1e3, km: v.quilometragem }));
    const odometroEm = (v, diaRelativo) => historico.filter((h) => h.v === v && h.dia <= diaRelativo).sort((a, b) => b.dia - a.dia)[0]?.km ?? veiculos[v].quilometragem;
    const primeiraViagem = /* @__PURE__ */ new Set();
    const variacao = [1.02, 0.97, 1.04, 1, 0.98, 1.03, 0.99, 1.01, 1, 1];
    [...GUIAO].sort((a, b) => a.inicio - b.inicio).forEach((g, indice) => {
      const veiculo = veiculos[g.v];
      const consumo = veiculo.consumo_medio ?? 3;
      const dataInicio = dia(g.inicio);
      const dataFim = dia(g.inicio + g.duracao);
      if (!primeiraViagem.has(g.v)) {
        primeiraViagem.add(g.v);
        criarRegistoCombustivel(sessao, {
          data: dia(g.inicio - 1),
          veiculo_id: veiculo.id,
          motorista_id: motoristas[g.v].id,
          posto: `Petromoc ${g.origem}`,
          litros: g.v === 2 ? 60 : 380,
          preco_litro: PRECO_DIESEL,
          odometro: odometro[g.v],
          metodo_pagamento: "DINHEIRO",
          recibo: `PTM-${7e3 + g.v}`,
          notas: "Registo de demonstra\xE7\xE3o."
        }, D);
      }
      const viagem = criarViagem(sessao, {
        data: dataInicio,
        data_fim: dataFim,
        cliente_id: clientes[g.cliente].id,
        veiculo_id: veiculo.id,
        motorista_id: motoristas[g.v].id,
        origem: g.origem,
        destino: g.destino,
        carga: g.carga,
        peso_carga: g.peso,
        distancia: g.km,
        km_inicial: g.estado === "PLANEADA" ? null : odometro[g.v],
        preco: g.preco,
        adiantamento: Math.round(g.preco * (g.adiantamento ?? 0)),
        estado: "PLANEADA",
        notas: "Registo de demonstra\xE7\xE3o."
      }, D);
      if (g.estado !== "PLANEADA") {
        if (g.km > 200) {
          adicionarDespesaViagem(sessao, viagem.id, { categoria: "PORTAGENS", descricao: "Portagens", valor: Math.round(g.km * 3.5), data: dataInicio });
        }
        adicionarDespesaViagem(sessao, viagem.id, { categoria: "ALIMENTACAO", descricao: "Ajudas de custo do motorista", valor: 750 * g.duracao, data: dataInicio });
        if (g.duracao > 1) {
          adicionarDespesaViagem(sessao, viagem.id, { categoria: "ALOJAMENTO", descricao: "Pernoita", valor: 1500 * (g.duracao - 1), data: dia(g.inicio + 1) });
        }
        if (g.multa) {
          adicionarDespesaViagem(sessao, viagem.id, { categoria: "MULTAS", descricao: g.multa.descricao, valor: g.multa.valor, data: dia(g.inicio + 1) });
        }
      }
      if (g.estado === "CONCLUIDA") {
        iniciarViagem(sessao, viagem.id, odometro[g.v]);
        const kmFinal = odometro[g.v] + g.km + Math.round(g.km * 0.015);
        concluirViagem(sessao, viagem.id, { km_final: kmFinal, data_fim: dataFim, preco: g.preco });
        const litros = Math.round((kmFinal - odometro[g.v]) / consumo * (g.factorCombustivel ?? variacao[indice]) * 10) / 10;
        criarRegistoCombustivel(sessao, {
          data: dataFim,
          veiculo_id: veiculo.id,
          motorista_id: motoristas[g.v].id,
          viagem_id: viagem.id,
          posto: `Petromoc ${g.destino}`,
          litros,
          preco_litro: PRECO_DIESEL,
          odometro: kmFinal,
          metodo_pagamento: indice % 2 === 0 ? "DINHEIRO" : "MPESA",
          recibo: `PTM-${8100 + indice}`,
          notas: "Registo de demonstra\xE7\xE3o."
        }, D);
        odometro[g.v] = kmFinal;
        historico.push({ v: g.v, dia: g.inicio + g.duracao, km: kmFinal });
      } else if (g.estado === "EM_ANDAMENTO") {
        iniciarViagem(sessao, viagem.id, odometro[g.v]);
      }
    });
    const kmRevisao = odometroEm(0, -45);
    criarManutencao(sessao, {
      veiculo_id: veiculos[0].id,
      data: dia(-45),
      odometro: kmRevisao,
      tipo: "PREVENTIVA",
      descricao: "Revis\xE3o dos 400.000 km",
      oficina: "Oficina Central Maputo",
      mecanico: "Sr. Dias",
      custo_mao_obra: 8500,
      proxima_data: dia(135),
      proxima_km: kmRevisao + 15e3,
      estado: "CONCLUIDA",
      notas: "Registo de demonstra\xE7\xE3o.",
      itens: [
        { categoria: "OLEO", descricao: "\xD3leo motor 15W40 (20 L)", quantidade: 2, custo_unitario: 6200 },
        { categoria: "FILTROS", descricao: "Kit de filtros (\xF3leo, ar, gas\xF3leo)", quantidade: 1, custo_unitario: 4300 },
        { categoria: "TRAVOES", descricao: "Cal\xE7os de trav\xE3o dianteiros", quantidade: 2, custo_unitario: 3100 }
      ]
    }, D);
    const kmCarrinha = odometroEm(2, -95);
    criarManutencao(sessao, {
      veiculo_id: veiculos[2].id,
      data: dia(-95),
      odometro: kmCarrinha,
      tipo: "PREVENTIVA",
      descricao: "Mudan\xE7a de \xF3leo e filtros",
      oficina: "Oficina Central Maputo",
      custo_pecas: 3600,
      custo_mao_obra: 1200,
      proxima_data: dia(-5),
      proxima_km: kmCarrinha + 5e3,
      estado: "CONCLUIDA",
      notas: "Registo de demonstra\xE7\xE3o."
    }, D);
    criarManutencao(sessao, {
      veiculo_id: veiculos[1].id,
      data: dia(-2),
      odometro: odometroEm(1, -2),
      tipo: "CORRECTIVA",
      descricao: "Substitui\xE7\xE3o de embraiagem",
      oficina: "Oficina Central Maputo",
      mecanico: "Sr. Dias",
      custo_mao_obra: 9e3,
      estado: "EM_ANDAMENTO",
      notas: "Registo de demonstra\xE7\xE3o.",
      itens: [{ categoria: "CAIXA", descricao: "Kit de embraiagem", quantidade: 1, custo_unitario: 28500 }]
    }, D);
    criarManutencao(sessao, {
      veiculo_id: veiculos[2].id,
      data: dia(8),
      tipo: "PREVENTIVA",
      descricao: "Revis\xE3o peri\xF3dica (em atraso)",
      oficina: "Oficina Central Maputo",
      custo_pecas: 3800,
      custo_mao_obra: 1500,
      proxima_km: odometro[2] + 1e4,
      estado: "AGENDADA",
      notas: "Registo de demonstra\xE7\xE3o."
    }, D);
    const despesasGerais = [
      { categoria: "SALARIOS", descricao: "Sal\xE1rios do m\xEAs anterior", valor: 114500, dia: -12 },
      { categoria: "SEGUROS", descricao: "Pr\xE9mio trimestral do seguro da frota", valor: 68e3, dia: -20 },
      { categoria: "DOCUMENTACAO", descricao: "Renova\xE7\xE3o de licen\xE7as de transporte", valor: 12500, dia: -38 },
      { categoria: "PNEUS", descricao: "Quatro pneus 315/80 R22.5", valor: 46e3, dia: -50, veiculo: 0, fornecedor: true },
      { categoria: "ADMINISTRATIVO", descricao: "Material de escrit\xF3rio e comunica\xE7\xF5es", valor: 7800, dia: -6 },
      { categoria: "IMPOSTOS", descricao: "Imposto de circula\xE7\xE3o", valor: 22e3, dia: -70 }
    ];
    for (const d of despesasGerais) {
      criarDespesa(sessao, {
        data: dia(d.dia),
        categoria: d.categoria,
        descricao: d.descricao,
        valor: d.valor,
        veiculo_id: d.veiculo !== void 0 ? veiculos[d.veiculo].id : null,
        fornecedor_id: d.fornecedor ? oficina.id : null,
        metodo_pagamento: "TRANSFERENCIA",
        notas: "Registo de demonstra\xE7\xE3o."
      }, D);
    }
    const receitas = obterBD().prepare("SELECT id, data, valor FROM revenues WHERE demo = 1 AND estado <> 'PAGO' ORDER BY data").all();
    for (const receita of receitas) {
      const saldo = obterBD().prepare("SELECT r.valor - COALESCE((SELECT SUM(valor) FROM payments WHERE receita_id = r.id), 0) AS saldo FROM revenues r WHERE r.id = ?").get(receita.id);
      if (saldo.saldo <= 0) continue;
      const antiga = receita.data < dia(-30);
      const valor = antiga ? saldo.saldo : receita.data < dia(-25) ? Math.round(saldo.saldo / 2) : 0;
      if (valor <= 0) continue;
      const dataPagamento = adicionarDias(receita.data, 14) > hoje ? hoje : adicionarDias(receita.data, 14);
      registarPagamento(sessao, {
        receita_id: receita.id,
        data: dataPagamento,
        valor,
        metodo_pagamento: "TRANSFERENCIA",
        referencia: `TRF-${receita.id.toString().padStart(5, "0")}`
      }, D);
    }
  });
  criar();
  const contagem = contarDadosDemo();
  registarAccao(sessao, "CRIAR_DEMO", "sistema", null, `${GUIAO.length} viagens`);
  registar("INFO", "Dados de demonstra\xE7\xE3o criados.");
  return contagem;
}

// shared/labels.ts
var LABEL_ESTADO_VEICULO = {
  DISPONIVEL: "Dispon\xEDvel",
  EM_VIAGEM: "Em viagem",
  MANUTENCAO: "Em manuten\xE7\xE3o",
  INACTIVO: "Inactivo"
};
var LABEL_TIPO_VEICULO = {
  CAMIAO: "Cami\xE3o",
  CAMIAO_ARTICULADO: "Cami\xE3o articulado",
  CARRINHA: "Carrinha",
  AUTOCARRO: "Autocarro",
  MINIBUS: "Minibus",
  LIGEIRO: "Ligeiro",
  REBOQUE: "Reboque",
  CISTERNA: "Cisterna",
  BASCULANTE: "Basculante",
  OUTRO: "Outro"
};
var LABEL_ESTADO_MOTORISTA = {
  ACTIVO: "Activo",
  INACTIVO: "Inactivo",
  FERIAS: "F\xE9rias",
  SUSPENSO: "Suspenso"
};
var LABEL_ESTADO_VIAGEM = {
  PLANEADA: "Planeada",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDA: "Conclu\xEDda",
  CANCELADA: "Cancelada"
};
var LABEL_CATEGORIA_DESPESA = {
  COMBUSTIVEL: "Combust\xEDvel",
  MANUTENCAO: "Manuten\xE7\xE3o",
  SALARIOS: "Sal\xE1rios",
  PORTAGENS: "Portagens",
  ALIMENTACAO: "Alimenta\xE7\xE3o",
  ALOJAMENTO: "Alojamento",
  SEGUROS: "Seguros",
  DOCUMENTACAO: "Documenta\xE7\xE3o",
  IMPOSTOS: "Impostos",
  MULTAS: "Multas",
  PNEUS: "Pneus",
  PECAS: "Pe\xE7as",
  ADMINISTRATIVO: "Administrativo",
  OUTROS: "Outros"
};
var LABEL_METODO_PAGAMENTO = {
  DINHEIRO: "Dinheiro",
  MPESA: "M-Pesa",
  EMOLA: "e-Mola",
  TRANSFERENCIA: "Transferencia banc\xE1ria",
  CARTAO: "Cart\xE3o",
  CHEQUE: "Cheque",
  CREDITO: "Cr\xE9dito"
};
var LABEL_ESTADO_PAGAMENTO = {
  PENDENTE: "Pendente",
  PARCIAL: "Parcial",
  PAGO: "Pago"
};
var LABEL_TIPO_MANUTENCAO = {
  PREVENTIVA: "Preventiva",
  CORRECTIVA: "Correctiva"
};
var LABEL_ESTADO_MANUTENCAO = {
  AGENDADA: "Agendada",
  EM_ANDAMENTO: "Em andamento",
  CONCLUIDA: "Conclu\xEDda"
};
var LABEL_TIPO_DOCUMENTO = {
  LIVRETE: "Livrete",
  SEGURO: "Seguro",
  INSPECCAO: "Inspec\xE7\xE3o",
  MANIFESTO: "Manifesto",
  LICENCA: "Licen\xE7a",
  CARTA_CONDUCAO: "Carta de condu\xE7\xE3o",
  BI: "Bilhete de identidade",
  OUTRO: "Outro"
};
var LABEL_ESTADO_VALIDADE = {
  VENCIDO: "Vencido",
  VENCE_HOJE: "Vence hoje",
  VENCE_7: "Vence em 7 dias",
  VENCE_30: "Vence em 30 dias",
  VALIDO: "V\xE1lido"
};

// electron/services/painel.ts
function resumoFinanceiro(inicio, fim) {
  const db2 = obterBD();
  const receitas = totalReceitas(inicio, fim);
  const despesas = totalDespesas(inicio, fim);
  const lucro = dinheiro(receitas - despesas);
  const estadoContas = db2.prepare(
    `SELECT
         COALESCE(SUM(COALESCE(p.pago,0)), 0) AS pagas,
         COALESCE(SUM(r.valor - COALESCE(p.pago,0)), 0) AS pendentes
       FROM revenues r
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.eliminado = 0 AND r.data BETWEEN ? AND ?`
  ).get(inicio, fim);
  const porMetodo = db2.prepare(
    `SELECT COALESCE(p.metodo_pagamento, 'DINHEIRO') AS metodo, SUM(p.valor) AS valor
       FROM payments p
       JOIN revenues r ON r.id = p.receita_id AND r.eliminado = 0
       WHERE p.data BETWEEN ? AND ?
       GROUP BY metodo ORDER BY valor DESC`
  ).all(inicio, fim);
  const evolucaoReceitas = db2.prepare(
    `SELECT substr(data,1,7) AS mes, SUM(valor) AS valor FROM revenues
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes ORDER BY mes`
  ).all(inicio, fim);
  const evolucaoDespesas = db2.prepare(
    `SELECT substr(data,1,7) AS mes, SUM(valor) AS valor FROM expenses
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes ORDER BY mes`
  ).all(inicio, fim);
  const meses = Array.from(/* @__PURE__ */ new Set([...evolucaoReceitas.map((l) => l.mes), ...evolucaoDespesas.map((l) => l.mes)])).sort();
  const evolucao = meses.map((mes) => ({
    etiqueta: etiquetaMes(`${mes}-01`),
    receita: dinheiro(evolucaoReceitas.find((l) => l.mes === mes)?.valor ?? 0),
    despesa: dinheiro(evolucaoDespesas.find((l) => l.mes === mes)?.valor ?? 0)
  }));
  const categorias = despesasPorCategoria(inicio, fim).map((l) => ({
    etiqueta: LABEL_CATEGORIA_DESPESA[l.etiqueta] ?? l.etiqueta,
    valor: dinheiro(l.valor)
  }));
  return {
    receitas: dinheiro(receitas),
    despesas: dinheiro(despesas),
    lucro,
    margem: receitas > 0 ? dinheiro(lucro / receitas * 100) : 0,
    contas_a_receber: dinheiro(contasAReceber()),
    contas_pagas: dinheiro(estadoContas.pagas),
    contas_pendentes: dinheiro(estadoContas.pendentes),
    receitas_por_metodo: porMetodo.map((l) => ({
      etiqueta: LABEL_METODO_PAGAMENTO[l.metodo] ?? l.metodo,
      valor: dinheiro(l.valor)
    })),
    despesas_por_categoria: categorias,
    evolucao
  };
}

// electron/services/relatorios.ts
var RELATORIOS_DISPONIVEIS = [
  { chave: "frota", titulo: "Relat\xF3rio de frota", descricao: "Estado, quilometragem e utiliza\xE7\xE3o de cada ve\xEDculo." },
  { chave: "viagens", titulo: "Relat\xF3rio de viagens", descricao: "Todas as viagens do per\xEDodo, com receita e estado." },
  { chave: "receitas", titulo: "Relat\xF3rio de receitas", descricao: "Factura\xE7\xE3o, valores recebidos e saldos em d\xEDvida." },
  { chave: "despesas", titulo: "Relat\xF3rio de despesas", descricao: "Todos os custos do per\xEDodo por categoria." },
  { chave: "combustivel", titulo: "Relat\xF3rio de combust\xEDvel", descricao: "Litros, custo e consumo por ve\xEDculo." },
  { chave: "manutencao", titulo: "Relat\xF3rio de manuten\xE7\xE3o", descricao: "Interven\xE7\xF5es, custos e pr\xF3ximas revis\xF5es." },
  { chave: "motoristas", titulo: "Relat\xF3rio de motoristas", descricao: "Viagens, quil\xF3metros e receita por motorista." },
  { chave: "rentabilidade-veiculo", titulo: "Rentabilidade por ve\xEDculo", descricao: "Que ve\xEDculos d\xE3o lucro e quais d\xE3o preju\xEDzo." },
  { chave: "rentabilidade-viagem", titulo: "Rentabilidade por viagem", descricao: "Receita, despesas e lucro de cada viagem." },
  { chave: "financeiro", titulo: "Relat\xF3rio financeiro", descricao: "Resumo de receitas, despesas e resultado." },
  { chave: "documentos", titulo: "Documentos a vencer", descricao: "Seguros, inspec\xE7\xF5es e cartas por renovar." }
];
var moeda = (valor) => `${dinheiro(valor).toLocaleString("pt-PT", { useGrouping: "always", minimumFractionDigits: 2, maximumFractionDigits: 2 })} MZN`;
function somar(linhas, chaves) {
  const totais = {};
  for (const chave of chaves) {
    totais[chave] = dinheiro(linhas.reduce((soma, l) => soma + (Number(l[chave]) || 0), 0));
  }
  return totais;
}
function relatorioFrota(inicio, fim) {
  const rent = rentabilidadeVeiculos({ inicio, fim });
  const veiculos = obterBD().prepare("SELECT id, matricula, marca, modelo, ano, tipo, estado, quilometragem, tipo_combustivel FROM vehicles WHERE eliminado = 0 ORDER BY matricula").all();
  const linhas = veiculos.map((v) => {
    const r = rent.find((x) => x.veiculo_id === v.id);
    return {
      matricula: v.matricula,
      veiculo: `${v.marca} ${v.modelo}`,
      ano: v.ano,
      tipo: LABEL_TIPO_VEICULO[v.tipo] ?? v.tipo,
      estado: LABEL_ESTADO_VEICULO[v.estado] ?? v.estado,
      quilometragem: v.quilometragem,
      viagens: r?.viagens ?? 0,
      km_periodo: r?.km_percorridos ?? 0,
      receita: r?.receita ?? 0,
      custo_total: r?.custo_total ?? 0,
      lucro: r?.lucro ?? 0
    };
  });
  return {
    subtitulo: "Situa\xE7\xE3o da frota e desempenho no per\xEDodo",
    colunas: [
      { chave: "matricula", titulo: "Matr\xEDcula", tipo: "texto" },
      { chave: "veiculo", titulo: "Ve\xEDculo", tipo: "texto" },
      { chave: "ano", titulo: "Ano", tipo: "inteiro" },
      { chave: "tipo", titulo: "Tipo", tipo: "texto" },
      { chave: "estado", titulo: "Estado", tipo: "texto" },
      { chave: "quilometragem", titulo: "Km actuais", tipo: "numero" },
      { chave: "viagens", titulo: "Viagens", tipo: "inteiro" },
      { chave: "km_periodo", titulo: "Km no per\xEDodo", tipo: "numero" },
      { chave: "receita", titulo: "Receita", tipo: "moeda" },
      { chave: "custo_total", titulo: "Custos", tipo: "moeda" },
      { chave: "lucro", titulo: "Lucro", tipo: "moeda" }
    ],
    linhas,
    totais: somar(linhas, ["viagens", "km_periodo", "receita", "custo_total", "lucro"]),
    resumo: [
      { etiqueta: "Ve\xEDculos activos", valor: String(veiculos.filter((v) => v.estado !== "INACTIVO").length) },
      { etiqueta: "Em viagem", valor: String(veiculos.filter((v) => v.estado === "EM_VIAGEM").length) },
      { etiqueta: "Em manuten\xE7\xE3o", valor: String(veiculos.filter((v) => v.estado === "MANUTENCAO").length) }
    ]
  };
}
function relatorioViagens(inicio, fim) {
  const linhas = obterBD().prepare(
    `SELECT t.numero, t.data, COALESCE(c.nome,'--') AS cliente, COALESCE(v.matricula,'--') AS veiculo,
              COALESCE(m.nome,'--') AS motorista, t.origem || ' -> ' || t.destino AS rota,
              t.estado, t.preco AS receita,
              COALESCE((SELECT SUM(valor) FROM expenses WHERE viagem_id = t.id AND eliminado = 0), 0) AS despesas,
              t.preco - COALESCE((SELECT SUM(valor) FROM expenses WHERE viagem_id = t.id AND eliminado = 0), 0) AS lucro
       FROM trips t
       LEFT JOIN clients c ON c.id = t.cliente_id
       LEFT JOIN vehicles v ON v.id = t.veiculo_id
       LEFT JOIN drivers m ON m.id = t.motorista_id
       WHERE t.eliminado = 0 AND t.data BETWEEN ? AND ?
       ORDER BY t.data DESC`
  ).all(inicio, fim);
  for (const l of linhas) l.estado = LABEL_ESTADO_VIAGEM[l.estado] ?? l.estado;
  return {
    subtitulo: "Viagens realizadas no per\xEDodo",
    colunas: [
      { chave: "numero", titulo: "N\xFAmero", tipo: "texto" },
      { chave: "data", titulo: "Data", tipo: "data" },
      { chave: "cliente", titulo: "Cliente", tipo: "texto" },
      { chave: "veiculo", titulo: "Ve\xEDculo", tipo: "texto" },
      { chave: "motorista", titulo: "Motorista", tipo: "texto" },
      { chave: "rota", titulo: "Rota", tipo: "texto" },
      { chave: "estado", titulo: "Estado", tipo: "texto" },
      { chave: "receita", titulo: "Receita", tipo: "moeda" },
      { chave: "despesas", titulo: "Despesas", tipo: "moeda" },
      { chave: "lucro", titulo: "Lucro", tipo: "moeda" }
    ],
    linhas,
    totais: somar(linhas, ["receita", "despesas", "lucro"]),
    resumo: [{ etiqueta: "Total de viagens", valor: String(linhas.length) }]
  };
}
function relatorioReceitas(inicio, fim) {
  const linhas = obterBD().prepare(
    `SELECT r.data, COALESCE(c.nome,'--') AS cliente, r.descricao, COALESCE(t.numero,'--') AS viagem,
              r.valor, COALESCE(p.pago,0) AS recebido, r.valor - COALESCE(p.pago,0) AS saldo, r.estado
       FROM revenues r
       LEFT JOIN clients c ON c.id = r.cliente_id
       LEFT JOIN trips t ON t.id = r.viagem_id
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.eliminado = 0 AND r.data BETWEEN ? AND ?
       ORDER BY r.data DESC`
  ).all(inicio, fim);
  for (const l of linhas) l.estado = LABEL_ESTADO_PAGAMENTO[l.estado] ?? l.estado;
  const totais = somar(linhas, ["valor", "recebido", "saldo"]);
  return {
    subtitulo: "Factura\xE7\xE3o e recebimentos",
    colunas: [
      { chave: "data", titulo: "Data", tipo: "data" },
      { chave: "cliente", titulo: "Cliente", tipo: "texto" },
      { chave: "descricao", titulo: "Descri\xE7\xE3o", tipo: "texto" },
      { chave: "viagem", titulo: "Viagem", tipo: "texto" },
      { chave: "valor", titulo: "Facturado", tipo: "moeda" },
      { chave: "recebido", titulo: "Recebido", tipo: "moeda" },
      { chave: "saldo", titulo: "Em d\xEDvida", tipo: "moeda" },
      { chave: "estado", titulo: "Estado", tipo: "texto" }
    ],
    linhas,
    totais,
    resumo: [
      { etiqueta: "Total facturado", valor: moeda(totais.valor) },
      { etiqueta: "Total recebido", valor: moeda(totais.recebido) },
      { etiqueta: "Por receber", valor: moeda(totais.saldo) }
    ]
  };
}
function relatorioDespesas(inicio, fim) {
  const linhas = obterBD().prepare(
    `SELECT e.data, e.categoria, e.descricao, COALESCE(v.matricula,'--') AS veiculo,
              COALESCE(t.numero,'--') AS viagem, COALESCE(f.nome,'--') AS fornecedor, e.valor
       FROM expenses e
       LEFT JOIN vehicles v ON v.id = e.veiculo_id
       LEFT JOIN trips t ON t.id = e.viagem_id
       LEFT JOIN suppliers f ON f.id = e.fornecedor_id
       WHERE e.eliminado = 0 AND e.data BETWEEN ? AND ?
       ORDER BY e.data DESC`
  ).all(inicio, fim);
  const porCategoria = /* @__PURE__ */ new Map();
  for (const l of linhas) {
    const chave = LABEL_CATEGORIA_DESPESA[l.categoria] ?? String(l.categoria);
    porCategoria.set(chave, (porCategoria.get(chave) ?? 0) + Number(l.valor));
    l.categoria = chave;
  }
  return {
    subtitulo: "Todos os custos do per\xEDodo",
    colunas: [
      { chave: "data", titulo: "Data", tipo: "data" },
      { chave: "categoria", titulo: "Categoria", tipo: "texto" },
      { chave: "descricao", titulo: "Descri\xE7\xE3o", tipo: "texto" },
      { chave: "veiculo", titulo: "Ve\xEDculo", tipo: "texto" },
      { chave: "viagem", titulo: "Viagem", tipo: "texto" },
      { chave: "fornecedor", titulo: "Fornecedor", tipo: "texto" },
      { chave: "valor", titulo: "Valor", tipo: "moeda" }
    ],
    linhas,
    totais: somar(linhas, ["valor"]),
    resumo: [...porCategoria.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([etiqueta, valor]) => ({ etiqueta, valor: moeda(valor) }))
  };
}
function relatorioCombustivel(inicio, fim) {
  const linhas = combustivelPorVeiculo(inicio, fim).map((l) => ({
    matricula: l.matricula,
    abastecimentos: l.abastecimentos,
    litros: dinheiro(l.litros),
    custo: dinheiro(l.custo),
    preco_medio: l.litros > 0 ? dinheiro(l.custo / l.litros) : 0
  }));
  const resumo = resumoCombustivel(inicio, fim);
  return {
    subtitulo: "Consumo e custo de combust\xEDvel por ve\xEDculo",
    colunas: [
      { chave: "matricula", titulo: "Matr\xEDcula", tipo: "texto" },
      { chave: "abastecimentos", titulo: "Abastecimentos", tipo: "inteiro" },
      { chave: "litros", titulo: "Litros", tipo: "numero" },
      { chave: "custo", titulo: "Custo", tipo: "moeda" },
      { chave: "preco_medio", titulo: "Pre\xE7o m\xE9dio/litro", tipo: "moeda" }
    ],
    linhas,
    totais: somar(linhas, ["abastecimentos", "litros", "custo"]),
    resumo: [
      { etiqueta: "Total de litros", valor: `${resumo.litros.toLocaleString("pt-PT")} L` },
      { etiqueta: "Custo total", valor: moeda(resumo.custo) },
      { etiqueta: "Consumo m\xE9dio", valor: resumo.consumo_medio ? `${resumo.consumo_medio} km/L` : "Sem od\xF3metro suficiente" },
      { etiqueta: "Custo por km", valor: resumo.custo_por_km ? moeda(resumo.custo_por_km) : "--" }
    ]
  };
}
function relatorioManutencao(inicio, fim) {
  const linhas = obterBD().prepare(
    `SELECT r.data, v.matricula, r.tipo, r.descricao, COALESCE(r.oficina,'--') AS oficina,
              r.custo_pecas, r.custo_mao_obra, r.total, r.estado, COALESCE(r.proxima_data,'--') AS proxima_data
       FROM maintenance_records r
       JOIN vehicles v ON v.id = r.veiculo_id
       WHERE r.eliminado = 0 AND r.data BETWEEN ? AND ?
       ORDER BY r.data DESC`
  ).all(inicio, fim);
  for (const l of linhas) {
    l.tipo = LABEL_TIPO_MANUTENCAO[l.tipo] ?? l.tipo;
    l.estado = LABEL_ESTADO_MANUTENCAO[l.estado] ?? l.estado;
  }
  const porVeiculo = custoManutencaoPorVeiculo(inicio, fim);
  return {
    subtitulo: "Interven\xE7\xF5es realizadas e custos",
    colunas: [
      { chave: "data", titulo: "Data", tipo: "data" },
      { chave: "matricula", titulo: "Ve\xEDculo", tipo: "texto" },
      { chave: "tipo", titulo: "Tipo", tipo: "texto" },
      { chave: "descricao", titulo: "Descri\xE7\xE3o", tipo: "texto" },
      { chave: "oficina", titulo: "Oficina", tipo: "texto" },
      { chave: "custo_pecas", titulo: "Pe\xE7as", tipo: "moeda" },
      { chave: "custo_mao_obra", titulo: "M\xE3o-de-obra", tipo: "moeda" },
      { chave: "total", titulo: "Total", tipo: "moeda" },
      { chave: "estado", titulo: "Estado", tipo: "texto" },
      { chave: "proxima_data", titulo: "Pr\xF3xima", tipo: "texto" }
    ],
    linhas,
    totais: somar(linhas, ["custo_pecas", "custo_mao_obra", "total"]),
    resumo: porVeiculo.slice(0, 6).map((v) => ({ etiqueta: v.matricula, valor: moeda(v.custo) }))
  };
}
function relatorioMotoristas(inicio, fim) {
  const linhas = obterBD().prepare(
    `SELECT m.nome, COALESCE(m.telefone,'--') AS telefone, m.estado,
              COALESCE(m.validade_carta,'--') AS validade_carta,
              COUNT(t.id) AS viagens,
              COALESCE(SUM(CASE WHEN t.estado <> 'CONCLUIDA' THEN 0
                                WHEN t.km_final IS NOT NULL AND t.km_inicial IS NOT NULL THEN t.km_final - t.km_inicial
                                ELSE COALESCE(t.distancia,0) END),0) AS km,
              COALESCE(SUM(CASE WHEN t.estado = 'CONCLUIDA' THEN t.preco ELSE 0 END),0) AS receita
       FROM drivers m
       LEFT JOIN trips t ON t.motorista_id = m.id AND t.eliminado = 0 AND t.data BETWEEN ? AND ?
       WHERE m.eliminado = 0
       GROUP BY m.id
       ORDER BY receita DESC`
  ).all(inicio, fim);
  for (const l of linhas) l.estado = LABEL_ESTADO_MOTORISTA[l.estado] ?? l.estado;
  return {
    subtitulo: "Actividade por motorista",
    colunas: [
      { chave: "nome", titulo: "Motorista", tipo: "texto" },
      { chave: "telefone", titulo: "Telefone", tipo: "texto" },
      { chave: "estado", titulo: "Estado", tipo: "texto" },
      { chave: "validade_carta", titulo: "Validade da carta", tipo: "texto" },
      { chave: "viagens", titulo: "Viagens", tipo: "inteiro" },
      { chave: "km", titulo: "Quil\xF3metros", tipo: "numero" },
      { chave: "receita", titulo: "Receita gerada", tipo: "moeda" }
    ],
    linhas,
    totais: somar(linhas, ["viagens", "km", "receita"]),
    resumo: [{ etiqueta: "Motoristas", valor: String(linhas.length) }]
  };
}
function relatorioRentabilidadeVeiculo(inicio, fim) {
  const linhas = rentabilidadeVeiculos({ inicio, fim }).map((r) => ({
    matricula: r.matricula,
    veiculo: r.descricao,
    viagens: r.viagens,
    km: r.km_percorridos,
    receita: r.receita,
    combustivel: r.custo_combustivel,
    manutencao: r.custo_manutencao,
    outras: r.outras_despesas,
    custo_total: r.custo_total,
    lucro: r.lucro,
    margem: dinheiro(r.margem),
    custo_km: r.custo_por_km ?? 0,
    receita_km: r.receita_por_km ?? 0
  }));
  const lucrativos = linhas.filter((l) => Number(l.lucro) > 0).length;
  const prejuizo = linhas.filter((l) => Number(l.lucro) < 0).length;
  return {
    subtitulo: "Que ve\xEDculos d\xE3o lucro e quais custam dinheiro",
    colunas: [
      { chave: "matricula", titulo: "Matr\xEDcula", tipo: "texto" },
      { chave: "veiculo", titulo: "Ve\xEDculo", tipo: "texto" },
      { chave: "viagens", titulo: "Viagens", tipo: "inteiro" },
      { chave: "km", titulo: "Km", tipo: "numero" },
      { chave: "receita", titulo: "Receita", tipo: "moeda" },
      { chave: "combustivel", titulo: "Combust\xEDvel", tipo: "moeda" },
      { chave: "manutencao", titulo: "Manuten\xE7\xE3o", tipo: "moeda" },
      { chave: "outras", titulo: "Outras", tipo: "moeda" },
      { chave: "custo_total", titulo: "Custo total", tipo: "moeda" },
      { chave: "lucro", titulo: "Lucro", tipo: "moeda" },
      { chave: "margem", titulo: "Margem", tipo: "percentagem" },
      { chave: "custo_km", titulo: "Custo/km", tipo: "moeda" },
      { chave: "receita_km", titulo: "Receita/km", tipo: "moeda" }
    ],
    linhas,
    totais: somar(linhas, ["viagens", "km", "receita", "combustivel", "manutencao", "outras", "custo_total", "lucro"]),
    resumo: [
      { etiqueta: "Ve\xEDculos com lucro", valor: String(lucrativos) },
      { etiqueta: "Ve\xEDculos com preju\xEDzo", valor: String(prejuizo) }
    ]
  };
}
function relatorioRentabilidadeViagem(inicio, fim) {
  const linhas = rentabilidadeViagens(inicio, fim).map((r) => ({
    numero: r.numero,
    data: r.data,
    cliente: r.cliente_nome ?? "--",
    veiculo: r.veiculo_matricula ?? "--",
    rota: r.rota,
    receita: r.receita,
    combustivel: r.combustivel,
    portagens: r.portagens,
    alimentacao: r.alimentacao,
    alojamento: r.alojamento,
    outros: r.outros,
    total_despesas: r.total_despesas,
    lucro: r.lucro,
    margem: r.margem
  }));
  return {
    subtitulo: "Receita, despesas e lucro de cada viagem",
    colunas: [
      { chave: "numero", titulo: "Viagem", tipo: "texto" },
      { chave: "data", titulo: "Data", tipo: "data" },
      { chave: "cliente", titulo: "Cliente", tipo: "texto" },
      { chave: "veiculo", titulo: "Ve\xEDculo", tipo: "texto" },
      { chave: "rota", titulo: "Rota", tipo: "texto" },
      { chave: "receita", titulo: "Receita", tipo: "moeda" },
      { chave: "combustivel", titulo: "Combust\xEDvel", tipo: "moeda" },
      { chave: "portagens", titulo: "Portagens", tipo: "moeda" },
      { chave: "alimentacao", titulo: "Alimenta\xE7\xE3o", tipo: "moeda" },
      { chave: "alojamento", titulo: "Alojamento", tipo: "moeda" },
      { chave: "outros", titulo: "Outros", tipo: "moeda" },
      { chave: "total_despesas", titulo: "Total despesas", tipo: "moeda" },
      { chave: "lucro", titulo: "Lucro", tipo: "moeda" },
      { chave: "margem", titulo: "Margem", tipo: "percentagem" }
    ],
    linhas,
    totais: somar(linhas, ["receita", "combustivel", "portagens", "alimentacao", "alojamento", "outros", "total_despesas", "lucro"]),
    resumo: [{ etiqueta: "Viagens analisadas", valor: String(linhas.length) }]
  };
}
function relatorioFinanceiro(inicio, fim) {
  const resumo = resumoFinanceiro(inicio, fim);
  const linhas = resumo.evolucao.map((e) => ({
    mes: e.etiqueta,
    receita: e.receita,
    despesa: e.despesa,
    lucro: dinheiro(e.receita - e.despesa),
    margem: e.receita > 0 ? dinheiro((e.receita - e.despesa) / e.receita * 100) : 0
  }));
  return {
    subtitulo: "Resumo econ\xF3mico do per\xEDodo",
    colunas: [
      { chave: "mes", titulo: "M\xEAs", tipo: "texto" },
      { chave: "receita", titulo: "Receitas", tipo: "moeda" },
      { chave: "despesa", titulo: "Despesas", tipo: "moeda" },
      { chave: "lucro", titulo: "Lucro", tipo: "moeda" },
      { chave: "margem", titulo: "Margem", tipo: "percentagem" }
    ],
    linhas,
    totais: somar(linhas, ["receita", "despesa", "lucro"]),
    resumo: [
      { etiqueta: "Receitas", valor: moeda(resumo.receitas) },
      { etiqueta: "Despesas", valor: moeda(resumo.despesas) },
      { etiqueta: "Lucro", valor: moeda(resumo.lucro) },
      { etiqueta: "Margem", valor: `${resumo.margem.toFixed(1)} %` },
      { etiqueta: "Contas a receber", valor: moeda(resumo.contas_a_receber) }
    ]
  };
}
function relatorioDocumentos() {
  const alertas = alertasValidade(90);
  const linhas = alertas.map((a) => ({
    entidade: a.entidade_nome,
    tipo: LABEL_TIPO_DOCUMENTO[a.tipo] ?? a.tipo,
    numero: a.numero ?? "--",
    validade: a.validade,
    dias: a.dias_restantes,
    situacao: LABEL_ESTADO_VALIDADE[a.estado_validade]
  }));
  return {
    subtitulo: "Documentos vencidos ou a vencer nos pr\xF3ximos 90 dias",
    colunas: [
      { chave: "entidade", titulo: "Ve\xEDculo / Motorista", tipo: "texto" },
      { chave: "tipo", titulo: "Documento", tipo: "texto" },
      { chave: "numero", titulo: "N\xFAmero", tipo: "texto" },
      { chave: "validade", titulo: "Validade", tipo: "data" },
      { chave: "dias", titulo: "Dias", tipo: "inteiro" },
      { chave: "situacao", titulo: "Situa\xE7\xE3o", tipo: "texto" }
    ],
    linhas,
    totais: {},
    resumo: [
      { etiqueta: "Vencidos", valor: String(alertas.filter((a) => a.estado_validade === "VENCIDO").length) },
      { etiqueta: "Vencem em 7 dias", valor: String(alertas.filter((a) => a.estado_validade === "VENCE_7" || a.estado_validade === "VENCE_HOJE").length) },
      { etiqueta: "Vencem em 30 dias", valor: String(alertas.filter((a) => a.estado_validade === "VENCE_30").length) }
    ]
  };
}
function gerarRelatorio(chave, inicio, fim) {
  const definicao = RELATORIOS_DISPONIVEIS.find((r) => r.chave === chave);
  if (!definicao) throw new ErroNegocio("Relat\xF3rio desconhecido.");
  let corpo;
  switch (chave) {
    case "frota":
      corpo = relatorioFrota(inicio, fim);
      break;
    case "viagens":
      corpo = relatorioViagens(inicio, fim);
      break;
    case "receitas":
      corpo = relatorioReceitas(inicio, fim);
      break;
    case "despesas":
      corpo = relatorioDespesas(inicio, fim);
      break;
    case "combustivel":
      corpo = relatorioCombustivel(inicio, fim);
      break;
    case "manutencao":
      corpo = relatorioManutencao(inicio, fim);
      break;
    case "motoristas":
      corpo = relatorioMotoristas(inicio, fim);
      break;
    case "rentabilidade-veiculo":
      corpo = relatorioRentabilidadeVeiculo(inicio, fim);
      break;
    case "rentabilidade-viagem":
      corpo = relatorioRentabilidadeViagem(inicio, fim);
      break;
    case "financeiro":
      corpo = relatorioFinanceiro(inicio, fim);
      break;
    case "documentos":
      corpo = relatorioDocumentos();
      break;
    default:
      throw new ErroNegocio("Relat\xF3rio desconhecido.");
  }
  return {
    chave,
    titulo: definicao.titulo,
    periodo: { inicio, fim },
    gerado_em: agoraISO(),
    ...corpo
  };
}
function celulaCsv(valor) {
  if (valor === null || valor === void 0) return "";
  const texto = String(valor);
  return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}
function relatorioParaCsv(relatorio) {
  const linhas = [];
  linhas.push(celulaCsv(relatorio.titulo));
  linhas.push(celulaCsv(`Per\xEDodo: ${relatorio.periodo.inicio} a ${relatorio.periodo.fim}`));
  linhas.push(celulaCsv(`Gerado em: ${new Date(relatorio.gerado_em).toLocaleString("pt-PT")}`));
  linhas.push("");
  linhas.push(relatorio.colunas.map((c) => celulaCsv(c.titulo)).join(";"));
  for (const linha of relatorio.linhas) {
    linhas.push(
      relatorio.colunas.map((c) => {
        const valor = linha[c.chave];
        if (typeof valor === "number") return celulaCsv(String(valor).replace(".", ","));
        return celulaCsv(valor);
      }).join(";")
    );
  }
  if (Object.keys(relatorio.totais).length > 0) {
    linhas.push(
      relatorio.colunas.map((c, indice) => {
        if (indice === 0) return celulaCsv("TOTAL");
        const total = relatorio.totais[c.chave];
        return total === void 0 ? "" : celulaCsv(String(dinheiro(total)).replace(".", ","));
      }).join(";")
    );
  }
  return `\uFEFF${linhas.join("\r\n")}`;
}

// electron/services/impressao.ts
var import_electron = require("electron");
var import_node_fs5 = require("node:fs");
var import_node_os = require("node:os");
var import_node_path5 = require("node:path");
function escapar(valor) {
  if (valor === null || valor === void 0) return "";
  return String(valor).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function formatarData(iso) {
  const texto = String(iso ?? "");
  if (!/^\d{4}-\d{2}-\d{2}/.test(texto)) return escapar(texto);
  const [ano, mes, dia] = texto.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}
function formatarMoeda(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return "--";
  return dinheiro(n).toLocaleString("pt-PT", { useGrouping: "always", minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function formatarNumero(valor, casas = 0) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return "--";
  return n.toLocaleString("pt-PT", { useGrouping: "always", minimumFractionDigits: casas, maximumFractionDigits: casas });
}
function logotipoEmbutido() {
  const empresa = obterEmpresa();
  if (!empresa?.logotipo || !(0, import_node_fs5.existsSync)(empresa.logotipo)) return null;
  try {
    const ext = (0, import_node_path5.extname)(empresa.logotipo).toLowerCase();
    const tipo = ext === ".png" ? "image/png" : "image/jpeg";
    return `data:${tipo};base64,${(0, import_node_fs5.readFileSync)(empresa.logotipo).toString("base64")}`;
  } catch {
    return null;
  }
}
var ESTILOS = `
  @page { size: A4 landscape; margin: 12mm 10mm; }
  * { box-sizing: border-box; }
  body {
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 10px; color: #16202b; margin: 0;
    -webkit-print-color-adjust: exact; print-color-adjust: exact;
  }
  .cabecalho { display: flex; align-items: flex-start; justify-content: space-between;
    border-bottom: 2px solid #14497a; padding-bottom: 10px; margin-bottom: 14px; gap: 16px; }
  .empresa { display: flex; gap: 12px; align-items: center; }
  .empresa img { height: 46px; width: auto; object-fit: contain; }
  .empresa h1 { font-size: 15px; margin: 0 0 2px; color: #14497a; }
  .empresa p { margin: 1px 0; font-size: 9px; color: #55636f; }
  .titulo { text-align: right; }
  .titulo h2 { font-size: 15px; margin: 0 0 3px; }
  .titulo p { margin: 1px 0; font-size: 9px; color: #55636f; }
  .resumo { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .cartao { border: 1px solid #dbe3ea; border-radius: 4px; padding: 6px 10px; min-width: 130px; background: #f7f9fb; }
  .cartao span { display: block; font-size: 8px; text-transform: uppercase; letter-spacing: .5px; color: #6b7885; }
  .cartao strong { font-size: 12px; color: #14497a; }
  table { width: 100%; border-collapse: collapse; }
  thead th { background: #14497a; color: #fff; font-size: 9px; text-transform: uppercase;
    letter-spacing: .3px; padding: 6px 5px; text-align: left; }
  tbody td { padding: 5px; border-bottom: 1px solid #e6ebf0; font-size: 9.5px; }
  tbody tr:nth-child(even) td { background: #f7f9fb; }
  tfoot td { padding: 6px 5px; font-weight: 700; border-top: 2px solid #14497a; background: #eef3f8; font-size: 9.5px; }
  .num { text-align: right; white-space: nowrap; }
  .rodape { margin-top: 14px; border-top: 1px solid #dbe3ea; padding-top: 6px;
    font-size: 8px; color: #6b7885; display: flex; justify-content: space-between; }
  .vazio { padding: 30px; text-align: center; color: #6b7885; border: 1px dashed #cfd8e0; border-radius: 6px; }
  .negativo { color: #b3261e; }
`;
function cabecalhoHtml(titulo, subtitulo, periodo) {
  const empresa = obterEmpresa();
  const logo = logotipoEmbutido();
  const contactos = [empresa?.telefone, empresa?.email].filter(Boolean).map(escapar).join(" &middot; ");
  const morada = [empresa?.endereco, empresa?.cidade, empresa?.provincia].filter(Boolean).map(escapar).join(", ");
  return `
    <div class="cabecalho">
      <div class="empresa">
        ${logo ? `<img src="${logo}" alt="">` : ""}
        <div>
          <h1>${escapar(empresa?.nome ?? "TransLog MZ")}</h1>
          ${empresa?.nuit ? `<p>NUIT: ${escapar(empresa.nuit)}</p>` : ""}
          ${morada ? `<p>${morada}</p>` : ""}
          ${contactos ? `<p>${contactos}</p>` : ""}
        </div>
      </div>
      <div class="titulo">
        <h2>${escapar(titulo)}</h2>
        <p>${escapar(subtitulo)}</p>
        ${periodo ? `<p>Per\xEDodo: ${formatarData(periodo.inicio)} a ${formatarData(periodo.fim)}</p>` : ""}
        <p>Gerado em: ${(/* @__PURE__ */ new Date()).toLocaleString("pt-PT")}</p>
      </div>
    </div>`;
}
function rodapeHtml() {
  const empresa = obterEmpresa();
  const nota = obterDefinicao("rodape_impressao").trim();
  const notaHtml = nota ? `<p style="margin-top:14px;font-size:9px;color:#48586a">${escapar(nota).replace(/\r?\n/g, "<br>")}</p>` : "";
  return `
    ${notaHtml}
    <div class="rodape">
      <span>${escapar(empresa?.nome ?? "")} &middot; Documento gerado pelo TransLog MZ</span>
      <span>${(/* @__PURE__ */ new Date()).toLocaleDateString("pt-PT")}</span>
    </div>`;
}
function relatorioParaHtml(relatorio) {
  const alinhado = (tipo) => tipo === "texto" ? "" : ' class="num"';
  const formatar = (valor, tipo) => {
    switch (tipo) {
      case "moeda":
        return formatarMoeda(valor);
      case "numero":
        return formatarNumero(valor, 0);
      case "inteiro":
        return formatarNumero(valor, 0);
      case "percentagem":
        return `${formatarNumero(valor, 1)} %`;
      case "data":
        return formatarData(valor);
      default:
        return escapar(valor);
    }
  };
  const corpo = relatorio.linhas.length ? `<table>
        <thead><tr>${relatorio.colunas.map((c) => `<th${alinhado(c.tipo)}>${escapar(c.titulo)}</th>`).join("")}</tr></thead>
        <tbody>
          ${relatorio.linhas.map(
    (linha) => `<tr>${relatorio.colunas.map((c) => {
      const bruto = linha[c.chave];
      const negativo = typeof bruto === "number" && bruto < 0 && (c.tipo === "moeda" || c.tipo === "percentagem");
      return `<td${alinhado(c.tipo)}${negativo ? ' style="color:#b3261e"' : ""}>${formatar(bruto, c.tipo)}</td>`;
    }).join("")}</tr>`
  ).join("")}
        </tbody>
        ${Object.keys(relatorio.totais).length ? `<tfoot><tr>${relatorio.colunas.map((c, i) => {
    if (i === 0) return "<td>TOTAL</td>";
    const total = relatorio.totais[c.chave];
    return `<td${alinhado(c.tipo)}>${total === void 0 ? "" : formatar(total, c.tipo)}</td>`;
  }).join("")}</tr></tfoot>` : ""}
      </table>` : '<div class="vazio">N\xE3o existem dados para o per\xEDodo escolhido.</div>';
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>${escapar(relatorio.titulo)}</title>
    <style>${ESTILOS}</style></head><body>
    ${cabecalhoHtml(relatorio.titulo, relatorio.subtitulo, relatorio.periodo)}
    ${relatorio.resumo.length ? `<div class="resumo">${relatorio.resumo.map((r) => `<div class="cartao"><span>${escapar(r.etiqueta)}</span><strong>${escapar(r.valor)}</strong></div>`).join("")}</div>` : ""}
    ${corpo}
    ${rodapeHtml()}
    </body></html>`;
}
function viagemParaHtml(viagem, despesas) {
  const campo = (etiqueta, valor) => `<tr><th style="width:32%;background:#f7f9fb;color:#55636f;text-transform:none;font-size:9.5px">${escapar(etiqueta)}</th><td>${valor}</td></tr>`;
  const totalDespesas2 = despesas.reduce((s, d) => s + d.valor, 0);
  const lucro = viagem.preco - totalDespesas2;
  return `<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>Viagem ${escapar(viagem.numero)}</title>
    <style>${ESTILOS} @page { size: A4 portrait; margin: 14mm; }
      table.dados td, table.dados th { border: 1px solid #e6ebf0; padding: 6px; }
      h3 { font-size: 11px; margin: 16px 0 6px; color: #14497a; text-transform: uppercase; letter-spacing: .4px; }
      .assinaturas { display: flex; gap: 40px; margin-top: 40px; }
      .assinaturas div { flex: 1; border-top: 1px solid #16202b; padding-top: 5px; text-align: center; font-size: 9px; }
    </style></head><body>
    ${cabecalhoHtml(`Viagem ${viagem.numero}`, "Documento de transporte")}

    <h3>Dados da viagem</h3>
    <table class="dados">
      ${campo("Data de partida", formatarData(viagem.data))}
      ${campo("Data de regresso", viagem.data_fim ? formatarData(viagem.data_fim) : "--")}
      ${campo("Cliente", escapar(viagem.cliente_nome ?? "--"))}
      ${campo("Rota", `${escapar(viagem.origem)} &rarr; ${escapar(viagem.destino)}`)}
      ${campo("Ve\xEDculo", escapar([viagem.veiculo_matricula, viagem.veiculo_descricao].filter(Boolean).join(" - ") || "--"))}
      ${campo("Motorista", escapar(viagem.motorista_nome ?? "--"))}
      ${campo("Carga", escapar(viagem.carga ?? "--"))}
      ${campo("Peso da carga", viagem.peso_carga ? `${formatarNumero(viagem.peso_carga)} kg` : "--")}
      ${campo("Dist\xE2ncia", viagem.distancia ? `${formatarNumero(viagem.distancia)} km` : "--")}
      ${campo("Quilometragem", `${viagem.km_inicial !== null ? formatarNumero(viagem.km_inicial) : "--"} &rarr; ${viagem.km_final !== null ? formatarNumero(viagem.km_final) : "--"}`)}
    </table>

    <h3>Valores</h3>
    <table class="dados">
      ${campo("Pre\xE7o da viagem", `${formatarMoeda(viagem.preco)} MZN`)}
      ${campo("Adiantamento", `${formatarMoeda(viagem.adiantamento)} MZN`)}
      ${campo("Saldo a pagar", `<strong>${formatarMoeda(viagem.preco - viagem.adiantamento)} MZN</strong>`)}
      ${campo("Total de despesas", `${formatarMoeda(totalDespesas2)} MZN`)}
      ${campo("Lucro da viagem", `<strong${lucro < 0 ? ' class="negativo"' : ""}>${formatarMoeda(lucro)} MZN</strong>`)}
      ${campo("Margem", `${viagem.preco > 0 ? formatarNumero(lucro / viagem.preco * 100, 1) : "0"} %`)}
    </table>

    ${despesas.length ? `<h3>Despesas registadas</h3>
           <table>
             <thead><tr><th>Data</th><th>Categoria</th><th>Descri\xE7\xE3o</th><th class="num">Valor (MZN)</th></tr></thead>
             <tbody>${despesas.map(
    (d) => `<tr><td>${formatarData(d.data)}</td><td>${escapar(d.categoria)}</td><td>${escapar(d.descricao ?? "--")}</td><td class="num">${formatarMoeda(d.valor)}</td></tr>`
  ).join("")}</tbody>
             <tfoot><tr><td colspan="3">TOTAL</td><td class="num">${formatarMoeda(totalDespesas2)}</td></tr></tfoot>
           </table>` : ""}

    ${viagem.notas ? `<h3>Observa\xE7\xF5es</h3><p>${escapar(viagem.notas).replace(/\n/g, "<br>")}</p>` : ""}

    <div class="assinaturas">
      <div>Assinatura do motorista</div>
      <div>Assinatura do cliente</div>
      <div>Pela empresa</div>
    </div>
    ${rodapeHtml()}
    </body></html>`;
}
async function janelaComHtml(html) {
  const ficheiro = (0, import_node_path5.join)((0, import_node_os.tmpdir)(), `translog-impressao-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);
  (0, import_node_fs5.writeFileSync)(ficheiro, html, "utf8");
  const janela = new import_electron.BrowserWindow({
    show: false,
    webPreferences: { javascript: false, sandbox: true, contextIsolation: true }
  });
  await janela.loadFile(ficheiro);
  return { janela, ficheiro };
}
function apagarTemporario(ficheiro) {
  if (!ficheiro) return;
  try {
    (0, import_node_fs5.rmSync)(ficheiro, { force: true });
  } catch {
  }
}
async function guardarPdf(html, destino, paisagem = true) {
  let janela = null;
  let ficheiro = null;
  try {
    ({ janela, ficheiro } = await janelaComHtml(html));
    const pdf = await janela.webContents.printToPDF({
      landscape: paisagem,
      printBackground: true,
      pageSize: "A4",
      margins: { marginType: "default" }
    });
    const caminho = destino.toLowerCase().endsWith(".pdf") ? destino : `${destino}.pdf`;
    (0, import_node_fs5.writeFileSync)(caminho, pdf);
    registar("INFO", `PDF gerado: ${caminho}`);
    return caminho;
  } catch (erro) {
    registar("ERRO", "Falha ao gerar PDF", erro instanceof Error ? erro.stack : String(erro));
    throw new ErroNegocio("N\xE3o foi poss\xEDvel gerar o PDF.");
  } finally {
    janela?.destroy();
    apagarTemporario(ficheiro);
  }
}

// tests/pdf.ts
var saida = process.argv[process.argv.length - 1];
import_electron2.app.disableHardwareAcceleration();
import_electron2.app.on("window-all-closed", () => void 0);
import_electron2.app.whenReady().then(async () => {
  const resultado = [];
  try {
    (0, import_node_fs6.mkdirSync)(saida, { recursive: true });
    const pastas2 = prepararPastas((0, import_node_fs6.mkdtempSync)((0, import_node_path6.join)((0, import_node_os2.tmpdir)(), "translog-pdf-")));
    configurarRegistos(pastas2.registos);
    abrirBaseDados(pastas2);
    semearDefinicoes();
    guardarEmpresa(null, {
      nome: "Transportes Zambeze, Lda",
      nuit: "400123456",
      telefone: "84 555 1234",
      email: "geral@zambeze.co.mz",
      endereco: "Av. 25 de Setembro, 1020",
      cidade: "Maputo",
      provincia: "Maputo Cidade",
      logotipo: (0, import_node_path6.join)(__dirname, "..", "..", "build", "icon.png")
    });
    guardarDefinicoes(null, { rodape_impressao: "Pagamento a 30 dias. NIB 0001 0000 1234 5678 9012 3." });
    criarUtilizador(null, { nome: "Admin", username: "admin", password: "segredo", papel: "ADMINISTRADOR" });
    const sessao = iniciarSessao("admin", "segredo");
    criarDadosDemo(sessao);
    const ano = hojeISO().slice(0, 4);
    const periodo = { inicio: `${ano}-01-01`, fim: `${ano}-12-31` };
    for (const def of RELATORIOS_DISPONIVEIS) {
      const r = gerarRelatorio(def.chave, periodo.inicio, periodo.fim);
      (0, import_node_fs6.writeFileSync)((0, import_node_path6.join)(saida, `${def.chave}.csv`), relatorioParaCsv(r), "utf8");
      resultado.push(`${def.chave}: ${r.linhas.length} linha(s)`);
    }
    for (const chave of ["rentabilidade-veiculo", "financeiro", "documentos"]) {
      const r = gerarRelatorio(chave, periodo.inicio, periodo.fim);
      const caminho2 = await guardarPdf(relatorioParaHtml(r), (0, import_node_path6.join)(saida, `${chave}.pdf`), true);
      resultado.push(`PDF ${chave}: ${(0, import_node_fs6.statSync)(caminho2).size} bytes`);
    }
    const viagem = listarViagens({ estado: "CONCLUIDA", por_pagina: 1, ordenar_por: "t.data", ordem: "DESC" }).linhas[0];
    const despesas = despesasDaViagem(viagem.id).map((d) => ({
      categoria: LABEL_CATEGORIA_DESPESA[d.categoria] ?? d.categoria,
      descricao: d.descricao,
      valor: d.valor,
      data: d.data
    }));
    const caminho = await guardarPdf(viagemParaHtml(viagem, despesas), (0, import_node_path6.join)(saida, `viagem-${viagem.numero}.pdf`), false);
    resultado.push(`PDF viagem ${viagem.numero}: ${(0, import_node_fs6.statSync)(caminho).size} bytes`);
    (0, import_node_fs6.writeFileSync)((0, import_node_path6.join)(saida, "resultado.txt"), `OK
${resultado.join("\n")}
`);
    fecharBaseDados();
    import_electron2.app.exit(0);
  } catch (e) {
    (0, import_node_fs6.writeFileSync)((0, import_node_path6.join)(saida, "resultado.txt"), `FALHA
${e instanceof Error ? e.stack : String(e)}
${resultado.join("\n")}
`);
    import_electron2.app.exit(1);
  }
});
