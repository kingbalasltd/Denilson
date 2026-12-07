"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// electron/db/schema.ts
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
var MIGRACOES, VERSAO_ESQUEMA;
var init_schema = __esm({
  "electron/db/schema.ts"() {
    "use strict";
    MIGRACOES = [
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
    VERSAO_ESQUEMA = MIGRACOES.length;
  }
});

// electron/db/connection.ts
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
function caminhoBaseDados() {
  return caminhoBase;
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
function reabrirBaseDados() {
  fecharBaseDados();
  const ligacao = new import_better_sqlite3.default(caminhoBase);
  configurarLigacao(ligacao);
  migrar(ligacao);
  db = ligacao;
  return db;
}
function verificarIntegridade(ligacao = obterBD()) {
  const linha = ligacao.pragma("integrity_check", { simple: true });
  return linha;
}
var import_better_sqlite3, import_node_fs, import_node_path, db, caminhoBase, pastas;
var init_connection = __esm({
  "electron/db/connection.ts"() {
    "use strict";
    import_better_sqlite3 = __toESM(require("better-sqlite3"));
    import_node_fs = require("node:fs");
    import_node_path = require("node:path");
    init_schema();
    db = null;
    caminhoBase = "";
    pastas = null;
  }
});

// electron/util/erros.ts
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
var import_node_fs2, import_node_path2, ErroNegocio, pastaRegistos;
var init_erros = __esm({
  "electron/util/erros.ts"() {
    "use strict";
    import_node_fs2 = require("node:fs");
    import_node_path2 = require("node:path");
    ErroNegocio = class extends Error {
      campo;
      codigo;
      constructor(mensagem, opcoes = {}) {
        super(mensagem);
        this.name = "ErroNegocio";
        this.campo = opcoes.campo;
        this.codigo = opcoes.codigo;
      }
    };
    pastaRegistos = "";
  }
});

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
function inicioDoMes(iso = hojeISO()) {
  return `${iso.slice(0, 7)}-01`;
}
function fimDoMes(iso = hojeISO()) {
  const ano = Number(iso.slice(0, 4));
  const mes = Number(iso.slice(5, 7));
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return `${iso.slice(0, 7)}-${String(ultimo).padStart(2, "0")}`;
}
function etiquetaMes(chave) {
  const ano = chave.slice(2, 4);
  const mes = Number(chave.slice(5, 7));
  return `${NOMES_MES[mes - 1] ?? "?"} ${ano}`;
}
var NOMES_MES;
var init_datas = __esm({
  "electron/util/datas.ts"() {
    "use strict";
    NOMES_MES = [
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
  }
});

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
var init_validacao = __esm({
  "electron/util/validacao.ts"() {
    "use strict";
    init_erros();
  }
});

// electron/services/base.ts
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
var POR_PAGINA_OMISSAO, POR_PAGINA_MAXIMO;
var init_base = __esm({
  "electron/services/base.ts"() {
    "use strict";
    POR_PAGINA_OMISSAO = 25;
    POR_PAGINA_MAXIMO = 200;
  }
});

// electron/services/auditoria.ts
function registarAccao(sessao2, accao, entidade, entidadeId, detalhes) {
  try {
    obterBD().prepare(
      `INSERT INTO audit_logs (utilizador_id, utilizador_nome, accao, entidade, entidade_id, detalhes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(sessao2?.id ?? null, sessao2?.nome ?? null, accao, entidade, entidadeId, detalhes ?? null, agoraISO());
  } catch {
  }
}
var init_auditoria = __esm({
  "electron/services/auditoria.ts"() {
    "use strict";
    init_connection();
    init_datas();
    init_base();
  }
});

// shared/types.ts
var PAPEIS, ESTADOS_VEICULO, TIPOS_COMBUSTIVEL, TIPOS_VEICULO, ESTADOS_MOTORISTA, TIPOS_DOCUMENTO, ENTIDADES_DOCUMENTO, ESTADOS_VIAGEM, CATEGORIAS_DESPESA_VIAGEM, METODOS_PAGAMENTO, TIPOS_MANUTENCAO, ESTADOS_MANUTENCAO, CATEGORIAS_ITEM_MANUTENCAO, CATEGORIAS_DESPESA, ORIGENS_DESPESA;
var init_types = __esm({
  "shared/types.ts"() {
    "use strict";
    PAPEIS = ["ADMINISTRADOR", "GESTOR", "OPERADOR", "FINANCEIRO"];
    ESTADOS_VEICULO = ["DISPONIVEL", "EM_VIAGEM", "MANUTENCAO", "INACTIVO"];
    TIPOS_COMBUSTIVEL = ["DIESEL", "GASOLINA", "GAS", "ELECTRICO"];
    TIPOS_VEICULO = [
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
    ESTADOS_MOTORISTA = ["ACTIVO", "INACTIVO", "FERIAS", "SUSPENSO"];
    TIPOS_DOCUMENTO = [
      "LIVRETE",
      "SEGURO",
      "INSPECCAO",
      "MANIFESTO",
      "LICENCA",
      "CARTA_CONDUCAO",
      "BI",
      "OUTRO"
    ];
    ENTIDADES_DOCUMENTO = ["VEICULO", "MOTORISTA", "EMPRESA"];
    ESTADOS_VIAGEM = ["PLANEADA", "EM_ANDAMENTO", "CONCLUIDA", "CANCELADA"];
    CATEGORIAS_DESPESA_VIAGEM = [
      "COMBUSTIVEL",
      "PORTAGENS",
      "ALIMENTACAO",
      "ALOJAMENTO",
      "MANUTENCAO",
      "MULTAS",
      "OUTROS"
    ];
    METODOS_PAGAMENTO = [
      "DINHEIRO",
      "MPESA",
      "EMOLA",
      "TRANSFERENCIA",
      "CARTAO",
      "CHEQUE",
      "CREDITO"
    ];
    TIPOS_MANUTENCAO = ["PREVENTIVA", "CORRECTIVA"];
    ESTADOS_MANUTENCAO = ["AGENDADA", "EM_ANDAMENTO", "CONCLUIDA"];
    CATEGORIAS_ITEM_MANUTENCAO = [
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
    CATEGORIAS_DESPESA = [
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
    ORIGENS_DESPESA = ["MANUAL", "COMBUSTIVEL", "MANUTENCAO", "VIAGEM"];
  }
});

// electron/services/empresa.ts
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
function guardarEmpresa(sessao2, dados) {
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
    registarAccao(sessao2, "ACTUALIZAR", "companies", 1, nome);
  } else {
    obterBD().prepare(
      `INSERT INTO companies (id, nome, nuit, telefone, email, endereco, cidade, provincia, logotipo, created_at, updated_at)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(nome, nuit, telefone, email, endereco, cidade, provincia, logotipo, agora, agora);
    registarAccao(sessao2, "CRIAR", "companies", 1, nome);
  }
  return obterEmpresa();
}
function obterDefinicoes() {
  const linhas = obterBD().prepare("SELECT chave, valor FROM settings").all();
  const mapa = { ...DEFINICOES_OMISSAO };
  for (const l of linhas) mapa[l.chave] = l.valor;
  return mapa;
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
var import_node_fs3, import_node_path3, DEFINICOES_OMISSAO;
var init_empresa = __esm({
  "electron/services/empresa.ts"() {
    "use strict";
    import_node_fs3 = require("node:fs");
    import_node_path3 = require("node:path");
    init_connection();
    init_datas();
    init_erros();
    init_validacao();
    init_auditoria();
    DEFINICOES_OMISSAO = {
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
  }
});

// electron/services/despesas.ts
var despesas_exports = {};
__export(despesas_exports, {
  actualizarDespesa: () => actualizarDespesa,
  criarDespesa: () => criarDespesa,
  despesasPorCategoria: () => despesasPorCategoria,
  eliminarDespesa: () => eliminarDespesa,
  listarDespesas: () => listarDespesas,
  obterDespesa: () => obterDespesa,
  removerDespesaOrigem: () => removerDespesaOrigem,
  sincronizarDespesa: () => sincronizarDespesa,
  totalDespesas: () => totalDespesas
});
function listarDespesas(consulta) {
  const condicoes = ["e.eliminado = 0"];
  const parametros = {};
  filtroIgual(condicoes, parametros, "e.categoria", "categoria", consulta.categoria);
  filtroIgual(condicoes, parametros, "e.veiculo_id", "veiculo_id", consulta.veiculo_id);
  filtroIgual(condicoes, parametros, "e.motorista_id", "motorista_id", consulta.motorista_id);
  filtroIgual(condicoes, parametros, "e.viagem_id", "viagem_id", consulta.viagem_id);
  filtroIgual(condicoes, parametros, "e.fornecedor_id", "fornecedor_id", consulta.fornecedor_id);
  filtroIgual(condicoes, parametros, "e.origem", "origem", consulta.origem);
  filtroPeriodo(condicoes, parametros, "e.data", consulta.inicio, consulta.fim);
  return listar(obterBD(), consulta, {
    origem: ORIGEM_SQL,
    colunas: COLUNAS_SQL,
    colunasPesquisa: ["e.descricao", "e.documento", "e.notas", "v.matricula", "f.nome"],
    condicoes,
    parametros,
    ordenacaoPermitida: ["e.data", "e.valor", "e.categoria", "e.created_at"],
    ordenacaoOmissao: "e.data"
  });
}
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
function criarDespesa(sessao2, dados, demo = 0) {
  const d = validarDespesa(dados);
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO expenses (data, categoria, descricao, valor, veiculo_id, motorista_id, viagem_id,
         fornecedor_id, metodo_pagamento, documento, notas, origem, origem_id, demo, eliminado, created_at, updated_at)
       VALUES (@data, @categoria, @descricao, @valor, @veiculo_id, @motorista_id, @viagem_id,
         @fornecedor_id, @metodo_pagamento, @documento, @notas, 'MANUAL', NULL, @demo, 0, @created_at, @updated_at)`
  ).run({ ...d, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao2, "CRIAR", "expenses", Number(info.lastInsertRowid), `${d.categoria} ${d.valor}`);
  return obterDespesa(Number(info.lastInsertRowid));
}
function actualizarDespesa(sessao2, id, dados) {
  const existente = obterDespesa(id);
  if (existente.origem !== "MANUAL") {
    throw new ErroNegocio(
      "Esta despesa foi criada automaticamente. Altere o registo de origem (combust\xEDvel, manuten\xE7\xE3o ou viagem)."
    );
  }
  const d = validarDespesa({ ...existente, ...dados });
  obterBD().prepare(
    `UPDATE expenses SET data=@data, categoria=@categoria, descricao=@descricao, valor=@valor,
        veiculo_id=@veiculo_id, motorista_id=@motorista_id, viagem_id=@viagem_id, fornecedor_id=@fornecedor_id,
        metodo_pagamento=@metodo_pagamento, documento=@documento, notas=@notas, updated_at=@updated_at
       WHERE id=@id`
  ).run({ ...d, id, updated_at: agoraISO() });
  registarAccao(sessao2, "ACTUALIZAR", "expenses", id);
  return obterDespesa(id);
}
function eliminarDespesa(sessao2, id) {
  const existente = obterDespesa(id);
  if (existente.origem !== "MANUAL") {
    throw new ErroNegocio("Esta despesa pertence a outro registo. Elimine o registo de origem.");
  }
  obterBD().prepare("UPDATE expenses SET eliminado = 1, updated_at = ? WHERE id = ?").run(agoraISO(), id);
  registarAccao(sessao2, "ELIMINAR", "expenses", id);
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
var ORIGEM_SQL, COLUNAS_SQL;
var init_despesas = __esm({
  "electron/services/despesas.ts"() {
    "use strict";
    init_connection();
    init_datas();
    init_erros();
    init_validacao();
    init_auditoria();
    init_base();
    init_types();
    ORIGEM_SQL = `
  FROM expenses e
  LEFT JOIN vehicles  v ON v.id = e.veiculo_id
  LEFT JOIN drivers   m ON m.id = e.motorista_id
  LEFT JOIN trips     t ON t.id = e.viagem_id
  LEFT JOIN suppliers f ON f.id = e.fornecedor_id
`;
    COLUNAS_SQL = `
  e.*, v.matricula AS veiculo_matricula, m.nome AS motorista_nome,
  t.numero AS viagem_numero, f.nome AS fornecedor_nome
`;
  }
});

// electron/services/receitas.ts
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
function listarReceitas(consulta) {
  const condicoes = ["r.eliminado = 0"];
  const parametros = {};
  filtroIgual(condicoes, parametros, "r.cliente_id", "cliente_id", consulta.cliente_id);
  filtroIgual(condicoes, parametros, "r.estado", "estado", consulta.estado);
  filtroIgual(condicoes, parametros, "r.viagem_id", "viagem_id", consulta.viagem_id);
  filtroPeriodo(condicoes, parametros, "r.data", consulta.inicio, consulta.fim);
  return listar(obterBD(), consulta, {
    origem: ORIGEM_SQL2,
    colunas: COLUNAS_SQL2,
    colunasPesquisa: ["r.descricao", "r.referencia", "c.nome", "t.numero"],
    condicoes,
    parametros,
    ordenacaoPermitida: ["r.data", "r.valor", "r.estado", "r.created_at"],
    ordenacaoOmissao: "r.data"
  });
}
function obterReceita(id) {
  const linha = obterBD().prepare(`SELECT ${COLUNAS_SQL2} ${ORIGEM_SQL2} WHERE r.id = ?`).get(id);
  if (!linha) throw new ErroNegocio("Receita n\xE3o encontrada.");
  return linha;
}
function registarPagamento(sessao2, dados, demo = 0) {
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
  registarAccao(sessao2, "PAGAMENTO", "revenues", receitaId, String(valor));
  return obterReceita(receitaId);
}
function garantirReceitaDaViagem(sessao2, viagem) {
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
  registarAccao(sessao2, "CRIAR", "revenues", receitaId, `autom\xE1tica da viagem ${viagem.numero}`);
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
var ORIGEM_SQL2, COLUNAS_SQL2;
var init_receitas = __esm({
  "electron/services/receitas.ts"() {
    "use strict";
    init_connection();
    init_datas();
    init_erros();
    init_validacao();
    init_auditoria();
    init_base();
    init_types();
    ORIGEM_SQL2 = `
  FROM revenues r
  LEFT JOIN clients c ON c.id = r.cliente_id
  LEFT JOIN trips   t ON t.id = r.viagem_id
  LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
`;
    COLUNAS_SQL2 = `
  r.*, c.nome AS cliente_nome, t.numero AS viagem_numero,
  COALESCE(p.pago, 0) AS total_pago,
  ROUND(r.valor - COALESCE(p.pago, 0), 2) AS saldo
`;
  }
});

// electron/services/viagens.ts
var viagens_exports = {};
__export(viagens_exports, {
  actualizarViagem: () => actualizarViagem,
  adicionarDespesaViagem: () => adicionarDespesaViagem,
  atribuirRecursos: () => atribuirRecursos,
  cancelarViagem: () => cancelarViagem,
  concluirViagem: () => concluirViagem,
  criarViagem: () => criarViagem,
  despesasDaViagem: () => despesasDaViagem,
  eliminarViagem: () => eliminarViagem,
  iniciarViagem: () => iniciarViagem,
  listarViagens: () => listarViagens,
  obterViagem: () => obterViagem,
  quadroDespacho: () => quadroDespacho,
  removerDespesaViagem: () => removerDespesaViagem,
  rentabilidadeViagens: () => rentabilidadeViagens,
  verificarConflitos: () => verificarConflitos,
  viagensParaSeleccao: () => viagensParaSeleccao,
  viagensRecentes: () => viagensRecentes
});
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
    origem: ORIGEM_SQL3,
    colunas: COLUNAS_SQL3,
    colunasPesquisa: ["t.numero", "t.origem", "t.destino", "t.carga", "c.nome", "v.matricula", "m.nome"],
    condicoes,
    parametros,
    ordenacaoPermitida: ["t.data", "t.numero", "t.preco", "t.estado", "t.created_at"],
    ordenacaoOmissao: "t.data"
  });
}
function obterViagem(id) {
  const linha = obterBD().prepare(`SELECT ${COLUNAS_SQL3} ${ORIGEM_SQL3} WHERE t.id = ?`).get(id);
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
function criarViagem(sessao2, dados, demo = 0) {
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
  registarAccao(sessao2, "CRIAR", "trips", id, numero);
  return obterViagem(id);
}
function actualizarViagem(sessao2, id, dados) {
  const existente = obterViagem(id);
  if (existente.estado === "CONCLUIDA" && dados.estado === void 0) {
    registarAccao(sessao2, "ACTUALIZAR_CONCLUIDA", "trips", id, existente.numero);
  }
  const v = validarViagem({ ...existente, ...dados });
  const db2 = obterBD();
  const gravar = db2.transaction(() => {
    if (v.estado === "PLANEADA" || v.estado === "EM_ANDAMENTO") {
      garantirSemConflitos(v.veiculo_id, v.motorista_id, v.data, v.data_fim, id);
    }
    db2.prepare(
      `UPDATE trips SET data=@data, data_fim=@data_fim, cliente_id=@cliente_id, veiculo_id=@veiculo_id,
        motorista_id=@motorista_id, origem=@origem, destino=@destino, carga=@carga, peso_carga=@peso_carga,
        distancia=@distancia, km_inicial=@km_inicial, km_final=@km_final, preco=@preco,
        adiantamento=@adiantamento, estado=@estado, notas=@notas, updated_at=@updated_at
       WHERE id=@id`
    ).run({ ...v, id, updated_at: agoraISO() });
  });
  gravar();
  registarAccao(sessao2, "ACTUALIZAR", "trips", id, existente.numero);
  return obterViagem(id);
}
function eliminarViagem(sessao2, id) {
  const viagem = obterViagem(id);
  const db2 = obterBD();
  const remover = db2.transaction(() => {
    db2.prepare("UPDATE trips SET eliminado = 1, updated_at = ? WHERE id = ?").run(agoraISO(), id);
    db2.prepare("UPDATE vehicle_assignments SET activo = 0, fim = ? WHERE viagem_id = ?").run(hojeISO(), id);
    if (viagem.veiculo_id && viagem.estado === "EM_ANDAMENTO") {
      db2.prepare("UPDATE vehicles SET estado = 'DISPONIVEL', updated_at = ? WHERE id = ? AND estado = 'EM_VIAGEM'").run(agoraISO(), viagem.veiculo_id);
    }
  });
  remover();
  registarAccao(sessao2, "ELIMINAR", "trips", id, viagem.numero);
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
function iniciarViagem(sessao2, id, kmInicial) {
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
  registarAccao(sessao2, "INICIAR", "trips", id, viagem.numero);
  return obterViagem(id);
}
function concluirViagem(sessao2, id, dados = {}) {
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
      garantirReceitaDaViagem(sessao2, {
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
  registarAccao(sessao2, "CONCLUIR", "trips", id, viagem.numero);
  return obterViagem(id);
}
function cancelarViagem(sessao2, id, motivo) {
  const viagem = obterViagem(id);
  if (viagem.estado === "CONCLUIDA") {
    throw new ErroNegocio("N\xE3o \xE9 poss\xEDvel cancelar uma viagem j\xE1 conclu\xEDda.");
  }
  const db2 = obterBD();
  const cancelar = db2.transaction(() => {
    const nota = textoOpcional(motivo, 500);
    db2.prepare("UPDATE trips SET estado = 'CANCELADA', notas = COALESCE(?, notas), updated_at = ? WHERE id = ?").run(nota ? `${viagem.notas ? `${viagem.notas}
` : ""}Cancelada: ${nota}` : null, agoraISO(), id);
    if (viagem.veiculo_id) {
      db2.prepare("UPDATE vehicles SET estado = 'DISPONIVEL', updated_at = ? WHERE id = ? AND estado = 'EM_VIAGEM'").run(agoraISO(), viagem.veiculo_id);
    }
    db2.prepare("UPDATE vehicle_assignments SET activo = 0, fim = ? WHERE viagem_id = ? AND activo = 1").run(hojeISO(), id);
  });
  cancelar();
  registarAccao(sessao2, "CANCELAR", "trips", id, viagem.numero);
  return obterViagem(id);
}
function despesasDaViagem(viagemId) {
  return obterBD().prepare(
    `SELECT id, viagem_id, categoria, descricao, valor, data, documento, origem, origem_id, created_at, updated_at
       FROM expenses WHERE viagem_id = ? AND eliminado = 0
       ORDER BY data DESC, id DESC`
  ).all(viagemId);
}
function adicionarDespesaViagem(sessao2, viagemId, dados) {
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
  registarAccao(sessao2, "DESPESA_VIAGEM", "trips", viagemId, `${categoria} ${valor}`);
  return obterViagem(viagemId);
}
function removerDespesaViagem(sessao2, despesaId) {
  const db2 = obterBD();
  const linha = db2.prepare("SELECT viagem_id FROM trip_expenses WHERE id = ?").get(despesaId);
  if (!linha) throw new ErroNegocio("Despesa n\xE3o encontrada.");
  const remover = db2.transaction(() => {
    db2.prepare("DELETE FROM trip_expenses WHERE id = ?").run(despesaId);
    removerDespesaOrigem("VIAGEM", despesaId);
  });
  remover();
  registarAccao(sessao2, "ELIMINAR", "trip_expenses", despesaId);
  return obterViagem(linha.viagem_id);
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
function quadroDespacho() {
  return obterBD().prepare(
    `SELECT
         t.id        AS viagem_id,
         t.numero    AS numero,
         v.id        AS veiculo_id,
         v.matricula AS matricula,
         v.marca || ' ' || v.modelo AS veiculo_descricao,
         v.estado    AS estado_veiculo,
         m.id        AS motorista_id,
         m.nome      AS motorista_nome,
         t.origem    AS origem,
         t.destino   AS destino,
         t.data      AS partida,
         t.data_fim  AS regresso_previsto,
         t.estado    AS estado_viagem
       FROM vehicles v
       LEFT JOIN trips t
              ON t.veiculo_id = v.id
             AND t.eliminado = 0
             AND t.estado IN ('EM_ANDAMENTO','PLANEADA')
             AND t.id = (
               SELECT id FROM trips t2
               WHERE t2.veiculo_id = v.id AND t2.eliminado = 0
                 AND t2.estado IN ('EM_ANDAMENTO','PLANEADA')
               ORDER BY CASE t2.estado WHEN 'EM_ANDAMENTO' THEN 0 ELSE 1 END, t2.data
               LIMIT 1
             )
       LEFT JOIN drivers m ON m.id = t.motorista_id
       WHERE v.eliminado = 0
       ORDER BY CASE v.estado
                  WHEN 'EM_VIAGEM'   THEN 0
                  WHEN 'DISPONIVEL'  THEN 1
                  WHEN 'MANUTENCAO'  THEN 2
                  ELSE 3 END, v.matricula`
  ).all();
}
function atribuirRecursos(sessao2, viagemId, veiculoId, motoristaId) {
  const viagem = obterViagem(viagemId);
  if (viagem.estado === "CONCLUIDA" || viagem.estado === "CANCELADA") {
    throw new ErroNegocio("N\xE3o \xE9 poss\xEDvel alterar recursos de uma viagem conclu\xEDda ou cancelada.");
  }
  garantirSemConflitos(veiculoId, motoristaId, viagem.data, viagem.data_fim, viagemId);
  obterBD().prepare("UPDATE trips SET veiculo_id = ?, motorista_id = ?, updated_at = ? WHERE id = ?").run(veiculoId, motoristaId, agoraISO(), viagemId);
  registarAccao(sessao2, "ATRIBUIR", "trips", viagemId, viagem.numero);
  return obterViagem(viagemId);
}
function viagensRecentes(limite = 8) {
  return obterBD().prepare(`SELECT ${COLUNAS_SQL3} ${ORIGEM_SQL3} WHERE t.eliminado = 0 ORDER BY t.data DESC, t.id DESC LIMIT ?`).all(limite);
}
function viagensParaSeleccao() {
  return obterBD().prepare("SELECT id, numero, origem, destino, data FROM trips WHERE eliminado = 0 ORDER BY data DESC LIMIT 300").all();
}
var ORIGEM_SQL3, COLUNAS_SQL3;
var init_viagens = __esm({
  "electron/services/viagens.ts"() {
    "use strict";
    init_connection();
    init_datas();
    init_erros();
    init_validacao();
    init_auditoria();
    init_base();
    init_empresa();
    init_despesas();
    init_receitas();
    init_types();
    ORIGEM_SQL3 = `
  FROM trips t
  LEFT JOIN clients  c ON c.id = t.cliente_id
  LEFT JOIN vehicles v ON v.id = t.veiculo_id
  LEFT JOIN drivers  m ON m.id = t.motorista_id
  LEFT JOIN (
    SELECT viagem_id, SUM(valor) AS despesas FROM expenses
    WHERE eliminado = 0 AND viagem_id IS NOT NULL GROUP BY viagem_id
  ) d ON d.viagem_id = t.id
`;
    COLUNAS_SQL3 = `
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
  }
});

// tests/negocio.test.ts
var import_strict = __toESM(require("node:assert/strict"));
var import_node_fs6 = require("node:fs");
var import_node_os = require("node:os");
var import_node_path6 = require("node:path");
var import_node_test = require("node:test");
init_connection();
init_erros();
init_datas();

// electron/services/autenticacao.ts
var import_node_crypto = require("node:crypto");
init_connection();
init_datas();
init_erros();
init_validacao();
init_auditoria();
init_base();
init_types();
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
function existemUtilizadores() {
  const linha = obterBD().prepare("SELECT COUNT(*) AS total FROM users").get();
  return linha.total > 0;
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
  const sessao2 = {
    id: linha.id,
    nome: linha.nome,
    username: linha.username,
    papel: linha.papel
  };
  registarAccao(sessao2, "LOGIN", "users", linha.id);
  return sessao2;
}
function criarUtilizador(sessao2, dados) {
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
  registarAccao(sessao2, "CRIAR", "users", Number(info.lastInsertRowid), `${username} (${papel})`);
  return obterUtilizador(Number(info.lastInsertRowid));
}
function obterUtilizador(id) {
  const linha = obterBD().prepare("SELECT id, nome, username, papel, activo, ultimo_acesso, created_at, updated_at FROM users WHERE id = ?").get(id);
  if (!linha) throw new ErroNegocio("Utilizador n\xE3o encontrado.");
  return linha;
}

// tests/negocio.test.ts
init_empresa();

// electron/services/veiculos.ts
init_connection();
init_datas();
init_erros();
init_validacao();
init_auditoria();
init_base();
init_types();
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
function criarVeiculo(sessao2, dados, demo = 0) {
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
  registarAccao(sessao2, "CRIAR", "vehicles", Number(info.lastInsertRowid), v.matricula);
  return obterVeiculo(Number(info.lastInsertRowid));
}
function eliminarVeiculo(sessao2, id) {
  const veiculo = obterVeiculo(id);
  const activas = obterBD().prepare(
    `SELECT COUNT(*) AS total FROM trips
       WHERE veiculo_id = ? AND eliminado = 0 AND estado IN ('PLANEADA','EM_ANDAMENTO')`
  ).get(id);
  if (activas.total > 0) {
    throw new ErroNegocio(
      "Este ve\xEDculo tem viagens planeadas ou em andamento. Conclua ou cancele essas viagens primeiro."
    );
  }
  obterBD().prepare("UPDATE vehicles SET eliminado = 1, estado = ?, updated_at = ? WHERE id = ?").run("INACTIVO", agoraISO(), id);
  registarAccao(sessao2, "ELIMINAR", "vehicles", id, veiculo.matricula);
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

// electron/services/motoristas.ts
init_connection();
init_datas();
init_erros();
init_validacao();
init_auditoria();
init_base();
init_types();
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
function criarMotorista(sessao2, dados, demo = 0) {
  const m = validarMotorista(dados);
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO drivers (nome, bi, nuit, telefone, data_nascimento, numero_carta, categoria_carta,
         validade_carta, endereco, data_contratacao, salario, estado, notas, demo, eliminado, created_at, updated_at)
       VALUES (@nome, @bi, @nuit, @telefone, @data_nascimento, @numero_carta, @categoria_carta,
         @validade_carta, @endereco, @data_contratacao, @salario, @estado, @notas, @demo, 0, @created_at, @updated_at)`
  ).run({ ...m, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao2, "CRIAR", "drivers", Number(info.lastInsertRowid), m.nome);
  return obterMotorista(Number(info.lastInsertRowid));
}

// electron/services/clientes.ts
init_connection();
init_datas();
init_erros();
init_validacao();
init_auditoria();
init_base();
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
function criarCliente(sessao2, dados, demo = 0) {
  const c = validarCliente(dados);
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO clients (nome, nuit, contacto, telefone, email, endereco, cidade, provincia, notas, demo, eliminado, created_at, updated_at)
       VALUES (@nome, @nuit, @contacto, @telefone, @email, @endereco, @cidade, @provincia, @notas, @demo, 0, @created_at, @updated_at)`
  ).run({ ...c, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao2, "CRIAR", "clients", Number(info.lastInsertRowid), c.nome);
  return obterCliente(Number(info.lastInsertRowid));
}
function detalheCliente(id) {
  const db2 = obterBD();
  const cliente = obterCliente(id);
  const viagens = db2.prepare("SELECT * FROM trips WHERE cliente_id = ? AND eliminado = 0 ORDER BY data DESC LIMIT 100").all(id);
  const receitas = db2.prepare(
    `SELECT r.*, c.nome AS cliente_nome, t.numero AS viagem_numero,
              COALESCE(p.pago, 0) AS total_pago,
              r.valor - COALESCE(p.pago, 0) AS saldo
       FROM revenues r
       LEFT JOIN clients c ON c.id = r.cliente_id
       LEFT JOIN trips   t ON t.id = r.viagem_id
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.cliente_id = ? AND r.eliminado = 0
       ORDER BY r.data DESC LIMIT 100`
  ).all(id);
  const totais = db2.prepare(
    `SELECT COALESCE(SUM(r.valor),0) AS facturado,
              COALESCE(SUM(COALESCE(p.pago,0)),0) AS recebido
       FROM revenues r
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.cliente_id = ? AND r.eliminado = 0`
  ).get(id);
  const contagem = db2.prepare("SELECT COUNT(*) AS total FROM trips WHERE cliente_id = ? AND eliminado = 0 AND estado <> 'CANCELADA'").get(id);
  return {
    cliente,
    viagens,
    receitas,
    total_facturado: totais.facturado,
    total_recebido: totais.recebido,
    saldo_em_divida: totais.facturado - totais.recebido,
    total_viagens: contagem.total
  };
}
function obterFornecedor(id) {
  const linha = obterBD().prepare("SELECT * FROM suppliers WHERE id = ?").get(id);
  if (!linha) throw new ErroNegocio("Fornecedor n\xE3o encontrado.");
  return linha;
}
function criarFornecedor(sessao2, dados, demo = 0) {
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
  registarAccao(sessao2, "CRIAR", "suppliers", Number(info.lastInsertRowid), f.nome);
  return obterFornecedor(Number(info.lastInsertRowid));
}

// tests/negocio.test.ts
init_viagens();

// electron/services/combustivel.ts
init_connection();
init_datas();
init_erros();
init_validacao();
init_auditoria();
init_base();
init_despesas();
init_types();
var DESVIO_ANOMALIA = 0.35;
var ORIGEM_SQL4 = `
  FROM (
    SELECT f.*,
           LAG(f.odometro) OVER (PARTITION BY f.veiculo_id ORDER BY f.data, f.id) AS odometro_anterior
    FROM fuel_records f
    WHERE f.eliminado = 0
  ) f
  LEFT JOIN vehicles v ON v.id = f.veiculo_id
  LEFT JOIN drivers  m ON m.id = f.motorista_id
`;
var COLUNAS_SQL4 = `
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
function listarCombustivel(consulta) {
  const condicoes = [];
  const parametros = {};
  filtroIgual(condicoes, parametros, "f.veiculo_id", "veiculo_id", consulta.veiculo_id);
  filtroIgual(condicoes, parametros, "f.motorista_id", "motorista_id", consulta.motorista_id);
  filtroPeriodo(condicoes, parametros, "f.data", consulta.inicio, consulta.fim);
  if (consulta.apenas_anomalias) {
    condicoes.push(
      `v.consumo_medio IS NOT NULL AND v.consumo_medio > 0 AND f.odometro IS NOT NULL
       AND f.odometro_anterior IS NOT NULL AND f.odometro > f.odometro_anterior AND f.litros > 0
       AND ABS(((f.odometro - f.odometro_anterior) / f.litros) - v.consumo_medio) / v.consumo_medio > ${DESVIO_ANOMALIA}`
    );
  }
  return listar(obterBD(), consulta, {
    origem: ORIGEM_SQL4,
    colunas: COLUNAS_SQL4,
    colunasPesquisa: ["f.posto", "f.recibo", "f.notas", "v.matricula", "m.nome"],
    condicoes,
    parametros,
    ordenacaoPermitida: ["f.data", "f.litros", "f.total", "f.odometro"],
    ordenacaoOmissao: "f.data"
  });
}
function obterRegistoCombustivel(id) {
  const linha = obterBD().prepare(`SELECT ${COLUNAS_SQL4} ${ORIGEM_SQL4} WHERE f.id = ?`).get(id);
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
function criarRegistoCombustivel(sessao2, dados, demo = 0) {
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
  registarAccao(sessao2, "CRIAR", "fuel_records", id, `${veiculo.matricula} ${f.litros}L`);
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

// electron/services/manutencao.ts
init_connection();
init_datas();
init_erros();
init_validacao();
init_auditoria();
init_base();
init_despesas();
init_types();
var ORIGEM_SQL5 = `
  FROM maintenance_records r
  LEFT JOIN vehicles v ON v.id = r.veiculo_id
`;
var COLUNAS_SQL5 = `
  r.*, v.matricula AS veiculo_matricula, v.marca || ' ' || v.modelo AS veiculo_descricao
`;
function obterManutencao(id) {
  const linha = obterBD().prepare(`SELECT ${COLUNAS_SQL5} ${ORIGEM_SQL5} WHERE r.id = ?`).get(id);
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
function criarManutencao(sessao2, dados, demo = 0) {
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
  registarAccao(sessao2, "CRIAR", "maintenance_records", id, `${veiculo.matricula} ${campos.tipo}`);
  return obterManutencao(id);
}
function concluirManutencao(sessao2, id) {
  const existente = obterManutencao(id);
  if (existente.estado === "CONCLUIDA") throw new ErroNegocio("Esta manuten\xE7\xE3o j\xE1 est\xE1 conclu\xEDda.");
  const db2 = obterBD();
  const concluir = db2.transaction(() => {
    db2.prepare("UPDATE maintenance_records SET estado = 'CONCLUIDA', updated_at = ? WHERE id = ?").run(agoraISO(), id);
    reflectirEstadoVeiculo(existente.veiculo_id, "CONCLUIDA");
    lancarDespesaManutencao(id);
  });
  concluir();
  registarAccao(sessao2, "CONCLUIR", "maintenance_records", id);
  return obterManutencao(id);
}
function contarManutencoesPendentes() {
  const linha = obterBD().prepare(
    `SELECT COUNT(*) AS total FROM maintenance_records
       WHERE eliminado = 0 AND estado IN ('AGENDADA','EM_ANDAMENTO')`
  ).get();
  return linha.total;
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

// tests/negocio.test.ts
init_despesas();
init_receitas();

// electron/services/documentos.ts
var import_node_fs4 = require("node:fs");
var import_node_path4 = require("node:path");
init_connection();
init_datas();
init_erros();
init_validacao();
init_auditoria();
init_base();
init_types();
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
function criarDocumento(sessao2, dados, demo = 0) {
  const d = validarDocumento(dados);
  const ficheiro = typeof dados.ficheiro === "string" && dados.ficheiro ? guardarAnexo(dados.ficheiro, d.entidade, d.entidade_id) : null;
  const agora = agoraISO();
  const info = obterBD().prepare(
    `INSERT INTO documents (entidade, entidade_id, tipo, numero, emissao, validade, ficheiro, notas, demo, eliminado, created_at, updated_at)
       VALUES (@entidade, @entidade_id, @tipo, @numero, @emissao, @validade, @ficheiro, @notas, @demo, 0, @created_at, @updated_at)`
  ).run({ ...d, ficheiro, demo, created_at: agora, updated_at: agora });
  registarAccao(sessao2, "CRIAR", "documents", Number(info.lastInsertRowid), `${d.tipo} ${d.entidade}`);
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
function contarAlertas(diasJanela = 30) {
  const alertas = alertasValidade(diasJanela);
  return {
    vencidos: alertas.filter((a) => a.estado_validade === "VENCIDO").length,
    a_vencer: alertas.filter((a) => a.estado_validade !== "VENCIDO").length
  };
}

// electron/services/painel.ts
init_connection();
init_datas();
init_validacao();
init_despesas();
init_receitas();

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
function resumoPainel(diasAlerta = 30) {
  const db2 = obterBD();
  const hoje = hojeISO();
  const inicio = inicioDoMes(hoje);
  const fim = fimDoMes(hoje);
  const veiculos = db2.prepare(
    `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN estado = 'DISPONIVEL' THEN 1 ELSE 0 END) AS disponiveis,
         SUM(CASE WHEN estado = 'EM_VIAGEM'  THEN 1 ELSE 0 END) AS em_viagem,
         SUM(CASE WHEN estado = 'MANUTENCAO' THEN 1 ELSE 0 END) AS manutencao,
         SUM(CASE WHEN estado = 'INACTIVO'   THEN 1 ELSE 0 END) AS inactivos
       FROM vehicles WHERE eliminado = 0`
  ).get();
  const motoristas = db2.prepare(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN estado = 'ACTIVO' THEN 1 ELSE 0 END) AS activos
       FROM drivers WHERE eliminado = 0`
  ).get();
  const viagens = db2.prepare(
    `SELECT
         SUM(CASE WHEN data BETWEEN ? AND ? THEN 1 ELSE 0 END) AS do_mes,
         SUM(CASE WHEN estado = 'EM_ANDAMENTO' THEN 1 ELSE 0 END) AS em_andamento
       FROM trips WHERE eliminado = 0`
  ).get(inicio, fim);
  const combustivel = db2.prepare(
    `SELECT COALESCE(SUM(litros),0) AS litros, COALESCE(SUM(total),0) AS custo
       FROM fuel_records WHERE eliminado = 0 AND data BETWEEN ? AND ?`
  ).get(inicio, fim);
  const receita = totalReceitas(inicio, fim);
  const despesa = totalDespesas(inicio, fim);
  const alertas = contarAlertas(diasAlerta);
  return {
    financeiro_visivel: true,
    total_veiculos: veiculos.total ?? 0,
    veiculos_disponiveis: veiculos.disponiveis ?? 0,
    veiculos_em_viagem: veiculos.em_viagem ?? 0,
    veiculos_manutencao: veiculos.manutencao ?? 0,
    veiculos_inactivos: veiculos.inactivos ?? 0,
    total_motoristas: motoristas.total ?? 0,
    motoristas_activos: motoristas.activos ?? 0,
    viagens_mes: viagens.do_mes ?? 0,
    viagens_em_andamento: viagens.em_andamento ?? 0,
    receita_mes: dinheiro(receita),
    despesa_mes: dinheiro(despesa),
    lucro_mes: dinheiro(receita - despesa),
    litros_mes: dinheiro(combustivel.litros),
    custo_combustivel_mes: dinheiro(combustivel.custo),
    manutencoes_pendentes: contarManutencoesPendentes(),
    documentos_a_vencer: alertas.a_vencer,
    documentos_vencidos: alertas.vencidos,
    contas_a_receber: dinheiro(contasAReceber())
  };
}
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
function pesquisaGlobal(termo, limite = 20) {
  const t = termo.trim();
  if (t.length < 2) return [];
  const padrao = `%${t}%`;
  return obterBD().prepare(
    `SELECT * FROM (
        SELECT 'VEICULO' AS tipo, id, matricula AS titulo, marca || ' ' || modelo AS subtitulo
        FROM vehicles WHERE eliminado = 0 AND (matricula LIKE :p OR marca LIKE :p OR modelo LIKE :p)
        UNION ALL
        SELECT 'MOTORISTA', id, nome, COALESCE(telefone, 'Motorista')
        FROM drivers WHERE eliminado = 0 AND (nome LIKE :p OR telefone LIKE :p OR bi LIKE :p)
        UNION ALL
        SELECT 'CLIENTE', id, nome, COALESCE(cidade, 'Cliente')
        FROM clients WHERE eliminado = 0 AND (nome LIKE :p OR nuit LIKE :p OR telefone LIKE :p)
        UNION ALL
        SELECT 'VIAGEM', id, numero, origem || ' -> ' || destino
        FROM trips WHERE eliminado = 0 AND (numero LIKE :p OR origem LIKE :p OR destino LIKE :p OR carga LIKE :p)
        UNION ALL
        SELECT 'DESPESA', id, descricao, categoria
        FROM expenses WHERE eliminado = 0 AND (descricao LIKE :p OR documento LIKE :p)
        UNION ALL
        SELECT 'MANUTENCAO', id, descricao, COALESCE(oficina, 'Manutencao')
        FROM maintenance_records WHERE eliminado = 0 AND (descricao LIKE :p OR oficina LIKE :p)
      ) LIMIT :limite`
  ).all({ p: padrao, limite });
}

// electron/services/relatorios.ts
init_connection();
init_datas();
init_erros();
init_validacao();
init_viagens();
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

// electron/services/backup.ts
var import_better_sqlite32 = __toESM(require("better-sqlite3"));
var import_node_crypto2 = require("node:crypto");
var import_node_fs5 = require("node:fs");
var import_node_path5 = require("node:path");
var import_node_zlib = require("node:zlib");
init_connection();
init_datas();
init_erros();
init_auditoria();
init_empresa();
var MAGIC = "TLBK0001";
var MAGIC_BYTES = 8;
function recolherFicheiros(raiz) {
  const resultado = [];
  if (!(0, import_node_fs5.existsSync)(raiz)) return resultado;
  const percorrer = (dir) => {
    for (const entrada of (0, import_node_fs5.readdirSync)(dir, { withFileTypes: true })) {
      const completo = (0, import_node_path5.join)(dir, entrada.name);
      if (entrada.isDirectory()) percorrer(completo);
      else if (entrada.isFile()) {
        const info = (0, import_node_fs5.statSync)(completo);
        if (info.size > 25 * 1024 * 1024) {
          registar("AVISO", `Anexo ignorado no backup por ser demasiado grande: ${completo}`);
          continue;
        }
        resultado.push({ caminho: (0, import_node_path5.relative)(raiz, completo).replace(/\\/g, "/"), conteudo: (0, import_node_fs5.readFileSync)(completo) });
      }
    }
  };
  percorrer(raiz);
  return resultado;
}
function sha256(buffer) {
  return (0, import_node_crypto2.createHash)("sha256").update(buffer).digest("hex");
}
async function copiaConsistente() {
  const pastas2 = obterPastas();
  const temporario = (0, import_node_path5.join)(pastas2.backups, `.tmp-${Date.now()}.db`);
  try {
    await obterBD().backup(temporario);
    return (0, import_node_fs5.readFileSync)(temporario);
  } finally {
    try {
      (0, import_node_fs5.rmSync)(temporario, { force: true });
    } catch {
    }
  }
}
async function criarBackup(sessao2, destino) {
  const pastas2 = obterPastas();
  const bd = await copiaConsistente();
  const ficheiros = recolherFicheiros(pastas2.ficheiros);
  const empresa = obterEmpresa();
  const manifesto = {
    formato: MAGIC,
    versao_esquema: VERSAO_ESQUEMA,
    criado_em: agoraISO(),
    aplicacao: "TransLog MZ",
    empresa: empresa?.nome ?? null,
    bd_bytes: bd.length,
    bd_sha256: sha256(bd),
    ficheiros: ficheiros.map((f) => ({ caminho: f.caminho, bytes: f.conteudo.length }))
  };
  const carga = (0, import_node_zlib.gzipSync)(
    Buffer.from(
      JSON.stringify({
        bd: bd.toString("base64"),
        ficheiros: Object.fromEntries(ficheiros.map((f) => [f.caminho, f.conteudo.toString("base64")]))
      }),
      "utf8"
    ),
    { level: 9 }
  );
  const manifestoBuffer = Buffer.from(JSON.stringify(manifesto), "utf8");
  const cabecalho = Buffer.alloc(MAGIC_BYTES + 4);
  cabecalho.write(MAGIC, 0, "ascii");
  cabecalho.writeUInt32LE(manifestoBuffer.length, MAGIC_BYTES);
  const caminho = destino.toLowerCase().endsWith(".tlb") ? destino : `${destino}.tlb`;
  (0, import_node_fs5.mkdirSync)((0, import_node_path5.join)(caminho, ".."), { recursive: true });
  (0, import_node_fs5.writeFileSync)(caminho, Buffer.concat([cabecalho, manifestoBuffer, carga]));
  registarAccao(sessao2, "BACKUP", "sistema", null, (0, import_node_path5.basename)(caminho));
  registar("INFO", `Backup criado: ${caminho}`);
  return {
    ficheiro: caminho,
    criado_em: manifesto.criado_em,
    tamanho: (0, import_node_fs5.statSync)(caminho).size,
    versao: manifesto.versao_esquema,
    empresa: manifesto.empresa
  };
}
function inspeccionarBackup(caminho) {
  if (!(0, import_node_fs5.existsSync)(caminho)) throw new ErroNegocio("O ficheiro de backup n\xE3o foi encontrado.");
  let bruto;
  try {
    bruto = (0, import_node_fs5.readFileSync)(caminho);
  } catch {
    throw new ErroNegocio("N\xE3o foi poss\xEDvel ler o ficheiro de backup.");
  }
  if (bruto.length < MAGIC_BYTES + 4 || bruto.subarray(0, MAGIC_BYTES).toString("ascii") !== MAGIC) {
    throw new ErroNegocio("Este ficheiro n\xE3o \xE9 um backup v\xE1lido do TransLog MZ.");
  }
  const tamanhoManifesto = bruto.readUInt32LE(MAGIC_BYTES);
  if (tamanhoManifesto <= 0 || MAGIC_BYTES + 4 + tamanhoManifesto > bruto.length) {
    throw new ErroNegocio("O backup est\xE1 danificado (cabe\xE7alho inv\xE1lido).");
  }
  let manifesto;
  try {
    manifesto = JSON.parse(bruto.subarray(MAGIC_BYTES + 4, MAGIC_BYTES + 4 + tamanhoManifesto).toString("utf8"));
  } catch {
    throw new ErroNegocio("O backup est\xE1 danificado (descri\xE7\xE3o ileg\xEDvel).");
  }
  if (manifesto.versao_esquema > VERSAO_ESQUEMA) {
    throw new ErroNegocio(
      "Este backup foi criado por uma vers\xE3o mais recente do TransLog MZ. Actualize a aplica\xE7\xE3o antes de restaurar."
    );
  }
  let dados;
  try {
    dados = JSON.parse((0, import_node_zlib.gunzipSync)(bruto.subarray(MAGIC_BYTES + 4 + tamanhoManifesto)).toString("utf8"));
  } catch {
    throw new ErroNegocio("O backup est\xE1 danificado e n\xE3o pode ser descomprimido.");
  }
  const bd = Buffer.from(dados.bd, "base64");
  if (sha256(bd) !== manifesto.bd_sha256) {
    throw new ErroNegocio("O backup falhou a verifica\xE7\xE3o de integridade. O ficheiro pode estar corrompido.");
  }
  const ficheiros = {};
  for (const [caminhoRel, base64] of Object.entries(dados.ficheiros ?? {})) {
    if (caminhoRel.includes("..") || caminhoRel.startsWith("/") || /^[a-zA-Z]:/.test(caminhoRel)) {
      throw new ErroNegocio("O backup cont\xE9m caminhos inv\xE1lidos e foi recusado.");
    }
    ficheiros[caminhoRel] = Buffer.from(base64, "base64");
  }
  return { manifesto, conteudo: { bd, ficheiros } };
}
function preVisualizarBackup(caminho) {
  const { manifesto } = inspeccionarBackup(caminho);
  return {
    ficheiro: caminho,
    criado_em: manifesto.criado_em,
    tamanho: (0, import_node_fs5.statSync)(caminho).size,
    versao: manifesto.versao_esquema,
    empresa: manifesto.empresa,
    ficheiros: manifesto.ficheiros.length
  };
}
function restaurarBackup(sessao2, caminho) {
  const { manifesto, conteudo } = inspeccionarBackup(caminho);
  const pastas2 = obterPastas();
  const destinoBD = caminhoBaseDados();
  const temporario = (0, import_node_path5.join)(pastas2.backups, `.restauro-${Date.now()}.db`);
  (0, import_node_fs5.writeFileSync)(temporario, conteudo.bd);
  try {
    const teste = new import_better_sqlite32.default(temporario, { readonly: true });
    try {
      const integridade = teste.pragma("integrity_check", { simple: true });
      if (integridade !== "ok") {
        throw new ErroNegocio("A base de dados dentro do backup est\xE1 corrompida. N\xE3o foi restaurada.");
      }
      const tabelas = teste.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('vehicles','trips','users')").all();
      if (tabelas.length < 3) {
        throw new ErroNegocio("O backup n\xE3o cont\xE9m uma base de dados completa do TransLog MZ.");
      }
    } finally {
      teste.close();
    }
    const seguranca = (0, import_node_path5.join)(pastas2.backups, `antes-do-restauro-${Date.now()}.db`);
    if ((0, import_node_fs5.existsSync)(destinoBD)) {
      try {
        obterBD().backup(seguranca);
      } catch {
      }
    }
    fecharBaseDados();
    for (const sufixo of ["-wal", "-shm"]) {
      try {
        (0, import_node_fs5.rmSync)(`${destinoBD}${sufixo}`, { force: true });
      } catch {
      }
    }
    (0, import_node_fs5.renameSync)(temporario, destinoBD);
    for (const [caminhoRel, buffer] of Object.entries(conteudo.ficheiros)) {
      const destino = (0, import_node_path5.join)(pastas2.ficheiros, caminhoRel);
      (0, import_node_fs5.mkdirSync)((0, import_node_path5.join)(destino, ".."), { recursive: true });
      (0, import_node_fs5.writeFileSync)(destino, buffer);
    }
    reabrirBaseDados();
  } catch (erro) {
    try {
      (0, import_node_fs5.rmSync)(temporario, { force: true });
    } catch {
    }
    if (!obterBDAberta()) reabrirBaseDados();
    throw erro;
  }
  registarAccao(sessao2, "RESTAURO", "sistema", null, (0, import_node_path5.basename)(caminho));
  registar("INFO", `Backup restaurado: ${caminho}`);
  return {
    ficheiro: caminho,
    criado_em: manifesto.criado_em,
    tamanho: (0, import_node_fs5.statSync)(caminho).size,
    versao: manifesto.versao_esquema,
    empresa: manifesto.empresa
  };
}
function obterBDAberta() {
  try {
    obterBD();
    return true;
  } catch {
    return false;
  }
}

// electron/services/dados-demo.ts
init_connection();
init_datas();
init_erros();
init_auditoria();
init_despesas();
init_receitas();
init_viagens();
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
function removerDadosDemo(sessao2) {
  const db2 = obterBD();
  const antes = contarDadosDemo();
  const remover = db2.transaction(() => {
    db2.prepare("DELETE FROM maintenance_items WHERE manutencao_id IN (SELECT id FROM maintenance_records WHERE demo = 1)").run();
    db2.prepare("DELETE FROM trip_expenses WHERE viagem_id IN (SELECT id FROM trips WHERE demo = 1)").run();
    for (const tabela of TABELAS_DEMO) {
      if (tabela === "maintenance_items" || tabela === "trip_expenses") continue;
      db2.prepare(`DELETE FROM ${tabela} WHERE demo = 1`).run();
    }
  });
  remover();
  registarAccao(sessao2, "REMOVER_DEMO", "sistema", null, JSON.stringify(antes));
  registar("INFO", "Dados de demonstra\xE7\xE3o removidos.");
  return antes;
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
function criarDadosDemo(sessao2) {
  if (existemDadosDemo()) return contarDadosDemo();
  const hoje = hojeISO();
  const dia = (relativo) => adicionarDias(hoje, relativo);
  const D = 1;
  const criar = obterBD().transaction(() => {
    const veiculos = [
      criarVeiculo(sessao2, {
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
      criarVeiculo(sessao2, {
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
      criarVeiculo(sessao2, {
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
      criarMotorista(sessao2, {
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
      criarMotorista(sessao2, {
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
      criarMotorista(sessao2, {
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
      criarMotorista(sessao2, {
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
      criarCliente(sessao2, { nome: "Cimentos de Mo\xE7ambique, SA", nuit: "400112233", contacto: "Eng. Rui Baptista", telefone: "21 400 110", email: "logistica@cimentosdemz.co.mz", cidade: "Matola", provincia: "Maputo Prov\xEDncia", notas: "Registo de demonstra\xE7\xE3o." }, D),
      criarCliente(sessao2, { nome: "Distribuidora Zambeze, Lda", nuit: "400556677", contacto: "Sra. Ana Cumbe", telefone: "82 330 4455", email: "geral@zambezedist.co.mz", cidade: "Beira", provincia: "Sofala", notas: "Registo de demonstra\xE7\xE3o." }, D),
      criarCliente(sessao2, { nome: "Agro Niassa, Lda", nuit: "400889900", contacto: "Sr. Paulo Matola", telefone: "86 771 2233", cidade: "Lichinga", provincia: "Niassa", notas: "Registo de demonstra\xE7\xE3o." }, D),
      criarCliente(sessao2, { nome: "Mercado Grossista Nampula", nuit: "400223344", contacto: "Sr. Ibrahimo Sale", telefone: "84 220 9911", cidade: "Nampula", provincia: "Nampula", notas: "Registo de demonstra\xE7\xE3o." }, D),
      criarCliente(sessao2, { nome: "Construtora Limpopo, SA", nuit: "400667788", contacto: "Eng.a Marta Nhaca", telefone: "21 990 220", email: "obras@limpopo.co.mz", cidade: "Xai-Xai", provincia: "Gaza", notas: "Registo de demonstra\xE7\xE3o." }, D)
    ];
    criarFornecedor(sessao2, { nome: "Petromoc", nuit: "400010101", telefone: "21 720 100", categoria: "Combust\xEDvel", notas: "Registo de demonstra\xE7\xE3o." }, D);
    const oficina = criarFornecedor(sessao2, { nome: "Oficina Central Maputo", nuit: "400020202", telefone: "21 310 455", categoria: "Manuten\xE7\xE3o", notas: "Registo de demonstra\xE7\xE3o." }, D);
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
      criarDocumento(sessao2, {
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
        criarRegistoCombustivel(sessao2, {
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
      const viagem = criarViagem(sessao2, {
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
          adicionarDespesaViagem(sessao2, viagem.id, { categoria: "PORTAGENS", descricao: "Portagens", valor: Math.round(g.km * 3.5), data: dataInicio });
        }
        adicionarDespesaViagem(sessao2, viagem.id, { categoria: "ALIMENTACAO", descricao: "Ajudas de custo do motorista", valor: 750 * g.duracao, data: dataInicio });
        if (g.duracao > 1) {
          adicionarDespesaViagem(sessao2, viagem.id, { categoria: "ALOJAMENTO", descricao: "Pernoita", valor: 1500 * (g.duracao - 1), data: dia(g.inicio + 1) });
        }
        if (g.multa) {
          adicionarDespesaViagem(sessao2, viagem.id, { categoria: "MULTAS", descricao: g.multa.descricao, valor: g.multa.valor, data: dia(g.inicio + 1) });
        }
      }
      if (g.estado === "CONCLUIDA") {
        iniciarViagem(sessao2, viagem.id, odometro[g.v]);
        const kmFinal = odometro[g.v] + g.km + Math.round(g.km * 0.015);
        concluirViagem(sessao2, viagem.id, { km_final: kmFinal, data_fim: dataFim, preco: g.preco });
        const litros = Math.round((kmFinal - odometro[g.v]) / consumo * (g.factorCombustivel ?? variacao[indice]) * 10) / 10;
        criarRegistoCombustivel(sessao2, {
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
        iniciarViagem(sessao2, viagem.id, odometro[g.v]);
      }
    });
    const kmRevisao = odometroEm(0, -45);
    criarManutencao(sessao2, {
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
    criarManutencao(sessao2, {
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
    criarManutencao(sessao2, {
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
    criarManutencao(sessao2, {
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
      criarDespesa(sessao2, {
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
      registarPagamento(sessao2, {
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
  registarAccao(sessao2, "CRIAR_DEMO", "sistema", null, `${GUIAO.length} viagens`);
  registar("INFO", "Dados de demonstra\xE7\xE3o criados.");
  return contagem;
}

// tests/negocio.test.ts
var pastaTemp = "";
var sessao;
(0, import_node_test.before)(() => {
  pastaTemp = (0, import_node_fs6.mkdtempSync)((0, import_node_path6.join)((0, import_node_os.tmpdir)(), "translog-teste-"));
  const pastas2 = prepararPastas(pastaTemp);
  configurarRegistos(pastas2.registos);
  abrirBaseDados(pastas2);
  semearDefinicoes();
});
(0, import_node_test.after)(() => {
  fecharBaseDados();
  try {
    (0, import_node_fs6.rmSync)(pastaTemp, { recursive: true, force: true });
  } catch {
  }
});
(0, import_node_test.describe)("Arranque e configura\xE7\xE3o", () => {
  (0, import_node_test.it)("come\xE7a sem utilizadores", () => {
    import_strict.default.equal(existemUtilizadores(), false);
  });
  (0, import_node_test.it)("cria a empresa e o administrador", () => {
    const empresa = guardarEmpresa(null, {
      nome: "Transportes Zambeze, Lda",
      nuit: "400123456",
      telefone: "84 000 1122",
      cidade: "Maputo",
      provincia: "Maputo Cidade"
    });
    import_strict.default.equal(empresa.nome, "Transportes Zambeze, Lda");
    const admin = criarUtilizador(null, {
      nome: "Bilal Adamo",
      username: "admin",
      password: "segredo123",
      papel: "ADMINISTRADOR"
    });
    import_strict.default.equal(admin.papel, "ADMINISTRADOR");
    import_strict.default.equal(existemUtilizadores(), true);
  });
  (0, import_node_test.it)("recusa NUIT inv\xE1lido", () => {
    import_strict.default.throws(() => guardarEmpresa(null, { nome: "X", nuit: "123" }), /NUIT deve ter 9 dígitos/);
  });
  (0, import_node_test.it)("n\xE3o guarda a palavra-passe em texto simples", () => {
    const linha = obterBD().prepare("SELECT password_hash FROM users WHERE username = ?").get("admin");
    import_strict.default.ok(!linha.password_hash.includes("segredo123"));
    import_strict.default.ok(linha.password_hash.length >= 64);
  });
  (0, import_node_test.it)("autentica com as credenciais certas e recusa as erradas", () => {
    sessao = iniciarSessao("admin", "segredo123");
    import_strict.default.equal(sessao.papel, "ADMINISTRADOR");
    import_strict.default.throws(() => iniciarSessao("admin", "errada"), /incorrectos/);
    import_strict.default.throws(() => iniciarSessao("nao-existe", "x"), /incorrectos/);
  });
});
(0, import_node_test.describe)("Frota", () => {
  (0, import_node_test.it)("cria ve\xEDculos e recusa matr\xEDcula repetida", () => {
    const v = criarVeiculo(sessao, {
      matricula: "aaa-111-mc",
      marca: "Scania",
      modelo: "R440",
      ano: 2018,
      tipo: "CAMIAO",
      quilometragem: 1e5,
      tipo_combustivel: "DIESEL",
      consumo_medio: 3
    });
    import_strict.default.equal(v.matricula, "AAA-111-MC", "a matr\xEDcula \xE9 normalizada para mai\xFAsculas");
    import_strict.default.equal(v.estado, "DISPONIVEL");
    import_strict.default.throws(
      () => criarVeiculo(sessao, { matricula: "AAA-111-MC", marca: "X", modelo: "Y" }),
      /Já existe um veículo com essa matrícula/
    );
  });
  (0, import_node_test.it)("recusa valores negativos", () => {
    import_strict.default.throws(
      () => criarVeiculo(sessao, { matricula: "BBB-222-MC", marca: "X", modelo: "Y", quilometragem: -5 }),
      /não pode ser negativo/
    );
  });
  (0, import_node_test.it)("cria motorista e cliente", () => {
    const m = criarMotorista(sessao, {
      nome: "Joaquim Chissano",
      telefone: "84 111 2233",
      numero_carta: "MZ-1",
      validade_carta: adicionarDias(hojeISO(), 5),
      estado: "ACTIVO"
    });
    import_strict.default.equal(m.estado, "ACTIVO");
    const c = criarCliente(sessao, { nome: "Cimentos de Mo\xE7ambique", nuit: "400999888" });
    import_strict.default.equal(c.nome, "Cimentos de Mo\xE7ambique");
  });
});
(0, import_node_test.describe)("Viagens", () => {
  let viagemId = 0;
  (0, import_node_test.it)("gera n\xFAmeros de viagem sequenciais e \xFAnicos", () => {
    const a = proximoNumeroViagem();
    const b = proximoNumeroViagem();
    import_strict.default.notEqual(a, b);
    import_strict.default.match(a, /^VG\d{4}-\d{4}$/);
  });
  (0, import_node_test.it)("cria uma viagem com os recursos atribu\xEDdos", () => {
    const veiculo = obterVeiculo(1);
    const viagem = criarViagem(sessao, {
      data: adicionarDias(hojeISO(), -10),
      data_fim: adicionarDias(hojeISO(), -8),
      cliente_id: 1,
      veiculo_id: veiculo.id,
      motorista_id: 1,
      origem: "Maputo",
      destino: "Beira",
      carga: "Cimento",
      distancia: 1190,
      km_inicial: 1e5,
      preco: 185e3,
      adiantamento: 5e4
    });
    viagemId = viagem.id;
    import_strict.default.equal(viagem.estado, "PLANEADA");
    import_strict.default.equal(viagem.saldo, 135e3, "saldo = pre\xE7o - adiantamento");
  });
  (0, import_node_test.it)("recusa adiantamento superior ao pre\xE7o", () => {
    import_strict.default.throws(
      () => criarViagem(sessao, {
        data: hojeISO(),
        origem: "A",
        destino: "B",
        preco: 100,
        adiantamento: 500
      }),
      /adiantamento não pode ser superior/
    );
  });
  (0, import_node_test.it)("impede o mesmo ve\xEDculo em duas viagens sobrepostas", () => {
    import_strict.default.throws(
      () => criarViagem(sessao, {
        data: adicionarDias(hojeISO(), -9),
        data_fim: adicionarDias(hojeISO(), -7),
        veiculo_id: 1,
        motorista_id: 1,
        origem: "Maputo",
        destino: "Tete",
        preco: 1e5
      }),
      /já está afecto à viagem/
    );
    const conflitos = verificarConflitos(1, 1, adicionarDias(hojeISO(), -9), adicionarDias(hojeISO(), -7));
    import_strict.default.ok(conflitos.veiculo, "o conflito de ve\xEDculo \xE9 detectado");
    import_strict.default.ok(conflitos.motorista, "o conflito de motorista \xE9 detectado");
  });
  (0, import_node_test.it)("permite uma viagem em datas que n\xE3o se sobrepoem", () => {
    const viagem = criarViagem(sessao, {
      data: adicionarDias(hojeISO(), -3),
      data_fim: adicionarDias(hojeISO(), -2),
      veiculo_id: 1,
      motorista_id: 1,
      origem: "Maputo",
      destino: "Xai-Xai",
      distancia: 210,
      preco: 42e3
    });
    import_strict.default.equal(viagem.estado, "PLANEADA");
  });
  (0, import_node_test.it)("calcula despesas, lucro e margem automaticamente", () => {
    adicionarDespesaViagem(sessao, viagemId, { categoria: "COMBUSTIVEL", valor: 32e3, data: adicionarDias(hojeISO(), -10) });
    adicionarDespesaViagem(sessao, viagemId, { categoria: "PORTAGENS", valor: 4200, data: adicionarDias(hojeISO(), -10) });
    const viagem = adicionarDespesaViagem(sessao, viagemId, { categoria: "ALIMENTACAO", valor: 1800, data: adicionarDias(hojeISO(), -10) });
    import_strict.default.equal(viagem.total_despesas, 38e3);
    import_strict.default.equal(viagem.lucro, 185e3 - 38e3);
    import_strict.default.equal(viagem.margem, Number(((185e3 - 38e3) / 185e3 * 100).toFixed(2)));
  });
  (0, import_node_test.it)("inicia a viagem e marca o ve\xEDculo como em viagem", () => {
    const viagem = iniciarViagem(sessao, viagemId, 1e5);
    import_strict.default.equal(viagem.estado, "EM_ANDAMENTO");
    import_strict.default.equal(obterVeiculo(1).estado, "EM_VIAGEM");
  });
  (0, import_node_test.it)("recusa concluir com quilometragem final inferior a inicial", () => {
    import_strict.default.throws(
      () => concluirViagem(sessao, viagemId, { km_final: 99e3 }),
      /não pode ser inferior a inicial/
    );
  });
  (0, import_node_test.it)("conclui a viagem, actualiza o od\xF3metro e liberta o ve\xEDculo", () => {
    const viagem = concluirViagem(sessao, viagemId, {
      km_final: 101190,
      data_fim: adicionarDias(hojeISO(), -8)
    });
    import_strict.default.equal(viagem.estado, "CONCLUIDA");
    import_strict.default.equal(viagem.km_percorridos, 1190);
    import_strict.default.equal(viagem.custo_por_km, Number((38e3 / 1190).toFixed(2)));
    const veiculo = obterVeiculo(1);
    import_strict.default.equal(veiculo.quilometragem, 101190, "o od\xF3metro acompanha a viagem");
    import_strict.default.equal(veiculo.estado, "DISPONIVEL", "o ve\xEDculo fica livre para nova viagem");
  });
  (0, import_node_test.it)("cria automaticamente a receita da viagem com o adiantamento como pagamento", () => {
    const receitas = listarReceitas({ viagem_id: viagemId });
    import_strict.default.equal(receitas.total, 1);
    const receita = receitas.linhas[0];
    import_strict.default.equal(receita.valor, 185e3);
    import_strict.default.equal(receita.total_pago, 5e4, "o adiantamento entra como pagamento");
    import_strict.default.equal(receita.saldo, 135e3);
    import_strict.default.equal(receita.estado, "PARCIAL");
  });
  (0, import_node_test.it)("n\xE3o deixa concluir duas vezes", () => {
    import_strict.default.throws(() => concluirViagem(sessao, viagemId, {}), /já está concluída/);
  });
});
(0, import_node_test.describe)("Combust\xEDvel", () => {
  (0, import_node_test.it)("calcula o total a partir dos litros e do pre\xE7o", () => {
    const registo = criarRegistoCombustivel(sessao, {
      data: adicionarDias(hojeISO(), -9),
      veiculo_id: 1,
      motorista_id: 1,
      litros: 300,
      preco_litro: 82.5,
      odometro: 100600,
      posto: "Petromoc"
    });
    import_strict.default.equal(registo.total, 24750);
  });
  (0, import_node_test.it)("calcula consumo entre abastecimentos usando o od\xF3metro", () => {
    criarRegistoCombustivel(sessao, {
      data: adicionarDias(hojeISO(), -5),
      veiculo_id: 1,
      litros: 200,
      preco_litro: 82.5,
      odometro: 101200
    });
    const lista = listarCombustivel({ veiculo_id: 1, ordenar_por: "f.data", ordem: "ASC" });
    const segundo = lista.linhas.find((l) => l.odometro === 101200);
    import_strict.default.ok(segundo, "o segundo abastecimento existe");
    import_strict.default.equal(segundo.km_desde_ultimo, 600);
    import_strict.default.equal(segundo.consumo, 3, "600 km / 200 L = 3 km/L");
  });
  (0, import_node_test.it)("resume litros e custo do per\xEDodo", () => {
    const resumo = resumoCombustivel("0000-01-01", "9999-12-31", 1);
    import_strict.default.equal(resumo.litros, 500);
    import_strict.default.equal(resumo.custo, 24750 + 16500);
    import_strict.default.equal(resumo.abastecimentos, 2);
    import_strict.default.equal(resumo.consumo_medio, 3);
    import_strict.default.equal(resumo.custo_por_km, 27.5, "16 500 MZN / 600 km");
  });
  (0, import_node_test.it)("calcula o consumo mesmo com um s\xF3 abastecimento no per\xEDodo", () => {
    const resumo = resumoCombustivel(adicionarDias(hojeISO(), -6), hojeISO(), 1);
    import_strict.default.equal(resumo.abastecimentos, 1);
    import_strict.default.equal(resumo.km, 600);
    import_strict.default.equal(resumo.consumo_medio, 3);
  });
  (0, import_node_test.it)("recusa litros iguais a zero", () => {
    import_strict.default.throws(
      () => criarRegistoCombustivel(sessao, { data: hojeISO(), veiculo_id: 1, litros: 0, preco_litro: 80 }),
      /litros devem ser maiores que zero/
    );
  });
});
(0, import_node_test.describe)("Manuten\xE7\xE3o", () => {
  (0, import_node_test.it)("soma os itens no custo das pe\xE7as e coloca o ve\xEDculo em manuten\xE7\xE3o", () => {
    const manutencao = criarManutencao(sessao, {
      veiculo_id: 1,
      data: adicionarDias(hojeISO(), -2),
      tipo: "PREVENTIVA",
      descricao: "Revis\xE3o geral",
      oficina: "Oficina Central",
      custo_mao_obra: 5e3,
      estado: "EM_ANDAMENTO",
      itens: [
        { categoria: "OLEO", descricao: "\xD3leo 15W40", quantidade: 2, custo_unitario: 3e3 },
        { categoria: "FILTROS", descricao: "Filtros", quantidade: 1, custo_unitario: 4e3 }
      ]
    });
    import_strict.default.equal(manutencao.custo_pecas, 1e4, "2x3000 + 1x4000");
    import_strict.default.equal(manutencao.total, 15e3, "pe\xE7as + m\xE3o-de-obra");
    import_strict.default.equal(manutencao.itens.length, 2);
    import_strict.default.equal(obterVeiculo(1).estado, "MANUTENCAO");
  });
  (0, import_node_test.it)("liberta o ve\xEDculo ao concluir", () => {
    const lista = obterBD().prepare("SELECT id FROM maintenance_records ORDER BY id DESC LIMIT 1").get();
    concluirManutencao(sessao, lista.id);
    import_strict.default.equal(obterVeiculo(1).estado, "DISPONIVEL");
  });
});
(0, import_node_test.describe)("Livro de despesas", () => {
  (0, import_node_test.it)("espelha combust\xEDvel e manuten\xE7\xE3o no livro \xFAnico, sem duplicar", () => {
    const combustivel = listarDespesas({ origem: "COMBUSTIVEL" });
    import_strict.default.equal(combustivel.total, 2, "um registo por abastecimento");
    const manutencao = listarDespesas({ origem: "MANUTENCAO" });
    import_strict.default.equal(manutencao.total, 1);
    const viagem = listarDespesas({ origem: "VIAGEM" });
    import_strict.default.equal(viagem.total, 3);
  });
  (0, import_node_test.it)("n\xE3o deixa editar uma despesa espelhada", () => {
    const espelhada = listarDespesas({ origem: "COMBUSTIVEL" }).linhas[0];
    import_strict.default.throws(
      () => criarDespesaProibida(espelhada.id),
      /criada automaticamente/
    );
  });
  (0, import_node_test.it)("soma correctamente todas as despesas do per\xEDodo", () => {
    criarDespesa(sessao, {
      data: hojeISO(),
      categoria: "SALARIOS",
      descricao: "Sal\xE1rios do m\xEAs",
      valor: 6e4
    });
    const esperado = 24750 + 16500 + // combustivel
    15e3 + // manutencao
    38e3 + // despesas de viagem
    6e4;
    import_strict.default.equal(totalDespesas("0000-01-01", "9999-12-31"), esperado);
  });
});
function criarDespesaProibida(id) {
  const { actualizarDespesa: actualizarDespesa2 } = (init_despesas(), __toCommonJS(despesas_exports));
  actualizarDespesa2(sessao, id, { valor: 1 });
}
(0, import_node_test.describe)("Receitas e pagamentos", () => {
  (0, import_node_test.it)("actualiza o estado ao liquidar o saldo", () => {
    const receita = listarReceitas({}).linhas[0];
    const actualizada = registarPagamento(sessao, {
      receita_id: receita.id,
      data: hojeISO(),
      valor: receita.saldo,
      metodo_pagamento: "MPESA"
    });
    import_strict.default.equal(actualizada.saldo, 0);
    import_strict.default.equal(actualizada.estado, "PAGO");
  });
  (0, import_node_test.it)("recusa pagamentos acima do saldo em d\xEDvida", () => {
    const receita = listarReceitas({}).linhas[0];
    import_strict.default.throws(
      () => registarPagamento(sessao, { receita_id: receita.id, data: hojeISO(), valor: 1e3 }),
      /excede o saldo/
    );
  });
  (0, import_node_test.it)("reflecte o saldo do cliente", () => {
    const detalhe = detalheCliente(1);
    import_strict.default.equal(detalhe.total_facturado, 185e3);
    import_strict.default.equal(detalhe.total_recebido, 185e3);
    import_strict.default.equal(detalhe.saldo_em_divida, 0);
  });
  (0, import_node_test.it)("conta a receber fica a zero quando tudo est\xE1 pago", () => {
    import_strict.default.equal(contasAReceber(), 0);
  });
});
(0, import_node_test.describe)("Documentos e alertas", () => {
  (0, import_node_test.it)("classifica validades", () => {
    criarDocumento(sessao, {
      entidade: "VEICULO",
      entidade_id: 1,
      tipo: "SEGURO",
      numero: "S-1",
      validade: adicionarDias(hojeISO(), 3)
    });
    criarDocumento(sessao, {
      entidade: "VEICULO",
      entidade_id: 1,
      tipo: "INSPECCAO",
      numero: "I-1",
      validade: adicionarDias(hojeISO(), -4)
    });
    const alertas = alertasValidade(30);
    const seguro = alertas.find((a) => a.tipo === "SEGURO");
    const inspeccao = alertas.find((a) => a.tipo === "INSPECCAO");
    const carta = alertas.find((a) => a.tipo === "CARTA_CONDUCAO");
    import_strict.default.equal(seguro?.estado_validade, "VENCE_7");
    import_strict.default.equal(inspeccao?.estado_validade, "VENCIDO");
    import_strict.default.ok(carta, "a carta de condu\xE7\xE3o do motorista tamb\xE9m entra nos alertas");
    import_strict.default.match(seguro.mensagem, /vence em 3 dia/);
  });
  (0, import_node_test.it)("recusa validade anterior a emiss\xE3o", () => {
    import_strict.default.throws(
      () => criarDocumento(sessao, {
        entidade: "VEICULO",
        entidade_id: 1,
        tipo: "LIVRETE",
        emissao: hojeISO(),
        validade: adicionarDias(hojeISO(), -1)
      }),
      /não pode ser anterior a emissão/
    );
  });
});
(0, import_node_test.describe)("Painel e financeiro", () => {
  (0, import_node_test.it)("resume o estado da empresa", () => {
    const resumo = resumoPainel(30);
    import_strict.default.equal(resumo.total_veiculos, 1);
    import_strict.default.equal(resumo.total_motoristas, 1);
    import_strict.default.ok(resumo.documentos_vencidos >= 1);
    import_strict.default.equal(resumo.veiculos_disponiveis, 1);
  });
  (0, import_node_test.it)("calcula receitas menos despesas", () => {
    const financeiro = resumoFinanceiro("0000-01-01", "9999-12-31");
    import_strict.default.equal(financeiro.receitas, 185e3);
    import_strict.default.equal(financeiro.lucro, financeiro.receitas - financeiro.despesas);
  });
  (0, import_node_test.it)("a rentabilidade do ve\xEDculo cruza receita e custos", () => {
    const rent = rentabilidadeVeiculos()[0];
    import_strict.default.equal(rent.matricula, "AAA-111-MC");
    import_strict.default.equal(rent.receita, 185e3, "s\xF3 a viagem conclu\xEDda conta; a planeada ainda n\xE3o \xE9 receita");
    import_strict.default.equal(rent.custo_total, rent.custo_combustivel + rent.custo_manutencao + rent.outras_despesas);
    import_strict.default.equal(rent.lucro, rent.receita - rent.custo_total);
  });
  (0, import_node_test.it)("a pesquisa global encontra registos", () => {
    const resultados = pesquisaGlobal("Beira");
    import_strict.default.ok(resultados.some((r) => r.tipo === "VIAGEM"));
    const porMatricula = pesquisaGlobal("AAA-111");
    import_strict.default.ok(porMatricula.some((r) => r.tipo === "VEICULO"));
  });
});
(0, import_node_test.describe)("Despacho", () => {
  (0, import_node_test.it)("mostra uma linha por ve\xEDculo com a viagem activa", () => {
    const quadro = quadroDespacho();
    import_strict.default.equal(quadro.length, 1);
    import_strict.default.equal(quadro[0].matricula, "AAA-111-MC");
    import_strict.default.equal(quadro[0].estado_viagem, "PLANEADA", "mostra a pr\xF3xima viagem planeada");
  });
});
(0, import_node_test.describe)("Relat\xF3rios", () => {
  (0, import_node_test.it)("gera o relat\xF3rio de viagens com totais certos", () => {
    const relatorio = gerarRelatorio("viagens", "0000-01-01", "9999-12-31");
    import_strict.default.equal(relatorio.titulo, "Relat\xF3rio de viagens");
    import_strict.default.equal(relatorio.linhas.length, 2);
    import_strict.default.equal(relatorio.totais.receita, 185e3 + 42e3);
  });
  (0, import_node_test.it)("gera o relat\xF3rio de rentabilidade por ve\xEDculo", () => {
    const relatorio = gerarRelatorio("rentabilidade-veiculo", "0000-01-01", "9999-12-31");
    import_strict.default.equal(relatorio.linhas.length, 1);
    import_strict.default.ok(relatorio.colunas.some((c) => c.chave === "custo_km"));
  });
  (0, import_node_test.it)("exporta CSV compativel com Excel", () => {
    const csv = relatorioParaCsv(gerarRelatorio("despesas", "0000-01-01", "9999-12-31"));
    import_strict.default.ok(csv.startsWith("\uFEFF"), "leva BOM para o Excel mostrar acentos");
    import_strict.default.ok(csv.includes(";"), "usa ponto e virgula como separador");
    import_strict.default.ok(csv.includes("TOTAL"));
  });
  (0, import_node_test.it)("recusa um relat\xF3rio desconhecido", () => {
    import_strict.default.throws(() => gerarRelatorio("inexistente", "2020-01-01", "2030-01-01"), /desconhecido/);
  });
});
(0, import_node_test.describe)("Elimina\xE7\xE3o segura", () => {
  (0, import_node_test.it)("n\xE3o elimina ve\xEDculo com viagens activas", () => {
    import_strict.default.throws(() => eliminarVeiculo(sessao, 1), /viagens planeadas ou em andamento/);
  });
  (0, import_node_test.it)("a elimina\xE7\xE3o suave preserva o hist\xF3rico financeiro", () => {
    const pendentes = listarViagens({ estado: "PLANEADA" }).linhas;
    const { cancelarViagem: cancelarViagem2 } = (init_viagens(), __toCommonJS(viagens_exports));
    for (const v of pendentes) cancelarViagem2(sessao, v.id, "teste");
    const despesasAntes = totalDespesas("0000-01-01", "9999-12-31");
    eliminarVeiculo(sessao, 1);
    import_strict.default.equal(obterVeiculo(1).eliminado, 1, "o registo continua na base de dados");
    import_strict.default.equal(
      totalDespesas("0000-01-01", "9999-12-31"),
      despesasAntes,
      "os custos hist\xF3ricos mant\xE9m-se"
    );
    const viagem = obterViagem(1);
    import_strict.default.equal(viagem.preco, 185e3, "a viagem hist\xF3rica mant\xE9m o valor");
  });
});
(0, import_node_test.describe)("Backup e restauro", () => {
  let caminhoBackup = "";
  let matriculaAntes = "";
  (0, import_node_test.it)("cria um ficheiro de backup v\xE1lido", async () => {
    matriculaAntes = obterVeiculo(1).matricula;
    caminhoBackup = (0, import_node_path6.join)(pastaTemp, "teste.tlb");
    const info = await criarBackup(sessao, caminhoBackup);
    import_strict.default.ok((0, import_node_fs6.existsSync)(info.ficheiro));
    import_strict.default.ok(info.tamanho > 0);
    import_strict.default.equal(info.empresa, "Transportes Zambeze, Lda");
  });
  (0, import_node_test.it)("v\xE1lida o backup antes de restaurar", () => {
    const previsao = preVisualizarBackup(caminhoBackup);
    import_strict.default.equal(previsao.empresa, "Transportes Zambeze, Lda");
    import_strict.default.ok(previsao.versao >= 1);
  });
  (0, import_node_test.it)("recusa um ficheiro que n\xE3o \xE9 backup", () => {
    const falso = (0, import_node_path6.join)(pastaTemp, "falso.tlb");
    require("node:fs").writeFileSync(falso, "isto n\xE3o \xE9 um backup");
    import_strict.default.throws(() => preVisualizarBackup(falso), /não é um backup válido/);
  });
  (0, import_node_test.it)("recusa um backup corrompido", () => {
    const corrompido = (0, import_node_path6.join)(pastaTemp, "corrompido.tlb");
    const fs = require("node:fs");
    const original = fs.readFileSync(caminhoBackup);
    original[original.length - 20] = original[original.length - 20] ^ 255;
    fs.writeFileSync(corrompido, original);
    import_strict.default.throws(() => preVisualizarBackup(corrompido), /danificado|integridade/);
  });
  (0, import_node_test.it)("restaura os dados depois de os alterar", async () => {
    criarVeiculo(sessao, { matricula: "ZZZ-999-MC", marca: "Depois", modelo: "Backup" });
    import_strict.default.equal(listarViagens({}).total >= 1, true);
    const antesDoRestauro = obterBD().prepare("SELECT COUNT(*) AS t FROM vehicles").get();
    import_strict.default.equal(antesDoRestauro.t, 2);
    restaurarBackup(sessao, caminhoBackup);
    const depois = obterBD().prepare("SELECT COUNT(*) AS t FROM vehicles").get();
    import_strict.default.equal(depois.t, 1, "o ve\xEDculo criado depois do backup desapareceu");
    import_strict.default.equal(obterVeiculo(1).matricula, matriculaAntes);
    import_strict.default.equal(verificarIntegridade(), "ok");
  });
});
(0, import_node_test.describe)("Persist\xEAncia", () => {
  (0, import_node_test.it)("mant\xE9m os dados depois de fechar e reabrir a base de dados", () => {
    const antes = obterBD().prepare("SELECT COUNT(*) AS t FROM trips").get();
    reabrirBaseDados();
    const depois = obterBD().prepare("SELECT COUNT(*) AS t FROM trips").get();
    import_strict.default.equal(depois.t, antes.t);
    import_strict.default.equal(verificarIntegridade(), "ok");
  });
});
(0, import_node_test.describe)("Dados de demonstra\xE7\xE3o", () => {
  (0, import_node_test.it)("cria e depois remove por completo", () => {
    const antesVeiculos = obterBD().prepare("SELECT COUNT(*) AS t FROM vehicles").get().t;
    criarDadosDemo(sessao);
    import_strict.default.equal(existemDadosDemo(), true);
    const comDemo = obterBD().prepare("SELECT COUNT(*) AS t FROM vehicles").get().t;
    import_strict.default.equal(comDemo, antesVeiculos + 3, "a demonstra\xE7\xE3o traz 3 ve\xEDculos");
    const viagensDemo = obterBD().prepare("SELECT COUNT(*) AS t FROM trips WHERE demo = 1").get().t;
    import_strict.default.equal(viagensDemo, 10, "a demonstra\xE7\xE3o traz 10 viagens");
    removerDadosDemo(sessao);
    import_strict.default.equal(existemDadosDemo(), false);
    const semDemo = obterBD().prepare("SELECT COUNT(*) AS t FROM vehicles").get().t;
    import_strict.default.equal(semDemo, antesVeiculos, "os dados reais ficam intactos");
    const orfaos = obterBD().prepare("SELECT COUNT(*) AS t FROM expenses WHERE demo = 1").get().t;
    import_strict.default.equal(orfaos, 0, "n\xE3o ficam despesas de demonstra\xE7\xE3o para tr\xE1s");
  });
});
(0, import_node_test.describe)("Custos a partir do livro \xFAnico", () => {
  let veiculoId = 0;
  let viagemId = 0;
  (0, import_node_test.it)("um abastecimento associado a uma viagem conta no lucro dessa viagem", () => {
    veiculoId = criarVeiculo(sessao, { matricula: "TST-001-MC", marca: "MAN", modelo: "TGS", quilometragem: 5e4, consumo_medio: 3 }).id;
    const viagem = criarViagem(sessao, {
      data: adicionarDias(hojeISO(), 20),
      data_fim: adicionarDias(hojeISO(), 22),
      veiculo_id: veiculoId,
      origem: "Maputo",
      destino: "Beira",
      preco: 1e5
    });
    viagemId = viagem.id;
    adicionarDespesaViagem(sessao, viagemId, { categoria: "PORTAGENS", valor: 4e3 });
    criarRegistoCombustivel(sessao, {
      data: adicionarDias(hojeISO(), 20),
      veiculo_id: veiculoId,
      viagem_id: viagemId,
      litros: 100,
      preco_litro: 80,
      odometro: 50100
    });
    const actualizada = obterViagem(viagemId);
    import_strict.default.equal(actualizada.total_despesas, 4e3 + 8e3, "portagens + combust\xEDvel do m\xF3dulo de combust\xEDvel");
    import_strict.default.equal(actualizada.lucro, 1e5 - 12e3);
    const { despesasDaViagem: despesasDaViagem2 } = (init_viagens(), __toCommonJS(viagens_exports));
    const linhas = despesasDaViagem2(viagemId);
    import_strict.default.equal(linhas.length, 2);
    import_strict.default.ok(linhas.some((l) => l.origem === "COMBUSTIVEL"), "o abastecimento aparece na lista da viagem");
    import_strict.default.equal(
      linhas.reduce((s, l) => s + l.valor, 0),
      actualizada.total_despesas,
      "a lista e o total da viagem batem certo"
    );
  });
  (0, import_node_test.it)("a rentabilidade do ve\xEDculo classifica o combust\xEDvel da viagem como combust\xEDvel", () => {
    adicionarDespesaViagem(sessao, viagemId, { categoria: "COMBUSTIVEL", valor: 1500 });
    const rent = rentabilidadeVeiculos().find((r) => r.veiculo_id === veiculoId);
    import_strict.default.equal(rent.custo_combustivel, 8e3 + 1500);
    import_strict.default.equal(rent.outras_despesas, 4e3);
    import_strict.default.equal(rent.custo_total, 8e3 + 1500 + 4e3);
  });
  (0, import_node_test.it)("uma manuten\xE7\xE3o agendada s\xF3 entra nas despesas quando \xE9 feita", () => {
    const agendada = criarManutencao(sessao, {
      veiculo_id: veiculoId,
      data: adicionarDias(hojeISO(), 5),
      tipo: "PREVENTIVA",
      descricao: "Revis\xE3o prevista",
      custo_pecas: 3e3,
      custo_mao_obra: 2e3,
      estado: "AGENDADA"
    });
    const lancadas = () => listarDespesas({ origem: "MANUTENCAO", por_pagina: 200 }).linhas.filter((d) => d.origem_id === agendada.id);
    import_strict.default.equal(agendada.total, 5e3);
    import_strict.default.equal(lancadas().length, 0, "uma estimativa n\xE3o \xE9 uma despesa");
    concluirManutencao(sessao, agendada.id);
    import_strict.default.equal(lancadas().length, 1, "ao concluir, o custo entra no livro");
    import_strict.default.equal(lancadas()[0].valor, 5e3);
  });
});
(0, import_node_test.describe)("Coer\xEAncia dos dados de demonstra\xE7\xE3o", () => {
  (0, import_node_test.after)(() => removerDadosDemo(sessao));
  (0, import_node_test.it)("tem od\xF3metros coerentes, consumo calculado e um desvio de combust\xEDvel", () => {
    criarDadosDemo(sessao);
    const db2 = obterBD();
    const registos = db2.prepare("SELECT veiculo_id, data, odometro FROM fuel_records WHERE demo = 1 ORDER BY veiculo_id, data, id").all();
    for (let i = 1; i < registos.length; i++) {
      if (registos[i].veiculo_id === registos[i - 1].veiculo_id) {
        import_strict.default.ok(registos[i].odometro > registos[i - 1].odometro, `od\xF3metro a recuar no ve\xEDculo ${registos[i].veiculo_id}`);
      }
    }
    const lista = listarCombustivel({ por_pagina: 200 }).linhas.filter((l) => l.demo === 1);
    const comConsumo = lista.filter((l) => l.consumo !== null);
    import_strict.default.equal(comConsumo.length, lista.length - 3, "s\xF3 o primeiro atesto de cada ve\xEDculo fica sem consumo");
    import_strict.default.equal(lista.filter((l) => l.anomalia === 1).length, 1, "exactamente um desvio de combust\xEDvel");
    const estados = db2.prepare("SELECT estado, COUNT(*) AS n FROM trips WHERE demo = 1 GROUP BY estado").all();
    const n = (e) => estados.find((x) => x.estado === e)?.n ?? 0;
    import_strict.default.equal(n("CONCLUIDA"), 8);
    import_strict.default.equal(n("EM_ANDAMENTO"), 1);
    import_strict.default.equal(n("PLANEADA"), 1);
    const planeada = db2.prepare("SELECT data FROM trips WHERE demo = 1 AND estado = 'PLANEADA'").get();
    import_strict.default.ok(planeada.data > hojeISO(), "a viagem planeada fica no futuro");
    const antigasPorPagar = db2.prepare("SELECT COUNT(*) AS n FROM revenues WHERE demo = 1 AND estado <> 'PAGO' AND data < date(?, '-30 days')").get(hojeISO());
    import_strict.default.equal(antigasPorPagar.n, 0);
  });
});
