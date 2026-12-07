"use strict";var ar=Object.create;var ma=Object.defineProperty;var tr=Object.getOwnPropertyDescriptor;var ir=Object.getOwnPropertyNames;var rr=Object.getPrototypeOf,nr=Object.prototype.hasOwnProperty;var sr=(e,a,o,t)=>{if(a&&typeof a=="object"||typeof a=="function")for(let i of ir(a))!nr.call(e,i)&&i!==o&&ma(e,i,{get:()=>a[i],enumerable:!(t=tr(a,i))||t.enumerable});return e};var la=(e,a,o)=>(o=e!=null?ar(rr(e)):{},sr(a||!e||!e.__esModule?ma(o,"default",{value:e,enumerable:!0}):o,e));var U=require("electron"),je=require("node:path");var Uo=la(require("better-sqlite3")),Je=require("node:fs"),Re=require("node:path");var pa=[`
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
  `],ie=pa.length;function ho(e){let a=e.pragma("user_version",{simple:!0});if(a>=ie)return 0;if(a>ie)throw new Error(`A base de dados foi criada por uma vers\xE3o mais recente do TransLog MZ (esquema ${a}, esta vers\xE3o suporta ${ie}). Actualize a aplica\xE7\xE3o.`);let o=0;for(let t=a;t<ie;t++){let i=pa[t];e.transaction(()=>{e.exec(i),e.pragma(`user_version = ${t+1}`)})(),o++}return o}var G=null,Ye="",Mo=null;function Ea(e){let a={raiz:e,base_dados:(0,Re.join)(e,"dados"),ficheiros:(0,Re.join)(e,"ficheiros"),backups:(0,Re.join)(e,"backups"),registos:(0,Re.join)(e,"registos")};for(let o of Object.values(a))(0,Je.existsSync)(o)||(0,Je.mkdirSync)(o,{recursive:!0});return Mo=a,a}function V(){if(!Mo)throw new Error("As pastas da aplica\xE7\xE3o ainda n\xE3o foram preparadas.");return Mo}function ga(e){e.pragma("journal_mode = WAL"),e.pragma("synchronous = FULL"),e.pragma("foreign_keys = ON"),e.pragma("busy_timeout = 5000")}function _a(e){if(G)return G;Ye=(0,Re.join)(e.base_dados,"translog.db");let a=new Uo.default(Ye);return ga(a),ho(a),G=a,G}function s(){if(!G)throw new Error("A base de dados ainda n\xE3o foi aberta.");return G}function Ze(){return Ye}function Ce(){if(G){try{G.pragma("wal_checkpoint(TRUNCATE)")}catch{}G.close(),G=null}}function xo(){Ce();let e=new Uo.default(Ye);return ga(e),ho(e),G=e,G}function Aa(e=s()){return e.pragma("integrity_check",{simple:!0})}function R(){return new Date().toISOString().slice(0,10)}function p(){return new Date().toISOString()}function be(e,a){let o=new Date(`${e}T00:00:00Z`);return o.setUTCDate(o.getUTCDate()+a),o.toISOString().slice(0,10)}function Qe(e=R()){return`${e.slice(0,7)}-01`}function Le(e=R()){let a=Number(e.slice(0,4)),o=Number(e.slice(5,7)),t=new Date(Date.UTC(a,o,0)).getUTCDate();return`${e.slice(0,7)}-${String(t).padStart(2,"0")}`}function Na(e,a=R()){let o=[],t=Number(a.slice(0,4)),i=Number(a.slice(5,7));for(let r=0;r<e;r++)o.unshift(`${t}-${String(i).padStart(2,"0")}`),i--,i===0&&(i=12,t--);return o}var cr=["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];function He(e){let a=e.slice(2,4),o=Number(e.slice(5,7));return`${cr[o-1]??"?"} ${a}`}function Po(e,a){let o=R();switch(e){case"HOJE":return{inicio:o,fim:o};case"SEMANA":{let i=(new Date(`${o}T00:00:00Z`).getUTCDay()+6)%7;return{inicio:be(o,-i),fim:be(o,6-i)}}case"MES":return{inicio:Qe(o),fim:Le(o)};case"TRIMESTRE":{let t=Number(o.slice(5,7)),i=Math.floor((t-1)/3)*3+1,r=o.slice(0,4);return{inicio:`${r}-${String(i).padStart(2,"0")}-01`,fim:Le(`${r}-${String(i+2).padStart(2,"0")}-01`)}}case"ANO":return{inicio:`${o.slice(0,4)}-01-01`,fim:`${o.slice(0,4)}-12-31`};case"PERSONALIZADO":default:return{inicio:a?.inicio||Qe(o),fim:a?.fim||Le(o)}}}function dr(e){return/^\s*FROM\b/i.test(e)?e:`FROM ${e}`}function D(e,a,o){let t=[...o.condicoes??[]],i={...o.parametros??{}},r=typeof a.pesquisa=="string"?a.pesquisa.trim():"";if(r&&o.colunasPesquisa.length>0){let bo=o.colunasPesquisa.map(Do=>`COALESCE(${Do},'') LIKE :termo_pesquisa`).join(" OR ");t.push(`(${bo})`),i.termo_pesquisa=`%${r}%`}let n=dr(o.origem),m=t.length?`WHERE ${t.join(" AND ")}`:"",g=o.agrupar?`GROUP BY ${o.agrupar}`:"",_=o.agrupar?`SELECT COUNT(*) AS total FROM (SELECT 1 ${n} ${m} ${g})`:`SELECT COUNT(*) AS total ${n} ${m}`,v=e.prepare(_).get(i).total,T=Math.min(Math.max(1,Number(a.por_pagina)||25),200),S=Math.max(1,Math.ceil(v/T)),b=Math.min(Math.max(1,Number(a.pagina)||1),S),X=String(a.ordenar_por??""),Co=o.ordenacaoPermitida.includes(X)?X:o.ordenacaoOmissao,Ke=String(a.ordem??"").toUpperCase()==="ASC"?"ASC":"DESC";return{linhas:e.prepare(`SELECT ${o.colunas} ${n} ${m} ${g}
       ORDER BY ${Co} ${Ke}
       LIMIT :limite OFFSET :salto`).all({...i,limite:T,salto:(b-1)*T}),total:v,pagina:b,por_pagina:T,total_paginas:S}}function f(e,a,o,t,i){i==null||i===""||i==="TODOS"||(e.push(`${o} = :${t}`),a[t]=i)}function q(e,a,o,t,i){typeof t=="string"&&t&&(e.push(`${o} >= :periodo_inicio`),a.periodo_inicio=t),typeof i=="string"&&i&&(e.push(`${o} <= :periodo_fim`),a.periodo_fim=i)}function E(e,a,o,t,i){try{s().prepare(`INSERT INTO audit_logs (utilizador_id, utilizador_nome, accao, entidade, entidade_id, detalhes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`).run(e?.id??null,e?.nome??null,a,o,t,i??null,p())}catch{}}function Ta(e){return D(s(),e,{origem:"audit_logs",colunas:"*",colunasPesquisa:["accao","entidade","utilizador_nome","detalhes"],ordenacaoPermitida:["created_at","accao","entidade"],ordenacaoOmissao:"created_at"})}function fa(e=365){try{let a=new Date(Date.now()-e*864e5).toISOString();s().prepare("DELETE FROM audit_logs WHERE created_at < ?").run(a)}catch{}}var ha=la(require("better-sqlite3")),Ma=require("node:crypto"),O=require("node:fs"),H=require("node:path"),ao=require("node:zlib");var Oa=require("node:fs"),va=require("node:path"),d=class extends Error{campo;codigo;constructor(a,o={}){super(a),this.name="ErroNegocio",this.campo=o.campo,this.codigo=o.codigo}},wo="";function Sa(e){wo=e}function ur(){let e=new Date().toISOString().slice(0,10);return(0,va.join)(wo,`translog-${e}.log`)}function x(e,a,o){let t=`[${new Date().toISOString()}] ${e} ${a}`+(o?` :: ${typeof o=="string"?o:JSON.stringify(o)}`:"")+`
`;if(!wo){e==="ERRO"&&console.error(t.trim());return}try{(0,Oa.appendFileSync)(ur(),t,"utf8")}catch{}}function mr(e){let a=e.message||"";return a.includes("UNIQUE constraint failed")?a.includes("vehicles.matricula")?"J\xE1 existe um ve\xEDculo com essa matr\xEDcula.":a.includes("users.username")?"J\xE1 existe um utilizador com esse nome de acesso.":a.includes("trips.numero")?"J\xE1 existe uma viagem com esse n\xFAmero.":"J\xE1 existe um registo com esses dados.":a.includes("FOREIGN KEY constraint failed")?"N\xE3o foi poss\xEDvel concluir: existem registos ligados a este.":a.includes("CHECK constraint failed")?a.includes("km_final")?"A quilometragem final n\xE3o pode ser inferior a inicial.":"Os valores introduzidos n\xE3o s\xE3o v\xE1lidos para este registo.":a.includes("NOT NULL constraint failed")?"Faltam campos obrigat\xF3rios.":a.includes("database is locked")?"A base de dados est\xE1 a ser usada. Tente novamente dentro de instantes.":a.includes("disk I/O error")||a.includes("database disk image is malformed")?"Ocorreu um problema ao aceder a base de dados. Restaure o backup mais recente.":null}function Ra(e,a){if(e instanceof d)return x("AVISO",`${a}: ${e.message}`),{erro:e.message,campo:e.campo,codigo:e.codigo};let o=e instanceof Error?e:new Error(String(e));x("ERRO",`${a}: ${o.message}`,o.stack);let t=mr(o);return t?{erro:t}:{erro:"Ocorreu um erro inesperado. A opera\xE7\xE3o n\xE3o foi conclu\xEDda."}}var eo=require("node:fs"),oo=require("node:path");function C(e,a,o,t=200){let i=typeof e=="string"?e.trim():"";if(!i)throw new d(`${o} \xE9 obrigat\xF3rio.`,{campo:a});if(i.length>t)throw new d(`${o} n\xE3o pode ter mais de ${t} caracteres.`,{campo:a});return i}function A(e,a=500){let o=typeof e=="string"?e.trim():"";return o?o.slice(0,a):null}function I(e,a,o){let t=typeof e=="number"?e:Number(String(e??"").replace(",","."));if(!Number.isFinite(t))throw new d(`${o} deve ser um n\xFAmero.`,{campo:a});if(t<0)throw new d(`${o} n\xE3o pode ser negativo.`,{campo:a});return t}function k(e,a,o){return e==null||e===""?null:I(e,a,o)}function h(e,a,o){let t=k(e,a,o);return t===null?null:Math.round(t)}function W(e,a,o){let t=typeof e=="string"?e.trim().slice(0,10):"";if(!/^\d{4}-\d{2}-\d{2}$/.test(t))throw new d(`${o} \xE9 obrigat\xF3ria.`,{campo:a});let i=new Date(`${t}T00:00:00`);if(Number.isNaN(i.getTime()))throw new d(`${o} n\xE3o \xE9 uma data v\xE1lida.`,{campo:a});return t}function j(e,a,o){return e==null||e===""?null:W(e,a,o)}function M(e,a,o,t,i){let r=String(e??"").trim().toUpperCase();if(!r&&i)return i;if(!a.includes(r))throw new d(`${t} n\xE3o \xE9 v\xE1lido.`,{campo:o});return r}function ge(e,a,o,t){return e==null||e===""?null:M(e,a,o,t)}function Ca(e){let a=C(e,"matricula","A matr\xEDcula",20).toUpperCase();if(a.length<4)throw new d("A matr\xEDcula parece demasiado curta.",{campo:"matricula"});return a}function re(e,a="nuit"){let o=typeof e=="string"?e.replace(/\s/g,""):"";if(!o)return null;if(!/^\d{9}$/.test(o))throw new d("O NUIT deve ter 9 d\xEDgitos.",{campo:a});return o}function De(e,a="email"){let o=typeof e=="string"?e.trim():"";if(!o)return null;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o))throw new d("O email n\xE3o \xE9 v\xE1lido.",{campo:a});return o}function N(e){return Math.round((e+Number.EPSILON)*100)/100}var La={moeda:"MZN",formato_data:"dd/MM/yyyy",prefixo_viagem:"VG",proximo_numero_viagem:"1",alerta_documentos_dias:"30",backup_automatico:"1",backup_pasta:"",tamanho_texto:"100",rodape_impressao:""};function z(){return s().prepare("SELECT * FROM companies WHERE id = 1").get()??null}function lr(e){if(!(0,eo.existsSync)(e))throw new d("O ficheiro do logotipo n\xE3o foi encontrado.",{campo:"logotipo"});let a=(0,oo.extname)(e).toLowerCase();if(![".png",".jpg",".jpeg"].includes(a))throw new d("O logotipo deve ser uma imagem PNG ou JPG.",{campo:"logotipo"});let o=(0,oo.join)(V().ficheiros,`logotipo${a}`);return(0,eo.copyFileSync)(e,o),o}function ko(e,a){let o=C(a.nome,"nome","O nome da empresa"),t=re(a.nuit),i=De(a.email),r=A(a.telefone,40),n=A(a.endereco,300),m=A(a.cidade,80),g=A(a.provincia,80),_=z(),v=_?.logotipo??null;a.logotipo===null?v=null:typeof a.logotipo=="string"&&a.logotipo&&a.logotipo!==_?.logotipo&&(v=lr(a.logotipo));let T=p();return _?(s().prepare(`UPDATE companies SET nome=?, nuit=?, telefone=?, email=?, endereco=?, cidade=?, provincia=?, logotipo=?, updated_at=?
         WHERE id = 1`).run(o,t,r,i,n,m,g,v,T),E(e,"ACTUALIZAR","companies",1,o)):(s().prepare(`INSERT INTO companies (id, nome, nuit, telefone, email, endereco, cidade, provincia, logotipo, created_at, updated_at)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(o,t,r,i,n,m,g,v,T,T),E(e,"CRIAR","companies",1,o)),z()}function K(){let e=s().prepare("SELECT chave, valor FROM settings").all(),a={...La};for(let o of e)a[o.chave]=o.valor;return a}function ba(e){return K()[e]??""}function Vo(e,a){let o=s(),t=o.prepare(`INSERT INTO settings (chave, valor, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = excluded.updated_at`),i=p(),r=o.transaction(m=>{for(let[g,_]of m)t.run(g,_,i)}),n=Object.entries(a).filter(([m])=>/^[a-z0-9_]+$/.test(m)).map(([m,g])=>[m,String(g??"")]);return r(n),E(e,"ACTUALIZAR","settings",null,n.map(([m])=>m).join(", ")),K()}function Da(){let e=s(),a=e.prepare("INSERT OR IGNORE INTO settings (chave, valor, updated_at) VALUES (?, ?, ?)"),o=p();e.transaction(()=>{for(let[i,r]of Object.entries(La))a.run(i,r,o)})()}function Ia(){let e=s(),a=K(),o=a.prefixo_viagem||"VG",t=new Date().getFullYear(),i=Number(a.proximo_numero_viagem)||1,r="";for(let n=0;n<1e4&&(r=`${o}${t}-${String(i).padStart(4,"0")}`,!!e.prepare("SELECT 1 FROM trips WHERE numero = ? COLLATE NOCASE").get(r));n++)i++;return e.prepare(`INSERT INTO settings (chave, valor, updated_at) VALUES ('proximo_numero_viagem', ?, ?)
     ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, updated_at = excluded.updated_at`).run(String(i+1),p()),r}var Ho="TLBK0001",ee=8;function pr(e){let a=[];if(!(0,O.existsSync)(e))return a;let o=t=>{for(let i of(0,O.readdirSync)(t,{withFileTypes:!0})){let r=(0,H.join)(t,i.name);if(i.isDirectory())o(r);else if(i.isFile()){if((0,O.statSync)(r).size>25*1024*1024){x("AVISO",`Anexo ignorado no backup por ser demasiado grande: ${r}`);continue}a.push({caminho:(0,H.relative)(e,r).replace(/\\/g,"/"),conteudo:(0,O.readFileSync)(r)})}}};return o(e),a}function Ua(e){return(0,Ma.createHash)("sha256").update(e).digest("hex")}async function Er(){let e=V(),a=(0,H.join)(e.backups,`.tmp-${Date.now()}.db`);try{return await s().backup(a),(0,O.readFileSync)(a)}finally{try{(0,O.rmSync)(a,{force:!0})}catch{}}}function xa(){return`TransLog_Backup_${R()}.tlb`}async function Fo(e,a){let o=V(),t=await Er(),i=pr(o.ficheiros),r=z(),n={formato:Ho,versao_esquema:ie,criado_em:p(),aplicacao:"TransLog MZ",empresa:r?.nome??null,bd_bytes:t.length,bd_sha256:Ua(t),ficheiros:i.map(T=>({caminho:T.caminho,bytes:T.conteudo.length}))},m=(0,ao.gzipSync)(Buffer.from(JSON.stringify({bd:t.toString("base64"),ficheiros:Object.fromEntries(i.map(T=>[T.caminho,T.conteudo.toString("base64")]))}),"utf8"),{level:9}),g=Buffer.from(JSON.stringify(n),"utf8"),_=Buffer.alloc(ee+4);_.write(Ho,0,"ascii"),_.writeUInt32LE(g.length,ee);let v=a.toLowerCase().endsWith(".tlb")?a:`${a}.tlb`;return(0,O.mkdirSync)((0,H.join)(v,".."),{recursive:!0}),(0,O.writeFileSync)(v,Buffer.concat([_,g,m])),E(e,"BACKUP","sistema",null,(0,H.basename)(v)),x("INFO",`Backup criado: ${v}`),{ficheiro:v,criado_em:n.criado_em,tamanho:(0,O.statSync)(v).size,versao:n.versao_esquema,empresa:n.empresa}}function yo(e){if(!(0,O.existsSync)(e))throw new d("O ficheiro de backup n\xE3o foi encontrado.");let a;try{a=(0,O.readFileSync)(e)}catch{throw new d("N\xE3o foi poss\xEDvel ler o ficheiro de backup.")}if(a.length<ee+4||a.subarray(0,ee).toString("ascii")!==Ho)throw new d("Este ficheiro n\xE3o \xE9 um backup v\xE1lido do TransLog MZ.");let o=a.readUInt32LE(ee);if(o<=0||ee+4+o>a.length)throw new d("O backup est\xE1 danificado (cabe\xE7alho inv\xE1lido).");let t;try{t=JSON.parse(a.subarray(ee+4,ee+4+o).toString("utf8"))}catch{throw new d("O backup est\xE1 danificado (descri\xE7\xE3o ileg\xEDvel).")}if(t.versao_esquema>ie)throw new d("Este backup foi criado por uma vers\xE3o mais recente do TransLog MZ. Actualize a aplica\xE7\xE3o antes de restaurar.");let i;try{i=JSON.parse((0,ao.gunzipSync)(a.subarray(ee+4+o)).toString("utf8"))}catch{throw new d("O backup est\xE1 danificado e n\xE3o pode ser descomprimido.")}let r=Buffer.from(i.bd,"base64");if(Ua(r)!==t.bd_sha256)throw new d("O backup falhou a verifica\xE7\xE3o de integridade. O ficheiro pode estar corrompido.");let n={};for(let[m,g]of Object.entries(i.ficheiros??{})){if(m.includes("..")||m.startsWith("/")||/^[a-zA-Z]:/.test(m))throw new d("O backup cont\xE9m caminhos inv\xE1lidos e foi recusado.");n[m]=Buffer.from(g,"base64")}return{manifesto:t,conteudo:{bd:r,ficheiros:n}}}function Wo(e){let{manifesto:a}=yo(e);return{ficheiro:e,criado_em:a.criado_em,tamanho:(0,O.statSync)(e).size,versao:a.versao_esquema,empresa:a.empresa,ficheiros:a.ficheiros.length}}function Pa(e,a){let{manifesto:o,conteudo:t}=yo(a),i=V(),r=Ze(),n=(0,H.join)(i.backups,`.restauro-${Date.now()}.db`);(0,O.writeFileSync)(n,t.bd);try{let m=new ha.default(n,{readonly:!0});try{if(m.pragma("integrity_check",{simple:!0})!=="ok")throw new d("A base de dados dentro do backup est\xE1 corrompida. N\xE3o foi restaurada.");if(m.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('vehicles','trips','users')").all().length<3)throw new d("O backup n\xE3o cont\xE9m uma base de dados completa do TransLog MZ.")}finally{m.close()}let g=(0,H.join)(i.backups,`antes-do-restauro-${Date.now()}.db`);if((0,O.existsSync)(r))try{s().backup(g)}catch{}Ce();for(let _ of["-wal","-shm"])try{(0,O.rmSync)(`${r}${_}`,{force:!0})}catch{}(0,O.renameSync)(n,r);for(let[_,v]of Object.entries(t.ficheiros)){let T=(0,H.join)(i.ficheiros,_);(0,O.mkdirSync)((0,H.join)(T,".."),{recursive:!0}),(0,O.writeFileSync)(T,v)}xo()}catch(m){try{(0,O.rmSync)(n,{force:!0})}catch{}throw gr()||xo(),m}return E(e,"RESTAURO","sistema",null,(0,H.basename)(a)),x("INFO",`Backup restaurado: ${a}`),{ficheiro:a,criado_em:o.criado_em,tamanho:(0,O.statSync)(a).size,versao:o.versao_esquema,empresa:o.empresa}}function gr(){try{return s(),!0}catch{return!1}}function wa(){let e=V().backups;return(0,O.existsSync)(e)?(0,O.readdirSync)(e).filter(a=>a.toLowerCase().endsWith(".tlb")).map(a=>{let o=(0,H.join)(e,a),t=(0,O.statSync)(o),i={};try{i=yo(o).manifesto}catch{}return{ficheiro:o,criado_em:i.criado_em??t.mtime.toISOString(),tamanho:t.size,versao:i.versao_esquema??0,empresa:i.empresa??null}}).sort((a,o)=>o.criado_em.localeCompare(a.criado_em)):[]}async function to(){let e=V(),a=(0,H.join)(e.backups,`TransLog_Auto_${R()}.tlb`);if((0,O.existsSync)(a))return null;let o=await Fo(null,a),t=(0,O.readdirSync)(e.backups).filter(i=>i.startsWith("TransLog_Auto_")&&i.endsWith(".tlb")).sort();for(;t.length>10;){let i=t.shift();if(i)try{(0,O.rmSync)((0,H.join)(e.backups,i),{force:!0})}catch{}}return o}var F=require("electron"),Ji=require("node:fs"),Zi=require("node:fs/promises"),Qi=require("node:path");var Ie=require("node:crypto");var Bo=["ADMINISTRADOR","GESTOR","OPERADOR","FINANCEIRO"],ka=["DISPONIVEL","EM_VIAGEM","MANUTENCAO","INACTIVO"],Va=["DIESEL","GASOLINA","GAS","ELECTRICO"],Ha=["CAMIAO","CAMIAO_ARTICULADO","CARRINHA","AUTOCARRO","MINIBUS","LIGEIRO","REBOQUE","CISTERNA","BASCULANTE","OUTRO"],Fa=["ACTIVO","INACTIVO","FERIAS","SUSPENSO"],ya=["LIVRETE","SEGURO","INSPECCAO","MANIFESTO","LICENCA","CARTA_CONDUCAO","BI","OUTRO"],Wa=["VEICULO","MOTORISTA","EMPRESA"],Ba=["PLANEADA","EM_ANDAMENTO","CONCLUIDA","CANCELADA"],$a=["COMBUSTIVEL","PORTAGENS","ALIMENTACAO","ALOJAMENTO","MANUTENCAO","MULTAS","OUTROS"],_e=["DINHEIRO","MPESA","EMOLA","TRANSFERENCIA","CARTAO","CHEQUE","CREDITO"],Ga=["PREVENTIVA","CORRECTIVA"],za=["AGENDADA","EM_ANDAMENTO","CONCLUIDA"],Xa=["OLEO","FILTROS","TRAVOES","PNEUS","SUSPENSAO","MOTOR","CAIXA","ELECTRICA","OUTROS"],qa=["COMBUSTIVEL","MANUTENCAO","SALARIOS","PORTAGENS","ALIMENTACAO","ALOJAMENTO","SEGUROS","DOCUMENTACAO","IMPOSTOS","MULTAS","PNEUS","PECAS","ADMINISTRATIVO","OUTROS"],ja=["MANUAL","COMBUSTIVEL","MANUTENCAO","VIAGEM"];var _r={N:16384,r:8,p:1,maxmem:64*1024*1024},Ar=64;function Ka(e,a){return(0,Ie.scryptSync)(e,a,Ar,_r)}function $o(e){let a=(0,Ie.randomBytes)(16);return{hash:Ka(e,a).toString("hex"),sal:a.toString("hex")}}function Ya(e,a,o){try{let t=Buffer.from(a,"hex"),i=Ka(e,Buffer.from(o,"hex"));return t.length!==i.length?!1:(0,Ie.timingSafeEqual)(t,i)}catch{return!1}}function Go(e,a="password"){let o=typeof e=="string"?e:"";if(o.length<4)throw new d("A palavra-passe deve ter pelo menos 4 caracteres.",{campo:a});if(o.length>200)throw new d("A palavra-passe \xE9 demasiado longa.",{campo:a});return o}function Nr(e){let a=C(e,"username","O nome de acesso",40).toLowerCase();if(!/^[a-z0-9._-]+$/.test(a))throw new d("O nome de acesso s\xF3 pode ter letras, n\xFAmeros, ponto, h\xEDfen ou underscore.",{campo:"username"});return a}function zo(){return s().prepare("SELECT COUNT(*) AS total FROM users").get().total>0}function Ja(e,a){let o=String(e??"").trim().toLowerCase(),t=String(a??"");if(!o||!t)throw new d("Introduza o nome de acesso e a palavra-passe.");let i=s().prepare("SELECT * FROM users WHERE username = ? COLLATE NOCASE").get(o);if(!i||!Ya(t,i.password_hash,i.password_salt))throw E(null,"LOGIN_FALHADO","users",null,`tentativa: ${o}`),new d("Nome de acesso ou palavra-passe incorrectos.");if(!i.activo)throw new d("Esta conta est\xE1 desactivada. Contacte o administrador.");s().prepare("UPDATE users SET ultimo_acesso = ?, updated_at = ? WHERE id = ?").run(p(),p(),i.id);let r={id:i.id,nome:i.nome,username:i.username,papel:i.papel};return E(r,"LOGIN","users",i.id),r}function Xo(e,a){let o=C(a.nome,"nome","O nome"),t=Nr(a.username),i=Go(a.password),r=M(a.papel,Bo,"papel","O papel"),{hash:n,sal:m}=$o(i),g=p(),_=s().prepare(`INSERT INTO users (nome, username, password_hash, password_salt, papel, activo, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`).run(o,t,n,m,r,g,g);return E(e,"CRIAR","users",Number(_.lastInsertRowid),`${t} (${r})`),io(Number(_.lastInsertRowid))}function io(e){let a=s().prepare("SELECT id, nome, username, papel, activo, ultimo_acesso, created_at, updated_at FROM users WHERE id = ?").get(e);if(!a)throw new d("Utilizador n\xE3o encontrado.");return a}function Za(e){return D(s(),e,{origem:"users",colunas:"id, nome, username, papel, activo, ultimo_acesso, created_at, updated_at",colunasPesquisa:["nome","username"],ordenacaoPermitida:["nome","username","papel","ultimo_acesso","created_at"],ordenacaoOmissao:"nome"})}function Qa(e,a,o){let t=io(a),i=o.nome===void 0?t.nome:C(o.nome,"nome","O nome"),r=o.papel===void 0?t.papel:M(o.papel,Bo,"papel","O papel"),n=o.activo===void 0?t.activo:o.activo?1:0;if((r!=="ADMINISTRADOR"||!n)&&t.papel==="ADMINISTRADOR"&&s().prepare("SELECT COUNT(*) AS total FROM users WHERE papel = 'ADMINISTRADOR' AND activo = 1 AND id <> ?").get(a).total===0)throw new d("Tem de existir pelo menos um administrador activo.");let m=s();if(o.password!==void 0&&o.password!==""){let{hash:g,sal:_}=$o(Go(o.password));m.prepare("UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?").run(g,_,a),E(e,"ALTERAR_PASSWORD","users",a)}return m.prepare("UPDATE users SET nome = ?, papel = ?, activo = ?, updated_at = ? WHERE id = ?").run(i,r,n,p(),a),E(e,"ACTUALIZAR","users",a,i),io(a)}function et(e,a,o){let t=s().prepare("SELECT password_hash, password_salt FROM users WHERE id = ?").get(e.id);if(!t)throw new d("Utilizador n\xE3o encontrado.");if(!Ya(String(a??""),t.password_hash,t.password_salt))throw new d("A palavra-passe actual est\xE1 incorrecta.",{campo:"actual"});let{hash:i,sal:r}=$o(Go(o,"nova"));s().prepare("UPDATE users SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?").run(i,r,p(),e.id),E(e,"ALTERAR_PASSWORD","users",e.id)}function ot(e,a){let o=io(a);if(e&&e.id===a)throw new d("N\xE3o pode eliminar a conta com que est\xE1 a trabalhar.");if(o.papel==="ADMINISTRADOR"&&s().prepare("SELECT COUNT(*) AS total FROM users WHERE papel = 'ADMINISTRADOR' AND activo = 1 AND id <> ?").get(a).total===0)throw new d("Tem de existir pelo menos um administrador activo.");s().prepare("DELETE FROM users WHERE id = ?").run(a),E(e,"ELIMINAR","users",a,o.username)}function at(e){return D(s(),e,{origem:"clients",colunas:"*",colunasPesquisa:["nome","nuit","telefone","email","contacto","cidade"],condicoes:["eliminado = 0"],ordenacaoPermitida:["nome","cidade","created_at"],ordenacaoOmissao:"nome"})}function tt(){return s().prepare("SELECT id, nome, telefone FROM clients WHERE eliminado = 0 ORDER BY nome").all()}function Ae(e){let a=s().prepare("SELECT * FROM clients WHERE id = ?").get(e);if(!a)throw new d("Cliente n\xE3o encontrado.");return a}function it(e){return{nome:C(e.nome,"nome","O nome do cliente",150),nuit:re(e.nuit),contacto:A(e.contacto,120),telefone:A(e.telefone,40),email:De(e.email),endereco:A(e.endereco,300),cidade:A(e.cidade,80),provincia:A(e.provincia,80),notas:A(e.notas,1e3)}}function ne(e,a,o=0){let t=it(a),i=p(),r=s().prepare(`INSERT INTO clients (nome, nuit, contacto, telefone, email, endereco, cidade, provincia, notas, demo, eliminado, created_at, updated_at)
       VALUES (@nome, @nuit, @contacto, @telefone, @email, @endereco, @cidade, @provincia, @notas, @demo, 0, @created_at, @updated_at)`).run({...t,demo:o,created_at:i,updated_at:i});return E(e,"CRIAR","clients",Number(r.lastInsertRowid),t.nome),Ae(Number(r.lastInsertRowid))}function rt(e,a,o){let t=Ae(a),i=it({...t,...o});return s().prepare(`UPDATE clients SET nome=@nome, nuit=@nuit, contacto=@contacto, telefone=@telefone, email=@email,
        endereco=@endereco, cidade=@cidade, provincia=@provincia, notas=@notas, updated_at=@updated_at
       WHERE id=@id`).run({...i,id:a,updated_at:p()}),E(e,"ACTUALIZAR","clients",a,i.nome),Ae(a)}function nt(e,a){let o=Ae(a);s().prepare("UPDATE clients SET eliminado = 1, updated_at = ? WHERE id = ?").run(p(),a),E(e,"ELIMINAR","clients",a,o.nome)}function st(e){let a=s(),o=Ae(e),t=a.prepare("SELECT * FROM trips WHERE cliente_id = ? AND eliminado = 0 ORDER BY data DESC LIMIT 100").all(e),i=a.prepare(`SELECT r.*, c.nome AS cliente_nome, t.numero AS viagem_numero,
              COALESCE(p.pago, 0) AS total_pago,
              r.valor - COALESCE(p.pago, 0) AS saldo
       FROM revenues r
       LEFT JOIN clients c ON c.id = r.cliente_id
       LEFT JOIN trips   t ON t.id = r.viagem_id
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.cliente_id = ? AND r.eliminado = 0
       ORDER BY r.data DESC LIMIT 100`).all(e),r=a.prepare(`SELECT COALESCE(SUM(r.valor),0) AS facturado,
              COALESCE(SUM(COALESCE(p.pago,0)),0) AS recebido
       FROM revenues r
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.cliente_id = ? AND r.eliminado = 0`).get(e),n=a.prepare("SELECT COUNT(*) AS total FROM trips WHERE cliente_id = ? AND eliminado = 0 AND estado <> 'CANCELADA'").get(e);return{cliente:o,viagens:t,receitas:i,total_facturado:r.facturado,total_recebido:r.recebido,saldo_em_divida:r.facturado-r.recebido,total_viagens:n.total}}function ct(e){return D(s(),e,{origem:"suppliers",colunas:"*",colunasPesquisa:["nome","nuit","telefone","categoria"],condicoes:["eliminado = 0"],ordenacaoPermitida:["nome","categoria","created_at"],ordenacaoOmissao:"nome"})}function dt(){return s().prepare("SELECT id, nome FROM suppliers WHERE eliminado = 0 ORDER BY nome").all()}function qo(e){let a=s().prepare("SELECT * FROM suppliers WHERE id = ?").get(e);if(!a)throw new d("Fornecedor n\xE3o encontrado.");return a}function Fe(e,a,o=0){let t={nome:C(a.nome,"nome","O nome do fornecedor",150),nuit:re(a.nuit),telefone:A(a.telefone,40),email:De(a.email),endereco:A(a.endereco,300),categoria:A(a.categoria,80),notas:A(a.notas,1e3)},i=p(),r=s().prepare(`INSERT INTO suppliers (nome, nuit, telefone, email, endereco, categoria, notas, demo, eliminado, created_at, updated_at)
       VALUES (@nome, @nuit, @telefone, @email, @endereco, @categoria, @notas, @demo, 0, @created_at, @updated_at)`).run({...t,demo:o,created_at:i,updated_at:i});return E(e,"CRIAR","suppliers",Number(r.lastInsertRowid),t.nome),qo(Number(r.lastInsertRowid))}function ut(e,a,o){let i={...qo(a),...o},r={nome:C(i.nome,"nome","O nome do fornecedor",150),nuit:re(i.nuit),telefone:A(i.telefone,40),email:De(i.email),endereco:A(i.endereco,300),categoria:A(i.categoria,80),notas:A(i.notas,1e3)};return s().prepare(`UPDATE suppliers SET nome=@nome, nuit=@nuit, telefone=@telefone, email=@email, endereco=@endereco,
        categoria=@categoria, notas=@notas, updated_at=@updated_at WHERE id=@id`).run({...r,id:a,updated_at:p()}),E(e,"ACTUALIZAR","suppliers",a,r.nome),qo(a)}function mt(e,a){s().prepare("UPDATE suppliers SET eliminado = 1, updated_at = ? WHERE id = ?").run(p(),a),E(e,"ELIMINAR","suppliers",a)}var lt=`
  FROM expenses e
  LEFT JOIN vehicles  v ON v.id = e.veiculo_id
  LEFT JOIN drivers   m ON m.id = e.motorista_id
  LEFT JOIN trips     t ON t.id = e.viagem_id
  LEFT JOIN suppliers f ON f.id = e.fornecedor_id
`,pt=`
  e.*, v.matricula AS veiculo_matricula, m.nome AS motorista_nome,
  t.numero AS viagem_numero, f.nome AS fornecedor_nome
`;function Et(e){let a=["e.eliminado = 0"],o={};return f(a,o,"e.categoria","categoria",e.categoria),f(a,o,"e.veiculo_id","veiculo_id",e.veiculo_id),f(a,o,"e.motorista_id","motorista_id",e.motorista_id),f(a,o,"e.viagem_id","viagem_id",e.viagem_id),f(a,o,"e.fornecedor_id","fornecedor_id",e.fornecedor_id),f(a,o,"e.origem","origem",e.origem),q(a,o,"e.data",e.inicio,e.fim),D(s(),e,{origem:lt,colunas:pt,colunasPesquisa:["e.descricao","e.documento","e.notas","v.matricula","f.nome"],condicoes:a,parametros:o,ordenacaoPermitida:["e.data","e.valor","e.categoria","e.created_at"],ordenacaoOmissao:"e.data"})}function he(e){let a=s().prepare(`SELECT ${pt} ${lt} WHERE e.id = ?`).get(e);if(!a)throw new d("Despesa n\xE3o encontrada.");return a}function gt(e){return{data:W(e.data,"data","A data"),categoria:M(e.categoria,qa,"categoria","A categoria"),descricao:C(e.descricao,"descricao","A descri\xE7\xE3o",300),valor:I(e.valor,"valor","O valor"),veiculo_id:h(e.veiculo_id,"veiculo_id","O ve\xEDculo"),motorista_id:h(e.motorista_id,"motorista_id","O motorista"),viagem_id:h(e.viagem_id,"viagem_id","A viagem"),fornecedor_id:h(e.fornecedor_id,"fornecedor_id","O fornecedor"),metodo_pagamento:ge(e.metodo_pagamento,_e,"metodo_pagamento","O m\xE9todo de pagamento"),documento:A(e.documento,80),notas:A(e.notas,1e3)}}function ro(e,a,o=0){let t=gt(a),i=p(),r=s().prepare(`INSERT INTO expenses (data, categoria, descricao, valor, veiculo_id, motorista_id, viagem_id,
         fornecedor_id, metodo_pagamento, documento, notas, origem, origem_id, demo, eliminado, created_at, updated_at)
       VALUES (@data, @categoria, @descricao, @valor, @veiculo_id, @motorista_id, @viagem_id,
         @fornecedor_id, @metodo_pagamento, @documento, @notas, 'MANUAL', NULL, @demo, 0, @created_at, @updated_at)`).run({...t,demo:o,created_at:i,updated_at:i});return E(e,"CRIAR","expenses",Number(r.lastInsertRowid),`${t.categoria} ${t.valor}`),he(Number(r.lastInsertRowid))}function _t(e,a,o){let t=he(a);if(t.origem!=="MANUAL")throw new d("Esta despesa foi criada automaticamente. Altere o registo de origem (combust\xEDvel, manuten\xE7\xE3o ou viagem).");let i=gt({...t,...o});return s().prepare(`UPDATE expenses SET data=@data, categoria=@categoria, descricao=@descricao, valor=@valor,
        veiculo_id=@veiculo_id, motorista_id=@motorista_id, viagem_id=@viagem_id, fornecedor_id=@fornecedor_id,
        metodo_pagamento=@metodo_pagamento, documento=@documento, notas=@notas, updated_at=@updated_at
       WHERE id=@id`).run({...i,id:a,updated_at:p()}),E(e,"ACTUALIZAR","expenses",a),he(a)}function At(e,a){if(he(a).origem!=="MANUAL")throw new d("Esta despesa pertence a outro registo. Elimine o registo de origem.");s().prepare("UPDATE expenses SET eliminado = 1, updated_at = ? WHERE id = ?").run(p(),a),E(e,"ELIMINAR","expenses",a)}function Ne(e){let a=M(e.origem,ja,"origem","A origem"),o=p(),t=s(),i=t.prepare("SELECT id FROM expenses WHERE origem = ? AND origem_id = ?").get(a,e.origem_id),r={data:e.data,categoria:e.categoria,descricao:e.descricao.slice(0,300),valor:e.valor,veiculo_id:e.veiculo_id??null,motorista_id:e.motorista_id??null,viagem_id:e.viagem_id??null,fornecedor_id:e.fornecedor_id??null,metodo_pagamento:e.metodo_pagamento??null,documento:e.documento??null,origem:a,origem_id:e.origem_id,demo:e.demo??0,updated_at:o};i?t.prepare(`UPDATE expenses SET data=@data, categoria=@categoria, descricao=@descricao, valor=@valor,
        veiculo_id=@veiculo_id, motorista_id=@motorista_id, viagem_id=@viagem_id, fornecedor_id=@fornecedor_id,
        metodo_pagamento=@metodo_pagamento, documento=@documento, eliminado=0, updated_at=@updated_at
       WHERE id=@id`).run({...r,id:i.id}):t.prepare(`INSERT INTO expenses (data, categoria, descricao, valor, veiculo_id, motorista_id, viagem_id,
         fornecedor_id, metodo_pagamento, documento, notas, origem, origem_id, demo, eliminado, created_at, updated_at)
       VALUES (@data, @categoria, @descricao, @valor, @veiculo_id, @motorista_id, @viagem_id,
         @fornecedor_id, @metodo_pagamento, @documento, NULL, @origem, @origem_id, @demo, 0, @created_at, @updated_at)`).run({...r,created_at:o})}function Te(e,a){s().prepare("UPDATE expenses SET eliminado = 1, updated_at = ? WHERE origem = ? AND origem_id = ?").run(p(),e,a)}function jo(e,a){return s().prepare("SELECT COALESCE(SUM(valor),0) AS total FROM expenses WHERE eliminado = 0 AND data BETWEEN ? AND ?").get(e,a).total}function Ko(e,a){return s().prepare(`SELECT categoria AS etiqueta, SUM(valor) AS valor FROM expenses
       WHERE eliminado = 0 AND data BETWEEN ? AND ?
       GROUP BY categoria ORDER BY valor DESC`).all(e,a)}var Nt=.35,Tt=`
  FROM (
    SELECT f.*,
           LAG(f.odometro) OVER (PARTITION BY f.veiculo_id ORDER BY f.data, f.id) AS odometro_anterior
    FROM fuel_records f
    WHERE f.eliminado = 0
  ) f
  LEFT JOIN vehicles v ON v.id = f.veiculo_id
  LEFT JOIN drivers  m ON m.id = f.motorista_id
`,ft=`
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
         AND ABS(((f.odometro - f.odometro_anterior) / f.litros) - v.consumo_medio) / v.consumo_medio > ${Nt}
    THEN 1 ELSE 0
  END AS anomalia
`;function Ot(e){let a=[],o={};return f(a,o,"f.veiculo_id","veiculo_id",e.veiculo_id),f(a,o,"f.motorista_id","motorista_id",e.motorista_id),q(a,o,"f.data",e.inicio,e.fim),e.apenas_anomalias&&a.push(`v.consumo_medio IS NOT NULL AND v.consumo_medio > 0 AND f.odometro IS NOT NULL
       AND f.odometro_anterior IS NOT NULL AND f.odometro > f.odometro_anterior AND f.litros > 0
       AND ABS(((f.odometro - f.odometro_anterior) / f.litros) - v.consumo_medio) / v.consumo_medio > ${Nt}`),D(s(),e,{origem:Tt,colunas:ft,colunasPesquisa:["f.posto","f.recibo","f.notas","v.matricula","m.nome"],condicoes:a,parametros:o,ordenacaoPermitida:["f.data","f.litros","f.total","f.odometro"],ordenacaoOmissao:"f.data"})}function ye(e){let a=s().prepare(`SELECT ${ft} ${Tt} WHERE f.id = ?`).get(e);if(!a)throw new d("Registo de combust\xEDvel n\xE3o encontrado.");return a}function vt(e){let a=I(e.litros,"litros","Os litros");if(a<=0)throw new d("Os litros devem ser maiores que zero.",{campo:"litros"});let o=I(e.preco_litro,"preco_litro","O pre\xE7o por litro"),t=h(e.veiculo_id,"veiculo_id","O ve\xEDculo");if(!t)throw new d("Escolha o ve\xEDculo abastecido.",{campo:"veiculo_id"});let i=k(e.total,"total","O total"),r=N(i!==null&&i>0?i:a*o);return{data:W(e.data,"data","A data"),veiculo_id:t,motorista_id:h(e.motorista_id,"motorista_id","O motorista"),viagem_id:h(e.viagem_id,"viagem_id","A viagem"),posto:A(e.posto,120),litros:a,preco_litro:o,total:r,odometro:k(e.odometro,"odometro","O od\xF3metro"),metodo_pagamento:ge(e.metodo_pagamento,_e,"metodo_pagamento","O m\xE9todo de pagamento"),recibo:A(e.recibo,80),notas:A(e.notas,1e3)}}function We(e,a,o=0){let t=vt(a),i=s(),r=i.prepare("SELECT matricula, quilometragem FROM vehicles WHERE id = ? AND eliminado = 0").get(t.veiculo_id);if(!r)throw new d("Ve\xEDculo n\xE3o encontrado.",{campo:"veiculo_id"});let m=i.transaction(()=>{let g=p(),_=i.prepare(`INSERT INTO fuel_records (data, veiculo_id, motorista_id, viagem_id, posto, litros, preco_litro,
           total, odometro, metodo_pagamento, recibo, notas, demo, eliminado, created_at, updated_at)
         VALUES (@data, @veiculo_id, @motorista_id, @viagem_id, @posto, @litros, @preco_litro,
           @total, @odometro, @metodo_pagamento, @recibo, @notas, @demo, 0, @created_at, @updated_at)`).run({...t,demo:o,created_at:g,updated_at:g}),v=Number(_.lastInsertRowid);return t.odometro!==null&&i.prepare("UPDATE vehicles SET quilometragem = MAX(quilometragem, ?), updated_at = ? WHERE id = ?").run(t.odometro,g,t.veiculo_id),Ne({origem:"COMBUSTIVEL",origem_id:v,data:t.data,categoria:"COMBUSTIVEL",descricao:`Abastecimento ${r.matricula}${t.posto?` - ${t.posto}`:""} (${t.litros} L)`,valor:t.total,veiculo_id:t.veiculo_id,motorista_id:t.motorista_id,viagem_id:t.viagem_id,metodo_pagamento:t.metodo_pagamento,documento:t.recibo,demo:o}),v})();return E(e,"CRIAR","fuel_records",m,`${r.matricula} ${t.litros}L`),ye(m)}function St(e,a,o){let t=ye(a),i=vt({...t,...o}),r=s(),n=r.prepare("SELECT matricula FROM vehicles WHERE id = ?").get(i.veiculo_id);if(!n)throw new d("Ve\xEDculo n\xE3o encontrado.",{campo:"veiculo_id"});return r.transaction(()=>{r.prepare(`UPDATE fuel_records SET data=@data, veiculo_id=@veiculo_id, motorista_id=@motorista_id, viagem_id=@viagem_id,
        posto=@posto, litros=@litros, preco_litro=@preco_litro, total=@total, odometro=@odometro,
        metodo_pagamento=@metodo_pagamento, recibo=@recibo, notas=@notas, updated_at=@updated_at
       WHERE id=@id`).run({...i,id:a,updated_at:p()}),Ne({origem:"COMBUSTIVEL",origem_id:a,data:i.data,categoria:"COMBUSTIVEL",descricao:`Abastecimento ${n.matricula}${i.posto?` - ${i.posto}`:""} (${i.litros} L)`,valor:i.total,veiculo_id:i.veiculo_id,motorista_id:i.motorista_id,viagem_id:i.viagem_id,metodo_pagamento:i.metodo_pagamento,documento:i.recibo,demo:t.demo})})(),E(e,"ACTUALIZAR","fuel_records",a),ye(a)}function Rt(e,a){let o=s();o.transaction(()=>{o.prepare("UPDATE fuel_records SET eliminado = 1, updated_at = ? WHERE id = ?").run(p(),a),Te("COMBUSTIVEL",a)})(),E(e,"ELIMINAR","fuel_records",a)}function no(e,a,o){let t=s(),i=o?"AND veiculo_id = :veiculo":"",r=t.prepare(`SELECT COALESCE(SUM(litros),0) AS litros, COALESCE(SUM(total),0) AS custo, COUNT(*) AS abastecimentos
       FROM fuel_records WHERE eliminado = 0 AND data BETWEEN :inicio AND :fim ${i}`).get({inicio:e,fim:a,veiculo:o??null}),n=t.prepare(`SELECT COALESCE(SUM(km), 0) AS km,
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
       WHERE data BETWEEN :inicio AND :fim ${i}`).get({inicio:e,fim:a,veiculo:o??null});return{litros:r.litros,custo:r.custo,abastecimentos:r.abastecimentos,km:n.km,consumo_medio:n.km>0&&n.litros>0?N(n.km/n.litros):null,custo_por_km:n.km>0?N(n.custo/n.km):null,preco_medio_litro:r.litros>0?N(r.custo/r.litros):null}}function so(e,a){return s().prepare(`SELECT v.id AS veiculo_id, v.matricula, COALESCE(SUM(f.litros),0) AS litros,
              COALESCE(SUM(f.total),0) AS custo, COUNT(f.id) AS abastecimentos
       FROM vehicles v
       LEFT JOIN fuel_records f ON f.veiculo_id = v.id AND f.eliminado = 0 AND f.data BETWEEN ? AND ?
       WHERE v.eliminado = 0
       GROUP BY v.id HAVING COUNT(f.id) > 0
       ORDER BY custo DESC`).all(e,a)}function Ct(e){return s().prepare(`SELECT MAX(o) AS odometro FROM (
         SELECT MAX(odometro) AS o FROM fuel_records WHERE veiculo_id = ? AND eliminado = 0 AND odometro IS NOT NULL
         UNION ALL SELECT quilometragem FROM vehicles WHERE id = ?
       )`).get(e,e).odometro}var Me=require("node:fs"),Be=require("node:path");var co=`
  CASE d.entidade
    WHEN 'VEICULO'   THEN COALESCE((SELECT matricula FROM vehicles WHERE id = d.entidade_id), '(veiculo removido)')
    WHEN 'MOTORISTA' THEN COALESCE((SELECT nome      FROM drivers  WHERE id = d.entidade_id), '(motorista removido)')
    ELSE COALESCE((SELECT nome FROM companies WHERE id = 1), 'Empresa')
  END
`;function uo(e){return e===null?"VALIDO":e<0?"VENCIDO":e===0?"VENCE_HOJE":e<=7?"VENCE_7":e<=30?"VENCE_30":"VALIDO"}function Lt(e){let a=["d.eliminado = 0"],o={hoje:R()};if(f(a,o,"d.entidade","entidade",e.entidade),f(a,o,"d.entidade_id","entidade_id",e.entidade_id),f(a,o,"d.tipo","tipo",e.tipo),e.estado_validade&&e.estado_validade!=="TODOS"){let r={VENCIDO:"d.validade IS NOT NULL AND date(d.validade) < date(:hoje)",VENCE_HOJE:"d.validade IS NOT NULL AND date(d.validade) = date(:hoje)",VENCE_7:"d.validade IS NOT NULL AND date(d.validade) BETWEEN date(:hoje) AND date(:hoje,'+7 days')",VENCE_30:"d.validade IS NOT NULL AND date(d.validade) BETWEEN date(:hoje) AND date(:hoje,'+30 days')",VALIDO:"d.validade IS NULL OR date(d.validade) > date(:hoje,'+30 days')"}[String(e.estado_validade)];r&&a.push(`(${r})`)}let t=D(s(),e,{origem:"documents d",colunas:`d.*, ${co} AS entidade_nome,
              CASE WHEN d.validade IS NULL THEN NULL
                   ELSE CAST(julianday(d.validade) - julianday(:hoje) AS INTEGER) END AS dias_restantes`,colunasPesquisa:["d.numero","d.notas","d.tipo"],condicoes:a,parametros:o,ordenacaoPermitida:["d.validade","d.tipo","d.created_at"],ordenacaoOmissao:"d.validade"});for(let i of t.linhas)i.estado_validade=uo(i.dias_restantes??null);return t}function bt(e,a){let o=s().prepare(`SELECT d.*, ${co} AS entidade_nome,
              CASE WHEN d.validade IS NULL THEN NULL
                   ELSE CAST(julianday(d.validade) - julianday(:hoje) AS INTEGER) END AS dias_restantes
       FROM documents d
       WHERE d.eliminado = 0 AND d.entidade = :entidade AND d.entidade_id = :id
       ORDER BY d.validade`).all({hoje:R(),entidade:e,id:a});for(let t of o)t.estado_validade=uo(t.dias_restantes??null);return o}function Dt(e,a,o){if(!(0,Me.existsSync)(e))throw new d("O ficheiro seleccionado n\xE3o foi encontrado.",{campo:"ficheiro"});let t=(0,Be.join)(V().ficheiros,"documentos",`${a.toLowerCase()}-${o}`);(0,Me.mkdirSync)(t,{recursive:!0});let i=`${Date.now()}-${(0,Be.basename)(e).replace(/[^\w.\-]/g,"_")}`,r=(0,Be.join)(t,i);return(0,Me.copyFileSync)(e,r),r}function It(e){let a=M(e.entidade,Wa,"entidade","A entidade"),o=h(e.entidade_id,"entidade_id","O registo associado");if(a!=="EMPRESA"&&!o)throw new d("Escolha o ve\xEDculo ou motorista a que o documento pertence.",{campo:"entidade_id"});let t=j(e.emissao,"emissao","A data de emiss\xE3o"),i=j(e.validade,"validade","A data de validade");if(t&&i&&i<t)throw new d("A validade n\xE3o pode ser anterior a emiss\xE3o.",{campo:"validade"});return{entidade:a,entidade_id:a==="EMPRESA"?1:o,tipo:M(e.tipo,ya,"tipo","O tipo de documento"),numero:A(e.numero,80),emissao:t,validade:i,notas:A(e.notas,1e3)}}function mo(e,a,o=0){let t=It(a),i=typeof a.ficheiro=="string"&&a.ficheiro?Dt(a.ficheiro,t.entidade,t.entidade_id):null,r=p(),n=s().prepare(`INSERT INTO documents (entidade, entidade_id, tipo, numero, emissao, validade, ficheiro, notas, demo, eliminado, created_at, updated_at)
       VALUES (@entidade, @entidade_id, @tipo, @numero, @emissao, @validade, @ficheiro, @notas, @demo, 0, @created_at, @updated_at)`).run({...t,ficheiro:i,demo:o,created_at:r,updated_at:r});return E(e,"CRIAR","documents",Number(n.lastInsertRowid),`${t.tipo} ${t.entidade}`),$e(Number(n.lastInsertRowid))}function $e(e){let a=s().prepare(`SELECT d.*, ${co} AS entidade_nome,
              CASE WHEN d.validade IS NULL THEN NULL
                   ELSE CAST(julianday(d.validade) - julianday(:hoje) AS INTEGER) END AS dias_restantes
       FROM documents d WHERE d.id = :id`).get({hoje:R(),id:e});if(!a)throw new d("Documento n\xE3o encontrado.");return a.estado_validade=uo(a.dias_restantes??null),a}function ht(e,a,o){let t=$e(a),i=It({...t,...o}),r=t.ficheiro;return o.ficheiro===null?r=null:typeof o.ficheiro=="string"&&o.ficheiro&&o.ficheiro!==t.ficheiro&&(r=Dt(o.ficheiro,i.entidade,i.entidade_id)),s().prepare(`UPDATE documents SET entidade=@entidade, entidade_id=@entidade_id, tipo=@tipo, numero=@numero,
        emissao=@emissao, validade=@validade, ficheiro=@ficheiro, notas=@notas, updated_at=@updated_at
       WHERE id=@id`).run({...i,ficheiro:r,id:a,updated_at:p()}),E(e,"ACTUALIZAR","documents",a),$e(a)}function Mt(e,a){s().prepare("UPDATE documents SET eliminado = 1, updated_at = ? WHERE id = ?").run(p(),a),E(e,"ELIMINAR","documents",a)}function Ue(e=30){let a=R();return s().prepare(`SELECT 'DOCUMENTO' AS origem, d.id, d.entidade, d.entidade_id,
              ${co} AS entidade_nome,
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

       ORDER BY dias_restantes`).all({hoje:a,janela:e}).map(t=>{let i=uo(t.dias_restantes);return{...t,estado_validade:i,mensagem:fr(t.origem,t.entidade_nome,t.tipo,t.dias_restantes)}})}var Tr={LIVRETE:"Livrete",SEGURO:"Seguro",INSPECCAO:"Inspec\xE7\xE3o",MANIFESTO:"Manifesto",LICENCA:"Licen\xE7a",CARTA_CONDUCAO:"Carta de condu\xE7\xE3o",BI:"Bilhete de identidade",OUTRO:"Documento"};function fr(e,a,o,t){let i=Tr[o]??"Documento",r=e==="CARTA"?`do motorista ${a}`:`de ${a}`;return t<0?`${i} ${r} venceu h\xE1 ${Math.abs(t)} dia(s).`:t===0?`${i} ${r} vence hoje.`:`${i} ${r} vence em ${t} dia(s).`}function Ut(e=30){let a=Ue(e);return{vencidos:a.filter(o=>o.estado_validade==="VENCIDO").length,a_vencer:a.filter(o=>o.estado_validade!=="VENCIDO").length}}var Yo=`
  FROM maintenance_records r
  LEFT JOIN vehicles v ON v.id = r.veiculo_id
`,Jo=`
  r.*, v.matricula AS veiculo_matricula, v.marca || ' ' || v.modelo AS veiculo_descricao
`;function xt(e){let a=["r.eliminado = 0"],o={};f(a,o,"r.veiculo_id","veiculo_id",e.veiculo_id),f(a,o,"r.estado","estado",e.estado),f(a,o,"r.tipo","tipo",e.tipo),q(a,o,"r.data",e.inicio,e.fim);let t=D(s(),e,{origem:Yo,colunas:Jo,colunasPesquisa:["r.descricao","r.oficina","r.mecanico","r.notas","v.matricula"],condicoes:a,parametros:o,ordenacaoPermitida:["r.data","r.total","r.estado","r.tipo"],ordenacaoOmissao:"r.data"}),i=t.linhas.map(n=>n.id),r=i.length?s().prepare(`SELECT * FROM maintenance_items WHERE manutencao_id IN (${i.map(()=>"?").join(",")})`).all(...i):[];for(let n of t.linhas)n.itens=r.filter(m=>m.manutencao_id===n.id);return t}function se(e){let a=s().prepare(`SELECT ${Jo} ${Yo} WHERE r.id = ?`).get(e);if(!a)throw new d("Manuten\xE7\xE3o n\xE3o encontrada.");return a.itens=s().prepare("SELECT * FROM maintenance_items WHERE manutencao_id = ? ORDER BY id").all(e),a}function Or(e){return Array.isArray(e)?e.filter(a=>typeof a=="object"&&a!==null).map(a=>{let o=I(a.quantidade??1,"quantidade","A quantidade");if(o<=0)throw new d("A quantidade de um item deve ser maior que zero.",{campo:"quantidade"});let t=I(a.custo_unitario??0,"custo_unitario","O custo unit\xE1rio");return{categoria:M(a.categoria,Xa,"categoria","A categoria do item"),descricao:A(a.descricao,200),quantidade:o,custo_unitario:t,total:N(o*t)}}):[]}function Pt(e){let a=h(e.veiculo_id,"veiculo_id","O ve\xEDculo");if(!a)throw new d("Escolha o ve\xEDculo.",{campo:"veiculo_id"});let o=Or(e.itens),t=N(o.reduce((n,m)=>n+m.total,0)),i=o.length>0?t:N(I(e.custo_pecas??0,"custo_pecas","O custo das pe\xE7as")),r=N(I(e.custo_mao_obra??0,"custo_mao_obra","O custo da m\xE3o-de-obra"));return{campos:{veiculo_id:a,data:W(e.data,"data","A data"),odometro:k(e.odometro,"odometro","O od\xF3metro"),tipo:M(e.tipo,Ga,"tipo","O tipo","PREVENTIVA"),descricao:C(e.descricao,"descricao","A descri\xE7\xE3o",300),oficina:A(e.oficina,120),mecanico:A(e.mecanico,120),custo_pecas:i,custo_mao_obra:r,total:N(i+r),proxima_data:j(e.proxima_data,"proxima_data","A pr\xF3xima data"),proxima_km:k(e.proxima_km,"proxima_km","A pr\xF3xima quilometragem"),estado:M(e.estado,za,"estado","O estado","AGENDADA"),notas:A(e.notas,1e3)},itens:o}}function lo(e,a){let o=s();a==="EM_ANDAMENTO"?o.prepare("UPDATE vehicles SET estado = 'MANUTENCAO', updated_at = ? WHERE id = ? AND estado <> 'EM_VIAGEM'").run(p(),e):a==="CONCLUIDA"&&o.prepare(`SELECT COUNT(*) AS total FROM maintenance_records
         WHERE veiculo_id = ? AND eliminado = 0 AND estado = 'EM_ANDAMENTO'`).get(e).total===0&&o.prepare("UPDATE vehicles SET estado = 'DISPONIVEL', updated_at = ? WHERE id = ? AND estado = 'MANUTENCAO'").run(p(),e)}function wt(e,a){let o=s();o.prepare("DELETE FROM maintenance_items WHERE manutencao_id = ?").run(e);let t=o.prepare(`INSERT INTO maintenance_items (manutencao_id, categoria, descricao, quantidade, custo_unitario, total)
     VALUES (?, ?, ?, ?, ?, ?)`);for(let i of a)t.run(e,i.categoria,i.descricao,i.quantidade,i.custo_unitario,i.total)}function Zo(e){let a=s().prepare(`SELECT r.id, r.veiculo_id, r.data, r.descricao, r.total, r.estado, r.demo, v.matricula
       FROM maintenance_records r JOIN vehicles v ON v.id = r.veiculo_id WHERE r.id = ?`).get(e);if(a){if(a.estado==="AGENDADA"||a.total<=0){Te("MANUTENCAO",e);return}Ne({origem:"MANUTENCAO",origem_id:e,data:a.data,categoria:"MANUTENCAO",descricao:`Manuten\xE7\xE3o ${a.matricula}: ${a.descricao}`,valor:a.total,veiculo_id:a.veiculo_id,demo:a.demo})}}function fe(e,a,o=0){let{campos:t,itens:i}=Pt(a),r=s(),n=r.prepare("SELECT matricula FROM vehicles WHERE id = ? AND eliminado = 0").get(t.veiculo_id);if(!n)throw new d("Ve\xEDculo n\xE3o encontrado.",{campo:"veiculo_id"});let g=r.transaction(()=>{let _=p(),v=r.prepare(`INSERT INTO maintenance_records (veiculo_id, data, odometro, tipo, descricao, oficina, mecanico,
           custo_pecas, custo_mao_obra, total, proxima_data, proxima_km, estado, notas, demo, eliminado, created_at, updated_at)
         VALUES (@veiculo_id, @data, @odometro, @tipo, @descricao, @oficina, @mecanico,
           @custo_pecas, @custo_mao_obra, @total, @proxima_data, @proxima_km, @estado, @notas, @demo, 0, @created_at, @updated_at)`).run({...t,demo:o,created_at:_,updated_at:_}),T=Number(v.lastInsertRowid);return wt(T,i),lo(t.veiculo_id,t.estado),t.odometro!==null&&r.prepare("UPDATE vehicles SET quilometragem = MAX(quilometragem, ?), updated_at = ? WHERE id = ?").run(t.odometro,_,t.veiculo_id),Zo(T),T})();return E(e,"CRIAR","maintenance_records",g,`${n.matricula} ${t.tipo}`),se(g)}function kt(e,a,o){let t=se(a),i={...t,...o};o.itens===void 0&&(i.itens=t.itens);let{campos:r,itens:n}=Pt(i),m=s();if(!m.prepare("SELECT matricula FROM vehicles WHERE id = ?").get(r.veiculo_id))throw new d("Ve\xEDculo n\xE3o encontrado.",{campo:"veiculo_id"});return m.transaction(()=>{m.prepare(`UPDATE maintenance_records SET veiculo_id=@veiculo_id, data=@data, odometro=@odometro, tipo=@tipo,
        descricao=@descricao, oficina=@oficina, mecanico=@mecanico, custo_pecas=@custo_pecas,
        custo_mao_obra=@custo_mao_obra, total=@total, proxima_data=@proxima_data, proxima_km=@proxima_km,
        estado=@estado, notas=@notas, updated_at=@updated_at
       WHERE id=@id`).run({...r,id:a,updated_at:p()}),wt(a,n),lo(r.veiculo_id,r.estado),Zo(a)})(),E(e,"ACTUALIZAR","maintenance_records",a),se(a)}function Vt(e,a){let o=se(a);if(o.estado==="CONCLUIDA")throw new d("Esta manuten\xE7\xE3o j\xE1 est\xE1 conclu\xEDda.");let t=s();return t.transaction(()=>{t.prepare("UPDATE maintenance_records SET estado = 'CONCLUIDA', updated_at = ? WHERE id = ?").run(p(),a),lo(o.veiculo_id,"CONCLUIDA"),Zo(a)})(),E(e,"CONCLUIR","maintenance_records",a),se(a)}function Ht(e,a){let o=se(a),t=s();t.transaction(()=>{t.prepare("UPDATE maintenance_records SET eliminado = 1, updated_at = ? WHERE id = ?").run(p(),a),Te("MANUTENCAO",a),lo(o.veiculo_id,"CONCLUIDA")})(),E(e,"ELIMINAR","maintenance_records",a)}function Ft(){let e=s().prepare(`SELECT ${Jo},
         CASE WHEN r.proxima_data IS NOT NULL
              THEN CAST(julianday(r.proxima_data) - julianday(:hoje) AS INTEGER) END AS dias_ate,
         CASE WHEN r.proxima_km IS NOT NULL THEN r.proxima_km - v.quilometragem END AS km_ate
       ${Yo}
       WHERE r.eliminado = 0
         AND (r.estado IN ('AGENDADA','EM_ANDAMENTO')
              OR (r.proxima_data IS NOT NULL AND date(r.proxima_data) <= date(:hoje, '+30 days'))
              OR (r.proxima_km IS NOT NULL AND r.proxima_km - v.quilometragem <= 1000))
       ORDER BY COALESCE(r.proxima_data, r.data)`).all({hoje:R()});for(let a of e)a.itens=[];return e}function yt(){return s().prepare(`SELECT COUNT(*) AS total FROM maintenance_records
       WHERE eliminado = 0 AND estado IN ('AGENDADA','EM_ANDAMENTO')`).get().total}function po(e,a){return s().prepare(`SELECT v.id AS veiculo_id, v.matricula, COUNT(r.id) AS intervencoes, COALESCE(SUM(r.total),0) AS custo
       FROM vehicles v
       LEFT JOIN maintenance_records r ON r.veiculo_id = v.id AND r.eliminado = 0 AND r.data BETWEEN ? AND ?
       WHERE v.eliminado = 0
       GROUP BY v.id HAVING COUNT(r.id) > 0
       ORDER BY custo DESC`).all(e,a)}function Wt(e){let a=["eliminado = 0"],o={};return f(a,o,"estado","estado",e.estado),D(s(),e,{origem:"drivers",colunas:"*",colunasPesquisa:["nome","bi","telefone","numero_carta","nuit"],condicoes:a,parametros:o,ordenacaoPermitida:["nome","estado","validade_carta","data_contratacao","created_at"],ordenacaoOmissao:"nome"})}function Bt(){return s().prepare("SELECT id, nome, estado, telefone FROM drivers WHERE eliminado = 0 ORDER BY nome").all()}function ce(e){let a=s().prepare("SELECT * FROM drivers WHERE id = ?").get(e);if(!a)throw new d("Motorista n\xE3o encontrado.");return a}function $t(e){return{nome:C(e.nome,"nome","O nome completo",120),bi:A(e.bi,40),nuit:re(e.nuit),telefone:A(e.telefone,40),data_nascimento:j(e.data_nascimento,"data_nascimento","A data de nascimento"),numero_carta:A(e.numero_carta,40),categoria_carta:A(e.categoria_carta,20),validade_carta:j(e.validade_carta,"validade_carta","A validade da carta"),endereco:A(e.endereco,300),data_contratacao:j(e.data_contratacao,"data_contratacao","A data de contrata\xE7\xE3o"),salario:k(e.salario,"salario","O sal\xE1rio"),estado:M(e.estado,Fa,"estado","O estado","ACTIVO"),notas:A(e.notas,1e3)}}function Oe(e,a,o=0){let t=$t(a),i=p(),r=s().prepare(`INSERT INTO drivers (nome, bi, nuit, telefone, data_nascimento, numero_carta, categoria_carta,
         validade_carta, endereco, data_contratacao, salario, estado, notas, demo, eliminado, created_at, updated_at)
       VALUES (@nome, @bi, @nuit, @telefone, @data_nascimento, @numero_carta, @categoria_carta,
         @validade_carta, @endereco, @data_contratacao, @salario, @estado, @notas, @demo, 0, @created_at, @updated_at)`).run({...t,demo:o,created_at:i,updated_at:i});return E(e,"CRIAR","drivers",Number(r.lastInsertRowid),t.nome),ce(Number(r.lastInsertRowid))}function Gt(e,a,o){let t=ce(a),i=$t({...t,...o});return s().prepare(`UPDATE drivers SET nome=@nome, bi=@bi, nuit=@nuit, telefone=@telefone, data_nascimento=@data_nascimento,
        numero_carta=@numero_carta, categoria_carta=@categoria_carta, validade_carta=@validade_carta,
        endereco=@endereco, data_contratacao=@data_contratacao, salario=@salario, estado=@estado,
        notas=@notas, updated_at=@updated_at
       WHERE id=@id`).run({...i,id:a,updated_at:p()}),E(e,"ACTUALIZAR","drivers",a,i.nome),ce(a)}function zt(e,a){let o=ce(a);if(s().prepare(`SELECT COUNT(*) AS total FROM trips
       WHERE motorista_id = ? AND eliminado = 0 AND estado IN ('PLANEADA','EM_ANDAMENTO')`).get(a).total>0)throw new d("Este motorista tem viagens planeadas ou em andamento. Reatribua essas viagens primeiro.");s().prepare("UPDATE drivers SET eliminado = 1, estado = 'INACTIVO', updated_at = ? WHERE id = ?").run(p(),a),E(e,"ELIMINAR","drivers",a,o.nome)}function Xt(e,a){return s().prepare("UPDATE drivers SET eliminado = 0, estado = 'ACTIVO', updated_at = ? WHERE id = ?").run(p(),a),E(e,"RESTAURAR","drivers",a),ce(a)}function qt(e){let a=s(),o=ce(e),t=a.prepare(`SELECT v.id, v.matricula FROM vehicle_assignments a
       JOIN vehicles v ON v.id = a.veiculo_id
       WHERE a.motorista_id = ? AND a.activo = 1
       ORDER BY a.inicio DESC LIMIT 1`).get(e),i=a.prepare("SELECT * FROM trips WHERE motorista_id = ? AND eliminado = 0 ORDER BY data DESC LIMIT 100").all(e),r=a.prepare(`SELECT
         COUNT(*) AS viagens,
         SUM(CASE WHEN estado = 'CONCLUIDA' THEN 1 ELSE 0 END) AS viagens_concluidas,
         COALESCE(SUM(CASE WHEN estado <> 'CONCLUIDA' THEN 0
                           WHEN km_final IS NOT NULL AND km_inicial IS NOT NULL THEN km_final - km_inicial
                           ELSE COALESCE(distancia,0) END), 0) AS km_percorridos,
         COALESCE(SUM(CASE WHEN estado = 'CONCLUIDA' THEN preco ELSE 0 END), 0) AS receita_gerada
       FROM trips WHERE motorista_id = ? AND eliminado = 0`).get(e),n=a.prepare("SELECT COALESCE(SUM(valor),0) AS total FROM expenses WHERE motorista_id = ? AND eliminado = 0").get(e),m=a.prepare("SELECT COALESCE(SUM(litros),0) AS total FROM fuel_records WHERE motorista_id = ? AND eliminado = 0").get(e),g=null;return o.validade_carta&&(g=a.prepare("SELECT CAST(julianday(?) - julianday('now') AS INTEGER) AS d").get(o.validade_carta).d),{motorista:o,veiculo_actual:t??null,viagens:i,desempenho:{...r,despesas:n.total,litros:m.total},dias_para_carta:g}}var jt=`
  FROM revenues r
  LEFT JOIN clients c ON c.id = r.cliente_id
  LEFT JOIN trips   t ON t.id = r.viagem_id
  LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
`,Kt=`
  r.*, c.nome AS cliente_nome, t.numero AS viagem_numero,
  COALESCE(p.pago, 0) AS total_pago,
  ROUND(r.valor - COALESCE(p.pago, 0), 2) AS saldo
`;function Ge(e){let a=s(),o=a.prepare(`SELECT r.valor, COALESCE(SUM(p.valor), 0) AS pago
       FROM revenues r LEFT JOIN payments p ON p.receita_id = r.id
       WHERE r.id = ? GROUP BY r.id`).get(e);if(!o)throw new d("Receita n\xE3o encontrada.");let t=o.pago>=o.valor-.01&&o.valor>0?"PAGO":o.pago>0?"PARCIAL":"PENDENTE";return a.prepare("UPDATE revenues SET estado = ?, updated_at = ? WHERE id = ?").run(t,p(),e),t}function Yt(e){let a=["r.eliminado = 0"],o={};return f(a,o,"r.cliente_id","cliente_id",e.cliente_id),f(a,o,"r.estado","estado",e.estado),f(a,o,"r.viagem_id","viagem_id",e.viagem_id),q(a,o,"r.data",e.inicio,e.fim),D(s(),e,{origem:jt,colunas:Kt,colunasPesquisa:["r.descricao","r.referencia","c.nome","t.numero"],condicoes:a,parametros:o,ordenacaoPermitida:["r.data","r.valor","r.estado","r.created_at"],ordenacaoOmissao:"r.data"})}function de(e){let a=s().prepare(`SELECT ${Kt} ${jt} WHERE r.id = ?`).get(e);if(!a)throw new d("Receita n\xE3o encontrada.");return a}function Jt(e){return{data:W(e.data,"data","A data"),cliente_id:h(e.cliente_id,"cliente_id","O cliente"),viagem_id:h(e.viagem_id,"viagem_id","A viagem"),descricao:C(e.descricao,"descricao","A descri\xE7\xE3o",300),valor:I(e.valor,"valor","O valor"),metodo_pagamento:ge(e.metodo_pagamento,_e,"metodo_pagamento","O m\xE9todo de pagamento"),referencia:A(e.referencia,80),notas:A(e.notas,1e3)}}function Zt(e,a,o=0){let t=Jt(a),i=p(),r=s().prepare(`INSERT INTO revenues (data, cliente_id, viagem_id, descricao, valor, metodo_pagamento, estado,
         referencia, notas, demo, eliminado, created_at, updated_at)
       VALUES (@data, @cliente_id, @viagem_id, @descricao, @valor, @metodo_pagamento, 'PENDENTE',
         @referencia, @notas, @demo, 0, @created_at, @updated_at)`).run({...t,demo:o,created_at:i,updated_at:i}),n=Number(r.lastInsertRowid);return Ge(n),E(e,"CRIAR","revenues",n,`${t.descricao} ${t.valor}`),de(n)}function Qt(e,a,o){let t=de(a),i=Jt({...t,...o});if(i.valor<t.total_pago-.01)throw new d(`O valor n\xE3o pode ser inferior ao j\xE1 recebido (${t.total_pago.toLocaleString("pt-PT")}).`,{campo:"valor"});return s().prepare(`UPDATE revenues SET data=@data, cliente_id=@cliente_id, viagem_id=@viagem_id, descricao=@descricao,
        valor=@valor, metodo_pagamento=@metodo_pagamento, referencia=@referencia, notas=@notas, updated_at=@updated_at
       WHERE id=@id`).run({...i,id:a,updated_at:p()}),Ge(a),E(e,"ACTUALIZAR","revenues",a),de(a)}function ei(e,a){if(de(a).total_pago>0)throw new d("Esta receita j\xE1 tem pagamentos registados. Remova os pagamentos primeiro.");s().prepare("UPDATE revenues SET eliminado = 1, updated_at = ? WHERE id = ?").run(p(),a),E(e,"ELIMINAR","revenues",a)}function oi(e){let a=["r.eliminado = 0"],o={};return f(a,o,"p.receita_id","receita_id",e.receita_id),f(a,o,"r.cliente_id","cliente_id",e.cliente_id),q(a,o,"p.data",e.inicio,e.fim),D(s(),e,{origem:`FROM payments p
             JOIN revenues r ON r.id = p.receita_id
             LEFT JOIN clients c ON c.id = r.cliente_id`,colunas:"p.*, c.nome AS cliente_nome, r.descricao AS receita_descricao",colunasPesquisa:["p.referencia","r.descricao","c.nome"],condicoes:a,parametros:o,ordenacaoPermitida:["p.data","p.valor","p.created_at"],ordenacaoOmissao:"p.data"})}function ai(e){return s().prepare("SELECT * FROM payments WHERE receita_id = ? ORDER BY data DESC, id DESC").all(e)}function Eo(e,a,o=0){let t=Number(a.receita_id),i=de(t),r=W(a.data,"data","A data"),n=N(I(a.valor,"valor","O valor"));if(n<=0)throw new d("O valor do pagamento deve ser maior que zero.",{campo:"valor"});let m=N(i.valor-i.total_pago);if(n>m+.01)throw new d(`O pagamento excede o saldo em d\xEDvida (${m.toLocaleString("pt-PT")}).`,{campo:"valor"});let g=s();return g.transaction(()=>{g.prepare(`INSERT INTO payments (receita_id, data, valor, metodo_pagamento, referencia, notas, demo, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(t,r,n,ge(a.metodo_pagamento,_e,"metodo_pagamento","O m\xE9todo de pagamento"),A(a.referencia,80),A(a.notas,500),o,p()),Ge(t)})(),E(e,"PAGAMENTO","revenues",t,String(n)),de(t)}function ti(e,a){let o=s(),t=o.prepare("SELECT receita_id FROM payments WHERE id = ?").get(a);if(!t)throw new d("Pagamento n\xE3o encontrado.");o.transaction(()=>{o.prepare("DELETE FROM payments WHERE id = ?").run(a),Ge(t.receita_id)})(),E(e,"ELIMINAR","payments",a)}function ii(e,a){let o=s();if(o.prepare("SELECT id FROM revenues WHERE viagem_id = ? AND eliminado = 0").get(a.id)||a.preco<=0)return;let i=p(),r=o.prepare(`INSERT INTO revenues (data, cliente_id, viagem_id, descricao, valor, metodo_pagamento, estado,
         referencia, notas, demo, eliminado, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NULL, 'PENDENTE', ?, NULL, ?, 0, ?, ?)`).run(a.data,a.cliente_id,a.id,`Viagem ${a.numero}`,a.preco,a.numero,a.demo,i,i),n=Number(r.lastInsertRowid);a.adiantamento>0&&o.prepare(`INSERT INTO payments (receita_id, data, valor, metodo_pagamento, referencia, notas, demo, created_at)
       VALUES (?, ?, ?, NULL, ?, 'Adiantamento da viagem', ?, ?)`).run(n,a.data,Math.min(a.adiantamento,a.preco),a.numero,a.demo,i),Ge(n),E(e,"CRIAR","revenues",n,`autom\xE1tica da viagem ${a.numero}`)}function Qo(e,a){return s().prepare("SELECT COALESCE(SUM(valor),0) AS total FROM revenues WHERE eliminado = 0 AND data BETWEEN ? AND ?").get(e,a).total}function ea(){return s().prepare(`SELECT COALESCE(SUM(r.valor - COALESCE(p.pago,0)), 0) AS total
       FROM revenues r
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.eliminado = 0 AND r.estado <> 'PAGO'`).get().total}var vr=["matricula","marca","modelo","ano","quilometragem","estado","created_at"];function ri(e){let a=["eliminado = 0"],o={};return f(a,o,"estado","estado",e.estado),f(a,o,"tipo","tipo",e.tipo),f(a,o,"tipo_combustivel","combustivel",e.combustivel),D(s(),e,{origem:"vehicles",colunas:"*",colunasPesquisa:["matricula","marca","modelo","chassis","notas"],condicoes:a,parametros:o,ordenacaoPermitida:vr,ordenacaoOmissao:"matricula"})}function ni(){return s().prepare(`SELECT id, matricula, marca, modelo, estado, quilometragem FROM vehicles
       WHERE eliminado = 0 ORDER BY matricula`).all()}function ue(e){let a=s().prepare("SELECT * FROM vehicles WHERE id = ?").get(e);if(!a)throw new d("Ve\xEDculo n\xE3o encontrado.");return a}function si(e){return{matricula:Ca(e.matricula),marca:C(e.marca,"marca","A marca",60),modelo:C(e.modelo,"modelo","O modelo",60),ano:h(e.ano,"ano","O ano"),tipo:M(e.tipo,Ha,"tipo","O tipo","CAMIAO"),cor:A(e.cor,40),chassis:A(e.chassis,60),quilometragem:I(e.quilometragem??0,"quilometragem","A quilometragem"),capacidade_carga:k(e.capacidade_carga,"capacidade_carga","A capacidade de carga"),capacidade_passageiros:h(e.capacidade_passageiros,"capacidade_passageiros","A capacidade de passageiros"),tipo_combustivel:M(e.tipo_combustivel,Va,"tipo_combustivel","O tipo de combust\xEDvel","DIESEL"),consumo_medio:k(e.consumo_medio,"consumo_medio","O consumo m\xE9dio"),estado:M(e.estado,ka,"estado","O estado","DISPONIVEL"),notas:A(e.notas,1e3)}}function ci(e,a){let o=s().prepare("SELECT id, eliminado FROM vehicles WHERE matricula = ? COLLATE NOCASE").get(e);if(!(!o||o.id===a))throw new d(o.eliminado?"J\xE1 existe um ve\xEDculo eliminado com essa matr\xEDcula. Restaure-o em vez de criar outro.":"J\xE1 existe um ve\xEDculo com essa matr\xEDcula.",{campo:"matricula"})}function xe(e,a,o=0){let t=si(a);ci(t.matricula);let i=p(),r=s().prepare(`INSERT INTO vehicles (matricula, marca, modelo, ano, tipo, cor, chassis, quilometragem,
         capacidade_carga, capacidade_passageiros, tipo_combustivel, consumo_medio, estado, notas,
         demo, eliminado, created_at, updated_at)
       VALUES (@matricula, @marca, @modelo, @ano, @tipo, @cor, @chassis, @quilometragem,
         @capacidade_carga, @capacidade_passageiros, @tipo_combustivel, @consumo_medio, @estado, @notas,
         @demo, 0, @created_at, @updated_at)`).run({...t,demo:o,created_at:i,updated_at:i});return E(e,"CRIAR","vehicles",Number(r.lastInsertRowid),t.matricula),ue(Number(r.lastInsertRowid))}function di(e,a,o){let t=ue(a),i=si({...t,...o});if(ci(i.matricula,a),i.quilometragem<t.quilometragem)throw new d(`A quilometragem n\xE3o pode ser inferior a actual (${t.quilometragem.toLocaleString("pt-PT")} km).`,{campo:"quilometragem"});return s().prepare(`UPDATE vehicles SET matricula=@matricula, marca=@marca, modelo=@modelo, ano=@ano, tipo=@tipo,
        cor=@cor, chassis=@chassis, quilometragem=@quilometragem, capacidade_carga=@capacidade_carga,
        capacidade_passageiros=@capacidade_passageiros, tipo_combustivel=@tipo_combustivel,
        consumo_medio=@consumo_medio, estado=@estado, notas=@notas, updated_at=@updated_at
       WHERE id=@id`).run({...i,id:a,updated_at:p()}),E(e,"ACTUALIZAR","vehicles",a,i.matricula),ue(a)}function ui(e,a){let o=ue(a);if(s().prepare(`SELECT COUNT(*) AS total FROM trips
       WHERE veiculo_id = ? AND eliminado = 0 AND estado IN ('PLANEADA','EM_ANDAMENTO')`).get(a).total>0)throw new d("Este ve\xEDculo tem viagens planeadas ou em andamento. Conclua ou cancele essas viagens primeiro.");s().prepare("UPDATE vehicles SET eliminado = 1, estado = ?, updated_at = ? WHERE id = ?").run("INACTIVO",p(),a),E(e,"ELIMINAR","vehicles",a,o.matricula)}function mi(e,a){return s().prepare("UPDATE vehicles SET eliminado = 0, estado = 'DISPONIVEL', updated_at = ? WHERE id = ?").run(p(),a),E(e,"RESTAURAR","vehicles",a),ue(a)}function Pe(e){let a=e?.inicio??"0000-01-01",o=e?.fim??"9999-12-31";return s().prepare(`SELECT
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
       ORDER BY v.matricula`).all({inicio:a,fim:o}).map(i=>{let r=i.custo_combustivel+i.custo_manutencao+i.outras_despesas,n=i.receita-r;return{...i,custo_total:r,lucro:n,margem:i.receita>0?n/i.receita*100:0,receita_por_km:i.km_percorridos>0?i.receita/i.km_percorridos:null,custo_por_km:i.km_percorridos>0?r/i.km_percorridos:null}})}function li(e){let a=s(),o=ue(e),t=a.prepare(`SELECT d.id, d.nome FROM vehicle_assignments a
       JOIN drivers d ON d.id = a.motorista_id
       WHERE a.veiculo_id = ? AND a.activo = 1
       ORDER BY a.inicio DESC LIMIT 1`).get(e),i=a.prepare("SELECT * FROM trips WHERE veiculo_id = ? AND eliminado = 0 ORDER BY data DESC LIMIT 100").all(e),r=a.prepare("SELECT * FROM fuel_records WHERE veiculo_id = ? AND eliminado = 0 ORDER BY data DESC LIMIT 100").all(e),n=a.prepare("SELECT * FROM maintenance_records WHERE veiculo_id = ? AND eliminado = 0 ORDER BY data DESC LIMIT 100").all(e),m=a.prepare(`SELECT COUNT(*) AS total FROM documents
       WHERE entidade = 'VEICULO' AND entidade_id = ? AND eliminado = 0
         AND validade IS NOT NULL AND validade <= date(?, '+30 days')`).get(e,R()),g=Pe().find(_=>_.veiculo_id===e)??{veiculo_id:e,matricula:o.matricula,descricao:`${o.marca} ${o.modelo}`,estado:o.estado,receita:0,custo_combustivel:0,custo_manutencao:0,outras_despesas:0,custo_total:0,lucro:0,margem:0,km_percorridos:0,receita_por_km:null,custo_por_km:null,viagens:0};return{veiculo:o,motorista_actual:t??null,viagens:i,combustivel:r,manutencoes:n,rentabilidade:g,documentos_a_vencer:m.total}}var oa=`
  FROM trips t
  LEFT JOIN clients  c ON c.id = t.cliente_id
  LEFT JOIN vehicles v ON v.id = t.veiculo_id
  LEFT JOIN drivers  m ON m.id = t.motorista_id
  LEFT JOIN (
    SELECT viagem_id, SUM(valor) AS despesas FROM expenses
    WHERE eliminado = 0 AND viagem_id IS NOT NULL GROUP BY viagem_id
  ) d ON d.viagem_id = t.id
`,aa=`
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
`;function ta(e,a,o,t,i){let r=s(),n=t??o,m={veiculo:null,motorista:null},g=_=>`
    SELECT numero, data, COALESCE(data_fim, data) AS fim FROM trips
    WHERE ${_} = :id
      AND eliminado = 0
      AND estado IN ('PLANEADA','EM_ANDAMENTO')
      AND (:excluir IS NULL OR id <> :excluir)
      AND date(data) <= date(:fim)
      AND date(COALESCE(data_fim, data)) >= date(:inicio)
    LIMIT 1`;if(e){let _=r.prepare(g("veiculo_id")).get({id:e,inicio:o,fim:n,excluir:i??null});_&&(m.veiculo=_.numero)}if(a){let _=r.prepare(g("motorista_id")).get({id:a,inicio:o,fim:n,excluir:i??null});_&&(m.motorista=_.numero)}return m}function go(e,a,o,t,i){let r=ta(e,a,o,t,i);if(r.veiculo)throw new d(`Este ve\xEDculo j\xE1 est\xE1 afecto \xE0 viagem ${r.veiculo} nesse per\xEDodo.`,{campo:"veiculo_id"});if(r.motorista)throw new d(`Este motorista j\xE1 est\xE1 afecto \xE0 viagem ${r.motorista} nesse per\xEDodo.`,{campo:"motorista_id"})}function pi(e){let a=["t.eliminado = 0"],o={};return f(a,o,"t.estado","estado",e.estado),f(a,o,"t.veiculo_id","veiculo_id",e.veiculo_id),f(a,o,"t.motorista_id","motorista_id",e.motorista_id),f(a,o,"t.cliente_id","cliente_id",e.cliente_id),q(a,o,"t.data",e.inicio,e.fim),D(s(),e,{origem:oa,colunas:aa,colunasPesquisa:["t.numero","t.origem","t.destino","t.carga","c.nome","v.matricula","m.nome"],condicoes:a,parametros:o,ordenacaoPermitida:["t.data","t.numero","t.preco","t.estado","t.created_at"],ordenacaoOmissao:"t.data"})}function P(e){let a=s().prepare(`SELECT ${aa} ${oa} WHERE t.id = ?`).get(e);if(!a)throw new d("Viagem n\xE3o encontrada.");return a}function Ei(e){let a=W(e.data,"data","A data"),o=j(e.data_fim,"data_fim","A data de regresso");if(o&&o<a)throw new d("A data de regresso n\xE3o pode ser anterior a data de partida.",{campo:"data_fim"});let t=k(e.km_inicial,"km_inicial","A quilometragem inicial"),i=k(e.km_final,"km_final","A quilometragem final");if(t!==null&&i!==null&&i<t)throw new d("A quilometragem final n\xE3o pode ser inferior a inicial.",{campo:"km_final"});let r=I(e.preco??0,"preco","O pre\xE7o da viagem"),n=I(e.adiantamento??0,"adiantamento","O adiantamento");if(n>r)throw new d("O adiantamento n\xE3o pode ser superior ao pre\xE7o da viagem.",{campo:"adiantamento"});return{data:a,data_fim:o,cliente_id:h(e.cliente_id,"cliente_id","O cliente"),veiculo_id:h(e.veiculo_id,"veiculo_id","O ve\xEDculo"),motorista_id:h(e.motorista_id,"motorista_id","O motorista"),origem:C(e.origem,"origem","A origem",120),destino:C(e.destino,"destino","O destino",120),carga:A(e.carga,200),peso_carga:k(e.peso_carga,"peso_carga","O peso da carga"),distancia:k(e.distancia,"distancia","A dist\xE2ncia"),km_inicial:t,km_final:i,preco:N(r),adiantamento:N(n),estado:M(e.estado,Ba,"estado","O estado","PLANEADA"),notas:A(e.notas,1e3)}}function _o(e,a,o=0){let t=Ei(a),i=s(),r=i.transaction(()=>{go(t.veiculo_id,t.motorista_id,t.data,t.data_fim,null);let g=typeof a.numero=="string"&&a.numero.trim()?a.numero.trim():Ia(),_=p(),v=i.prepare(`INSERT INTO trips (numero, data, data_fim, cliente_id, veiculo_id, motorista_id, origem, destino,
           carga, peso_carga, distancia, km_inicial, km_final, preco, adiantamento, estado, notas,
           demo, eliminado, created_at, updated_at)
         VALUES (@numero, @data, @data_fim, @cliente_id, @veiculo_id, @motorista_id, @origem, @destino,
           @carga, @peso_carga, @distancia, @km_inicial, @km_final, @preco, @adiantamento, @estado, @notas,
           @demo, 0, @created_at, @updated_at)`).run({...t,numero:g,demo:o,created_at:_,updated_at:_}),T=Number(v.lastInsertRowid);return t.estado==="EM_ANDAMENTO"&&Ai(T,t.veiculo_id,t.motorista_id,o),{id:T,numero:g}}),{id:n,numero:m}=r();return E(e,"CRIAR","trips",n,m),P(n)}function gi(e,a,o){let t=P(a);t.estado==="CONCLUIDA"&&o.estado===void 0&&E(e,"ACTUALIZAR_CONCLUIDA","trips",a,t.numero);let i=Ei({...t,...o}),r=s();return r.transaction(()=>{(i.estado==="PLANEADA"||i.estado==="EM_ANDAMENTO")&&go(i.veiculo_id,i.motorista_id,i.data,i.data_fim,a),r.prepare(`UPDATE trips SET data=@data, data_fim=@data_fim, cliente_id=@cliente_id, veiculo_id=@veiculo_id,
        motorista_id=@motorista_id, origem=@origem, destino=@destino, carga=@carga, peso_carga=@peso_carga,
        distancia=@distancia, km_inicial=@km_inicial, km_final=@km_final, preco=@preco,
        adiantamento=@adiantamento, estado=@estado, notas=@notas, updated_at=@updated_at
       WHERE id=@id`).run({...i,id:a,updated_at:p()})})(),E(e,"ACTUALIZAR","trips",a,t.numero),P(a)}function _i(e,a){let o=P(a),t=s();t.transaction(()=>{t.prepare("UPDATE trips SET eliminado = 1, updated_at = ? WHERE id = ?").run(p(),a),t.prepare("UPDATE vehicle_assignments SET activo = 0, fim = ? WHERE viagem_id = ?").run(R(),a),o.veiculo_id&&o.estado==="EM_ANDAMENTO"&&t.prepare("UPDATE vehicles SET estado = 'DISPONIVEL', updated_at = ? WHERE id = ? AND estado = 'EM_VIAGEM'").run(p(),o.veiculo_id)})(),E(e,"ELIMINAR","trips",a,o.numero)}function Ai(e,a,o,t){let i=s();a&&i.prepare("UPDATE vehicles SET estado = 'EM_VIAGEM', updated_at = ? WHERE id = ? AND estado <> 'MANUTENCAO'").run(p(),a),a&&o&&(i.prepare("SELECT 1 FROM vehicle_assignments WHERE viagem_id = ? AND activo = 1").get(e)||i.prepare(`INSERT INTO vehicle_assignments (veiculo_id, motorista_id, viagem_id, inicio, fim, activo, demo, created_at)
         VALUES (?, ?, ?, ?, NULL, 1, ?, ?)`).run(a,o,e,R(),t,p()))}function ze(e,a,o){let t=P(a);if(t.estado!=="PLANEADA")throw new d("S\xF3 \xE9 poss\xEDvel iniciar uma viagem que esteja planeada.");if(!t.veiculo_id||!t.motorista_id)throw new d("Atribua um ve\xEDculo e um motorista antes de iniciar a viagem.");let i=s(),r=o===void 0||o===""?t.km_inicial:I(o,"km_inicial","A quilometragem inicial");return i.transaction(()=>{go(t.veiculo_id,t.motorista_id,t.data,t.data_fim,a),i.prepare("UPDATE trips SET estado = 'EM_ANDAMENTO', km_inicial = ?, updated_at = ? WHERE id = ?").run(r,p(),a),Ai(a,t.veiculo_id,t.motorista_id,t.demo)})(),E(e,"INICIAR","trips",a,t.numero),P(a)}function Ao(e,a,o={}){let t=P(a);if(t.estado==="CONCLUIDA")throw new d("Esta viagem j\xE1 est\xE1 conclu\xEDda.");if(t.estado==="CANCELADA")throw new d("N\xE3o \xE9 poss\xEDvel concluir uma viagem cancelada.");let i=o.preco===void 0?t.preco:N(I(o.preco,"preco","O pre\xE7o da viagem"));if(i<=0)throw new d("Indique o pre\xE7o da viagem antes de concluir.",{campo:"preco"});let r=o.km_final===void 0||o.km_final===""?t.km_final:I(o.km_final,"km_final","A quilometragem final");if(r===null)throw new d("Indique a quilometragem final para concluir a viagem.",{campo:"km_final"});if(t.km_inicial!==null&&r<t.km_inicial)throw new d("A quilometragem final n\xE3o pode ser inferior a inicial.",{campo:"km_final"});let n=o.data_fim===void 0||o.data_fim===""?t.data_fim??R():W(o.data_fim,"data_fim","A data de regresso"),m=s();return m.transaction(()=>{m.prepare("UPDATE trips SET estado = 'CONCLUIDA', km_final = ?, data_fim = ?, preco = ?, updated_at = ? WHERE id = ?").run(r,n,i,p(),a),t.veiculo_id&&(m.prepare("UPDATE vehicles SET quilometragem = MAX(quilometragem, ?), updated_at = ? WHERE id = ?").run(r,p(),t.veiculo_id),m.prepare("UPDATE vehicles SET estado = 'DISPONIVEL', updated_at = ? WHERE id = ? AND estado = 'EM_VIAGEM'").run(p(),t.veiculo_id)),m.prepare("UPDATE vehicle_assignments SET activo = 0, fim = ? WHERE viagem_id = ? AND activo = 1").run(n,a),o.criar_receita!==!1&&ii(e,{id:a,numero:t.numero,cliente_id:t.cliente_id,preco:i,adiantamento:t.adiantamento,data:n,demo:t.demo})})(),E(e,"CONCLUIR","trips",a,t.numero),P(a)}function Ni(e,a,o){let t=P(a);if(t.estado==="CONCLUIDA")throw new d("N\xE3o \xE9 poss\xEDvel cancelar uma viagem j\xE1 conclu\xEDda.");let i=s();return i.transaction(()=>{let n=A(o,500);i.prepare("UPDATE trips SET estado = 'CANCELADA', notas = COALESCE(?, notas), updated_at = ? WHERE id = ?").run(n?`${t.notas?`${t.notas}
`:""}Cancelada: ${n}`:null,p(),a),t.veiculo_id&&i.prepare("UPDATE vehicles SET estado = 'DISPONIVEL', updated_at = ? WHERE id = ? AND estado = 'EM_VIAGEM'").run(p(),t.veiculo_id),i.prepare("UPDATE vehicle_assignments SET activo = 0, fim = ? WHERE viagem_id = ? AND activo = 1").run(R(),a)})(),E(e,"CANCELAR","trips",a,t.numero),P(a)}function ia(e){return s().prepare(`SELECT id, viagem_id, categoria, descricao, valor, data, documento, origem, origem_id, created_at, updated_at
       FROM expenses WHERE viagem_id = ? AND eliminado = 0
       ORDER BY data DESC, id DESC`).all(e)}function ve(e,a,o){let t=P(a),i=M(o.categoria,$a,"categoria","A categoria"),r=N(I(o.valor,"valor","O valor")),n=W(o.data??t.data,"data","A data"),m=A(o.descricao,300),g=A(o.documento,80),_=s();return _.transaction(()=>{let T=p(),S=_.prepare(`INSERT INTO trip_expenses (viagem_id, categoria, descricao, valor, data, documento, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(a,i,m,r,n,g,T,T);Ne({origem:"VIAGEM",origem_id:Number(S.lastInsertRowid),data:n,categoria:i,descricao:m??`Despesa da viagem ${t.numero}`,valor:r,veiculo_id:t.veiculo_id,motorista_id:t.motorista_id,viagem_id:a,documento:g,demo:t.demo})})(),E(e,"DESPESA_VIAGEM","trips",a,`${i} ${r}`),P(a)}function Ti(e,a){let o=s(),t=o.prepare("SELECT viagem_id FROM trip_expenses WHERE id = ?").get(a);if(!t)throw new d("Despesa n\xE3o encontrada.");return o.transaction(()=>{o.prepare("DELETE FROM trip_expenses WHERE id = ?").run(a),Te("VIAGEM",a)})(),E(e,"ELIMINAR","trip_expenses",a),P(t.viagem_id)}function No(e,a){return s().prepare(`SELECT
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
       ORDER BY t.data DESC`).all(e,a).map(t=>{let i=N(t.receita-t.total_despesas);return{...t,lucro:i,margem:t.receita>0?N(i/t.receita*100):0}})}function fi(){return s().prepare(`SELECT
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
                  ELSE 3 END, v.matricula`).all()}function Oi(e,a,o,t){let i=P(a);if(i.estado==="CONCLUIDA"||i.estado==="CANCELADA")throw new d("N\xE3o \xE9 poss\xEDvel alterar recursos de uma viagem conclu\xEDda ou cancelada.");return go(o,t,i.data,i.data_fim,a),s().prepare("UPDATE trips SET veiculo_id = ?, motorista_id = ?, updated_at = ? WHERE id = ?").run(o,t,p(),a),E(e,"ATRIBUIR","trips",a,i.numero),P(a)}function vi(e=8){return s().prepare(`SELECT ${aa} ${oa} WHERE t.eliminado = 0 ORDER BY t.data DESC, t.id DESC LIMIT ?`).all(e)}function Si(){return s().prepare("SELECT id, numero, origem, destino, data FROM trips WHERE eliminado = 0 ORDER BY data DESC LIMIT 300").all()}var Li=["payments","revenues","expenses","trip_expenses","fuel_records","maintenance_items","maintenance_records","vehicle_assignments","documents","trips","clients","suppliers","drivers","vehicles"];function To(){let e=s();for(let a of["vehicles","drivers","clients","trips"])if(e.prepare(`SELECT COUNT(*) AS total FROM ${a} WHERE demo = 1`).get().total>0)return!0;return!1}function Xe(){let e=s(),a={};for(let o of Li)try{let t=e.prepare(`SELECT COUNT(*) AS total FROM ${o} WHERE demo = 1`).get();t.total>0&&(a[o]=t.total)}catch{}return a}function bi(e){let a=s(),o=Xe();return a.transaction(()=>{a.prepare("DELETE FROM maintenance_items WHERE manutencao_id IN (SELECT id FROM maintenance_records WHERE demo = 1)").run(),a.prepare("DELETE FROM trip_expenses WHERE viagem_id IN (SELECT id FROM trips WHERE demo = 1)").run();for(let i of Li)i==="maintenance_items"||i==="trip_expenses"||a.prepare(`DELETE FROM ${i} WHERE demo = 1`).run()})(),E(e,"REMOVER_DEMO","sistema",null,JSON.stringify(o)),x("INFO","Dados de demonstra\xE7\xE3o removidos."),o}var Ri=[{v:0,cliente:0,origem:"Maputo",destino:"Beira",km:1190,preco:185e3,carga:"Cimento a granel",peso:28e3,inicio:-100,duracao:3,estado:"CONCLUIDA"},{v:1,cliente:1,origem:"Beira",destino:"Tete",km:590,preco:98e3,carga:"Material de constru\xE7\xE3o",peso:22e3,inicio:-92,duracao:2,estado:"CONCLUIDA",adiantamento:.4},{v:2,cliente:4,origem:"Maputo",destino:"Xai-Xai",km:210,preco:18500,carga:"Mercadoria diversa",peso:1100,inicio:-84,duracao:1,estado:"CONCLUIDA"},{v:0,cliente:3,origem:"Maputo",destino:"Nampula",km:2050,preco:31e4,carga:"Bens alimentares",peso:29e3,inicio:-70,duracao:4,estado:"CONCLUIDA",adiantamento:.5,factorCombustivel:1.6},{v:1,cliente:0,origem:"Maputo",destino:"Inhambane",km:470,preco:78e3,carga:"Cimento ensacado",peso:24e3,inicio:-55,duracao:2,estado:"CONCLUIDA",multa:{valor:2500,descricao:"Multa por excesso de peso"}},{v:2,cliente:1,origem:"Beira",destino:"Chimoio",km:200,preco:16e3,carga:"Encomendas",peso:900,inicio:-40,duracao:1,estado:"CONCLUIDA"},{v:0,cliente:2,origem:"Nampula",destino:"Lichinga",km:700,preco:125e3,carga:"Fertilizantes",peso:26e3,inicio:-30,duracao:2,estado:"CONCLUIDA"},{v:1,cliente:4,origem:"Maputo",destino:"Beira",km:1190,preco:185e3,carga:"Var\xE3o de a\xE7o",peso:25e3,inicio:-9,duracao:3,estado:"CONCLUIDA",adiantamento:.3},{v:0,cliente:3,origem:"Tete",destino:"Maputo",km:1550,preco:24e4,carga:"Carv\xE3o ensacado",peso:29e3,inicio:-2,duracao:3,estado:"EM_ANDAMENTO",adiantamento:.4},{v:2,cliente:2,origem:"Maputo",destino:"Maxixe",km:450,preco:32e3,carga:"Equipamento agr\xEDcola",peso:1150,inicio:2,duracao:2,estado:"PLANEADA"}],Ci=82.5;function ra(e){if(To())return Xe();let a=R(),o=n=>be(a,n),t=1;s().transaction(()=>{let n=[xe(e,{matricula:"AAA-123-MC",marca:"Scania",modelo:"R440",ano:2018,tipo:"CAMIAO_ARTICULADO",cor:"Branco",chassis:"DEMO9X1TR440A2018",quilometragem:396800,capacidade_carga:3e4,tipo_combustivel:"DIESEL",consumo_medio:2.8,estado:"DISPONIVEL",notas:"Registo de demonstra\xE7\xE3o."},t),xe(e,{matricula:"ABC-456-MP",marca:"Mercedes-Benz",modelo:"Actros 2645",ano:2020,tipo:"CAMIAO",cor:"Azul",chassis:"DEMO7K2ACT2645B20",quilometragem:226300,capacidade_carga:25e3,tipo_combustivel:"DIESEL",consumo_medio:3.1,estado:"DISPONIVEL",notas:"Registo de demonstra\xE7\xE3o."},t),xe(e,{matricula:"ADE-789-MC",marca:"Toyota",modelo:"Hiace",ano:2019,tipo:"CARRINHA",cor:"Prata",chassis:"DEMO3H4HIACE2019C",quilometragem:151200,capacidade_carga:1200,capacidade_passageiros:3,tipo_combustivel:"DIESEL",consumo_medio:9.5,estado:"DISPONIVEL",notas:"Registo de demonstra\xE7\xE3o."},t)],m=[Oe(e,{nome:"Joaquim Manuel Chissano",bi:"110100234567B",nuit:"100234567",telefone:"84 512 3344",data_nascimento:"1985-04-12",numero_carta:"MZ-0234-567",categoria_carta:"C+E",validade_carta:o(240),endereco:"Bairro Central, Maputo",data_contratacao:"2019-03-01",salario:32e3,estado:"ACTIVO",notas:"Registo de demonstra\xE7\xE3o."},t),Oe(e,{nome:"Armando Sitoe",bi:"110100987654A",nuit:"100987654",telefone:"82 447 8890",data_nascimento:"1990-09-23",numero_carta:"MZ-0987-654",categoria_carta:"C+E",validade_carta:o(18),endereco:"Matola, Maputo Prov\xEDncia",data_contratacao:"2021-06-15",salario:28500,estado:"ACTIVO",notas:"Registo de demonstra\xE7\xE3o."},t),Oe(e,{nome:"Carlos Alberto Nhamirre",bi:"110100445566C",nuit:"100445566",telefone:"87 233 1120",data_nascimento:"1982-01-30",numero_carta:"MZ-0445-566",categoria_carta:"C",validade_carta:o(520),endereco:"Beira, Sofala",data_contratacao:"2018-11-20",salario:3e4,estado:"ACTIVO",notas:"Registo de demonstra\xE7\xE3o."},t),Oe(e,{nome:"Fernando Machava",bi:"110100778899D",nuit:"100778899",telefone:"84 909 2210",data_nascimento:"1993-07-08",numero_carta:"MZ-0778-899",categoria_carta:"B",validade_carta:o(-12),endereco:"Nampula",data_contratacao:"2022-02-01",salario:24e3,estado:"FERIAS",notas:"Registo de demonstra\xE7\xE3o."},t)],g=[ne(e,{nome:"Cimentos de Mo\xE7ambique, SA",nuit:"400112233",contacto:"Eng. Rui Baptista",telefone:"21 400 110",email:"logistica@cimentosdemz.co.mz",cidade:"Matola",provincia:"Maputo Prov\xEDncia",notas:"Registo de demonstra\xE7\xE3o."},t),ne(e,{nome:"Distribuidora Zambeze, Lda",nuit:"400556677",contacto:"Sra. Ana Cumbe",telefone:"82 330 4455",email:"geral@zambezedist.co.mz",cidade:"Beira",provincia:"Sofala",notas:"Registo de demonstra\xE7\xE3o."},t),ne(e,{nome:"Agro Niassa, Lda",nuit:"400889900",contacto:"Sr. Paulo Matola",telefone:"86 771 2233",cidade:"Lichinga",provincia:"Niassa",notas:"Registo de demonstra\xE7\xE3o."},t),ne(e,{nome:"Mercado Grossista Nampula",nuit:"400223344",contacto:"Sr. Ibrahimo Sale",telefone:"84 220 9911",cidade:"Nampula",provincia:"Nampula",notas:"Registo de demonstra\xE7\xE3o."},t),ne(e,{nome:"Construtora Limpopo, SA",nuit:"400667788",contacto:"Eng.a Marta Nhaca",telefone:"21 990 220",email:"obras@limpopo.co.mz",cidade:"Xai-Xai",provincia:"Gaza",notas:"Registo de demonstra\xE7\xE3o."},t)];Fe(e,{nome:"Petromoc",nuit:"400010101",telefone:"21 720 100",categoria:"Combust\xEDvel",notas:"Registo de demonstra\xE7\xE3o."},t);let _=Fe(e,{nome:"Oficina Central Maputo",nuit:"400020202",telefone:"21 310 455",categoria:"Manuten\xE7\xE3o",notas:"Registo de demonstra\xE7\xE3o."},t),v=[[0,"SEGURO","EMOSE-2026-0451",12],[0,"INSPECCAO","INS-2026-8891",95],[0,"LIVRETE","LIV-AAA123MC",900],[1,"SEGURO","EMOSE-2026-0777",140],[1,"INSPECCAO","INS-2026-9120",-5],[2,"SEGURO","HOLLARD-2026-311",26],[2,"MANIFESTO","MAN-2026-0088",5],[2,"INSPECCAO","INS-2026-4410",210]];for(let[l,y,$,Q]of v)mo(e,{entidade:"VEICULO",entidade_id:n[l].id,tipo:y,numero:$,emissao:o(Q-365),validade:o(Q),notas:"Registo de demonstra\xE7\xE3o."},t);let T=n.map(l=>l.quilometragem),S=n.map((l,y)=>({v:y,dia:-1e3,km:l.quilometragem})),b=(l,y)=>S.filter($=>$.v===l&&$.dia<=y).sort(($,Q)=>Q.dia-$.dia)[0]?.km??n[l].quilometragem,X=new Set,Co=[1.02,.97,1.04,1,.98,1.03,.99,1.01,1,1];[...Ri].sort((l,y)=>l.inicio-y.inicio).forEach((l,y)=>{let $=n[l.v],Q=$.consumo_medio??3,ke=o(l.inicio),Io=o(l.inicio+l.duracao);X.has(l.v)||(X.add(l.v),We(e,{data:o(l.inicio-1),veiculo_id:$.id,motorista_id:m[l.v].id,posto:`Petromoc ${l.origem}`,litros:l.v===2?60:380,preco_litro:Ci,odometro:T[l.v],metodo_pagamento:"DINHEIRO",recibo:`PTM-${7e3+l.v}`,notas:"Registo de demonstra\xE7\xE3o."},t));let te=_o(e,{data:ke,data_fim:Io,cliente_id:g[l.cliente].id,veiculo_id:$.id,motorista_id:m[l.v].id,origem:l.origem,destino:l.destino,carga:l.carga,peso_carga:l.peso,distancia:l.km,km_inicial:l.estado==="PLANEADA"?null:T[l.v],preco:l.preco,adiantamento:Math.round(l.preco*(l.adiantamento??0)),estado:"PLANEADA",notas:"Registo de demonstra\xE7\xE3o."},t);if(l.estado!=="PLANEADA"&&(l.km>200&&ve(e,te.id,{categoria:"PORTAGENS",descricao:"Portagens",valor:Math.round(l.km*3.5),data:ke}),ve(e,te.id,{categoria:"ALIMENTACAO",descricao:"Ajudas de custo do motorista",valor:750*l.duracao,data:ke}),l.duracao>1&&ve(e,te.id,{categoria:"ALOJAMENTO",descricao:"Pernoita",valor:1500*(l.duracao-1),data:o(l.inicio+1)}),l.multa&&ve(e,te.id,{categoria:"MULTAS",descricao:l.multa.descricao,valor:l.multa.valor,data:o(l.inicio+1)})),l.estado==="CONCLUIDA"){ze(e,te.id,T[l.v]);let Ve=T[l.v]+l.km+Math.round(l.km*.015);Ao(e,te.id,{km_final:Ve,data_fim:Io,preco:l.preco});let or=Math.round((Ve-T[l.v])/Q*(l.factorCombustivel??Co[y])*10)/10;We(e,{data:Io,veiculo_id:$.id,motorista_id:m[l.v].id,viagem_id:te.id,posto:`Petromoc ${l.destino}`,litros:or,preco_litro:Ci,odometro:Ve,metodo_pagamento:y%2===0?"DINHEIRO":"MPESA",recibo:`PTM-${8100+y}`,notas:"Registo de demonstra\xE7\xE3o."},t),T[l.v]=Ve,S.push({v:l.v,dia:l.inicio+l.duracao,km:Ve})}else l.estado==="EM_ANDAMENTO"&&ze(e,te.id,T[l.v])});let Ke=b(0,-45);fe(e,{veiculo_id:n[0].id,data:o(-45),odometro:Ke,tipo:"PREVENTIVA",descricao:"Revis\xE3o dos 400.000 km",oficina:"Oficina Central Maputo",mecanico:"Sr. Dias",custo_mao_obra:8500,proxima_data:o(135),proxima_km:Ke+15e3,estado:"CONCLUIDA",notas:"Registo de demonstra\xE7\xE3o.",itens:[{categoria:"OLEO",descricao:"\xD3leo motor 15W40 (20 L)",quantidade:2,custo_unitario:6200},{categoria:"FILTROS",descricao:"Kit de filtros (\xF3leo, ar, gas\xF3leo)",quantidade:1,custo_unitario:4300},{categoria:"TRAVOES",descricao:"Cal\xE7os de trav\xE3o dianteiros",quantidade:2,custo_unitario:3100}]},t);let Lo=b(2,-95);fe(e,{veiculo_id:n[2].id,data:o(-95),odometro:Lo,tipo:"PREVENTIVA",descricao:"Mudan\xE7a de \xF3leo e filtros",oficina:"Oficina Central Maputo",custo_pecas:3600,custo_mao_obra:1200,proxima_data:o(-5),proxima_km:Lo+5e3,estado:"CONCLUIDA",notas:"Registo de demonstra\xE7\xE3o."},t),fe(e,{veiculo_id:n[1].id,data:o(-2),odometro:b(1,-2),tipo:"CORRECTIVA",descricao:"Substitui\xE7\xE3o de embraiagem",oficina:"Oficina Central Maputo",mecanico:"Sr. Dias",custo_mao_obra:9e3,estado:"EM_ANDAMENTO",notas:"Registo de demonstra\xE7\xE3o.",itens:[{categoria:"CAIXA",descricao:"Kit de embraiagem",quantidade:1,custo_unitario:28500}]},t),fe(e,{veiculo_id:n[2].id,data:o(8),tipo:"PREVENTIVA",descricao:"Revis\xE3o peri\xF3dica (em atraso)",oficina:"Oficina Central Maputo",custo_pecas:3800,custo_mao_obra:1500,proxima_km:T[2]+1e4,estado:"AGENDADA",notas:"Registo de demonstra\xE7\xE3o."},t);let bo=[{categoria:"SALARIOS",descricao:"Sal\xE1rios do m\xEAs anterior",valor:114500,dia:-12},{categoria:"SEGUROS",descricao:"Pr\xE9mio trimestral do seguro da frota",valor:68e3,dia:-20},{categoria:"DOCUMENTACAO",descricao:"Renova\xE7\xE3o de licen\xE7as de transporte",valor:12500,dia:-38},{categoria:"PNEUS",descricao:"Quatro pneus 315/80 R22.5",valor:46e3,dia:-50,veiculo:0,fornecedor:!0},{categoria:"ADMINISTRATIVO",descricao:"Material de escrit\xF3rio e comunica\xE7\xF5es",valor:7800,dia:-6},{categoria:"IMPOSTOS",descricao:"Imposto de circula\xE7\xE3o",valor:22e3,dia:-70}];for(let l of bo)ro(e,{data:o(l.dia),categoria:l.categoria,descricao:l.descricao,valor:l.valor,veiculo_id:l.veiculo!==void 0?n[l.veiculo].id:null,fornecedor_id:l.fornecedor?_.id:null,metodo_pagamento:"TRANSFERENCIA",notas:"Registo de demonstra\xE7\xE3o."},t);let Do=s().prepare("SELECT id, data, valor FROM revenues WHERE demo = 1 AND estado <> 'PAGO' ORDER BY data").all();for(let l of Do){let y=s().prepare("SELECT r.valor - COALESCE((SELECT SUM(valor) FROM payments WHERE receita_id = r.id), 0) AS saldo FROM revenues r WHERE r.id = ?").get(l.id);if(y.saldo<=0)continue;let Q=l.data<o(-30)?y.saldo:l.data<o(-25)?Math.round(y.saldo/2):0;if(Q<=0)continue;let ke=be(l.data,14)>a?a:be(l.data,14);Eo(e,{receita_id:l.id,data:ke,valor:Q,metodo_pagamento:"TRANSFERENCIA",referencia:`TRF-${l.id.toString().padStart(5,"0")}`},t)}})();let r=Xe();return E(e,"CRIAR_DEMO","sistema",null,`${Ri.length} viagens`),x("INFO","Dados de demonstra\xE7\xE3o criados."),r}var Di=require("electron"),oe=require("node:fs"),Ii=require("node:os"),fo=require("node:path");function L(e){return e==null?"":String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function we(e){let a=String(e??"");if(!/^\d{4}-\d{2}-\d{2}/.test(a))return L(a);let[o,t,i]=a.slice(0,10).split("-");return`${i}/${t}/${o}`}function me(e){let a=Number(e);return Number.isFinite(a)?N(a).toLocaleString("pt-PT",{useGrouping:"always",minimumFractionDigits:2,maximumFractionDigits:2}):"--"}function le(e,a=0){let o=Number(e);return Number.isFinite(o)?o.toLocaleString("pt-PT",{useGrouping:"always",minimumFractionDigits:a,maximumFractionDigits:a}):"--"}function Sr(){let e=z();if(!e?.logotipo||!(0,oe.existsSync)(e.logotipo))return null;try{return`data:${(0,fo.extname)(e.logotipo).toLowerCase()===".png"?"image/png":"image/jpeg"};base64,${(0,oe.readFileSync)(e.logotipo).toString("base64")}`}catch{return null}}var hi=`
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
`;function Mi(e,a,o){let t=z(),i=Sr(),r=[t?.telefone,t?.email].filter(Boolean).map(L).join(" &middot; "),n=[t?.endereco,t?.cidade,t?.provincia].filter(Boolean).map(L).join(", ");return`
    <div class="cabecalho">
      <div class="empresa">
        ${i?`<img src="${i}" alt="">`:""}
        <div>
          <h1>${L(t?.nome??"TransLog MZ")}</h1>
          ${t?.nuit?`<p>NUIT: ${L(t.nuit)}</p>`:""}
          ${n?`<p>${n}</p>`:""}
          ${r?`<p>${r}</p>`:""}
        </div>
      </div>
      <div class="titulo">
        <h2>${L(e)}</h2>
        <p>${L(a)}</p>
        ${o?`<p>Per\xEDodo: ${we(o.inicio)} a ${we(o.fim)}</p>`:""}
        <p>Gerado em: ${new Date().toLocaleString("pt-PT")}</p>
      </div>
    </div>`}function Ui(){let e=z(),a=ba("rodape_impressao").trim();return`
    ${a?`<p style="margin-top:14px;font-size:9px;color:#48586a">${L(a).replace(/\r?\n/g,"<br>")}</p>`:""}
    <div class="rodape">
      <span>${L(e?.nome??"")} &middot; Documento gerado pelo TransLog MZ</span>
      <span>${new Date().toLocaleDateString("pt-PT")}</span>
    </div>`}function na(e){let a=i=>i==="texto"?"":' class="num"',o=(i,r)=>{switch(r){case"moeda":return me(i);case"numero":return le(i,0);case"inteiro":return le(i,0);case"percentagem":return`${le(i,1)} %`;case"data":return we(i);default:return L(i)}},t=e.linhas.length?`<table>
        <thead><tr>${e.colunas.map(i=>`<th${a(i.tipo)}>${L(i.titulo)}</th>`).join("")}</tr></thead>
        <tbody>
          ${e.linhas.map(i=>`<tr>${e.colunas.map(r=>{let n=i[r.chave],m=typeof n=="number"&&n<0&&(r.tipo==="moeda"||r.tipo==="percentagem");return`<td${a(r.tipo)}${m?' style="color:#b3261e"':""}>${o(n,r.tipo)}</td>`}).join("")}</tr>`).join("")}
        </tbody>
        ${Object.keys(e.totais).length?`<tfoot><tr>${e.colunas.map((i,r)=>{if(r===0)return"<td>TOTAL</td>";let n=e.totais[i.chave];return`<td${a(i.tipo)}>${n===void 0?"":o(n,i.tipo)}</td>`}).join("")}</tr></tfoot>`:""}
      </table>`:'<div class="vazio">N\xE3o existem dados para o per\xEDodo escolhido.</div>';return`<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>${L(e.titulo)}</title>
    <style>${hi}</style></head><body>
    ${Mi(e.titulo,e.subtitulo,e.periodo)}
    ${e.resumo.length?`<div class="resumo">${e.resumo.map(i=>`<div class="cartao"><span>${L(i.etiqueta)}</span><strong>${L(i.valor)}</strong></div>`).join("")}</div>`:""}
    ${t}
    ${Ui()}
    </body></html>`}function xi(e,a){let o=(r,n)=>`<tr><th style="width:32%;background:#f7f9fb;color:#55636f;text-transform:none;font-size:9.5px">${L(r)}</th><td>${n}</td></tr>`,t=a.reduce((r,n)=>r+n.valor,0),i=e.preco-t;return`<!doctype html><html lang="pt"><head><meta charset="utf-8"><title>Viagem ${L(e.numero)}</title>
    <style>${hi} @page { size: A4 portrait; margin: 14mm; }
      table.dados td, table.dados th { border: 1px solid #e6ebf0; padding: 6px; }
      h3 { font-size: 11px; margin: 16px 0 6px; color: #14497a; text-transform: uppercase; letter-spacing: .4px; }
      .assinaturas { display: flex; gap: 40px; margin-top: 40px; }
      .assinaturas div { flex: 1; border-top: 1px solid #16202b; padding-top: 5px; text-align: center; font-size: 9px; }
    </style></head><body>
    ${Mi(`Viagem ${e.numero}`,"Documento de transporte")}

    <h3>Dados da viagem</h3>
    <table class="dados">
      ${o("Data de partida",we(e.data))}
      ${o("Data de regresso",e.data_fim?we(e.data_fim):"--")}
      ${o("Cliente",L(e.cliente_nome??"--"))}
      ${o("Rota",`${L(e.origem)} &rarr; ${L(e.destino)}`)}
      ${o("Ve\xEDculo",L([e.veiculo_matricula,e.veiculo_descricao].filter(Boolean).join(" - ")||"--"))}
      ${o("Motorista",L(e.motorista_nome??"--"))}
      ${o("Carga",L(e.carga??"--"))}
      ${o("Peso da carga",e.peso_carga?`${le(e.peso_carga)} kg`:"--")}
      ${o("Dist\xE2ncia",e.distancia?`${le(e.distancia)} km`:"--")}
      ${o("Quilometragem",`${e.km_inicial!==null?le(e.km_inicial):"--"} &rarr; ${e.km_final!==null?le(e.km_final):"--"}`)}
    </table>

    <h3>Valores</h3>
    <table class="dados">
      ${o("Pre\xE7o da viagem",`${me(e.preco)} MZN`)}
      ${o("Adiantamento",`${me(e.adiantamento)} MZN`)}
      ${o("Saldo a pagar",`<strong>${me(e.preco-e.adiantamento)} MZN</strong>`)}
      ${o("Total de despesas",`${me(t)} MZN`)}
      ${o("Lucro da viagem",`<strong${i<0?' class="negativo"':""}>${me(i)} MZN</strong>`)}
      ${o("Margem",`${e.preco>0?le(i/e.preco*100,1):"0"} %`)}
    </table>

    ${a.length?`<h3>Despesas registadas</h3>
           <table>
             <thead><tr><th>Data</th><th>Categoria</th><th>Descri\xE7\xE3o</th><th class="num">Valor (MZN)</th></tr></thead>
             <tbody>${a.map(r=>`<tr><td>${we(r.data)}</td><td>${L(r.categoria)}</td><td>${L(r.descricao??"--")}</td><td class="num">${me(r.valor)}</td></tr>`).join("")}</tbody>
             <tfoot><tr><td colspan="3">TOTAL</td><td class="num">${me(t)}</td></tr></tfoot>
           </table>`:""}

    ${e.notas?`<h3>Observa\xE7\xF5es</h3><p>${L(e.notas).replace(/\n/g,"<br>")}</p>`:""}

    <div class="assinaturas">
      <div>Assinatura do motorista</div>
      <div>Assinatura do cliente</div>
      <div>Pela empresa</div>
    </div>
    ${Ui()}
    </body></html>`}async function Pi(e){let a=(0,fo.join)((0,Ii.tmpdir)(),`translog-impressao-${Date.now()}-${Math.random().toString(36).slice(2)}.html`);(0,oe.writeFileSync)(a,e,"utf8");let o=new Di.BrowserWindow({show:!1,webPreferences:{javascript:!1,sandbox:!0,contextIsolation:!0}});return await o.loadFile(a),{janela:o,ficheiro:a}}function wi(e){if(e)try{(0,oe.rmSync)(e,{force:!0})}catch{}}async function sa(e,a,o=!0){let t=null,i=null;try{({janela:t,ficheiro:i}=await Pi(e));let r=await t.webContents.printToPDF({landscape:o,printBackground:!0,pageSize:"A4",margins:{marginType:"default"}}),n=a.toLowerCase().endsWith(".pdf")?a:`${a}.pdf`;return(0,oe.writeFileSync)(n,r),x("INFO",`PDF gerado: ${n}`),n}catch(r){throw x("ERRO","Falha ao gerar PDF",r instanceof Error?r.stack:String(r)),new d("N\xE3o foi poss\xEDvel gerar o PDF.")}finally{t?.destroy(),wi(i)}}async function ca(e,a=!0){let o=null,t=null;try{({janela:o,ficheiro:t}=await Pi(e));let i=o;return await new Promise(r=>{i.webContents.print({silent:!1,printBackground:!0,landscape:a},(n,m)=>{!n&&m&&m!=="cancelled"&&x("AVISO",`Impress\xE3o n\xE3o conclu\xEDda: ${m}`),r(n)})})}catch(i){throw x("ERRO","Falha ao imprimir",i instanceof Error?i.stack:String(i)),new d("N\xE3o foi poss\xEDvel enviar o documento para a impressora.")}finally{o?.destroy(),wi(t)}}var Oo={DISPONIVEL:"Dispon\xEDvel",EM_VIAGEM:"Em viagem",MANUTENCAO:"Em manuten\xE7\xE3o",INACTIVO:"Inactivo"},ki={CAMIAO:"Cami\xE3o",CAMIAO_ARTICULADO:"Cami\xE3o articulado",CARRINHA:"Carrinha",AUTOCARRO:"Autocarro",MINIBUS:"Minibus",LIGEIRO:"Ligeiro",REBOQUE:"Reboque",CISTERNA:"Cisterna",BASCULANTE:"Basculante",OUTRO:"Outro"};var Vi={ACTIVO:"Activo",INACTIVO:"Inactivo",FERIAS:"F\xE9rias",SUSPENSO:"Suspenso"},Hi={PLANEADA:"Planeada",EM_ANDAMENTO:"Em andamento",CONCLUIDA:"Conclu\xEDda",CANCELADA:"Cancelada"};var Se={COMBUSTIVEL:"Combust\xEDvel",MANUTENCAO:"Manuten\xE7\xE3o",SALARIOS:"Sal\xE1rios",PORTAGENS:"Portagens",ALIMENTACAO:"Alimenta\xE7\xE3o",ALOJAMENTO:"Alojamento",SEGUROS:"Seguros",DOCUMENTACAO:"Documenta\xE7\xE3o",IMPOSTOS:"Impostos",MULTAS:"Multas",PNEUS:"Pneus",PECAS:"Pe\xE7as",ADMINISTRATIVO:"Administrativo",OUTROS:"Outros"};var Fi={DINHEIRO:"Dinheiro",MPESA:"M-Pesa",EMOLA:"e-Mola",TRANSFERENCIA:"Transferencia banc\xE1ria",CARTAO:"Cart\xE3o",CHEQUE:"Cheque",CREDITO:"Cr\xE9dito"},yi={PENDENTE:"Pendente",PARCIAL:"Parcial",PAGO:"Pago"},Wi={PREVENTIVA:"Preventiva",CORRECTIVA:"Correctiva"},Bi={AGENDADA:"Agendada",EM_ANDAMENTO:"Em andamento",CONCLUIDA:"Conclu\xEDda"};var $i={LIVRETE:"Livrete",SEGURO:"Seguro",INSPECCAO:"Inspec\xE7\xE3o",MANIFESTO:"Manifesto",LICENCA:"Licen\xE7a",CARTA_CONDUCAO:"Carta de condu\xE7\xE3o",BI:"Bilhete de identidade",OUTRO:"Outro"};var Gi={VENCIDO:"Vencido",VENCE_HOJE:"Vence hoje",VENCE_7:"Vence em 7 dias",VENCE_30:"Vence em 30 dias",VALIDO:"V\xE1lido"};function zi(e=30){let a=s(),o=R(),t=Qe(o),i=Le(o),r=a.prepare(`SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN estado = 'DISPONIVEL' THEN 1 ELSE 0 END) AS disponiveis,
         SUM(CASE WHEN estado = 'EM_VIAGEM'  THEN 1 ELSE 0 END) AS em_viagem,
         SUM(CASE WHEN estado = 'MANUTENCAO' THEN 1 ELSE 0 END) AS manutencao,
         SUM(CASE WHEN estado = 'INACTIVO'   THEN 1 ELSE 0 END) AS inactivos
       FROM vehicles WHERE eliminado = 0`).get(),n=a.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN estado = 'ACTIVO' THEN 1 ELSE 0 END) AS activos
       FROM drivers WHERE eliminado = 0`).get(),m=a.prepare(`SELECT
         SUM(CASE WHEN data BETWEEN ? AND ? THEN 1 ELSE 0 END) AS do_mes,
         SUM(CASE WHEN estado = 'EM_ANDAMENTO' THEN 1 ELSE 0 END) AS em_andamento
       FROM trips WHERE eliminado = 0`).get(t,i),g=a.prepare(`SELECT COALESCE(SUM(litros),0) AS litros, COALESCE(SUM(total),0) AS custo
       FROM fuel_records WHERE eliminado = 0 AND data BETWEEN ? AND ?`).get(t,i),_=Qo(t,i),v=jo(t,i),T=Ut(e);return{financeiro_visivel:!0,total_veiculos:r.total??0,veiculos_disponiveis:r.disponiveis??0,veiculos_em_viagem:r.em_viagem??0,veiculos_manutencao:r.manutencao??0,veiculos_inactivos:r.inactivos??0,total_motoristas:n.total??0,motoristas_activos:n.activos??0,viagens_mes:m.do_mes??0,viagens_em_andamento:m.em_andamento??0,receita_mes:N(_),despesa_mes:N(v),lucro_mes:N(_-v),litros_mes:N(g.litros),custo_combustivel_mes:N(g.custo),manutencoes_pendentes:yt(),documentos_a_vencer:T.a_vencer,documentos_vencidos:T.vencidos,contas_a_receber:N(ea())}}function Xi(e=6){let a=s(),o=Na(e),t=`${o[0]}-01`,i=Le(`${o[o.length-1]}-01`),r=a.prepare(`SELECT substr(data,1,7) AS mes, COALESCE(SUM(valor),0) AS valor FROM revenues
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes`).all(t,i),n=a.prepare(`SELECT substr(data,1,7) AS mes, COALESCE(SUM(valor),0) AS valor FROM expenses
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes`).all(t,i),m=a.prepare(`SELECT substr(data,1,7) AS mes, COUNT(*) AS valor FROM trips
       WHERE eliminado = 0 AND estado <> 'CANCELADA' AND data BETWEEN ? AND ? GROUP BY mes`).all(t,i),g=a.prepare(`SELECT substr(data,1,7) AS mes, COALESCE(SUM(litros),0) AS valor FROM fuel_records
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes`).all(t,i),_=(S,b)=>N(S.find(X=>X.mes===b)?.valor??0),v=o.map(S=>({etiqueta:He(`${S}-01`),receita:_(r,S),despesa:_(n,S)})),T=a.prepare("SELECT estado, COUNT(*) AS valor FROM vehicles WHERE eliminado = 0 GROUP BY estado").all();return{financeiro_visivel:!0,receitas_despesas:v,viagens_por_mes:o.map(S=>({etiqueta:He(`${S}-01`),valor:_(m,S)})),despesas_por_categoria:Ko(t,i).slice(0,8).map(S=>({etiqueta:Se[S.etiqueta]??S.etiqueta,valor:N(S.valor)})),combustivel_por_mes:o.map(S=>({etiqueta:He(`${S}-01`),valor:_(g,S)})),utilizacao_frota:T.map(S=>({etiqueta:Oo[S.estado]??S.estado,valor:S.valor}))}}function vo(e,a){let o=s(),t=Qo(e,a),i=jo(e,a),r=N(t-i),n=o.prepare(`SELECT
         COALESCE(SUM(COALESCE(p.pago,0)), 0) AS pagas,
         COALESCE(SUM(r.valor - COALESCE(p.pago,0)), 0) AS pendentes
       FROM revenues r
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.eliminado = 0 AND r.data BETWEEN ? AND ?`).get(e,a),m=o.prepare(`SELECT COALESCE(p.metodo_pagamento, 'DINHEIRO') AS metodo, SUM(p.valor) AS valor
       FROM payments p
       JOIN revenues r ON r.id = p.receita_id AND r.eliminado = 0
       WHERE p.data BETWEEN ? AND ?
       GROUP BY metodo ORDER BY valor DESC`).all(e,a),g=o.prepare(`SELECT substr(data,1,7) AS mes, SUM(valor) AS valor FROM revenues
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes ORDER BY mes`).all(e,a),_=o.prepare(`SELECT substr(data,1,7) AS mes, SUM(valor) AS valor FROM expenses
       WHERE eliminado = 0 AND data BETWEEN ? AND ? GROUP BY mes ORDER BY mes`).all(e,a),T=Array.from(new Set([...g.map(b=>b.mes),..._.map(b=>b.mes)])).sort().map(b=>({etiqueta:He(`${b}-01`),receita:N(g.find(X=>X.mes===b)?.valor??0),despesa:N(_.find(X=>X.mes===b)?.valor??0)})),S=Ko(e,a).map(b=>({etiqueta:Se[b.etiqueta]??b.etiqueta,valor:N(b.valor)}));return{receitas:N(t),despesas:N(i),lucro:r,margem:t>0?N(r/t*100):0,contas_a_receber:N(ea()),contas_pagas:N(n.pagas),contas_pendentes:N(n.pendentes),receitas_por_metodo:m.map(b=>({etiqueta:Fi[b.metodo]??b.metodo,valor:N(b.valor)})),despesas_por_categoria:S,evolucao:T}}function qi(e,a=20){let o=e.trim();if(o.length<2)return[];let t=`%${o}%`;return s().prepare(`SELECT * FROM (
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
      ) LIMIT :limite`).all({p:t,limite:a})}var da=[{chave:"frota",titulo:"Relat\xF3rio de frota",descricao:"Estado, quilometragem e utiliza\xE7\xE3o de cada ve\xEDculo."},{chave:"viagens",titulo:"Relat\xF3rio de viagens",descricao:"Todas as viagens do per\xEDodo, com receita e estado."},{chave:"receitas",titulo:"Relat\xF3rio de receitas",descricao:"Factura\xE7\xE3o, valores recebidos e saldos em d\xEDvida."},{chave:"despesas",titulo:"Relat\xF3rio de despesas",descricao:"Todos os custos do per\xEDodo por categoria."},{chave:"combustivel",titulo:"Relat\xF3rio de combust\xEDvel",descricao:"Litros, custo e consumo por ve\xEDculo."},{chave:"manutencao",titulo:"Relat\xF3rio de manuten\xE7\xE3o",descricao:"Interven\xE7\xF5es, custos e pr\xF3ximas revis\xF5es."},{chave:"motoristas",titulo:"Relat\xF3rio de motoristas",descricao:"Viagens, quil\xF3metros e receita por motorista."},{chave:"rentabilidade-veiculo",titulo:"Rentabilidade por ve\xEDculo",descricao:"Que ve\xEDculos d\xE3o lucro e quais d\xE3o preju\xEDzo."},{chave:"rentabilidade-viagem",titulo:"Rentabilidade por viagem",descricao:"Receita, despesas e lucro de cada viagem."},{chave:"financeiro",titulo:"Relat\xF3rio financeiro",descricao:"Resumo de receitas, despesas e resultado."},{chave:"documentos",titulo:"Documentos a vencer",descricao:"Seguros, inspec\xE7\xF5es e cartas por renovar."}],Y=e=>`${N(e).toLocaleString("pt-PT",{useGrouping:"always",minimumFractionDigits:2,maximumFractionDigits:2})} MZN`;function Z(e,a){let o={};for(let t of a)o[t]=N(e.reduce((i,r)=>i+(Number(r[t])||0),0));return o}function Rr(e,a){let o=Pe({inicio:e,fim:a}),t=s().prepare("SELECT id, matricula, marca, modelo, ano, tipo, estado, quilometragem, tipo_combustivel FROM vehicles WHERE eliminado = 0 ORDER BY matricula").all(),i=t.map(r=>{let n=o.find(m=>m.veiculo_id===r.id);return{matricula:r.matricula,veiculo:`${r.marca} ${r.modelo}`,ano:r.ano,tipo:ki[r.tipo]??r.tipo,estado:Oo[r.estado]??r.estado,quilometragem:r.quilometragem,viagens:n?.viagens??0,km_periodo:n?.km_percorridos??0,receita:n?.receita??0,custo_total:n?.custo_total??0,lucro:n?.lucro??0}});return{subtitulo:"Situa\xE7\xE3o da frota e desempenho no per\xEDodo",colunas:[{chave:"matricula",titulo:"Matr\xEDcula",tipo:"texto"},{chave:"veiculo",titulo:"Ve\xEDculo",tipo:"texto"},{chave:"ano",titulo:"Ano",tipo:"inteiro"},{chave:"tipo",titulo:"Tipo",tipo:"texto"},{chave:"estado",titulo:"Estado",tipo:"texto"},{chave:"quilometragem",titulo:"Km actuais",tipo:"numero"},{chave:"viagens",titulo:"Viagens",tipo:"inteiro"},{chave:"km_periodo",titulo:"Km no per\xEDodo",tipo:"numero"},{chave:"receita",titulo:"Receita",tipo:"moeda"},{chave:"custo_total",titulo:"Custos",tipo:"moeda"},{chave:"lucro",titulo:"Lucro",tipo:"moeda"}],linhas:i,totais:Z(i,["viagens","km_periodo","receita","custo_total","lucro"]),resumo:[{etiqueta:"Ve\xEDculos activos",valor:String(t.filter(r=>r.estado!=="INACTIVO").length)},{etiqueta:"Em viagem",valor:String(t.filter(r=>r.estado==="EM_VIAGEM").length)},{etiqueta:"Em manuten\xE7\xE3o",valor:String(t.filter(r=>r.estado==="MANUTENCAO").length)}]}}function Cr(e,a){let o=s().prepare(`SELECT t.numero, t.data, COALESCE(c.nome,'--') AS cliente, COALESCE(v.matricula,'--') AS veiculo,
              COALESCE(m.nome,'--') AS motorista, t.origem || ' -> ' || t.destino AS rota,
              t.estado, t.preco AS receita,
              COALESCE((SELECT SUM(valor) FROM expenses WHERE viagem_id = t.id AND eliminado = 0), 0) AS despesas,
              t.preco - COALESCE((SELECT SUM(valor) FROM expenses WHERE viagem_id = t.id AND eliminado = 0), 0) AS lucro
       FROM trips t
       LEFT JOIN clients c ON c.id = t.cliente_id
       LEFT JOIN vehicles v ON v.id = t.veiculo_id
       LEFT JOIN drivers m ON m.id = t.motorista_id
       WHERE t.eliminado = 0 AND t.data BETWEEN ? AND ?
       ORDER BY t.data DESC`).all(e,a);for(let t of o)t.estado=Hi[t.estado]??t.estado;return{subtitulo:"Viagens realizadas no per\xEDodo",colunas:[{chave:"numero",titulo:"N\xFAmero",tipo:"texto"},{chave:"data",titulo:"Data",tipo:"data"},{chave:"cliente",titulo:"Cliente",tipo:"texto"},{chave:"veiculo",titulo:"Ve\xEDculo",tipo:"texto"},{chave:"motorista",titulo:"Motorista",tipo:"texto"},{chave:"rota",titulo:"Rota",tipo:"texto"},{chave:"estado",titulo:"Estado",tipo:"texto"},{chave:"receita",titulo:"Receita",tipo:"moeda"},{chave:"despesas",titulo:"Despesas",tipo:"moeda"},{chave:"lucro",titulo:"Lucro",tipo:"moeda"}],linhas:o,totais:Z(o,["receita","despesas","lucro"]),resumo:[{etiqueta:"Total de viagens",valor:String(o.length)}]}}function Lr(e,a){let o=s().prepare(`SELECT r.data, COALESCE(c.nome,'--') AS cliente, r.descricao, COALESCE(t.numero,'--') AS viagem,
              r.valor, COALESCE(p.pago,0) AS recebido, r.valor - COALESCE(p.pago,0) AS saldo, r.estado
       FROM revenues r
       LEFT JOIN clients c ON c.id = r.cliente_id
       LEFT JOIN trips t ON t.id = r.viagem_id
       LEFT JOIN (SELECT receita_id, SUM(valor) AS pago FROM payments GROUP BY receita_id) p ON p.receita_id = r.id
       WHERE r.eliminado = 0 AND r.data BETWEEN ? AND ?
       ORDER BY r.data DESC`).all(e,a);for(let i of o)i.estado=yi[i.estado]??i.estado;let t=Z(o,["valor","recebido","saldo"]);return{subtitulo:"Factura\xE7\xE3o e recebimentos",colunas:[{chave:"data",titulo:"Data",tipo:"data"},{chave:"cliente",titulo:"Cliente",tipo:"texto"},{chave:"descricao",titulo:"Descri\xE7\xE3o",tipo:"texto"},{chave:"viagem",titulo:"Viagem",tipo:"texto"},{chave:"valor",titulo:"Facturado",tipo:"moeda"},{chave:"recebido",titulo:"Recebido",tipo:"moeda"},{chave:"saldo",titulo:"Em d\xEDvida",tipo:"moeda"},{chave:"estado",titulo:"Estado",tipo:"texto"}],linhas:o,totais:t,resumo:[{etiqueta:"Total facturado",valor:Y(t.valor)},{etiqueta:"Total recebido",valor:Y(t.recebido)},{etiqueta:"Por receber",valor:Y(t.saldo)}]}}function br(e,a){let o=s().prepare(`SELECT e.data, e.categoria, e.descricao, COALESCE(v.matricula,'--') AS veiculo,
              COALESCE(t.numero,'--') AS viagem, COALESCE(f.nome,'--') AS fornecedor, e.valor
       FROM expenses e
       LEFT JOIN vehicles v ON v.id = e.veiculo_id
       LEFT JOIN trips t ON t.id = e.viagem_id
       LEFT JOIN suppliers f ON f.id = e.fornecedor_id
       WHERE e.eliminado = 0 AND e.data BETWEEN ? AND ?
       ORDER BY e.data DESC`).all(e,a),t=new Map;for(let i of o){let r=Se[i.categoria]??String(i.categoria);t.set(r,(t.get(r)??0)+Number(i.valor)),i.categoria=r}return{subtitulo:"Todos os custos do per\xEDodo",colunas:[{chave:"data",titulo:"Data",tipo:"data"},{chave:"categoria",titulo:"Categoria",tipo:"texto"},{chave:"descricao",titulo:"Descri\xE7\xE3o",tipo:"texto"},{chave:"veiculo",titulo:"Ve\xEDculo",tipo:"texto"},{chave:"viagem",titulo:"Viagem",tipo:"texto"},{chave:"fornecedor",titulo:"Fornecedor",tipo:"texto"},{chave:"valor",titulo:"Valor",tipo:"moeda"}],linhas:o,totais:Z(o,["valor"]),resumo:[...t.entries()].sort((i,r)=>r[1]-i[1]).slice(0,6).map(([i,r])=>({etiqueta:i,valor:Y(r)}))}}function Dr(e,a){let o=so(e,a).map(i=>({matricula:i.matricula,abastecimentos:i.abastecimentos,litros:N(i.litros),custo:N(i.custo),preco_medio:i.litros>0?N(i.custo/i.litros):0})),t=no(e,a);return{subtitulo:"Consumo e custo de combust\xEDvel por ve\xEDculo",colunas:[{chave:"matricula",titulo:"Matr\xEDcula",tipo:"texto"},{chave:"abastecimentos",titulo:"Abastecimentos",tipo:"inteiro"},{chave:"litros",titulo:"Litros",tipo:"numero"},{chave:"custo",titulo:"Custo",tipo:"moeda"},{chave:"preco_medio",titulo:"Pre\xE7o m\xE9dio/litro",tipo:"moeda"}],linhas:o,totais:Z(o,["abastecimentos","litros","custo"]),resumo:[{etiqueta:"Total de litros",valor:`${t.litros.toLocaleString("pt-PT")} L`},{etiqueta:"Custo total",valor:Y(t.custo)},{etiqueta:"Consumo m\xE9dio",valor:t.consumo_medio?`${t.consumo_medio} km/L`:"Sem od\xF3metro suficiente"},{etiqueta:"Custo por km",valor:t.custo_por_km?Y(t.custo_por_km):"--"}]}}function Ir(e,a){let o=s().prepare(`SELECT r.data, v.matricula, r.tipo, r.descricao, COALESCE(r.oficina,'--') AS oficina,
              r.custo_pecas, r.custo_mao_obra, r.total, r.estado, COALESCE(r.proxima_data,'--') AS proxima_data
       FROM maintenance_records r
       JOIN vehicles v ON v.id = r.veiculo_id
       WHERE r.eliminado = 0 AND r.data BETWEEN ? AND ?
       ORDER BY r.data DESC`).all(e,a);for(let i of o)i.tipo=Wi[i.tipo]??i.tipo,i.estado=Bi[i.estado]??i.estado;let t=po(e,a);return{subtitulo:"Interven\xE7\xF5es realizadas e custos",colunas:[{chave:"data",titulo:"Data",tipo:"data"},{chave:"matricula",titulo:"Ve\xEDculo",tipo:"texto"},{chave:"tipo",titulo:"Tipo",tipo:"texto"},{chave:"descricao",titulo:"Descri\xE7\xE3o",tipo:"texto"},{chave:"oficina",titulo:"Oficina",tipo:"texto"},{chave:"custo_pecas",titulo:"Pe\xE7as",tipo:"moeda"},{chave:"custo_mao_obra",titulo:"M\xE3o-de-obra",tipo:"moeda"},{chave:"total",titulo:"Total",tipo:"moeda"},{chave:"estado",titulo:"Estado",tipo:"texto"},{chave:"proxima_data",titulo:"Pr\xF3xima",tipo:"texto"}],linhas:o,totais:Z(o,["custo_pecas","custo_mao_obra","total"]),resumo:t.slice(0,6).map(i=>({etiqueta:i.matricula,valor:Y(i.custo)}))}}function hr(e,a){let o=s().prepare(`SELECT m.nome, COALESCE(m.telefone,'--') AS telefone, m.estado,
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
       ORDER BY receita DESC`).all(e,a);for(let t of o)t.estado=Vi[t.estado]??t.estado;return{subtitulo:"Actividade por motorista",colunas:[{chave:"nome",titulo:"Motorista",tipo:"texto"},{chave:"telefone",titulo:"Telefone",tipo:"texto"},{chave:"estado",titulo:"Estado",tipo:"texto"},{chave:"validade_carta",titulo:"Validade da carta",tipo:"texto"},{chave:"viagens",titulo:"Viagens",tipo:"inteiro"},{chave:"km",titulo:"Quil\xF3metros",tipo:"numero"},{chave:"receita",titulo:"Receita gerada",tipo:"moeda"}],linhas:o,totais:Z(o,["viagens","km","receita"]),resumo:[{etiqueta:"Motoristas",valor:String(o.length)}]}}function Mr(e,a){let o=Pe({inicio:e,fim:a}).map(r=>({matricula:r.matricula,veiculo:r.descricao,viagens:r.viagens,km:r.km_percorridos,receita:r.receita,combustivel:r.custo_combustivel,manutencao:r.custo_manutencao,outras:r.outras_despesas,custo_total:r.custo_total,lucro:r.lucro,margem:N(r.margem),custo_km:r.custo_por_km??0,receita_km:r.receita_por_km??0})),t=o.filter(r=>Number(r.lucro)>0).length,i=o.filter(r=>Number(r.lucro)<0).length;return{subtitulo:"Que ve\xEDculos d\xE3o lucro e quais custam dinheiro",colunas:[{chave:"matricula",titulo:"Matr\xEDcula",tipo:"texto"},{chave:"veiculo",titulo:"Ve\xEDculo",tipo:"texto"},{chave:"viagens",titulo:"Viagens",tipo:"inteiro"},{chave:"km",titulo:"Km",tipo:"numero"},{chave:"receita",titulo:"Receita",tipo:"moeda"},{chave:"combustivel",titulo:"Combust\xEDvel",tipo:"moeda"},{chave:"manutencao",titulo:"Manuten\xE7\xE3o",tipo:"moeda"},{chave:"outras",titulo:"Outras",tipo:"moeda"},{chave:"custo_total",titulo:"Custo total",tipo:"moeda"},{chave:"lucro",titulo:"Lucro",tipo:"moeda"},{chave:"margem",titulo:"Margem",tipo:"percentagem"},{chave:"custo_km",titulo:"Custo/km",tipo:"moeda"},{chave:"receita_km",titulo:"Receita/km",tipo:"moeda"}],linhas:o,totais:Z(o,["viagens","km","receita","combustivel","manutencao","outras","custo_total","lucro"]),resumo:[{etiqueta:"Ve\xEDculos com lucro",valor:String(t)},{etiqueta:"Ve\xEDculos com preju\xEDzo",valor:String(i)}]}}function Ur(e,a){let o=No(e,a).map(t=>({numero:t.numero,data:t.data,cliente:t.cliente_nome??"--",veiculo:t.veiculo_matricula??"--",rota:t.rota,receita:t.receita,combustivel:t.combustivel,portagens:t.portagens,alimentacao:t.alimentacao,alojamento:t.alojamento,outros:t.outros,total_despesas:t.total_despesas,lucro:t.lucro,margem:t.margem}));return{subtitulo:"Receita, despesas e lucro de cada viagem",colunas:[{chave:"numero",titulo:"Viagem",tipo:"texto"},{chave:"data",titulo:"Data",tipo:"data"},{chave:"cliente",titulo:"Cliente",tipo:"texto"},{chave:"veiculo",titulo:"Ve\xEDculo",tipo:"texto"},{chave:"rota",titulo:"Rota",tipo:"texto"},{chave:"receita",titulo:"Receita",tipo:"moeda"},{chave:"combustivel",titulo:"Combust\xEDvel",tipo:"moeda"},{chave:"portagens",titulo:"Portagens",tipo:"moeda"},{chave:"alimentacao",titulo:"Alimenta\xE7\xE3o",tipo:"moeda"},{chave:"alojamento",titulo:"Alojamento",tipo:"moeda"},{chave:"outros",titulo:"Outros",tipo:"moeda"},{chave:"total_despesas",titulo:"Total despesas",tipo:"moeda"},{chave:"lucro",titulo:"Lucro",tipo:"moeda"},{chave:"margem",titulo:"Margem",tipo:"percentagem"}],linhas:o,totais:Z(o,["receita","combustivel","portagens","alimentacao","alojamento","outros","total_despesas","lucro"]),resumo:[{etiqueta:"Viagens analisadas",valor:String(o.length)}]}}function xr(e,a){let o=vo(e,a),t=o.evolucao.map(i=>({mes:i.etiqueta,receita:i.receita,despesa:i.despesa,lucro:N(i.receita-i.despesa),margem:i.receita>0?N((i.receita-i.despesa)/i.receita*100):0}));return{subtitulo:"Resumo econ\xF3mico do per\xEDodo",colunas:[{chave:"mes",titulo:"M\xEAs",tipo:"texto"},{chave:"receita",titulo:"Receitas",tipo:"moeda"},{chave:"despesa",titulo:"Despesas",tipo:"moeda"},{chave:"lucro",titulo:"Lucro",tipo:"moeda"},{chave:"margem",titulo:"Margem",tipo:"percentagem"}],linhas:t,totais:Z(t,["receita","despesa","lucro"]),resumo:[{etiqueta:"Receitas",valor:Y(o.receitas)},{etiqueta:"Despesas",valor:Y(o.despesas)},{etiqueta:"Lucro",valor:Y(o.lucro)},{etiqueta:"Margem",valor:`${o.margem.toFixed(1)} %`},{etiqueta:"Contas a receber",valor:Y(o.contas_a_receber)}]}}function Pr(){let e=Ue(90),a=e.map(o=>({entidade:o.entidade_nome,tipo:$i[o.tipo]??o.tipo,numero:o.numero??"--",validade:o.validade,dias:o.dias_restantes,situacao:Gi[o.estado_validade]}));return{subtitulo:"Documentos vencidos ou a vencer nos pr\xF3ximos 90 dias",colunas:[{chave:"entidade",titulo:"Ve\xEDculo / Motorista",tipo:"texto"},{chave:"tipo",titulo:"Documento",tipo:"texto"},{chave:"numero",titulo:"N\xFAmero",tipo:"texto"},{chave:"validade",titulo:"Validade",tipo:"data"},{chave:"dias",titulo:"Dias",tipo:"inteiro"},{chave:"situacao",titulo:"Situa\xE7\xE3o",tipo:"texto"}],linhas:a,totais:{},resumo:[{etiqueta:"Vencidos",valor:String(e.filter(o=>o.estado_validade==="VENCIDO").length)},{etiqueta:"Vencem em 7 dias",valor:String(e.filter(o=>o.estado_validade==="VENCE_7"||o.estado_validade==="VENCE_HOJE").length)},{etiqueta:"Vencem em 30 dias",valor:String(e.filter(o=>o.estado_validade==="VENCE_30").length)}]}}function qe(e,a,o){let t=da.find(r=>r.chave===e);if(!t)throw new d("Relat\xF3rio desconhecido.");let i;switch(e){case"frota":i=Rr(a,o);break;case"viagens":i=Cr(a,o);break;case"receitas":i=Lr(a,o);break;case"despesas":i=br(a,o);break;case"combustivel":i=Dr(a,o);break;case"manutencao":i=Ir(a,o);break;case"motoristas":i=hr(a,o);break;case"rentabilidade-veiculo":i=Mr(a,o);break;case"rentabilidade-viagem":i=Ur(a,o);break;case"financeiro":i=xr(a,o);break;case"documentos":i=Pr();break;default:throw new d("Relat\xF3rio desconhecido.")}return{chave:e,titulo:t.titulo,periodo:{inicio:a,fim:o},gerado_em:p(),...i}}function pe(e){if(e==null)return"";let a=String(e);return/[";\n\r]/.test(a)?`"${a.replace(/"/g,'""')}"`:a}function ji(e){let a=[];a.push(pe(e.titulo)),a.push(pe(`Per\xEDodo: ${e.periodo.inicio} a ${e.periodo.fim}`)),a.push(pe(`Gerado em: ${new Date(e.gerado_em).toLocaleString("pt-PT")}`)),a.push(""),a.push(e.colunas.map(o=>pe(o.titulo)).join(";"));for(let o of e.linhas)a.push(e.colunas.map(t=>{let i=o[t.chave];return pe(typeof i=="number"?String(i).replace(".",","):i)}).join(";"));return Object.keys(e.totais).length>0&&a.push(e.colunas.map((o,t)=>{if(t===0)return pe("TOTAL");let i=e.totais[o.chave];return i===void 0?"":pe(String(N(i)).replace(".",","))}).join(";")),`\uFEFF${a.join(`\r
`)}`}var wr=["dashboard","veiculos","motoristas","documentos","viagens","despacho","clientes","combustivel","manutencao","despesas","receitas","pagamentos","financeiro","relatorios","utilizadores","backup","definicoes"],kr={ADMINISTRADOR:wr,GESTOR:["dashboard","veiculos","motoristas","documentos","viagens","despacho","clientes","combustivel","manutencao","despesas","relatorios"],OPERADOR:["dashboard","viagens","despacho","clientes","veiculos","motoristas","documentos"],FINANCEIRO:["dashboard","receitas","despesas","pagamentos","financeiro","relatorios","clientes"]};function Ki(e,a){return kr[e].includes(a)}function Yi(e){return e==="ADMINISTRADOR"||e==="GESTOR"}function ua(e){return e==="ADMINISTRADOR"||e==="GESTOR"||e==="FINANCEIRO"}function So(e){return e==="ADMINISTRADOR"}var J=null;function B(){if(!J)throw new d("A sess\xE3o expirou. Inicie sess\xE3o novamente.",{codigo:"SEM_SESSAO"});return J}function u(e){let a=B();if(!Ki(a.papel,e))throw new d("N\xE3o tem permiss\xE3o para aceder a esta \xE1rea.",{codigo:"SEM_PERMISSAO"});return a}function Ee(e){let a=u(e);if(!Yi(a.papel))throw new d("N\xE3o tem permiss\xE3o para eliminar este registo. Pe\xE7a ao gestor ou ao administrador.",{codigo:"SEM_PERMISSAO"});return a}function c(e,a){F.ipcMain.handle(e,async(o,...t)=>{try{return{ok:!0,dados:await a(...t)??null}}catch(i){return{ok:!1,...Ra(i,e)}}})}function ae(e){let a=e??{};return a.nome&&a.nome!=="PERSONALIZADO"?Po(a.nome):a.inicio&&a.fim?{inicio:a.inicio,fim:a.fim}:Po("MES")}function er(e){c("app:estado",()=>({configurado:zo()&&z()!==null,versao:F.app.getVersion(),caminho_dados:V().raiz,empresa:z(),tem_dados_demo:To()})),c("sessao:iniciar",(o,t)=>(J=Ja(o,t),J)),c("sessao:terminar",()=>(J=null,!0)),c("sessao:actual",()=>J),c("sessao:alterar-password",(o,t)=>(et(B(),o,t),!0)),c("config:concluir",async o=>{if(zo())throw new d("A aplica\xE7\xE3o j\xE1 foi configurada.");let t=ko(null,o.empresa??{}),i=Xo(null,{...o.administrador,papel:"ADMINISTRADOR"});return J={id:i.id,nome:i.nome,username:i.username,papel:i.papel},o.definicoes&&Vo(J,o.definicoes),o.criar_demo&&ra(J),{empresa:t,sessao:J}}),c("painel:resumo",()=>{let o=u("dashboard"),t=Number(K().alerta_documentos_dias)||30,i=zi(t);return ua(o.papel)?i:{...i,financeiro_visivel:!1,receita_mes:0,despesa_mes:0,lucro_mes:0,contas_a_receber:0,custo_combustivel_mes:0}}),c("painel:graficos",o=>{let t=u("dashboard"),i=Xi(Number(o)||6);return ua(t.papel)?i:{...i,financeiro_visivel:!1,receitas_despesas:[],despesas_por_categoria:[]}}),c("painel:viagens-recentes",o=>(u("dashboard"),vi(Number(o)||8))),c("painel:alertas",()=>{u("dashboard");let o=Number(K().alerta_documentos_dias)||30;return Ue(o)}),c("pesquisa:global",o=>(B(),qi(String(o??"")))),c("veiculos:listar",o=>(u("veiculos"),ri(o??{}))),c("veiculos:seleccao",()=>(B(),ni())),c("veiculos:obter",o=>(u("veiculos"),ue(Number(o)))),c("veiculos:detalhe",o=>(u("veiculos"),li(Number(o)))),c("veiculos:criar",o=>xe(u("veiculos"),o)),c("veiculos:actualizar",(o,t)=>di(u("veiculos"),Number(o),t)),c("veiculos:eliminar",o=>(ui(Ee("veiculos"),Number(o)),!0)),c("veiculos:restaurar",o=>mi(u("veiculos"),Number(o))),c("veiculos:rentabilidade",o=>(u("relatorios"),Pe(ae(o)))),c("motoristas:listar",o=>(u("motoristas"),Wt(o??{}))),c("motoristas:seleccao",()=>(B(),Bt())),c("motoristas:obter",o=>(u("motoristas"),ce(Number(o)))),c("motoristas:detalhe",o=>(u("motoristas"),qt(Number(o)))),c("motoristas:criar",o=>Oe(u("motoristas"),o)),c("motoristas:actualizar",(o,t)=>Gt(u("motoristas"),Number(o),t)),c("motoristas:eliminar",o=>(zt(Ee("motoristas"),Number(o)),!0)),c("motoristas:restaurar",o=>Xt(u("motoristas"),Number(o))),c("clientes:listar",o=>(u("clientes"),at(o??{}))),c("clientes:seleccao",()=>(B(),tt())),c("clientes:obter",o=>(u("clientes"),Ae(Number(o)))),c("clientes:detalhe",o=>(u("clientes"),st(Number(o)))),c("clientes:criar",o=>ne(u("clientes"),o)),c("clientes:actualizar",(o,t)=>rt(u("clientes"),Number(o),t)),c("clientes:eliminar",o=>(nt(Ee("clientes"),Number(o)),!0)),c("fornecedores:listar",o=>(u("despesas"),ct(o??{}))),c("fornecedores:seleccao",()=>(B(),dt())),c("fornecedores:criar",o=>Fe(u("despesas"),o)),c("fornecedores:actualizar",(o,t)=>ut(u("despesas"),Number(o),t)),c("fornecedores:eliminar",o=>(mt(Ee("despesas"),Number(o)),!0)),c("viagens:listar",o=>(u("viagens"),pi(o??{}))),c("viagens:seleccao",()=>(B(),Si())),c("viagens:obter",o=>(u("viagens"),P(Number(o)))),c("viagens:criar",o=>_o(u("viagens"),o)),c("viagens:actualizar",(o,t)=>gi(u("viagens"),Number(o),t)),c("viagens:eliminar",o=>(_i(Ee("viagens"),Number(o)),!0)),c("viagens:iniciar",(o,t)=>ze(u("viagens"),Number(o),t)),c("viagens:concluir",(o,t)=>Ao(u("viagens"),Number(o),t??{})),c("viagens:cancelar",(o,t)=>Ni(u("viagens"),Number(o),t)),c("viagens:despesas",o=>(u("viagens"),ia(Number(o)))),c("viagens:adicionar-despesa",(o,t)=>ve(u("viagens"),Number(o),t)),c("viagens:remover-despesa",o=>Ti(u("viagens"),Number(o))),c("viagens:rentabilidade",o=>{u("relatorios");let{inicio:t,fim:i}=ae(o);return No(t,i)}),c("despacho:quadro",()=>(u("despacho"),fi())),c("despacho:atribuir",(o,t,i)=>Oi(u("despacho"),Number(o),t?Number(t):null,i?Number(i):null)),c("despacho:conflitos",(o,t,i,r,n)=>(u("despacho"),ta(o?Number(o):null,t?Number(t):null,String(i),r?String(r):null,n?Number(n):null))),c("combustivel:listar",o=>(u("combustivel"),Ot(o??{}))),c("combustivel:obter",o=>(u("combustivel"),ye(Number(o)))),c("combustivel:criar",o=>We(u("combustivel"),o)),c("combustivel:actualizar",(o,t)=>St(u("combustivel"),Number(o),t)),c("combustivel:eliminar",o=>(Rt(Ee("combustivel"),Number(o)),!0)),c("combustivel:resumo",(o,t)=>{u("combustivel");let{inicio:i,fim:r}=ae(o);return{geral:no(i,r,t?Number(t):null),por_veiculo:so(i,r)}}),c("combustivel:ultimo-odometro",o=>(u("combustivel"),Ct(Number(o)))),c("manutencao:listar",o=>(u("manutencao"),xt(o??{}))),c("manutencao:obter",o=>(u("manutencao"),se(Number(o)))),c("manutencao:criar",o=>fe(u("manutencao"),o)),c("manutencao:actualizar",(o,t)=>kt(u("manutencao"),Number(o),t)),c("manutencao:concluir",o=>Vt(u("manutencao"),Number(o))),c("manutencao:eliminar",o=>(Ht(Ee("manutencao"),Number(o)),!0)),c("manutencao:pendentes",()=>(u("manutencao"),Ft())),c("manutencao:por-veiculo",o=>{u("manutencao");let{inicio:t,fim:i}=ae(o);return po(t,i)}),c("despesas:listar",o=>(u("despesas"),Et(o??{}))),c("despesas:obter",o=>(u("despesas"),he(Number(o)))),c("despesas:criar",o=>ro(u("despesas"),o)),c("despesas:actualizar",(o,t)=>_t(u("despesas"),Number(o),t)),c("despesas:eliminar",o=>(At(u("despesas"),Number(o)),!0)),c("receitas:listar",o=>(u("receitas"),Yt(o??{}))),c("receitas:obter",o=>(u("receitas"),de(Number(o)))),c("receitas:criar",o=>Zt(u("receitas"),o)),c("receitas:actualizar",(o,t)=>Qt(u("receitas"),Number(o),t)),c("receitas:eliminar",o=>(ei(u("receitas"),Number(o)),!0)),c("receitas:pagamentos",o=>(u("receitas"),ai(Number(o)))),c("pagamentos:listar",o=>(u("pagamentos"),oi(o??{}))),c("pagamentos:registar",o=>Eo(u("pagamentos"),o)),c("pagamentos:eliminar",o=>(ti(u("pagamentos"),Number(o)),!0)),c("financeiro:resumo",o=>{u("financeiro");let{inicio:t,fim:i}=ae(o);return{periodo:{inicio:t,fim:i},...vo(t,i)}}),c("documentos:listar",o=>(u("documentos"),Lt(o??{}))),c("documentos:da-entidade",(o,t)=>(u("documentos"),bt(o,Number(t)))),c("documentos:obter",o=>(u("documentos"),$e(Number(o)))),c("documentos:criar",o=>mo(u("documentos"),o)),c("documentos:actualizar",(o,t)=>ht(u("documentos"),Number(o),t)),c("documentos:eliminar",o=>(Mt(Ee("documentos"),Number(o)),!0)),c("documentos:alertas",o=>(B(),Ue(Number(o)||Number(K().alerta_documentos_dias)||30))),c("documentos:abrir-ficheiro",async o=>{if(u("documentos"),!o||!(0,Ji.existsSync)(String(o)))throw new d("O ficheiro anexado j\xE1 n\xE3o existe nesta pasta.");if(await F.shell.openPath(String(o)))throw new d("N\xE3o foi poss\xEDvel abrir o ficheiro.");return!0}),c("relatorios:disponiveis",()=>(u("relatorios"),da)),c("relatorios:gerar",(o,t)=>{u("relatorios");let{inicio:i,fim:r}=ae(t);return qe(String(o),i,r)}),c("relatorios:exportar-csv",async(o,t)=>{u("relatorios");let{inicio:i,fim:r}=ae(t),n=qe(String(o),i,r),m=e(),g=await F.dialog.showSaveDialog(m,{title:"Exportar para CSV",defaultPath:`${n.chave}-${R()}.csv`,filters:[{name:"Ficheiro CSV (Excel)",extensions:["csv"]}]});return g.canceled||!g.filePath?null:(await(0,Zi.writeFile)(g.filePath,ji(n),"utf8"),g.filePath)}),c("relatorios:exportar-pdf",async(o,t)=>{u("relatorios");let{inicio:i,fim:r}=ae(t),n=qe(String(o),i,r),m=e(),g=await F.dialog.showSaveDialog(m,{title:"Exportar para PDF",defaultPath:`${n.chave}-${R()}.pdf`,filters:[{name:"Documento PDF",extensions:["pdf"]}]});return g.canceled||!g.filePath?null:sa(na(n),g.filePath,!0)}),c("relatorios:imprimir",async(o,t)=>{u("relatorios");let{inicio:i,fim:r}=ae(t);return ca(na(qe(String(o),i,r)),!0)});function a(o){let t=P(o),i=ia(o).map(r=>({categoria:Se[r.categoria]??r.categoria,descricao:r.descricao,valor:r.valor,data:r.data}));return xi(t,i)}c("viagens:imprimir",async o=>(u("viagens"),ca(a(Number(o)),!1))),c("viagens:exportar-pdf",async o=>{u("viagens");let t=P(Number(o)),i=e(),r=await F.dialog.showSaveDialog(i,{title:"Guardar documento da viagem",defaultPath:`viagem-${t.numero}.pdf`,filters:[{name:"Documento PDF",extensions:["pdf"]}]});return r.canceled||!r.filePath?null:sa(a(Number(o)),r.filePath,!1)}),c("utilizadores:listar",o=>(u("utilizadores"),Za(o??{}))),c("utilizadores:criar",o=>{let t=u("utilizadores");if(!So(t.papel))throw new d("S\xF3 o administrador pode criar utilizadores.");return Xo(t,o)}),c("utilizadores:actualizar",(o,t)=>{let i=u("utilizadores");if(!So(i.papel))throw new d("S\xF3 o administrador pode alterar utilizadores.");return Qa(i,Number(o),t)}),c("utilizadores:eliminar",o=>{let t=u("utilizadores");if(!So(t.papel))throw new d("S\xF3 o administrador pode eliminar utilizadores.");return ot(t,Number(o)),!0}),c("auditoria:listar",o=>(u("utilizadores"),Ta(o??{}))),c("empresa:obter",()=>(B(),z())),c("empresa:guardar",o=>ko(u("definicoes"),o)),c("definicoes:obter",()=>(B(),K())),c("definicoes:guardar",o=>Vo(u("definicoes"),o)),c("sistema:escolher-imagem",async()=>{u("definicoes");let o=await F.dialog.showOpenDialog(e(),{title:"Escolher logotipo",properties:["openFile"],filters:[{name:"Imagens",extensions:["png","jpg","jpeg"]}]});return o.canceled?null:o.filePaths[0]}),c("sistema:escolher-ficheiro",async()=>{B();let o=await F.dialog.showOpenDialog(e(),{title:"Escolher documento",properties:["openFile"],filters:[{name:"Documentos",extensions:["pdf","png","jpg","jpeg","doc","docx"]},{name:"Todos os ficheiros",extensions:["*"]}]});return o.canceled?null:o.filePaths[0]}),c("sistema:abrir-pasta-dados",async()=>(B(),await F.shell.openPath(V().raiz),!0)),c("sistema:diagnostico",()=>(u("definicoes"),{caminho_base_dados:Ze(),integridade:Aa(),pastas:V(),versao_electron:process.versions.electron,versao_node:process.versions.node})),c("backup:criar",async()=>{let o=u("backup"),t=await F.dialog.showSaveDialog(e(),{title:"Criar backup",defaultPath:(0,Qi.join)(K().backup_pasta||V().backups,xa()),filters:[{name:"Backup TransLog (.tlb)",extensions:["tlb"]}]});return t.canceled||!t.filePath?null:Fo(o,t.filePath)}),c("backup:criar-local",async()=>(u("backup"),to())),c("backup:listar",()=>(u("backup"),wa())),c("backup:escolher",async()=>{u("backup");let o=await F.dialog.showOpenDialog(e(),{title:"Escolher backup para restaurar",properties:["openFile"],defaultPath:V().backups,filters:[{name:"Backup TransLog (.tlb)",extensions:["tlb"]}]});return o.canceled?null:Wo(o.filePaths[0])}),c("backup:pre-visualizar",o=>(u("backup"),Wo(String(o)))),c("backup:restaurar",o=>{let t=u("backup"),i=Pa(t,String(o));return J=null,i}),c("backup:escolher-pasta",async()=>{u("backup");let o=await F.dialog.showOpenDialog(e(),{title:"Escolher pasta para backups",properties:["openDirectory","createDirectory"]});return o.canceled?null:o.filePaths[0]}),c("demo:estado",()=>(B(),{existe:To(),contagem:Xe()})),c("demo:criar",()=>ra(u("definicoes"))),c("demo:remover",()=>bi(u("definicoes")))}var Ro=process.env.TRANSLOG_DEV_URL,w=null;U.app.requestSingleInstanceLock()?U.app.on("second-instance",()=>{w&&(w.isMinimized()&&w.restore(),w.focus())}):U.app.quit();function Vr(){w=new U.BrowserWindow({width:1440,height:900,minWidth:1100,minHeight:680,show:!1,backgroundColor:"#f4f6f9",title:"TransLog MZ",icon:(0,je.join)(__dirname,"../icone.png"),webPreferences:{preload:(0,je.join)(__dirname,"preload.js"),contextIsolation:!0,nodeIntegration:!1,sandbox:!1,spellcheck:!1}}),w.once("ready-to-show",()=>{w?.maximize(),w?.show()}),Ro?w.loadURL(Ro):w.loadFile((0,je.join)(__dirname,"../renderer/index.html")),w.webContents.setWindowOpenHandler(({url:e})=>((e.startsWith("http://")||e.startsWith("https://"))&&U.shell.openExternal(e),{action:"deny"})),w.webContents.on("will-navigate",(e,a)=>{(Ro?a.startsWith(Ro):a.startsWith("file://"))||(e.preventDefault(),x("AVISO",`Navegacao bloqueada para ${a}`))}),w.on("closed",()=>{w=null})}function Hr(){let e=U.Menu.buildFromTemplate([{label:"Ficheiro",submenu:[{label:"Recarregar",accelerator:"CmdOrCtrl+R",click:()=>w?.reload()},{type:"separator"},{label:"Sair",accelerator:"CmdOrCtrl+Q",role:"quit"}]},{label:"Editar",submenu:[{label:"Anular",role:"undo"},{label:"Refazer",role:"redo"},{type:"separator"},{label:"Cortar",role:"cut"},{label:"Copiar",role:"copy"},{label:"Colar",role:"paste"},{label:"Seleccionar tudo",role:"selectAll"}]},{label:"Ver",submenu:[{label:"Aumentar",role:"zoomIn"},{label:"Diminuir",role:"zoomOut"},{label:"Tamanho normal",role:"resetZoom"},{type:"separator"},{label:"Ecr\xE3 inteiro",role:"togglefullscreen"},{label:"Ferramentas de programador",accelerator:"F12",click:()=>w?.webContents.toggleDevTools()}]},{label:"Ajuda",submenu:[{label:"Sobre o TransLog MZ",click:()=>{U.dialog.showMessageBox(w,{type:"info",title:"Sobre o TransLog MZ",message:"TransLog MZ",detail:`Gest\xE3o de transporte e frota
Vers\xE3o ${U.app.getVersion()}

Funciona sem internet. Os dados ficam guardados neste computador.
Fa\xE7a backups com regularidade.`,buttons:["Fechar"]})}}]}]);U.Menu.setApplicationMenu(e)}U.app.whenReady().then(async()=>{try{let e=Ea((0,je.join)(U.app.getPath("userData"),"TransLogMZ"));Sa(e.registos),x("INFO",`Arranque do TransLog MZ ${U.app.getVersion()}`),_a(e),Da(),fa(),er(()=>w),Hr(),Vr(),K().backup_automatico==="1"&&to().catch(a=>x("AVISO","Backup autom\xE1tico falhou",String(a)))}catch(e){let a=e instanceof Error?e.message:String(e);x("ERRO","Falha no arranque",a),U.dialog.showErrorBox("N\xE3o foi poss\xEDvel iniciar o TransLog MZ",`${a}

Se o problema persistir, restaure o backup mais recente.`),U.app.exit(1)}});U.app.on("window-all-closed",()=>{Ce(),U.app.quit()});U.app.on("before-quit",()=>{Ce()});process.on("uncaughtException",e=>{x("ERRO","Excep\xE7\xE3o n\xE3o tratada",e.stack??e.message)});process.on("unhandledRejection",e=>{x("ERRO","Promessa rejeitada sem tratamento",String(e))});
