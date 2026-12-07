/* FabriBloco MZ — dados, cálculos e dados de demonstração.
   Tudo fica guardado neste dispositivo (localStorage), funciona sem internet. */
'use strict';

const CHAVE_DB = 'fabribloco-db-v1';
const CHAVE_SESSAO = 'fabribloco-sessao';

const TABELAS = ['users', 'produtos', 'materias', 'entradas', 'maquinas', 'producao', 'paragens',
  'manutencoes', 'clientes', 'encomendas', 'entregas', 'pagamentos', 'despesas', 'auditoria'];

const PAPEIS = {
  ADMINISTRADOR: 'Administrador',
  GESTOR: 'Gestor',
  OPERADOR: 'Operador',
};

const CATEG_DESPESA = ['Matéria-prima', 'Salários', 'Energia', 'Combustível', 'Manutenção', 'Transporte', 'Água', 'Renda', 'Impostos e taxas', 'Outros'];
const TURNOS = ['Manhã', 'Tarde', 'Noite'];
const METODOS = ['Numerário', 'M-Pesa', 'e-Mola', 'Transferência', 'Cheque'];
const MOTIVOS_PARAGEM = ['Falta de energia', 'Avaria mecânica', 'Falta de matéria-prima', 'Troca de molde', 'Limpeza', 'Falta de operador', 'Outro'];

let db = null;

/* ---------- utilitários ---------- */
const hoje = () => isoData(new Date());
function isoData(d) { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); }
function somarDias(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoData(d); }
function mesDe(iso) { return iso.slice(0, 7); }
function soma(arr, f) { let t = 0; for (const x of arr) t += +(f ? f(x) : x) || 0; return t; }
function arred(n, c = 2) { const p = 10 ** c; return Math.round(n * p) / p; }

async function hashSenha(senha, sal) {
  const dados = new TextEncoder().encode(sal + '::' + senha);
  if (crypto.subtle) {
    const h = await crypto.subtle.digest('SHA-256', dados);
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0; for (const b of dados) h = (h * 31 + b) >>> 0; return 'x' + h.toString(16);
}
function novoSal() { return Math.random().toString(36).slice(2, 12); }

/* ---------- base de dados ---------- */
function carregarDB() {
  try { db = JSON.parse(localStorage.getItem(CHAVE_DB)); } catch { db = null; }
  return db;
}
function guardarDB() { localStorage.setItem(CHAVE_DB, JSON.stringify(db)); }
function dbVazia() {
  const d = { versao: 1, seq: {}, empresa: null, definicoes: { moeda: 'MZN', custoIndirecto: true } };
  for (const t of TABELAS) d[t] = [];
  return d;
}
function novoId(t) { db.seq[t] = (db.seq[t] || 0) + 1; return db.seq[t]; }
function inserir(t, reg) { reg.id = novoId(t); reg.criado = reg.criado || new Date().toISOString(); db[t].push(reg); return reg; }
function porId(t, id) { id = +id; return db[t].find(r => r.id === id); }
function actualizar(t, id, campos) { const r = porId(t, id); Object.assign(r, campos); return r; }
function remover(t, id) { id = +id; db[t] = db[t].filter(r => r.id !== id); }
function auditar(accao, det) {
  const u = sessaoUtilizador();
  db.auditoria.push({ id: novoId('auditoria'), quando: new Date().toISOString(), quem: u ? u.nome : '—', accao, det });
  if (db.auditoria.length > 600) db.auditoria.splice(0, db.auditoria.length - 600);
}
function sessaoUtilizador() {
  const id = +sessionStorage.getItem(CHAVE_SESSAO) || +localStorage.getItem(CHAVE_SESSAO);
  return id && db ? porId('users', id) : null;
}

/* ---------- cálculos ---------- */
const calc = {
  produzido(pid, ate) { return soma(db.producao.filter(p => p.produtoId === pid && (!ate || p.data <= ate)), p => p.qtd - (p.perdas || 0)); },
  entregue(pid) { let t = 0; for (const e of db.entregas) for (const i of e.itens) if (i.produtoId === pid) t += +i.qtd; return t; },
  stockProduto(pid) { const p = porId('produtos', pid); return (p.stockInicial || 0) + this.produzido(pid) - this.entregue(pid); },
  reservado(pid) {
    let t = 0;
    for (const e of db.encomendas) {
      if (e.estado === 'Cancelada') continue;
      for (const i of e.itens) if (i.produtoId === pid) t += Math.max(0, i.qtd - this.entregueItem(e, pid));
    }
    return t;
  },
  consumoMateria(mid, filtro) {
    let t = 0;
    for (const p of db.producao) {
      if (filtro && !filtro(p)) continue;
      const prod = porId('produtos', p.produtoId); if (!prod) continue;
      const r = prod.receita.find(x => x.materiaId === mid); if (r) t += r.qtd * p.qtd;
    }
    return t;
  },
  stockMateria(mid) { const m = porId('materias', mid); return (m.stockInicial || 0) + soma(db.entradas.filter(e => e.materiaId === mid), e => e.qtd) - this.consumoMateria(mid); },
  custoMateria(mid) {
    const ent = db.entradas.filter(e => e.materiaId === mid && e.qtd > 0);
    const ult = ent.slice(-4);
    if (ult.length) return soma(ult, e => e.custoTotal) / soma(ult, e => e.qtd);
    return porId('materias', mid).custo || 0;
  },
  custoMateriasUnit(pid) { const p = porId('produtos', pid); return soma(p.receita, r => r.qtd * this.custoMateria(r.materiaId)); },
  custoIndirectoUnit(mes) {
    // despesas operacionais (sem matéria-prima) do mês ÷ unidades produzidas no mês
    const desp = soma(db.despesas.filter(d => mesDe(d.data) === mes && d.categoria !== 'Matéria-prima'), d => d.valor);
    const und = soma(db.producao.filter(p => mesDe(p.data) === mes), p => p.qtd);
    return und ? desp / und : 0;
  },
  custoUnit(pid, mes) { return this.custoMateriasUnit(pid) + (db.definicoes.custoIndirecto ? this.custoIndirectoUnit(mes || mesDe(hoje())) * (porId('produtos', pid).pesoIndirecto || 1) : 0); },
  totalEncomenda(e) { return soma(e.itens, i => i.qtd * i.preco) - (e.desconto || 0) + (e.transporte || 0); },
  pagoEncomenda(e) { return soma(db.pagamentos.filter(p => p.encomendaId === e.id), p => p.valor); },
  entregueItem(e, pid) { let t = 0; for (const en of db.entregas) if (en.encomendaId === e.id) for (const i of en.itens) if (i.produtoId === pid) t += +i.qtd; return t; },
  estadoEntrega(e) {
    if (e.estado === 'Cancelada') return 'Cancelada';
    const tot = soma(e.itens, i => i.qtd), ent = soma(e.itens, i => Math.min(i.qtd, this.entregueItem(e, i.produtoId)));
    if (ent <= 0) return e.estado === 'Pronta' ? 'Pronta' : 'Pendente';
    return ent >= tot ? 'Entregue' : 'Entregue parcial';
  },
  estadoPagamento(e) {
    const tot = this.totalEncomenda(e), pago = this.pagoEncomenda(e);
    if (pago <= 0.009) return 'Por pagar';
    return pago + 0.01 >= tot ? 'Pago' : 'Parcial';
  },
  porReceber() { return soma(db.encomendas.filter(e => e.estado !== 'Cancelada'), e => Math.max(0, this.totalEncomenda(e) - this.pagoEncomenda(e))); },
  vendasPeriodo(de, ate) {
    // valor faturado = encomendas (não canceladas) com data no período
    return soma(db.encomendas.filter(e => e.estado !== 'Cancelada' && e.data >= de && e.data <= ate), e => this.totalEncomenda(e));
  },
  recebidoPeriodo(de, ate) { return soma(db.pagamentos.filter(p => p.data >= de && p.data <= ate), p => p.valor); },
  despesasPeriodo(de, ate) { return soma(db.despesas.filter(d => d.data >= de && d.data <= ate), d => d.valor); },
  producaoPeriodo(de, ate, pid) { return soma(db.producao.filter(p => p.data >= de && p.data <= ate && (!pid || p.produtoId === pid)), p => p.qtd); },
  perdasPeriodo(de, ate) { return soma(db.producao.filter(p => p.data >= de && p.data <= ate), p => p.perdas || 0); },
  vendidoProduto(pid, de, ate) {
    let q = 0, v = 0;
    for (const e of db.encomendas) {
      if (e.estado === 'Cancelada' || e.data < de || e.data > ate) continue;
      for (const i of e.itens) if (i.produtoId === pid) { q += +i.qtd; v += i.qtd * i.preco; }
    }
    return { q, v };
  },
  maquina(mid, de, ate) {
    const prod = db.producao.filter(p => p.maquinaId === mid && p.data >= de && p.data <= ate);
    const par = db.paragens.filter(p => p.maquinaId === mid && p.data >= de && p.data <= ate);
    const horas = soma(prod, p => p.horas || 0);
    const minPar = soma(par, p => p.minutos);
    const disp = horas > 0 ? Math.max(0, (horas * 60 - minPar) / (horas * 60)) : 0;
    return { unidades: soma(prod, p => p.qtd), perdas: soma(prod, p => p.perdas || 0), horas, minPar, paragens: par.length, disponibilidade: disp };
  },
  alertas() {
    const a = [];
    for (const m of db.materias) {
      const s = this.stockMateria(m.id);
      if (s <= 0) a.push({ tipo: 'vermelho', txt: `${m.nome}: sem stock`, link: '#/materias' });
      else if (s <= m.stockMinimo) a.push({ tipo: 'ambar', txt: `${m.nome}: stock baixo (${fmtQ(s)} ${m.unidade})`, link: '#/materias' });
    }
    for (const p of db.produtos.filter(x => x.activo !== false)) {
      const livre = this.stockProduto(p.id) - this.reservado(p.id);
      if (livre < 0) a.push({ tipo: 'ambar', txt: `${p.nome}: faltam ${fmtQ(-livre)} un para as encomendas`, link: '#/produtos' });
    }
    for (const m of db.maquinas) if (m.estado === 'Avariada') a.push({ tipo: 'vermelho', txt: `${m.nome} está avariada`, link: '#/maquinas' });
    for (const mn of db.manutencoes) if (mn.estado === 'Agendada' && mn.data <= somarDias(hoje(), 3)) a.push({ tipo: 'azul', txt: `Manutenção agendada: ${porId('maquinas', mn.maquinaId)?.nome} (${fmtData(mn.data)})`, link: '#/maquinas' });
    const atraso = db.encomendas.filter(e => !['Entregue', 'Cancelada'].includes(this.estadoEntrega(e)) && e.dataEntrega && e.dataEntrega < hoje());
    if (atraso.length) a.push({ tipo: 'vermelho', txt: `${atraso.length} encomenda(s) com entrega atrasada`, link: '#/encomendas' });
    return a;
  },
};

/* ---------- formatação ---------- */
const nfMoeda = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
const nfQ = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 2, useGrouping: 'always' });
function fmtMT(v) { return nfMoeda.format(v || 0) + ' MZN'; }
function fmtQ(v) { return nfQ.format(v || 0); }
function fmtCurto(v) {
  const a = Math.abs(v);
  if (a >= 1e6) return nfQ.format(arred(v / 1e6, 2)) + ' M';
  if (a >= 1e3) return nfQ.format(arred(v / 1e3, 1)) + ' mil';
  return nfQ.format(arred(v, 0));
}
function fmtData(iso) { if (!iso) return '—'; const [a, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${a}`; }
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
function fmtMes(ym) { const [a, m] = ym.split('-'); return `${MESES[+m - 1]} ${a.slice(2)}`; }
function fmtPct(v) { return nfQ.format(arred(v * 100, 1)) + ' %'; }

/* ---------- dados de demonstração ---------- */
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

async function criarEmpresa({ empresa, admin, demo }) {
  db = dbVazia();
  db.empresa = Object.assign({ nome: 'Minha Fábrica', cidade: 'Beira', provincia: 'Sofala' }, empresa);
  const sal = novoSal();
  inserir('users', { nome: admin.nome, username: admin.username, papel: 'ADMINISTRADOR', activo: true, sal, hash: await hashSenha(admin.senha, sal) });
  base();
  if (demo) await gerarDemo();
  guardarDB();
}

function base() {
  const M = (nome, unidade, custo, stockMinimo) => inserir('materias', { nome, unidade, custo, stockMinimo, stockInicial: 0 });
  const cim = M('Cimento 42.5N', 'sacos', 640, 150);
  const are = M('Areia grossa', 'm³', 1600, 12);
  const po = M('Pó de pedra', 'm³', 2100, 10);
  const brita = M('Brita 3/8', 'm³', 2600, 6);
  const cor = M('Corante (óxido de ferro)', 'kg', 180, 60);
  const R = (m, q) => ({ materiaId: m.id, qtd: q });
  const P = (codigo, nome, tipo, medidas, preco, receita, extra = {}) => inserir('produtos', Object.assign({ codigo, nome, tipo, medidas, preco, receita, activo: true, stockInicial: 0, pesoIndirecto: 1 }, extra));
  P('BL10', 'Bloco 10', 'Bloco', '40×20×10 cm', 34, [R(cim, 0.020), R(are, 0.0036), R(po, 0.0025)], { pesoIndirecto: 0.8 });
  P('BL15', 'Bloco 15', 'Bloco', '40×20×15 cm', 46, [R(cim, 0.028), R(are, 0.005), R(po, 0.0035)]);
  P('BL20', 'Bloco 20', 'Bloco', '40×20×20 cm', 58, [R(cim, 0.036), R(are, 0.0065), R(po, 0.0045)], { pesoIndirecto: 1.2 });
  P('PVH6', 'Pavê Holandês 6 cm', 'Pavê', '20×10×6 cm · 50 un/m²', 16, [R(cim, 0.009), R(are, 0.001), R(po, 0.0013), R(brita, 0.0004)], { pesoIndirecto: 0.35 });
  P('PVZ8', 'Pavê Zig-Zag 8 cm', 'Pavê', '22×11×8 cm · 40 un/m²', 21, [R(cim, 0.012), R(are, 0.0013), R(po, 0.0017), R(brita, 0.0006), R(cor, 0.004)], { pesoIndirecto: 0.45 });
  inserir('maquinas', { nome: 'Máquina de blocos QT4-25', tipo: 'Prensa hidráulica', estado: 'Operacional', capacidade: 2600, notas: 'Moldes: bloco 10, 15 e 20' });
  inserir('maquinas', { nome: 'Prensa de pavê QT6-15', tipo: 'Prensa vibro-compressora', estado: 'Operacional', capacidade: 9000, notas: 'Moldes: holandês e zig-zag' });
}

async function gerarDemo() {
  const r = rng(20261207);
  const ri = (a, b) => Math.floor(a + r() * (b - a + 1));
  const esc = arr => arr[Math.floor(r() * arr.length)];
  const t0 = hoje();
  const inicio = somarDias(t0, -120);

  // utilizadores
  for (const [nome, username, papel, senha] of [['Ana Muchanga', 'ana', 'GESTOR', 'gestor123'], ['Carlos Tembe', 'operador', 'OPERADOR', '1234'], ['Fátima Sitoe', 'fatima', 'OPERADOR', '1234']]) {
    const sal = novoSal(); inserir('users', { nome, username, papel, activo: true, sal, hash: await hashSenha(senha, sal) });
  }

  // clientes
  const clientes = [
    ['Construções Chiveve, Lda', '84 512 3344', 'Beira, Ponta-Gêa', '400 112 873'],
    ['Imobiliária Macuti, SA', '86 300 2211', 'Beira, Macuti', '400 337 109'],
    ['Ferragens Munhava', '87 771 0402', 'Beira, Munhava', ''],
    ['Obras Públicas Dondo (empreiteiro)', '84 900 1188', 'Dondo', '400 561 002'],
    ['Sr. João Mabunda', '84 233 9011', 'Beira, Manga', ''],
    ['Condomínio Palmeiras', '85 140 7766', 'Beira, Estoril', '401 009 554'],
    ['Escola Primária Inhamízua (obra)', '86 455 6120', 'Beira, Inhamízua', ''],
    ['Sra. Luísa Chissano', '87 309 4455', 'Nhamatanda', ''],
  ].map(([nome, telefone, local, nuit]) => inserir('clientes', { nome, telefone, local, nuit, notas: '' }));

  // stock inicial de produto e matéria
  db.produtos[0].stockInicial = 800; db.produtos[1].stockInicial = 1500; db.produtos[2].stockInicial = 600; db.produtos[3].stockInicial = 3000; db.produtos[4].stockInicial = 1500;
  const precoCompra = { 1: 640, 2: 1600, 3: 2100, 4: 2600, 5: 180 };
  const forn = { 1: 'Cimentos da Beira (distribuidor)', 2: 'Areeiro Rio Pungué', 3: 'Pedreira de Inchope', 4: 'Pedreira de Inchope', 5: 'Ferragens Munhava' };
  db.materias[0].stockInicial = 420; db.materias[1].stockInicial = 45; db.materias[2].stockInicial = 32; db.materias[3].stockInicial = 10; db.materias[4].stockInicial = 40;
  const sim = { 1: 420, 2: 45, 3: 32, 4: 10, 5: 40 };

  const operadores = ['Carlos Tembe', 'Fátima Sitoe', 'Zito Machava'];
  let d = inicio;
  while (d <= t0) {
    const dow = new Date(d + 'T12:00:00').getDay();
    const mes = mesDe(d);
    if (dow !== 0) {
      const sab = dow === 6;
      // máquina de blocos: um produto por turno
      for (const turno of sab ? ['Manhã'] : ['Manhã', 'Tarde']) {
        if (d === t0 && turno === 'Tarde') continue;
        const pid = esc([1, 2, 2, 2, 3, 3, 3]);
        const horas = sab ? 5 : 7.5;
        let qtd = Math.round((pid === 3 ? 650 : pid === 2 ? 760 : 880) * (horas / 7.5) * (0.82 + r() * 0.25) / 10) * 10;
        let perdas = Math.round(qtd * (0.008 + r() * 0.025));
        if (r() < 0.12) {
          const min = ri(30, 150); qtd = Math.round(qtd * (1 - min / (horas * 60)) / 10) * 10;
          inserir('paragens', { data: d, maquinaId: 1, turno, motivo: esc(['Falta de energia', 'Falta de energia', 'Avaria mecânica', 'Troca de molde', 'Falta de matéria-prima']), minutos: min, notas: '' });
        }
        inserir('producao', { data: d, turno, maquinaId: 1, produtoId: pid, qtd, perdas, horas, operador: esc(operadores), notas: '' });
      }
      // prensa de pavê
      if (dow === 2 || dow === 4 || (dow === 6 && r() < 0.5) || r() < 0.15) {
        const pid = r() < 0.62 ? 4 : 5;
        const horas = sab ? 5 : 7.5;
        let qtd = Math.round((pid === 4 ? 2600 : 2000) * (horas / 7.5) * (0.8 + r() * 0.25) / 50) * 50;
        const perdas = Math.round(qtd * (0.01 + r() * 0.03));
        if (r() < 0.1) {
          const min = ri(30, 120); qtd = Math.round(qtd * (1 - min / (horas * 60)) / 50) * 50;
          inserir('paragens', { data: d, maquinaId: 2, turno: 'Manhã', motivo: esc(['Falta de energia', 'Avaria mecânica', 'Limpeza', 'Troca de molde']), minutos: min, notas: '' });
        }
        inserir('producao', { data: d, turno: 'Manhã', maquinaId: 2, produtoId: pid, qtd, perdas, horas, operador: esc(operadores), notas: '' });
      }
    }
    // consumo do dia e compras quando o stock fica baixo
    for (const p of db.producao.filter(x => x.data === d)) for (const rc of porId('produtos', p.produtoId).receita) sim[rc.materiaId] -= rc.qtd * p.qtd;
    for (const [mid, nivel, lote] of [[1, 220, [380, 460]], [2, 22, [40, 50]], [3, 16, [30, 38]], [4, 4, [9, 12]]]) {
      if (sim[mid] < nivel && d < t0) {
        const q = ri(lote[0], lote[1]); sim[mid] += q;
        const pu = precoCompra[mid] * (0.97 + r() * 0.08);
        const ent = inserir('entradas', { data: d, materiaId: mid, qtd: q, custoTotal: arred(q * pu, 0), fornecedor: forn[mid], guia: 'GR-' + ri(1000, 9999) });
        inserir('despesas', { data: d, categoria: 'Matéria-prima', descricao: `${porId('materias', mid).nome} — ${fmtQ(q)} ${porId('materias', mid).unidade}`, valor: ent.custoTotal, entradaId: ent.id, metodo: 'Transferência' });
      }
    }
    // corante: compras raras, para gerar alerta de stock baixo
    if ((d === somarDias(inicio, 5) || d === somarDias(inicio, 62))) {
      const q = 70; const ent = inserir('entradas', { data: d, materiaId: 5, qtd: q, custoTotal: q * 180, fornecedor: forn[5], guia: 'GR-' + ri(1000, 9999) });
      inserir('despesas', { data: d, categoria: 'Matéria-prima', descricao: 'Corante — 70 kg', valor: ent.custoTotal, entradaId: ent.id, metodo: 'Numerário' });
    }
    // despesas fixas
    const dia = +d.slice(8);
    if (dia === 28) inserir('despesas', { data: d, categoria: 'Salários', descricao: 'Salários de ' + fmtMes(mes) + ' (11 trabalhadores)', valor: 98500, metodo: 'Transferência' });
    if (dia === 5) inserir('despesas', { data: d, categoria: 'Energia', descricao: 'EDM — factura de energia', valor: ri(21000, 27000), metodo: 'M-Pesa' });
    if (dia === 1) inserir('despesas', { data: d, categoria: 'Renda', descricao: 'Renda do estaleiro', valor: 25000, metodo: 'Transferência' });
    if (dia === 10) inserir('despesas', { data: d, categoria: 'Água', descricao: 'FIPAG — água', valor: ri(3500, 5200), metodo: 'M-Pesa' });
    if (dow === 1) inserir('despesas', { data: d, categoria: 'Combustível', descricao: 'Gasóleo — camião de entregas e gerador', valor: ri(5500, 9800), metodo: 'Numerário' });
    if (r() < 0.04) inserir('despesas', { data: d, categoria: 'Outros', descricao: esc(['Luvas e botas de protecção', 'Material de escritório', 'Óleo para moldes', 'Paletes de madeira']), valor: ri(1500, 6500), metodo: 'Numerário' });
    d = somarDias(d, 1);
  }

  // manutenções
  inserir('manutencoes', { data: somarDias(t0, -85), maquinaId: 1, tipo: 'Preventiva', descricao: 'Troca de óleo hidráulico e filtros', custo: 14500, estado: 'Concluída', fornecedor: 'Hidráulica Beira' });
  inserir('manutencoes', { data: somarDias(t0, -47), maquinaId: 2, tipo: 'Correctiva', descricao: 'Substituição do vibrador do molde', custo: 22800, estado: 'Concluída', fornecedor: 'Mecânica Chiveve' });
  inserir('manutencoes', { data: somarDias(t0, -19), maquinaId: 2, tipo: 'Correctiva', descricao: 'Rolamentos do vibrador', custo: 6200, estado: 'Concluída', fornecedor: 'Mecânica Chiveve' });
  inserir('manutencoes', { data: somarDias(t0, 2), maquinaId: 1, tipo: 'Preventiva', descricao: 'Revisão geral e troca de molde bloco 15', custo: 18000, estado: 'Agendada', fornecedor: 'Hidráulica Beira' });
  for (const m of db.manutencoes) if (m.estado === 'Concluída') inserir('despesas', { data: m.data, categoria: 'Manutenção', descricao: `${porId('maquinas', m.maquinaId).nome} — ${m.descricao}`, valor: m.custo, manutencaoId: m.id, metodo: 'Numerário' });

  // encomendas, entregas, pagamentos
  let n = 0;
  const encomendado = {};
  d = somarDias(inicio, 3);
  while (d <= t0) {
    const pedidos = [];
    for (const prod of db.produtos) {
      const disp = prod.stockInicial + calc.produzido(prod.id, d) - (encomendado[prod.id] || 0);
      const lote = prod.tipo === 'Pavê' ? 3500 : 1600;
      if (disp > lote && r() < 0.55) pedidos.push([prod, disp]);
    }
    if (pedidos.length && new Date(d + 'T12:00:00').getDay() !== 0) {
      const cli = esc(clientes);
      const itens = [];
      for (const [prod, disp] of pedidos.slice(0, r() < 0.6 ? 1 : 2)) {
        const passo = prod.tipo === 'Pavê' ? 50 : 100;
        const qtd = Math.max(passo, Math.round(Math.min(disp * (0.35 + r() * 0.45), prod.tipo === 'Pavê' ? 11000 : 4500) / passo) * passo);
        encomendado[prod.id] = (encomendado[prod.id] || 0) + qtd;
        const preco = prod.preco - (qtd >= 2000 && prod.tipo === 'Bloco' ? 2 : 0);
        itens.push({ produtoId: prod.id, qtd, preco });
      }
      const transporte = r() < 0.55 ? ri(3, 9) * 500 : 0;
      const enc = inserir('encomendas', { numero: `EN${d.slice(0, 4)}-${String(++n).padStart(4, '0')}`, data: d, clienteId: cli.id, itens, desconto: 0, transporte, dataEntrega: somarDias(d, ri(2, 7)), local: cli.local, estado: 'Confirmada', notas: '' });
      const idade = (new Date(t0) - new Date(d)) / 864e5;
      // entregas
      if (idade > 5 || (idade > 1 && r() < 0.5)) {
        const parcial = idade < 12 && r() < 0.35;
        const de = somarDias(d, ri(1, Math.min(4, Math.max(1, Math.floor(idade)))));
        inserir('entregas', { numero: `GE-${String(db.entregas.length + 1).padStart(4, '0')}`, data: de <= t0 ? de : t0, encomendaId: enc.id, itens: itens.map(i => ({ produtoId: i.produtoId, qtd: parcial ? Math.round(i.qtd / 2 / 50) * 50 : i.qtd })), viatura: esc(['AEB-221-MC (Tata 10t)', 'ACD-904-MC (Isuzu 6t)']), motorista: esc(['Armando Sitoe', 'Jorge Cossa']), recebidoPor: '', notas: '' });
      }
      // pagamentos
      const tot = calc.totalEncomenda(enc);
      const sorte = r();
      if (idade > 3) {
        if (sorte < 0.76) inserir('pagamentos', { data: somarDias(d, ri(0, 3)), encomendaId: enc.id, valor: tot, metodo: esc(METODOS), ref: '' });
        else if (sorte < 0.94) inserir('pagamentos', { data: d, encomendaId: enc.id, valor: arred(tot / 2, 0), metodo: esc(METODOS), ref: 'Adiantamento 50%' });
      } else if (sorte < 0.5) inserir('pagamentos', { data: d, encomendaId: enc.id, valor: arred(tot / 2, 0), metodo: esc(METODOS), ref: 'Adiantamento 50%' });
    }
    d = somarDias(d, 1);
  }
  for (const p of db.pagamentos) if (p.data > t0) p.data = t0;
  db.encomendas[db.encomendas.length - 1].estado = 'Pronta';
}
