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
