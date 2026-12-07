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

// tests/carga.ts
var import_node_fs2 = require("node:fs");
var import_node_os = require("node:os");
var import_node_path2 = require("node:path");
var import_node_perf_hooks = require("node:perf_hooks");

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
function migrar(db3) {
  const actual = db3.pragma("user_version", { simple: true });
  if (actual >= VERSAO_ESQUEMA) return 0;
  if (actual > VERSAO_ESQUEMA) {
    throw new Error(
      `A base de dados foi criada por uma vers\xE3o mais recente do TransLog MZ (esquema ${actual}, esta vers\xE3o suporta ${VERSAO_ESQUEMA}). Actualize a aplica\xE7\xE3o.`
    );
  }
  let aplicadas = 0;
  for (let versao = actual; versao < VERSAO_ESQUEMA; versao++) {
    const sql = MIGRACOES[versao];
    const executar = db3.transaction(() => {
      db3.exec(sql);
      db3.pragma(`user_version = ${versao + 1}`);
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

// electron/util/erros.ts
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
  const ano2 = Number(iso.slice(0, 4));
  const mes = Number(iso.slice(5, 7));
  const ultimo = new Date(Date.UTC(ano2, mes, 0)).getUTCDate();
  return `${iso.slice(0, 7)}-${String(ultimo).padStart(2, "0")}`;
}
function ultimosMeses(n, ate = hojeISO()) {
  const meses = [];
  let ano2 = Number(ate.slice(0, 4));
  let mes = Number(ate.slice(5, 7));
  for (let i = 0; i < n; i++) {
    meses.unshift(`${ano2}-${String(mes).padStart(2, "0")}`);
    mes--;
    if (mes === 0) {
      mes = 12;
      ano2--;
    }
  }
  return meses;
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
  const ano2 = chave.slice(2, 4);
  const mes = Number(chave.slice(5, 7));
  return `${NOMES_MES[mes - 1] ?? "?"} ${ano2}`;
}

// electron/util/validacao.ts
function dinheiro(valor) {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

// electron/services/base.ts
var POR_PAGINA_OMISSAO = 25;
var POR_PAGINA_MAXIMO = 200;
function clausulaFrom(origem) {
  return /^\s*FROM\b/i.test(origem) ? origem : `FROM ${origem}`;
}
function listar(db3, consulta, opcoes) {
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
  const total = db3.prepare(totalSql).get(parametros).total;
  const porPagina = Math.min(
    Math.max(1, Number(consulta.por_pagina) || POR_PAGINA_OMISSAO),
    POR_PAGINA_MAXIMO
  );
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const pagina = Math.min(Math.max(1, Number(consulta.pagina) || 1), totalPaginas);
  const pedida = String(consulta.ordenar_por ?? "");
  const coluna = opcoes.ordenacaoPermitida.includes(pedida) ? pedida : opcoes.ordenacaoOmissao;
  const direccao = String(consulta.ordem ?? "").toUpperCase() === "ASC" ? "ASC" : "DESC";
  const linhas = db3.prepare(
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

// electron/services/empresa.ts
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
function semearDefinicoes() {
  const db3 = obterBD();
  const stmt = db3.prepare("INSERT OR IGNORE INTO settings (chave, valor, updated_at) VALUES (?, ?, ?)");
  const agora2 = agoraISO();
  const gravar = db3.transaction(() => {
    for (const [chave, valor] of Object.entries(DEFINICOES_OMISSAO)) stmt.run(chave, valor, agora2);
  });
  gravar();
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

// electron/services/receitas.ts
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

// electron/services/viagens.ts
var ORIGEM_SQL2 = `
  FROM trips t
  LEFT JOIN clients  c ON c.id = t.cliente_id
  LEFT JOIN vehicles v ON v.id = t.veiculo_id
  LEFT JOIN drivers  m ON m.id = t.motorista_id
  LEFT JOIN (
    SELECT viagem_id, SUM(valor) AS despesas FROM expenses
    WHERE eliminado = 0 AND viagem_id IS NOT NULL GROUP BY viagem_id
  ) d ON d.viagem_id = t.id
`;
var COLUNAS_SQL2 = `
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
function listarViagens(consulta) {
  const condicoes = ["t.eliminado = 0"];
  const parametros = {};
  filtroIgual(condicoes, parametros, "t.estado", "estado", consulta.estado);
  filtroIgual(condicoes, parametros, "t.veiculo_id", "veiculo_id", consulta.veiculo_id);
  filtroIgual(condicoes, parametros, "t.motorista_id", "motorista_id", consulta.motorista_id);
  filtroIgual(condicoes, parametros, "t.cliente_id", "cliente_id", consulta.cliente_id);
  filtroPeriodo(condicoes, parametros, "t.data", consulta.inicio, consulta.fim);
  return listar(obterBD(), consulta, {
    origem: ORIGEM_SQL2,
    colunas: COLUNAS_SQL2,
    colunasPesquisa: ["t.numero", "t.origem", "t.destino", "t.carga", "c.nome", "v.matricula", "m.nome"],
    condicoes,
    parametros,
    ordenacaoPermitida: ["t.data", "t.numero", "t.preco", "t.estado", "t.created_at"],
    ordenacaoOmissao: "t.data"
  });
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

// electron/services/combustivel.ts
var DESVIO_ANOMALIA = 0.35;
var ORIGEM_SQL3 = `
  FROM (
    SELECT f.*,
           LAG(f.odometro) OVER (PARTITION BY f.veiculo_id ORDER BY f.data, f.id) AS odometro_anterior
    FROM fuel_records f
    WHERE f.eliminado = 0
  ) f
  LEFT JOIN vehicles v ON v.id = f.veiculo_id
  LEFT JOIN drivers  m ON m.id = f.motorista_id
`;
var COLUNAS_SQL3 = `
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
    origem: ORIGEM_SQL3,
    colunas: COLUNAS_SQL3,
    colunasPesquisa: ["f.posto", "f.recibo", "f.notas", "v.matricula", "m.nome"],
    condicoes,
    parametros,
    ordenacaoPermitida: ["f.data", "f.litros", "f.total", "f.odometro"],
    ordenacaoOmissao: "f.data"
  });
}
function resumoCombustivel(inicio, fim, veiculoId) {
  const db3 = obterBD();
  const filtro = veiculoId ? "AND veiculo_id = :veiculo" : "";
  const base = db3.prepare(
    `SELECT COALESCE(SUM(litros),0) AS litros, COALESCE(SUM(total),0) AS custo, COUNT(*) AS abastecimentos
       FROM fuel_records WHERE eliminado = 0 AND data BETWEEN :inicio AND :fim ${filtro}`
  ).get({ inicio, fim, veiculo: veiculoId ?? null });
  const medido = db3.prepare(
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
function alertasValidade(diasJanela = 30) {
  const hoje2 = hojeISO();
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
  ).all({ hoje: hoje2, janela: diasJanela });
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

// electron/services/manutencao.ts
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
  const db3 = obterBD();
  const hoje2 = hojeISO();
  const inicio = inicioDoMes(hoje2);
  const fim = fimDoMes(hoje2);
  const veiculos = db3.prepare(
    `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN estado = 'DISPONIVEL' THEN 1 ELSE 0 END) AS disponiveis,
         SUM(CASE WHEN estado = 'EM_VIAGEM'  THEN 1 ELSE 0 END) AS em_viagem,
         SUM(CASE WHEN estado = 'MANUTENCAO' THEN 1 ELSE 0 END) AS manutencao,
         SUM(CASE WHEN estado = 'INACTIVO'   THEN 1 ELSE 0 END) AS inactivos
       FROM vehicles WHERE eliminado = 0`
  ).get();
  const motoristas = db3.prepare(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN estado = 'ACTIVO' THEN 1 ELSE 0 END) AS activos
       FROM drivers WHERE eliminado = 0`
  ).get();
  const viagens = db3.prepare(
    `SELECT
         SUM(CASE WHEN data BETWEEN ? AND ? THEN 1 ELSE 0 END) AS do_mes,
         SUM(CASE WHEN estado = 'EM_ANDAMENTO' THEN 1 ELSE 0 END) AS em_andamento
       FROM trips WHERE eliminado = 0`
  ).get(inicio, fim);
  const combustivel = db3.prepare(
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
function graficosPainel(meses = 6) {
  const db3 = obterBD();
  const chaves = ultimosMeses(meses);
  const primeiro = `${chaves[0]}-01`;
  const ultimo = fimDoMes(`${chaves[chaves.length - 1]}-01`);
  const receitasMes = db3.prepare(
    `SELECT substr(data,1,7) AS mes, COALESCE(SUM(valor),0) AS valor FROM revenues
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes`
  ).all(primeiro, ultimo);
  const despesasMes = db3.prepare(
    `SELECT substr(data,1,7) AS mes, COALESCE(SUM(valor),0) AS valor FROM expenses
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes`
  ).all(primeiro, ultimo);
  const viagensMes = db3.prepare(
    `SELECT substr(data,1,7) AS mes, COUNT(*) AS valor FROM trips
       WHERE eliminado = 0 AND estado <> 'CANCELADA' AND data BETWEEN ? AND ? GROUP BY mes`
  ).all(primeiro, ultimo);
  const combustivelMes = db3.prepare(
    `SELECT substr(data,1,7) AS mes, COALESCE(SUM(litros),0) AS valor FROM fuel_records
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes`
  ).all(primeiro, ultimo);
  const valorDe = (linhas, chave) => dinheiro(linhas.find((l) => l.mes === chave)?.valor ?? 0);
  const receitas_despesas = chaves.map((chave) => ({
    etiqueta: etiquetaMes(`${chave}-01`),
    receita: valorDe(receitasMes, chave),
    despesa: valorDe(despesasMes, chave)
  }));
  const utilizacao = db3.prepare(
    `SELECT estado, COUNT(*) AS valor FROM vehicles WHERE eliminado = 0 GROUP BY estado`
  ).all();
  return {
    financeiro_visivel: true,
    receitas_despesas,
    viagens_por_mes: chaves.map((chave) => ({
      etiqueta: etiquetaMes(`${chave}-01`),
      valor: valorDe(viagensMes, chave)
    })),
    despesas_por_categoria: despesasPorCategoria(primeiro, ultimo).slice(0, 8).map((l) => ({
      etiqueta: LABEL_CATEGORIA_DESPESA[l.etiqueta] ?? l.etiqueta,
      valor: dinheiro(l.valor)
    })),
    combustivel_por_mes: chaves.map((chave) => ({
      etiqueta: etiquetaMes(`${chave}-01`),
      valor: valorDe(combustivelMes, chave)
    })),
    utilizacao_frota: utilizacao.map((l) => ({
      etiqueta: LABEL_ESTADO_VEICULO[l.estado] ?? l.estado,
      valor: l.valor
    }))
  };
}
function resumoFinanceiro(inicio, fim) {
  const db3 = obterBD();
  const receitas = totalReceitas(inicio, fim);
  const despesas = totalDespesas(inicio, fim);
  const lucro = dinheiro(receitas - despesas);
  const estadoContas = db3.prepare(
    `SELECT
         COALESCE(SUM(COALESCE(p.pago,0)), 0) AS pagas,
         COALESCE(SUM(r.valor - COALESCE(p.pago,0)), 0) AS pendentes
       FROM revenues r
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.eliminado = 0 AND r.data BETWEEN ? AND ?`
  ).get(inicio, fim);
  const porMetodo = db3.prepare(
    `SELECT COALESCE(p.metodo_pagamento, 'DINHEIRO') AS metodo, SUM(p.valor) AS valor
       FROM payments p
       JOIN revenues r ON r.id = p.receita_id AND r.eliminado = 0
       WHERE p.data BETWEEN ? AND ?
       GROUP BY metodo ORDER BY valor DESC`
  ).all(inicio, fim);
  const evolucaoReceitas = db3.prepare(
    `SELECT substr(data,1,7) AS mes, SUM(valor) AS valor FROM revenues
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes ORDER BY mes`
  ).all(inicio, fim);
  const evolucaoDespesas = db3.prepare(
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

// electron/services/veiculos.ts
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

// tests/carga.ts
var VEICULOS = 100;
var MOTORISTAS = 140;
var CLIENTES = 400;
var VIAGENS = 2e4;
var DESPESAS_POR_VIAGEM = 3;
var ABASTECIMENTOS = 25e3;
var pastas2 = prepararPastas((0, import_node_fs2.mkdtempSync)((0, import_node_path2.join)((0, import_node_os.tmpdir)(), "translog-carga-")));
configurarRegistos(pastas2.registos);
abrirBaseDados(pastas2);
semearDefinicoes();
var db2 = obterBD();
var agora = (/* @__PURE__ */ new Date()).toISOString();
var hoje = hojeISO();
console.log("A inserir dados...");
var t0 = import_node_perf_hooks.performance.now();
db2.transaction(() => {
  const v = db2.prepare(`INSERT INTO vehicles (matricula, marca, modelo, tipo, quilometragem, tipo_combustivel, consumo_medio, estado, created_at, updated_at)
                        VALUES (?, 'Scania', 'R440', 'CAMIAO', 200000, 'DIESEL', 3, 'DISPONIVEL', ?, ?)`);
  for (let i = 1; i <= VEICULOS; i++) v.run(`CAR-${String(i).padStart(3, "0")}-MC`, agora, agora);
  const m = db2.prepare(`INSERT INTO drivers (nome, estado, validade_carta, created_at, updated_at) VALUES (?, 'ACTIVO', ?, ?, ?)`);
  for (let i = 1; i <= MOTORISTAS; i++) m.run(`Motorista ${i}`, adicionarDias(hoje, i % 60 - 10), agora, agora);
  const c = db2.prepare(`INSERT INTO clients (nome, cidade, created_at, updated_at) VALUES (?, 'Maputo', ?, ?)`);
  for (let i = 1; i <= CLIENTES; i++) c.run(`Cliente ${i}, Lda`, agora, agora);
  const cidades = ["Maputo", "Beira", "Nampula", "Tete", "Quelimane", "Chimoio", "Pemba", "Lichinga", "Xai-Xai", "Inhambane"];
  const t = db2.prepare(`INSERT INTO trips (numero, data, data_fim, cliente_id, veiculo_id, motorista_id, origem, destino, carga, distancia,
                          km_inicial, km_final, preco, adiantamento, estado, created_at, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Carga geral', ?, ?, ?, ?, 0, 'CONCLUIDA', ?, ?)`);
  const e = db2.prepare(`INSERT INTO expenses (data, categoria, descricao, valor, veiculo_id, motorista_id, viagem_id, origem, created_at, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, 'MANUAL', ?, ?)`);
  const r = db2.prepare(`INSERT INTO revenues (data, cliente_id, viagem_id, descricao, valor, estado, created_at, updated_at)
                        VALUES (?, ?, ?, ?, ?, 'PENDENTE', ?, ?)`);
  const categorias = ["PORTAGENS", "ALIMENTACAO", "ALOJAMENTO", "OUTROS"];
  for (let i = 1; i <= VIAGENS; i++) {
    const data = adicionarDias(hoje, -Math.floor(i / VIAGENS * 1460));
    const veiculo = i % VEICULOS + 1;
    const km = 200 + i % 1800;
    const preco = km * 150;
    const id = Number(t.run(
      `VG-${i}`,
      data,
      data,
      i % CLIENTES + 1,
      veiculo,
      i % MOTORISTAS + 1,
      cidades[i % 10],
      cidades[(i + 3) % 10],
      km,
      1e5 + i * 10,
      1e5 + i * 10 + km,
      preco,
      agora,
      agora
    ).lastInsertRowid);
    for (let k = 0; k < DESPESAS_POR_VIAGEM; k++) {
      e.run(data, categorias[(i + k) % 4], `Despesa ${k} da viagem ${i}`, 500 + i * (k + 1) % 4e3, veiculo, i % MOTORISTAS + 1, id, agora, agora);
    }
    r.run(data, i % CLIENTES + 1, id, `Viagem VG-${i}`, preco, agora, agora);
  }
  const f = db2.prepare(`INSERT INTO fuel_records (data, veiculo_id, litros, preco_litro, total, odometro, created_at, updated_at)
                        VALUES (?, ?, ?, 82.5, ?, ?, ?, ?)`);
  for (let i = 1; i <= ABASTECIMENTOS; i++) {
    const veiculo = i % VEICULOS + 1;
    const litros = 250 + i % 100;
    f.run(adicionarDias(hoje, -Math.floor(i / ABASTECIMENTOS * 1460)), veiculo, litros, litros * 82.5, 2e5 + i * 8, agora, agora);
  }
})();
console.log(`Inseridos em ${((import_node_perf_hooks.performance.now() - t0) / 1e3).toFixed(1)} s`);
var contagem = (tabela) => db2.prepare(`SELECT COUNT(*) AS n FROM ${tabela}`).get().n;
console.log(`Volume: ${contagem("vehicles")} ve\xEDculos, ${contagem("trips")} viagens, ${contagem("expenses")} despesas, ${contagem("fuel_records")} abastecimentos, ${contagem("revenues")} receitas
`);
var ano = hoje.slice(0, 4);
var medicoes = [
  ["Painel: indicadores", () => resumoPainel(30)],
  ["Painel: gr\xE1ficos (6 meses)", () => graficosPainel(6)],
  ["Viagens: 1.a p\xE1gina", () => listarViagens({})],
  ['Viagens: pesquisa "Beira"', () => listarViagens({ pesquisa: "Beira" })],
  ["Viagens: filtro por ve\xEDculo", () => listarViagens({ veiculo_id: 42 })],
  ["Despesas: 1.a p\xE1gina", () => listarDespesas({})],
  ["Despesas: pesquisa", () => listarDespesas({ pesquisa: "viagem 1999" })],
  ["Combust\xEDvel: 1.a p\xE1gina (consumo)", () => listarCombustivel({})],
  ["Combust\xEDvel: resumo do ano", () => resumoCombustivel(`${ano}-01-01`, `${ano}-12-31`)],
  ['Pesquisa global "CAR-05"', () => pesquisaGlobal("CAR-05")],
  ["Despacho", () => quadroDespacho()],
  ["Rentabilidade por ve\xEDculo (tudo)", () => rentabilidadeVeiculos()],
  ["Resumo financeiro (ano)", () => resumoFinanceiro(`${ano}-01-01`, `${ano}-12-31`)],
  ["Relat\xF3rio de viagens (ano)", () => gerarRelatorio("viagens", `${ano}-01-01`, `${ano}-12-31`)],
  ["Relat\xF3rio rentabilidade viagem (ano)", () => gerarRelatorio("rentabilidade-viagem", `${ano}-01-01`, `${ano}-12-31`)]
];
var pior = 0;
for (const [nome, funcao] of medicoes) {
  funcao();
  const inicio = import_node_perf_hooks.performance.now();
  const repeticoes = 5;
  for (let i = 0; i < repeticoes; i++) funcao();
  const ms = (import_node_perf_hooks.performance.now() - inicio) / repeticoes;
  pior = Math.max(pior, ms);
  console.log(`${nome.padEnd(40)} ${ms.toFixed(1).padStart(8)} ms`);
}
console.log(`
Consulta mais lenta: ${pior.toFixed(1)} ms`);
