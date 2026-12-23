/* HD Gestão — núcleo: dados, utilitários, componentes, login, grupo, utilizadores, definições e backup.
   Um só sistema para os negócios do grupo (fábrica de blocos e transportes). Funciona sem internet. */
'use strict';

const APP = { nome: 'HD Gestão', versao: '1.7.0', autor: 'KingBalas Ltd' };
const NATIVO = typeof window !== 'undefined' && !!window.hd;   // dentro do programa Windows (Electron)
const CHAVE_DB = 'hd-gestao-db-v1';
const CHAVE_SESSAO = 'hd-gestao-sessao';

const PAPEIS = { ADMINISTRADOR: 'Administrador', GESTOR: 'Gestor', FINANCEIRO: 'Financeiro', OPERADOR: 'Operador' };
const METODOS = ['Numerário', 'M-Pesa', 'e-Mola', 'Transferência', 'Cheque'];

/* Os módulos (negócios) registam-se aqui: MODULOS.f = fábrica, MODULOS.t = transportes */
const MODULOS = {};
const ORDEM_MOD = ['f', 't'];
const PG = {};      // páginas do grupo
const ACC = {};     // acções dos botões (data-acc)
const FORMS = {};   // formulários por tabela (data-t)
const MIGRACOES = [];  // funções que actualizam dados antigos; devolvem true se mudaram algo
const REGRAS_APAGAR = {}; // tabela -> função(reg) que devolve mensagem de bloqueio ou faz limpeza
const TABELAS_GRUPO = []; // tabelas que não pertencem a nenhum negócio (ex.: departamento financeiro)

let db = null;

/* ---------- utilitários ---------- */
const hoje = () => isoData(new Date());
function isoData(d) { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); }
function somarDias(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoData(d); }
function mesDe(iso) { return iso.slice(0, 7); }
function soma(arr, f) { let t = 0; for (const x of arr) t += +(f ? f(x) : x) || 0; return t; }
function arred(n, c = 2) { const p = 10 ** c; return Math.round(n * p) / p; }
function inicioSemana(iso) { const d = new Date(iso + 'T12:00:00'); const k = (d.getDay() + 6) % 7; return somarDias(iso, -k); }
function ultimosMeses(n) { const r = []; const d = new Date(hoje() + 'T12:00:00'); d.setDate(1); for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setMonth(d.getMonth() - i); r.push(isoData(x).slice(0, 7)); } return r; }
function fimMes(ym) { const [a, m] = ym.split('-').map(Number); return isoData(new Date(a, m, 0, 12)); }
const saud = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 19 ? 'Boa tarde' : 'Boa noite'; };

/* palavras-passe: PBKDF2-SHA256, 120 000 iterações, sal aleatório por utilizador */
function novoSal() { const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function hashSenha(senha, sal) {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: 120000 }, chave, 256);
  return 'pbkdf2$' + [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- formatação ---------- */
const nfMoeda = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
const nfQ = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 2, useGrouping: 'always' });
const nfQ4 = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 4, useGrouping: 'always' });
function fmtMT(v) { return nfMoeda.format(v || 0) + ' MZN'; }
function fmtQ(v) { return nfQ.format(v || 0); }
function fmtCurto(v) {
  const a = Math.abs(v || 0);
  if (a >= 1e6) return nfQ.format(arred(v / 1e6, 2)) + ' M';
  if (a >= 1e3) return nfQ.format(arred(v / 1e3, 1)) + ' mil';
  return nfQ.format(arred(v || 0, 0));
}
function fmtData(iso) { if (!iso) return '—'; const [a, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${a}`; }
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
function fmtMes(ym) { const [a, m] = ym.split('-'); return `${MESES[+m - 1]} ${a.slice(2)}`; }
function fmtPct(v) { return nfQ.format(arred((v || 0) * 100, 1)) + ' %'; }
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- base de dados ---------- */
function todasTabelas() { return ['users', 'clientes', 'auditoria', ...TABELAS_GRUPO, ...ORDEM_MOD.flatMap(m => MODULOS[m].tabelas)]; }
function dbVazia() {
  const d = { app: 'hd-gestao', versao: 1, seq: {}, empresa: null, negocios: {}, definicoes: { moeda: 'MZN', custoIndirecto: true } };
  for (const t of todasTabelas()) d[t] = [];
  for (const m of ORDEM_MOD) d.negocios[m] = { activo: true, nome: MODULOS[m].nomePadrao };
  return d;
}
function completarDB() { // garante tabelas novas em dados antigos
  for (const t of todasTabelas()) if (!Array.isArray(db[t])) db[t] = [];
  db.seq = db.seq || {}; db.negocios = db.negocios || {}; db.definicoes = db.definicoes || { moeda: 'MZN', custoIndirecto: true };
  for (const m of ORDEM_MOD) if (!db.negocios[m]) db.negocios[m] = { activo: true, nome: MODULOS[m].nomePadrao };
  let mudou = false; for (const f of MIGRACOES) mudou = f() || mudou;
  return mudou;
}
async function carregarDB() {
  try {
    const txt = NATIVO ? await hd.carregar() : localStorage.getItem(CHAVE_DB);
    db = txt ? JSON.parse(txt) : null;
  } catch { db = null; }
  if (db && completarDB()) guardarDB();
  return db;
}
function guardarDB() {
  const ligado = db?._sinc && typeof sinc !== 'undefined';
  if (ligado) sinc.detectar();   // marca o que mudou, para enviar aos outros computadores
  const s = JSON.stringify(db);
  if (NATIVO) hd.guardar(s); else localStorage.setItem(CHAVE_DB, s);
  if (ligado) sinc.agendar();
}
function novoId(t) { if (db._sinc?.disp && typeof sinc !== 'undefined') return sinc.novoId(); db.seq[t] = (db.seq[t] || 0) + 1; return db.seq[t]; }
// próximo número de documento (ex.: EN2026-0007): o maior que já existe + 1
function proximoNumero(t, prefixo, dig = 4) { const n = db[t].filter(x => x.numero?.startsWith(prefixo)).map(x => +x.numero.slice(prefixo.length) || 0).reduce((a, b) => Math.max(a, b), 0) + 1; return prefixo + String(n).padStart(dig, '0'); }
function inserir(t, reg) { reg.id = novoId(t); reg.criado = reg.criado || new Date().toISOString(); db[t].push(reg); return reg; }
function porId(t, id) { id = +id; return db[t].find(r => r.id === id); }
function actualizar(t, id, campos) { const r = porId(t, id); Object.assign(r, campos); return r; }
function remover(t, id) { id = +id; db[t] = db[t].filter(r => r.id !== id); }
function auditar(accao, det) {
  const u = sessaoUtilizador();
  db.auditoria.push({ id: novoId('auditoria'), quando: new Date().toISOString(), quem: u ? u.nome : '—', accao, det });
  if (db.auditoria.length > 1500) db.auditoria.splice(0, db.auditoria.length - 1500);
}
function sessaoUtilizador() {
  const id = +sessionStorage.getItem(CHAVE_SESSAO) || +localStorage.getItem(CHAVE_SESSAO);
  const u = id && db ? porId('users', id) : null;
  return u && u.activo ? u : null;
}
const negocioActivo = m => db.negocios[m]?.activo !== false;
const nomeNeg = m => db.negocios[m]?.nome || MODULOS[m].nomePadrao;

/* ---------- ícones (traço, 24×24) ---------- */
const IC = {
  setas: '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>', seta: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  grupo: '<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6M9 10h.01M15 10h.01"/>',
  fabrica: '<path d="M2 20V9l6 4V9l6 4V4h6v16z"/><path d="M6 17h2M11 17h2M16 17h2"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  camadas: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  caixa: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  tijolo: '<rect x="2" y="5" width="20" height="14" rx="1"/><path d="M2 12h20M8 5v7M16 12v7"/>',
  carrinho: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1.5 1.5 0 0 0 1.5 1.1h8.6a1.5 1.5 0 0 0 1.5-1.1L21 7H6"/>',
  camiao: '<path d="M1 4h13v12H1zM14 8h4l4 4v4h-8z"/><circle cx="5.5" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>',
  clientes: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  grafico: '<path d="M3 3v18h18"/><path d="m7 14 4-4 3 3 5-6"/>',
  dinheiro: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  carteira: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M16 15h2"/>',
  receita: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  ficheiro: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
  utilizador: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  definicoes: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  lapis: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
  lixo: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  fechar: '<path d="M18 6 6 18M6 6l12 12"/>',
  pesquisa: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  alerta: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  ok: '<path d="M20 6 9 17l-5-5"/>',
  tendencia: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
  relogio: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  pausa: '<circle cx="12" cy="12" r="10"/><path d="M10 15V9M14 15V9"/>',
  play: '<path d="m6 4 14 8-14 8z"/>',
  chave: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  imprimir: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  descarregar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  carregar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  voltar: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
  bd: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>',
  volante: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/><path d="M12 14v8M10 12H2M14 12h8"/>',
  documento: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m9 15 2 2 4-4"/>',
  rota: '<circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/>',
  despacho: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  bomba: '<path d="M3 22h12M4 9h10M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.8a2 2 0 0 0-.6-1.4L18 5"/>',
  ferramenta: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
};
const ic = (n, s = 17) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC[n] || ''}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);

/* ---------- permissões ---------- */
const eu = () => sessaoUtilizador();
/* Cada utilizador tem uma lista do que pode ver (páginas de cada negócio) e do que pode fazer.
   O perfil (Gestor, Financeiro, Operador) é só o modelo inicial; o administrador marca e desmarca à vontade.
   Utilizadores antigos, sem lista, usam o modelo do seu perfil. */
const PAG_DINHEIRO = ['financeiro', 'despesas', 'recebimentos', 'receitas', 'pagamentos', 'relatorios', 'encomendas', 'pessoal', 'descontos', 'salarios'];
const ACCOES_PERM = [
  ['lancar', 'Registar dados novos', 'Produção, entregas, viagens, combustível, despesas…'],
  ['editar', 'Alterar registos já feitos', 'Editar, cancelar, acertar stock, anular pagamentos'],
  ['apagar', 'Apagar registos', 'Apagar não pode ser desfeito'],
  ['dinheiro', 'Ver valores em dinheiro', 'Preços, custos, vendas, salários e lucros'],
];
const ACC_EDITAR = new Set(['editar', 'acertar-stock', 'cancelar-encomenda', 't-cancelar', 'p-anular']);
const ACC_APAGAR = new Set(['apagar']);
function paginasModulo(m) { const M = MODULOS[m]; return M ? M.nav.flatMap(([, it]) => it.map(i => i[0])).filter(p => p !== 'painel') : []; }
function permPadrao(papel) {
  const paginas = {};
  for (const m of ORDEM_MOD) {
    const M = MODULOS[m]; if (!M) continue;
    paginas[m] = paginasModulo(m).filter(p => ['ADMINISTRADOR', 'GESTOR'].includes(papel) || (p === 'clientes' ? papel !== 'OPERADOR' : (M.acesso[papel] || []).includes(p)));
  }
  paginas.g = papel === 'OPERADOR' ? [] : [...(['ADMINISTRADOR', 'GESTOR'].includes(papel) ? ['inicio', 'definicoes'] : ['inicio']), 'fin', 'findoc'];
  return { paginas, dinheiro: papel !== 'OPERADOR', lancar: true, editar: papel !== 'OPERADOR', apagar: ['ADMINISTRADOR', 'GESTOR'].includes(papel) };
}
function permDe(u) {
  if (!u) return null; if (u.papel === 'ADMINISTRADOR') return permPadrao(u.papel); if (u.perm) return u.perm;
  // utilizador antigo sem permissões gravadas: só vê o departamento financeiro (que junta todos os negócios) se já via todos os negócios
  const P = permPadrao(u.papel);
  if (u.negocios && !ORDEM_MOD.filter(negocioActivo).every(m => u.negocios.includes(m))) P.paginas.g = P.paginas.g.filter(p => p !== 'fin' && p !== 'findoc');
  return P;
}
const verDinheiro = () => { const u = eu(); return !!u && (u.papel === 'ADMINISTRADOR' || !!permDe(u).dinheiro); };
const ehAdmin = () => eu()?.papel === 'ADMINISTRADOR';
function modulosDe(u) {
  return ORDEM_MOD.filter(m => negocioActivo(m) && (u.papel === 'ADMINISTRADOR' || (u.perm ? (u.perm.paginas?.[m] || []).length > 0 : (!u.negocios || u.negocios.includes(m)))));
}
function verGrupo(u) { return u.papel === 'ADMINISTRADOR' || (permDe(u).paginas.g || []).includes('inicio'); }
function pode(mod, pag) {
  const u = eu(); if (!u) return false;
  const admin = u.papel === 'ADMINISTRADOR', P = permDe(u);
  if (mod === 'g') {
    if (pag === 'utilizadores') return admin;
    if (pag === 'definicoes') return admin || (P.paginas.g || []).includes('definicoes');
    if (pag === 'inicio' || pag === 'consolidado') return verGrupo(u) && verDinheiro() && modulosDe(u).length > 0;
    if (pag === 'escolher') return opcoesEntrada(u).length > 1;
    if (['fin', 'finmov', 'finrel', 'finpasta'].includes(pag)) return admin || ((P.paginas.g || []).includes('fin') && !!P.dinheiro);   // departamento financeiro
    if (pag === 'findoc') return admin || (P.paginas.g || []).includes('findoc');
    return false;
  }
  const M = MODULOS[mod]; if (!M || !modulosDe(u).includes(mod)) return false;
  if (admin) return true;
  const p = M.alias?.[pag] || pag;
  if (p === 'painel') return true;
  if (PAG_DINHEIRO.includes(p) && !P.dinheiro) return false;
  return (P.paginas[mod] || []).includes(p);
}
function tipoAccao(a) {
  if (ACC_APAGAR.has(a)) return 'apagar';
  if (ACC_EDITAR.has(a)) return 'editar';
  if (/^(t-|p-)?nov[oa]-|^enc-novo-cliente$|^t-desp-viagem$/.test(a) && a !== 'novo-utilizador') return 'lancar';
  return null;
}
function podeAccao(a) { const t = tipoAccao(a), u = eu(); if (!t || !u || u.papel === 'ADMINISTRADOR') return true; return !!permDe(u)[t]; }
function marcarPermissoes() {
  const u = eu(), h = document.documentElement;
  h.dataset.sem = !u || u.papel === 'ADMINISTRADOR' ? '' : ['lancar', 'editar', 'apagar'].filter(k => !permDe(u)[k]).join(' ');
}
function opcoesEntrada(u) { const mods = modulosDe(u); return [...mods, ...(verGrupo(u) && (u.papel === 'ADMINISTRADOR' || permDe(u).dinheiro) && mods.length > 1 ? ['g'] : []), ...(pode('g', 'fin') || pode('g', 'findoc') ? ['fin'] : [])]; }
function rotaInicial(u) {
  const mods = modulosDe(u);
  const ops = opcoesEntrada(u);
  if (ops.length > 1) return '#/g/escolher';
  if (ops[0] === 'fin') return pode('g', 'fin') ? '#/g/fin' : '#/g/findoc';
  return mods.length ? `#/${mods[0]}/painel` : '#/g/semacesso';
}

/* ---------- navegação ---------- */
let rota = { mod: 'g', pag: 'inicio', arg: undefined };
const filtros = {};
function ir(h) { location.hash = h; }
window.addEventListener('hashchange', desenhar);
document.addEventListener('click', aoClicar);
document.addEventListener('input', aoEscrever);
document.addEventListener('change', aoMudar);
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharModal(); });

async function iniciar() {
  await carregarDB();
  desenhar();
}

function desenhar() {
  const raiz = $('#raiz');
  if (!db) { if (!$('#f-assistente')) { raiz.innerHTML = ecraAssistente(); } return; }
  const u = eu(); marcarPermissoes();
  if (!u) { if ($('#f-login')) return; document.body.className = 'mod-g'; raiz.innerHTML = ecraLogin(); setTimeout(() => $('#l-user')?.focus(), 30); return; }
  const partes = location.hash.replace(/^#\/?/, '').split('/');
  let [mod, pag, arg] = partes;
  if (!mod) { ir(rotaInicial(u)); return; }
  if (!pag) pag = mod === 'g' ? 'inicio' : 'painel';
  const paginas = mod === 'g' ? PG : MODULOS[mod]?.paginas;
  if (!paginas || !paginas[pag] || !pode(mod, pag)) {
    const ini = rotaInicial(u);
    if (location.hash !== ini) { ir(ini); return; }
    raiz.innerHTML = `<div style="padding:40px">Sem acesso. <a href="#" data-acc="sair">Sair</a></div>`; return;
  }
  rota = { mod, pag, arg };
  if (mod === 'g' && pag === 'escolher') { document.body.className = 'mod-g'; raiz.innerHTML = ecraEscolha(); document.title = `${APP.nome} — ${db.empresa.nome}`; return; }
  document.body.className = 'mod-' + mod;
  const conteudo = paginas[pag](arg);
  if (!$('.aplicacao')) raiz.innerHTML = moldura();
  $('.lateral').outerHTML = barraLateral();
  $('.conteudo').innerHTML = conteudo;
  travarCodigos($('.conteudo'));
  $('.conteudo').scrollTop = 0;
  const tit = document.querySelector('.cabecalho h1')?.textContent || '';
  document.title = `${tit} — ${mod === 'g' ? db.empresa.nome : nomeNeg(mod)} — ${APP.nome}`;
}
// matrículas (AGB-530-MC), nº de viagem/encomenda (VG2026-0127) e valores nunca se partem em duas linhas
const RE_COD = /\b[A-Z]{2,4}-\d{2,4}-[A-Z]{2}\b|\b[A-Z]{2}\d{4}-\d{3,5}\b|[−+-]?\d{1,3}(?:[  ]\d{3})+(?:,\d{2})?(?: MZN)?/g;
function travarCodigos(raiz) {
  if (!raiz) return;
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('script,style,textarea,input,select,option,.cod,svg') || !/[0-9]/.test(n.data) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const nos = []; let n; while ((n = w.nextNode())) nos.push(n);
  for (const t of nos) {
    RE_COD.lastIndex = 0; if (!RE_COD.test(t.data)) continue;
    RE_COD.lastIndex = 0; const frag = document.createDocumentFragment(); let i = 0, m;
    while ((m = RE_COD.exec(t.data))) { if (m.index > i) frag.append(t.data.slice(i, m.index)); const s = document.createElement('span'); s.className = 'cod'; s.textContent = m[0]; frag.append(s); i = m.index + m[0].length; }
    if (i < t.data.length) frag.append(t.data.slice(i));
    t.replaceWith(frag);
  }
}
function redesenhar() { const s = $('.conteudo')?.scrollTop; desenhar(); if (s && $('.conteudo')) $('.conteudo').scrollTop = s; }

function moldura() {
  const u = eu();
  const ini = u.nome.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();
  return `<div class="aplicacao"><aside class="lateral"></aside><div class="area">
    <header class="topo">
      <button class="icone-btn menu-btn" data-acc="menu">${ic('menu', 20)}</button>
      <div class="pesquisa">${ic('pesquisa', 15)}<input id="pesquisa-global" placeholder="Pesquisar clientes, encomendas, viagens, veículos…" autocomplete="off"><div class="resultados" hidden></div></div>
      <div id="act-estado"></div><div id="sinc-estado"></div><div class="utilizador"><div><div class="nome">${esc(u.nome)}</div><div class="papel">${PAPEIS[u.papel]}</div></div><div class="avatar">${esc(ini)}</div>
      <button class="icone-btn" title="Sair" data-acc="sair">${ic('sair', 18)}</button></div>
    </header><main class="conteudo"></main></div></div>`;
}

function barraLateral() {
  const u = eu(), { mod, pag } = rota;
  const M = MODULOS[mod];
  const activa = M?.alias?.[pag] || pag;
  const varios = opcoesEntrada(u).length > 1;
  let h = `<aside class="lateral"><a class="marca" href="${varios ? '#/g/escolher' : '#/'}" title="Escolher o negócio"><div class="marca-icone"><img src="img/marca.png" alt="HD Serviços"></div><div><div class="marca-nome">${esc(APP.nome)}</div><div class="marca-sub">${esc(db.empresa.nome)}</div></div></a>`;
  const ctx = M ? [mod, nomeNeg(mod), M.icone] : /^fin/.test(pag) ? ['g', 'Departamento financeiro', 'carteira'] : ['g', 'Visão geral do grupo', 'grupo'];
  h += `<a class="contexto" href="${varios ? '#/g/escolher' : '#/'}" ${varios ? '' : 'style="pointer-events:none"'}><span class="q ${ctx[0]}">${ic(ctx[2], 14)}</span><span><span class="n">${esc(ctx[1])}</span><small>${varios ? 'Mudar de negócio' : esc(db.empresa.nome)}</small></span>${varios ? `<span class="seta">${ic('setas', 15)}</span>` : ''}</a>`;
  h += '<nav class="nav">';
  const item = (href, nome, icone, act, sinal = '') => `<a class="item-nav ${act ? 'activo' : ''}" href="${href}">${ic(icone, 16)}<span>${nome}</span>${sinal}</a>`;
  if (M) {
    for (const [grupo, itens] of M.nav) {
      const vis = itens.filter(i => pode(mod, i[0])); if (!vis.length) continue;
      if (grupo) h += `<div class="grupo-nav">${grupo}</div>`;
      for (const [id, nome, icone] of vis) {
        const n = M.sinal?.(id);
        h += item(`#/${mod}/${id}`, nome, icone, activa === id, n ? `<span class="sinal">${n}</span>` : '');
      }
    }
  } else {
    if (pode('g', 'inicio')) h += `<div class="grupo-nav">Grupo</div>` + item('#/g/inicio', 'Visão geral', 'grid', pag === 'inicio') + item('#/g/consolidado', 'Relatório consolidado', 'ficheiro', pag === 'consolidado');
    const fi = [['fin', 'Painel financeiro', 'grafico'], ['finmov', 'Movimentos', 'dinheiro'], ['findoc', 'Documentos', 'ficheiro'], ['finpasta', 'Pasta do mês', 'camadas'], ['finrel', 'Relatórios', 'imprimir']].filter(x => pode('g', x[0]));
    if (fi.length) { h += `<div class="grupo-nav">Departamento financeiro</div>`; for (const [id, nome, icone] of fi) { const n = id === 'finmov' ? fin.alertas().length : 0; h += item(`#/g/${id}`, nome, icone, pag === id, n ? `<span class="sinal">${n}</span>` : ''); } }
  }
  const sis = [['utilizadores', 'Utilizadores', 'utilizador'], ['definicoes', 'Definições e backup', 'definicoes']].filter(x => pode('g', x[0]));
  if (sis.length) { h += `<div class="grupo-nav">Sistema</div>`; for (const [id, nome, icone] of sis) h += item(`#/g/${id}`, nome, icone, mod === 'g' && pag === id); }
  return h + `</nav><div class="rodape-lateral"><i></i>${db.demo ? 'Modo de demonstração' : db._sinc ? 'Ligado: ' + esc(db._sinc.grupo) : NATIVO ? 'Dados guardados neste computador' : 'Dados guardados neste navegador'}<span style="margin-left:auto">v${APP.versao}</span></div></aside>`;
}

/* ---------- componentes ---------- */
function migalhas() {
  const { mod, pag } = rota, M = MODULOS[mod];
  const ctx = M ? `<i style="background:${COR_NEG[mod]}"></i>${esc(nomeNeg(mod))}` : esc(db.empresa.nome);
  let sec = '';
  if (M) for (const [grupo, itens] of M.nav) { const it = itens.find(i => i[0] === (M.alias?.[pag] || pag)); if (it) sec = grupo ? `<span>/</span>${esc(grupo)}` : ''; }
  return `<div class="migalhas">${ctx}${sec}</div>`;
}
function cabecalho(titulo, sub, accoes = '') { return `<div class="cabecalho"><div>${db && eu() ? migalhas() : ''}<h1>${titulo}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="accoes">${accoes}</div></div>`; }
function btn(txt, acc, extra = '', cls = '') { return `<button class="btn ${cls}" data-acc="${acc}" ${extra}>${txt}</button>`; }
function btnPri(txt, acc, extra = '') { return btn(ic('mais', 16) + txt, acc, extra, 'pri'); }
function kpi(rotulo, valor, det, icone, cor, cls = '') {
  return `<div class="cartao kpi"><div class="kpi-icone c-${cor}">${ic(icone, 18)}</div><div><div class="rotulo">${rotulo}</div><div class="valor ${cls}">${valor}</div><div class="det">${det}</div></div></div>`;
}
function painel(titulo, sub, corpo, accoes = '', semPad = false) {
  return `<div class="cartao"><div class="painel-cab"><div><h3>${titulo}</h3>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="accoes">${accoes}</div></div>${semPad ? corpo : `<div class="painel-corpo">${corpo}</div>`}</div>`;
}
const CORES_ETQ = {
  'Pago': 'verde', 'Entregue': 'verde', 'Operacional': 'verde', 'Concluída': 'verde', 'Activo': 'verde', 'OK': 'verde', 'Disponível': 'verde', 'Válido': 'verde', 'Recebido': 'verde',
  'Parcial': 'ambar', 'Entregue parcial': 'ambar', 'Em manutenção': 'ambar', 'Em andamento': 'ambar', 'A vencer': 'ambar', 'Férias': 'ambar', 'Baixo': 'ambar',
  'Agendada': 'azul', 'Pronta': 'azul', 'Planeada': 'azul', 'Em viagem': 'azul', 'Em curso': 'roxo',
  'Pendente': 'cinza', 'Confirmada': 'cinza', 'Inactivo': 'cinza', 'Sem data': 'cinza',
  'Por pagar': 'vermelho', 'Avariada': 'vermelho', 'Cancelada': 'vermelho', 'Sem stock': 'vermelho', 'Vencido': 'vermelho', 'Suspenso': 'vermelho',
};
function etq(txt) { return `<span class="etq ${CORES_ETQ[txt] || 'cinza'}">${esc(txt)}</span>`; }
function etqNeg(m) { return MODULOS[m] ? `<span class="etq neg${m}">${esc(MODULOS[m].curto)}</span>` : `<span class="etq">Grupo</span>`; }
function opcoes(lista, sel, vazio) {
  return (vazio ? `<option value="">${vazio}</option>` : '') + lista.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(sel ?? '') ? 'selected' : ''}>${esc(t)}</option>`; }).join('');
}
function accLinha(tab, id, extra = '') {
  return `<td class="accoes-linha">${extra}<button class="icone-btn" title="Editar" data-acc="editar" data-t="${tab}" data-id="${id}">${ic('lapis', 15)}</button><button class="icone-btn" title="Apagar" data-acc="apagar" data-t="${tab}" data-id="${id}">${ic('lixo', 15)}</button></td>`;
}
function filtro(pag, chave, def) { filtros[pag] = filtros[pag] || {}; return filtros[pag][chave] ?? def; }
function inputFiltro(pag, chave, tipo = 'search', ph = '') { return `<input type="${tipo}" data-filtro="${pag}.${chave}" value="${esc(filtro(pag, chave, ''))}" placeholder="${ph}">`; }
function selFiltro(pag, chave, lista, vazio) { return `<select data-filtro="${pag}.${chave}">${opcoes(lista, filtro(pag, chave, ''), vazio)}</select>`; }
function limparFiltros(pag) { return `<button class="btn peq" data-acc="limpar-filtros" data-pag="${pag}" style="border:0">Limpar</button>`; }
function noPeriodo(pag, data) { const de = filtro(pag, 'de', ''), ate = filtro(pag, 'ate', ''); return (!de || data >= de) && (!ate || data <= ate); }
function contem(txt, q) { return !q || String(txt).toLowerCase().includes(q.toLowerCase()); }
const nomeCli = id => porId('clientes', id)?.nome || '—';
function linhasFicha(pares) { return `<table class="ficha-linhas"><tbody>${pares.map(([k, v]) => `<tr><td>${k}</td><td>${v ?? '—'}</td></tr>`).join('')}</tbody></table>`; }

const dataOk = d => d && d >= '2000' && d < '2100' ? d : '';   // data apagada ou ano a meio de escrever
function periodoSel(P, def = 'd30') {
  const p = filtro(P, 'periodo', def), t = hoje(), m = mesDe(t);
  const ant = ultimosMeses(2)[0];
  const map = { d30: [somarDias(t, -29), t, 'Últimos 30 dias'], hoje: [t, t, 'Hoje'], semana: [inicioSemana(t), t, 'Esta semana'], mes: [m + '-01', t, 'Este mês'], anterior: [ant + '-01', fimMes(ant), 'Mês anterior'], tri: [ultimosMeses(3)[0] + '-01', t, 'Últimos 3 meses'], ano: [t.slice(0, 4) + '-01-01', t, 'Este ano'], pers: [dataOk(filtro(P, 'de')) || m + '-01', dataOk(filtro(P, 'ate')) || t, 'Personalizado'] };
  const [de, ate, nome] = map[p] || map[def];
  const html = `<select data-filtro="${P}.periodo">${opcoes(Object.entries(map).map(([k, v]) => [k, v[2]]), p)}</select>` + (p === 'pers' ? inputFiltro(P, 'de', 'date') + inputFiltro(P, 'ate', 'date') : '');
  return { de, ate, nome, html };
}

/* ---------- gráficos SVG ---------- */
function grafBarras({ labels, series, altura = 240, empilhado = false, fmt = fmtCurto }) {
  // barras finas, topo arredondado 4px ancorado na base, 2px de separação, grelha discreta, legenda em cima
  const L = 900, H = altura, pe = 58, pb = 26, pt = 8, pd = 4;
  const n = labels.length || 1;
  const tot = labels.map((_, i) => empilhado ? soma(series, s => Math.max(0, s.valores[i])) : Math.max(...series.map(s => s.valores[i])));
  const minV = empilhado ? 0 : Math.min(0, ...series.flatMap(s => s.valores));
  const bruto = Math.max(1, ...tot);
  const passoBom = v => { const m = 10 ** Math.floor(Math.log10(v)), f = v / m; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * m; };
  const st = passoBom(Math.max(bruto, -minV) / 4);
  const max = Math.ceil(bruto / st) * st, min = minV < 0 ? -Math.ceil(-minV / st) * st : 0;
  const ah = H - pb - pt, aw = L - pe - pd, gw = aw / n, Y = v => pt + ah * (max - v) / (max - min);
  const topo = (x, y, w, h, r) => { r = Math.min(r, w / 2, Math.abs(h)); if (h <= 0.5) return ''; return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; };
  const baixo = (x, y, w, h, r) => { r = Math.min(r, w / 2, h); if (h <= 0.5) return ''; return `M${x},${y}V${y + h - r}Q${x},${y + h} ${x + r},${y + h}H${x + w - r}Q${x + w},${y + h} ${x + w},${y + h - r}V${y}Z`; };
  let g = '';
  const passos = Math.round((max - min) / st);
  for (let k = 0; k <= passos; k++) { const v = min + st * k, y = Y(v); g += `<line x1="${pe}" x2="${L - pd}" y1="${y}" y2="${y}" stroke="${Math.abs(v) < 1e-9 ? '#cfcfca' : '#eeeeeb'}" stroke-width="1"/><text x="${pe - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="#8a9099">${fmt(v)}</text>`; }
  labels.forEach((lb, i) => {
    const x0 = pe + gw * i;
    let marcas = '';
    if (empilhado) {
      const bw = Math.min(34, gw * 0.46), x = x0 + (gw - bw) / 2; let acc = 0;
      const vis = series.map((s, j) => [s, j]).filter(([s]) => s.valores[i] > 0);
      vis.forEach(([s], k) => { const v = s.valores[i], y1 = Y(acc + v), y0 = Y(acc), ultimo = k === vis.length - 1;
        marcas += ultimo ? `<path d="${topo(x, y1, bw, y0 - y1, 4)}" fill="${s.cor}"/>` : `<rect x="${x}" y="${y1 + 2}" width="${bw}" height="${Math.max(0, y0 - y1 - 2)}" fill="${s.cor}"/>`; acc += v; });
    } else {
      const ns = series.length, bw = Math.min(22, (gw * 0.62 - 2 * (ns - 1)) / ns), tw = bw * ns + 2 * (ns - 1), xs = x0 + (gw - tw) / 2;
      series.forEach((s, j) => { const v = s.valores[i], x = xs + j * (bw + 2);
        marcas += v >= 0 ? `<path d="${topo(x, Y(v), bw, Y(0) - Y(v), 4)}" fill="${s.cor}"/>` : `<path d="${baixo(x, Y(0), bw, Y(v) - Y(0), 4)}" fill="${s.cor}"/>`; });
    }
    const dica = `${esc(lb)} — ${series.map(s => `${esc(s.nome)}: ${fmtQ(Math.round(s.valores[i]))}`).join(' · ')}`;
    g += `<g class="col"><rect x="${x0}" y="${pt}" width="${gw}" height="${ah}" fill="transparent"><title>${dica}</title></rect>${marcas}</g>`;
    const salto = Math.ceil(n / 14);
    if (i % salto === 0) g += `<text x="${x0 + gw / 2}" y="${H - 6}" text-anchor="middle" font-size="11" fill="#8a9099">${esc(lb)}</text>`;
  });
  const leg = series.length > 1 ? `<div class="legenda">${series.map(s => `<span><i style="background:${s.cor}"></i>${esc(s.nome)}</span>`).join('')}</div>` : '';
  return `${leg}<svg class="grafico" viewBox="0 0 ${L} ${H}"><style>.col:hover rect:first-child{fill:rgba(21,24,28,.035)}</style>${g}</svg>`;
}
function grafDonut(partes, centro, sub) {
  const vis = partes.filter(p => p.valor > 0), tot = soma(vis, p => p.valor) || 1; let a = -Math.PI / 2, g = '';
  const R = 74, r = 56, cx = 80, cy = 80, gap = vis.length > 1 ? 0.035 : 0;
  for (const p of vis) {
    const f = p.valor / tot, a1 = a + gap / 2, a2 = a + f * Math.PI * 2 - gap / 2 - (f >= 1 ? 0.0001 : 0), lg = a2 - a1 > Math.PI ? 1 : 0;
    const P = (rad, ang) => `${(cx + rad * Math.cos(ang)).toFixed(2)},${(cy + rad * Math.sin(ang)).toFixed(2)}`;
    g += `<path d="M${P(R, a1)} A${R},${R} 0 ${lg} 1 ${P(R, a2)} L${P(r, a2)} A${r},${r} 0 ${lg} 0 ${P(r, a1)}Z" fill="${p.cor}"><title>${esc(p.nome)}: ${fmtQ(p.valor)}</title></path>`;
    a += f * Math.PI * 2;
  }
  g += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="26" font-weight="600" fill="#15181c" font-family="Inter Display, Inter">${centro}</text><text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="11" fill="#8a9099">${sub}</text>`;
  return `<div class="donut-wrap"><svg width="160" height="160" viewBox="0 0 160 160">${g}</svg><div class="donut-leg">${partes.map(p => `<div><i style="background:${p.cor}"></i>${esc(p.nome)}<b>${fmtQ(p.valor)}</b><span class="t-suave" style="width:52px;text-align:right">${fmtPct(p.valor / tot)}</span></div>`).join('')}</div></div>`;
}
// paleta categórica validada (ordem fixa, segura para daltonismo; ver skill dataviz)
const CORES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647', '#b4b9bf'];
const COR_NEG = { f: '#f47230', t: '#257de0' };
function barrasLista(itens, fmt = fmtCurto) {
  const max = Math.max(1, ...itens.map(i => i.valor)); const tot = soma(itens, i => i.valor) || 1;
  return `<div class="lista-barras">${itens.map(i => `<div class="linha"><div class="topo-l"><span>${esc(i.nome)}</span><span class="t-suave">${fmt(i.valor)} <span style="margin-left:6px">${fmtPct(i.valor / tot)}</span></span></div><div class="barra-prog"><div style="width:${100 * i.valor / max}%;background:${i.cor || 'var(--pri-600)'}"></div></div></div>`).join('') || '<div class="t-suave">Sem dados.</div>'}</div>`;
}

/* ==================================================================
   GRUPO — visão geral, consolidado, clientes, utilizadores, definições
   ================================================================== */
function resumoGrupo(de, ate) {
  const porNeg = {};
  for (const m of modulosDe(eu())) porNeg[m] = MODULOS[m].resumo(de, ate);
  const tot = { receita: 0, despesas: 0, recebido: 0, porReceber: 0 };
  for (const r of Object.values(porNeg)) for (const k in tot) tot[k] += r[k] || 0;
  tot.lucro = tot.receita - tot.despesas;
  return { porNeg, tot };
}

PG.inicio = () => {
  const u = eu(), P = 'g-inicio', per = periodoSel(P, 'd30'), { de, ate } = per;
  const mods = modulosDe(u);
  const { porNeg, tot } = resumoGrupo(de, ate);
  const meses = ultimosMeses(6);
  const porMes = meses.map(x => resumoGrupo(x + '-01', fimMes(x)));
  const alertas = mods.flatMap(m => MODULOS[m].alertas().map(a => ({ ...a, m })));
  if (ehAdmin() && !db.demo && (!db.ultimoBackup || db.ultimoBackup < somarDias(hoje(), -7))) alertas.unshift({ tipo: 'vermelho', txt: db.ultimoBackup ? `Último backup para pen há mais de 7 dias (${fmtData(db.ultimoBackup)}). Faça um backup hoje.` : 'Ainda não fez nenhum backup para uma pen. Faça um hoje.', link: '#/g/definicoes', m: 'g' });
  const cartoes = mods.map(m => {
    const M = MODULOS[m], r = porNeg[m], lucro = r.receita - r.despesas;
    return `<div class="cartao negocio" style="--cor:${COR_NEG[m]}"><div class="neg-cab"><div class="kpi-icone" style="background:${COR_NEG[m]}1a;color:${COR_NEG[m]}">${ic(M.icone, 20)}</div><div><h3>${esc(nomeNeg(m))}</h3><div class="t-suave" style="font-size:12px">${esc(M.descricao)}</div></div><a class="btn peq" style="margin-left:auto" href="#/${m}/painel">Abrir ${ic('voltar', 13).replace('<svg', '<svg style="transform:rotate(180deg)"')}</a></div>
      <div class="neg-num"><div><b>${fmtCurto(r.receita)}</b><small>${M.rotuloReceita}</small></div><div><b>${fmtCurto(r.despesas)}</b><small>Despesas</small></div><div><b class="${lucro >= 0 ? 't-verde' : 't-vermelho'}">${fmtCurto(lucro)}</b><small>Lucro · ${fmtPct(r.receita ? lucro / r.receita : 0)}</small></div></div>
      <div class="neg-op">${M.operacional().map(([k, v]) => `<span>${k}: <b>${v}</b></span>`).join('')}<span>A receber: <b>${fmtCurto(r.porReceber)}</b></span></div></div>`;
  }).join('');
  return cabecalho('Visão geral do grupo', `${per.nome} (${fmtData(de)} a ${fmtData(ate)})`, `<div class="filtros" style="padding:0;border:0">${per.html}</div>`)
    + `<div class="grelha g4">
      ${kpi('Receita do grupo', fmtCurto(tot.receita), fmtMT(tot.receita), 'receita', 'verde')}
      ${kpi('Despesas do grupo', fmtCurto(tot.despesas), fmtMT(tot.despesas), 'dinheiro', 'ambar')}
      ${kpi('Lucro do grupo', fmtCurto(tot.lucro), 'Margem ' + fmtPct(tot.receita ? tot.lucro / tot.receita : 0), 'tendencia', tot.lucro >= 0 ? 'verde' : 'vermelho', tot.lucro >= 0 ? 't-verde' : 't-vermelho')}
      ${kpi('Contas a receber', fmtCurto(tot.porReceber), 'Clientes de todos os negócios', 'relogio', 'roxo')}
    </div>
    <div class="grelha mt ${mods.length > 1 ? 'g2' : ''}">${cartoes}</div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Receita por negócio', 'Últimos 6 meses', grafBarras({ labels: meses.map(fmtMes), series: mods.map(m => ({ nome: nomeNeg(m), cor: COR_NEG[m], valores: porMes.map(x => x.porNeg[m].receita) })), empilhado: true }))}
      ${painel('Alertas', alertas.length ? alertas.length + ' assunto(s) a ver' : 'Tudo em ordem', alertas.slice(0, 12).map(a => `<a class="alerta c-${a.tipo}" href="${a.link}" style="text-decoration:none">${ic(a.tipo === 'azul' ? 'info' : 'alerta', 16)}<span>${etqNeg(a.m)} ${esc(a.txt)}</span></a>`).join('') + (alertas.length > 12 ? `<div class="t-suave">+ ${alertas.length - 12} outros</div>` : '') || `<div class="alerta c-verde">${ic('ok', 16)}Sem alertas.</div>`)}
    </div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Lucro por negócio', 'Receita − despesas, últimos 6 meses', grafBarras({ labels: meses.map(fmtMes), series: [...mods.map(m => ({ nome: nomeNeg(m), cor: COR_NEG[m], valores: porMes.map(x => x.porNeg[m].receita - x.porNeg[m].despesas) })), { nome: 'Grupo', cor: '#1a7f4b', valores: porMes.map(x => x.tot.lucro) }] }))}
      ${painel('Peso de cada negócio', `Receita — ${per.nome.toLowerCase()}`, grafDonut(mods.map(m => ({ nome: nomeNeg(m), valor: arred(porNeg[m].receita, 0), cor: COR_NEG[m] })), fmtCurto(tot.receita), 'MZN'))}
    </div>
    <div class="mt">${painel('Maiores clientes do grupo', per.nome + ' · compras em todos os negócios', tabelaClientesGrupo(de, ate, 8), `<a class="btn peq" href="#/${mods[0]}/clientes">Ver todos</a>`, true)}</div>`;
};

function valoresCliente(c, de, ate) {
  const r = { total: 0, divida: 0, porNeg: {} };
  for (const m of ORDEM_MOD) { if (!negocioActivo(m)) continue; const v = MODULOS[m].cliente(c.id, de, ate); r.porNeg[m] = v; r.total += v.total; r.divida += v.divida; }
  return r;
}
function tabelaClientesGrupo(de, ate, lim) {
  const mods = ORDEM_MOD.filter(negocioActivo);
  const lista = db.clientes.map(c => ({ c, ...valoresCliente(c, de, ate) })).filter(x => x.total > 0).sort((a, b) => b.total - a.total).slice(0, lim);
  return `<div class="tabela-wrap"><table><thead><tr><th>Cliente</th>${mods.map(m => `<th class="num">${esc(MODULOS[m].curto)}</th>`).join('')}<th class="num">Total</th><th class="num">Em dívida</th></tr></thead><tbody>
    ${lista.map(x => `<tr><td><b>${esc(x.c.nome)}</b><div class="l2">${mods.filter(m => x.porNeg[m]?.total > 0).map(etqNeg).join(' ')}</div></td>${mods.map(m => `<td class="num">${x.porNeg[m]?.total ? fmtMT(x.porNeg[m].total) : '—'}</td>`).join('')}<td class="num"><b>${fmtMT(x.total)}</b></td><td class="num ${x.divida > 0 ? 't-vermelho' : ''}">${fmtMT(x.divida)}</td></tr>`).join('') || `<tr><td colspan="${mods.length + 3}" class="vazio">Sem vendas no período.</td></tr>`}</tbody></table></div>`;
}

PG.consolidado = () => {
  const P = 'g-cons', per = periodoSel(P, 'ano'), { de, ate } = per;
  const mods = modulosDe(eu()), E = db.empresa;
  const meses = []; for (let ym = de.slice(0, 7); ym <= ate.slice(0, 7); ym = mesDe(somarDias(fimMes(ym), 1))) meses.push(ym);
  const linhas = meses.map(ym => { const a = ym + '-01' < de ? de : ym + '-01', b = fimMes(ym) > ate ? ate : fimMes(ym); return { ym, r: resumoGrupo(a, b) }; });
  const { porNeg, tot } = resumoGrupo(de, ate);
  const corpo = `<h3>Resumo por negócio</h3><table><thead><tr><th>Negócio</th><th class="num">Receita</th><th class="num">Despesas</th><th class="num">Lucro</th><th class="num">Margem</th><th class="num">Recebido</th><th class="num">A receber (hoje)</th></tr></thead><tbody>
    ${mods.map(m => { const r = porNeg[m], l = r.receita - r.despesas; return `<tr><td>${esc(nomeNeg(m))}</td><td class="num">${fmtMT(r.receita)}</td><td class="num">${fmtMT(r.despesas)}</td><td class="num">${fmtMT(l)}</td><td class="num">${r.receita ? fmtPct(l / r.receita) : '—'}</td><td class="num">${fmtMT(r.recebido)}</td><td class="num">${fmtMT(r.porReceber)}</td></tr>`; }).join('')}</tbody>
    <tfoot><tr><td>Grupo</td><td class="num">${fmtMT(tot.receita)}</td><td class="num">${fmtMT(tot.despesas)}</td><td class="num">${fmtMT(tot.lucro)}</td><td class="num">${tot.receita ? fmtPct(tot.lucro / tot.receita) : '—'}</td><td class="num">${fmtMT(tot.recebido)}</td><td class="num">${fmtMT(tot.porReceber)}</td></tr></tfoot></table>
    <h3>Mês a mês</h3><table><thead><tr><th>Mês</th>${mods.map(m => `<th class="num">Receita ${esc(MODULOS[m].curto)}</th>`).join('')}<th class="num">Receita total</th><th class="num">Despesas</th><th class="num">Lucro</th></tr></thead><tbody>
    ${linhas.map(({ ym, r }) => `<tr><td>${fmtMes(ym)}</td>${mods.map(m => `<td class="num">${fmtMT(r.porNeg[m].receita)}</td>`).join('')}<td class="num">${fmtMT(r.tot.receita)}</td><td class="num">${fmtMT(r.tot.despesas)}</td><td class="num">${fmtMT(r.tot.lucro)}</td></tr>`).join('')}</tbody></table>
    <h3>Despesas por categoria</h3><table><thead><tr><th>Categoria</th>${mods.map(m => `<th class="num">${esc(MODULOS[m].curto)}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
    ${(() => { const cats = {}; for (const m of mods) for (const [c, v] of Object.entries(MODULOS[m].despesasPorCategoria(de, ate))) (cats[c] = cats[c] || {})[m] = v; return Object.entries(cats).map(([c, o]) => [c, o, soma(Object.values(o))]).sort((a, b) => b[2] - a[2]).map(([c, o, t]) => `<tr><td>${esc(c)}</td>${mods.map(m => `<td class="num">${o[m] ? fmtMT(o[m]) : '—'}</td>`).join('')}<td class="num">${fmtMT(t)}</td></tr>`).join(''); })()}</tbody></table>`;
  return cabecalho('Relatório consolidado', 'Todos os negócios do grupo num só relatório — para imprimir, guardar em PDF ou Excel.', btn(ic('descarregar', 15) + 'Excel (CSV)', 'csv') + btn(ic('ficheiro', 15) + 'PDF', 'pdf') + btn(ic('imprimir', 15) + 'Imprimir', 'imprimir', '', 'pri'))
    + `<div class="cartao nao-imprimir" style="margin-bottom:14px"><div class="filtros" style="border:0">${per.html}</div></div>`
    + relatorioHTML('Relatório consolidado do grupo', `${per.nome}: ${fmtData(de)} a ${fmtData(ate)}`, corpo, E.nome);
};
function relatorioHTML(titulo, sub, corpo, empresa) {
  const E = db.empresa;
  return `<div class="relatorio" id="relatorio" data-titulo="${esc(titulo)}"><div class="rel-cab"><div><h2>${esc(titulo)}</h2><div class="t-suave">${sub}</div></div><div style="text-align:right"><b>${esc(empresa || E.nome)}</b><div class="t-suave" style="font-size:12px">${esc([E.nuit && 'NUIT ' + E.nuit, E.telefone, E.cidade].filter(Boolean).join(' · '))}</div></div></div>${corpo}
    <p class="t-suave" style="font-size:11.5px;margin-top:26px">Gerado em ${fmtData(hoje())} por ${esc(eu().nome)} · ${APP.nome}</p></div>`;
}

/* ---------- Clientes (partilhados por todos os negócios) ---------- */
function paginaClientes(mod) {
  const P = 'clientes', q = filtro(P, 'q', ''), fn = filtro(P, 'neg', '');
  const mods = ORDEM_MOD.filter(negocioActivo);
  const lista = db.clientes.filter(c => contem([c.nome, c.telefone, c.local, c.cidade, c.contacto, c.nuit].join(' '), q)).map(c => ({ c, ...valoresCliente(c) }))
    .filter(x => !fn || x.porNeg[fn]?.n > 0).sort((a, b) => b.total - a.total);
  return cabecalho('Clientes', 'Os mesmos clientes em todos os negócios do grupo — o que compraram em cada um e o que devem.', btnPri('Novo cliente', 'novo-cliente'))
    + `<div class="cartao"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por nome, telefone, NUIT ou local…')}${selFiltro(P, 'neg', mods.map(m => [m, 'Clientes de ' + nomeNeg(m)]), 'Todos os negócios')}${limparFiltros(P)}</div><div class="tabela-wrap"><table><thead><tr><th>Cliente</th><th>Contacto</th><th>Local</th>${mods.map(m => `<th class="num">${esc(MODULOS[m].curto)}</th>`).join('')}<th class="num">Total</th><th class="num">Em dívida</th><th></th></tr></thead><tbody>
    ${lista.map(({ c, porNeg, total, divida }) => `<tr><td><b>${esc(c.nome)}</b>${c.nuit ? `<div class="l2">NUIT ${esc(c.nuit)}</div>` : ''}</td><td>${esc(c.telefone || '')}<div class="l2">${esc(c.contacto || c.email || '')}</div></td><td>${esc(c.local || '')}<div class="l2">${esc(c.cidade || '')}</div></td>${mods.map(m => `<td class="num">${porNeg[m]?.n ? fmtMT(porNeg[m].total) + `<div class="l2">${porNeg[m].n} ${MODULOS[m].unidadeCliente}</div>` : '—'}</td>`).join('')}<td class="num"><b>${fmtMT(total)}</b></td><td class="num ${divida > 0.01 ? 't-vermelho' : ''}">${fmtMT(divida)}</td>${accLinha('clientes', c.id)}</tr>`).join('') || `<tr><td colspan="${mods.length + 6}" class="vazio">Sem clientes.</td></tr>`}
    </tbody><tfoot><tr><td colspan="3">Total</td>${mods.map(m => `<td class="num">${fmtMT(soma(lista, x => x.porNeg[m]?.total))}</td>`).join('')}<td class="num">${fmtMT(soma(lista, x => x.total))}</td><td class="num">${fmtMT(soma(lista, x => x.divida))}</td><td></td></tr></tfoot></table></div></div>`;
}
FORMS.clientes = (reg, depois) => {
  abrirForm({ titulo: reg ? 'Editar cliente' : 'Novo cliente', valores: reg || {},
    campos: [{ n: 'nome', l: 'Nome / empresa', req: 1, cheio: 1 }, { n: 'telefone', l: 'Telefone' }, { n: 'nuit', l: 'NUIT' }, { n: 'contacto', l: 'Pessoa de contacto' }, { n: 'email', l: 'Email' },
      { n: 'local', l: 'Endereço / local de entrega' }, { n: 'cidade', l: 'Cidade' }, { n: 'notas', l: 'Notas', t: 'textarea', cheio: 1 }],
    guardar(v) {
      if (db.clientes.some(c => c.nome.trim().toLowerCase() === v.nome.toLowerCase() && c.id !== reg?.id)) return 'Já existe um cliente com este nome.';
      const c = reg ? actualizar('clientes', reg.id, v) : inserir('clientes', v); auditar('Cliente', v.nome); if (depois) setTimeout(() => depois(c), 60);
    } });
};
REGRAS_APAGAR.clientes = reg => { for (const m of ORDEM_MOD) { const n = MODULOS[m].cliente(reg.id).n; if (n) return `Este cliente tem registos em ${nomeNeg(m)} — não pode ser apagado.`; } };

/* ---------- Utilizadores ---------- */
function resumoPerm(u) {
  if (u.papel === 'ADMINISTRADOR') return 'Tudo, incluindo utilizadores e backups';
  const P = permDe(u), f = [P.lancar && 'regista', P.editar && 'altera', P.apagar && 'apaga'].filter(Boolean);
  const n = ORDEM_MOD.reduce((t, m) => t + (P.paginas[m] || []).filter(p => P.dinheiro || !PAG_DINHEIRO.includes(p)).length, 0);
  return `${f.length ? (f.length === 1 && P.lancar ? 'Só regista' : f.join(', ').replace(/^./, c => c.toUpperCase())) : 'Só consulta'} · ${P.dinheiro ? 'vê valores' : 'sem valores'} · ${n} página(s)`;
}
PG.utilizadores = () => cabecalho('Utilizadores', 'Quem entra no sistema, o que vê e o que pode fazer.', btnPri('Novo utilizador', 'novo-utilizador'))
  + `<div class="grelha" style="grid-template-columns:2fr 1fr"><div class="cartao"><div class="tabela-wrap"><table><thead><tr><th>Nome</th><th>Utilizador</th><th>Perfil e acesso</th><th>Negócios</th><th>Último acesso</th><th>Estado</th><th></th></tr></thead><tbody>
  ${db.users.map(u => `<tr><td><b>${esc(u.nome)}</b></td><td>${esc(u.username)}</td><td>${PAPEIS[u.papel]}<div class="perm-resumo">${esc(resumoPerm(u))}</div></td><td>${u.papel === 'ADMINISTRADOR' ? '<span class="t-suave">Todos</span>' : (modulosDe(u).map(etqNeg).join(' ') + (['fin', 'findoc'].some(p => (permDe(u).paginas.g || []).includes(p)) ? ' <span class="etq cinza">Financeiro</span>' : '')).trim() || '<span class="t-suave">—</span>'}</td><td>${u.ultimoAcesso ? fmtData(u.ultimoAcesso) + ' ' + u.ultimoAcesso.slice(11, 16) : '—'}</td><td>${etq(u.activo ? 'Activo' : 'Inactivo')}</td>${accLinha('users', u.id)}</tr>`).join('')}
  </tbody></table></div></div>${painel('Como funciona', '', `<p>Ao criar um utilizador, escolha um <b>perfil</b> como ponto de partida e depois marque ou desmarque o que essa pessoa <b>vê</b> e o que pode <b>fazer</b>.</p>
    <p class="mt"><b>Operador</b> — para os trabalhadores: só regista dados (produção, entregas, viagens, combustível). Não altera nem apaga o que já foi lançado e não vê dinheiro.</p>
    <p class="mt"><b>Financeiro</b> — receitas, despesas, pagamentos, salários e relatórios. Não apaga.</p>
    <p class="mt"><b>Gestor</b> — tudo nos negócios que lhe der, excepto utilizadores e backups.</p>
    <p class="mt"><b>Administrador</b> — tudo.</p>
    <div class="alerta c-azul mt">${ic('info', 15)}<span>Quem não pode alterar ou apagar, nem vê esses botões. Tudo fica no registo de actividade.</span></div>`)}</div>`;

const MODELOS_PERFIL = [['OPERADOR', 'Operador — trabalhador, só regista dados'], ['FINANCEIRO', 'Financeiro'], ['GESTOR', 'Gestor'], ['ADMINISTRADOR', 'Administrador — tudo']];
function gradePerm(P) {
  const cx = (nome, tit, sub, on, din) => `<label class="perm-cx"><input type="checkbox" name="${nome}" ${on ? 'checked' : ''} ${din ? 'data-din="1"' : ''}><span><b>${tit}</b>${sub ? `<small>${sub}</small>` : ''}</span></label>`;
  const pg = (m, p, nome, on) => `<label class="perm-pag"><input type="checkbox" name="pg-${m}-${p}" ${on ? 'checked' : ''} ${PAG_DINHEIRO.includes(p) || (m === 'g' && (p === 'inicio' || p === 'fin')) ? 'data-din="1"' : ''}>${esc(nome)}${PAG_DINHEIRO.includes(p) || (m === 'g' && (p === 'inicio' || p === 'fin')) ? ' <span class="din">MZN</span>' : ''}</label>`;
  const negs = ORDEM_MOD.filter(negocioActivo);
  return `<div class="perm-sec" id="perm-caixa">
    <div class="alerta c-azul" id="perm-admin-nota" style="display:none">${ic('info', 15)}<span>O administrador vê e faz tudo, em todos os negócios.</span></div>
    <div id="perm-corpo">
      <h4>O que pode fazer</h4>
      <div class="perm-accoes">${ACCOES_PERM.map(([k, t, s]) => cx('pa-' + k, t, s, P[k])).join('')}</div>
      <h4 style="margin-top:14px">O que pode ver</h4>
      ${negs.map(m => `<div class="perm-neg"><h4>${esc(nomeNeg(m))}<button type="button" class="btn peq" data-perm-todos="${m}">Marcar tudo</button></h4>
        ${MODULOS[m].nav.filter(([g]) => g).map(([g, it]) => `<div class="perm-grupo"><span>${esc(g)}</span>${it.map(([p, n]) => pg(m, p, n, (P.paginas[m] || []).includes(p))).join('')}</div>`).join('')}
        <div class="t-suave" style="font-size:11.5px;margin-top:4px">O painel do negócio aparece sempre. Páginas <span class="din" style="color:#b07a00;font-weight:700">MZN</span> precisam de "Ver valores em dinheiro".</div></div>`).join('')}
      <div class="perm-neg"><h4>Grupo</h4><div class="perm-grupo">${pg('g', 'inicio', 'Visão geral do grupo', (P.paginas.g || []).includes('inicio'))}${pg('g', 'definicoes', 'Definições (sem utilizadores nem backups)', (P.paginas.g || []).includes('definicoes'))}</div>
        <div class="perm-grupo"><span>Departamento financeiro</span>${pg('g', 'fin', 'Painel, movimentos e relatórios financeiros (dinheiro de todos os negócios)', (P.paginas.g || []).includes('fin'))}${pg('g', 'findoc', 'Documentos financeiros (ver e anexar ficheiros)', (P.paginas.g || []).includes('findoc'))}</div></div>
    </div></div>`;
}
function preencherPerm(f, P) {
  for (const [k] of ACCOES_PERM) f.elements['pa-' + k].checked = !!P[k];
  for (const el of f.querySelectorAll('[name^="pg-"]')) { const [, m, p] = el.name.split('-'); el.checked = (P.paginas[m] || []).includes(p); }
}
function lerPerm(f) {
  const P = { paginas: {} };
  for (const [k] of ACCOES_PERM) P[k] = !!f.elements['pa-' + k]?.checked;
  for (const el of f.querySelectorAll('[name^="pg-"]')) { const [, m, p] = el.name.split('-'); P.paginas[m] = P.paginas[m] || []; if (el.checked && !el.disabled) P.paginas[m].push(p); }
  return P;
}
function acertarPermUI(f) {
  const admin = f.elements.papel?.value === 'ADMINISTRADOR', din = !!f.elements['pa-dinheiro']?.checked;
  $('#perm-admin-nota').style.display = admin ? '' : 'none'; $('#perm-corpo').classList.toggle('perm-bloq', admin);
  for (const el of f.querySelectorAll('#perm-corpo [data-din]')) { if (el.name === 'pa-dinheiro') continue; if (!din) el.checked = false; el.disabled = !din; }
  for (const b of f.querySelectorAll('[data-perm-todos]')) { const cxs = [...f.querySelectorAll(`[name^="pg-${b.dataset.permTodos}-"]:not(:disabled)`)]; b.textContent = cxs.length && cxs.every(c => c.checked) ? 'Desmarcar tudo' : 'Marcar tudo'; }
}
document.addEventListener('change', e => {
  const f = e.target.closest?.('#f-modal'); if (!f || !f.querySelector('#perm-caixa')) return;
  if (e.target.name === 'papel') preencherPerm(f, permPadrao(e.target.value));
  acertarPermUI(f);
});
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-perm-todos]'); if (!b) return; e.preventDefault();
  const f = b.closest('form'), cxs = [...f.querySelectorAll(`[name^="pg-${b.dataset.permTodos}-"]:not(:disabled)`)], todos = cxs.every(c => c.checked);
  cxs.forEach(c => { c.checked = !todos; }); acertarPermUI(f);
});
FORMS.users = reg => {
  const negs = ORDEM_MOD.filter(negocioActivo);
  const P = reg ? permDe(reg) : permPadrao('OPERADOR');
  abrirForm({ titulo: reg ? 'Editar utilizador' : 'Novo utilizador', largo: true, valores: reg || { papel: 'OPERADOR', activo: true },
    campos: [{ n: 'nome', l: 'Nome', req: 1 }, { n: 'username', l: 'Utilizador', req: 1 },
      { n: 'papel', l: 'Perfil (ponto de partida)', t: 'select', opts: MODELOS_PERFIL },
      { n: 'senha', l: reg ? 'Nova palavra-passe' : 'Palavra-passe', t: 'password', req: !reg, ajuda: reg ? 'Deixe vazio para manter a actual' : 'Pelo menos 4 caracteres' },
      { n: 'activo', l: 'Estado', t: 'checkbox', txt: 'Pode entrar no sistema' },
      { html: gradePerm(P) }],
    async guardar(v, f) {
      if (v.papel === 'ADMINISTRADOR') { v.perm = null; v.negocios = negs; }
      else {
        v.perm = lerPerm(f);
        v.negocios = negs.filter(m => (v.perm.paginas[m] || []).length);
        if (!v.negocios.length && !['fin', 'findoc'].some(p => (v.perm.paginas.g || []).includes(p))) return 'Marque pelo menos uma página que esta pessoa pode ver.';
      }
      if (db.users.some(u => u.username.toLowerCase() === v.username.toLowerCase() && u.id !== reg?.id)) return 'Esse nome de utilizador já existe.';
      if (reg && reg.id === eu().id && (v.papel !== 'ADMINISTRADOR' || !v.activo)) return 'Não pode tirar o seu próprio acesso de administrador.';
      if (v.senha && v.senha.length < 4) return 'A palavra-passe precisa de pelo menos 4 caracteres.';
      const senha = v.senha; delete v.senha;
      if (senha) { v.sal = novoSal(); v.hash = await hashSenha(senha, v.sal); }
      reg ? actualizar('users', reg.id, v) : inserir('users', v); auditar('Utilizador', `${v.username} — ${resumoPerm(v)}`);
    } });
  setTimeout(() => { const f = $('#f-modal'); if (f) acertarPermUI(f); }, 0);
};
REGRAS_APAGAR.users = reg => { if (reg.id === eu().id) return 'Não pode apagar o seu próprio utilizador.'; if (reg.papel === 'ADMINISTRADOR' && db.users.filter(u => u.papel === 'ADMINISTRADOR' && u.activo).length < 2) return 'Tem de existir pelo menos um administrador.'; };

/* ---------- Definições e backup ---------- */
let infoNativa = null;
PG.definicoes = () => {
  const E = db.empresa, aud = db.auditoria.slice(-30).reverse();
  if (NATIVO && !infoNativa) hd.info().then(i => { infoNativa = i; if (rota.pag === 'definicoes') redesenhar(); });
  const admin = ehAdmin();
  return cabecalho('Definições e backup', 'Dados do grupo, negócios activos e cópias de segurança.')
    + `<div class="grelha g2">${painel('Dados do grupo', 'Aparecem nos relatórios, guias e fichas', `<form id="f-empresa" class="form">${[['nome', 'Nome do grupo / empresa'], ['nuit', 'NUIT'], ['telefone', 'Telefone'], ['email', 'Email'], ['endereco', 'Endereço'], ['cidade', 'Cidade']].map(([n, l]) => `<div class="campo"><label>${l}</label><input name="${n}" value="${esc(E[n] || '')}"></div>`).join('')}
      <div class="campo cheio" style="margin-top:6px"><b>Negócios do grupo</b></div>
      ${ORDEM_MOD.map(m => `<div class="campo"><label>Nome — ${esc(MODULOS[m].descricao)}</label><input name="neg-nome-${m}" value="${esc(nomeNeg(m))}"></div><div class="campo"><label>&nbsp;</label><label style="display:flex;gap:7px;align-items:center;font-weight:400;height:36px"><input type="checkbox" name="neg-act-${m}" ${negocioActivo(m) ? 'checked' : ''} style="width:auto;height:auto" ${admin ? '' : 'disabled'}> Activo</label></div>`).join('')}
      <div class="campo cheio"><label><input type="checkbox" name="custoIndirecto" ${db.definicoes.custoIndirecto ? 'checked' : ''} style="width:auto;height:auto"> Fábrica: incluir custos indirectos (salários, energia, renda…) no custo por unidade</label></div>
      <div class="campo cheio"><button class="btn pri" type="button" data-acc="guardar-empresa" style="width:max-content">Guardar</button></div></form>`)}
      ${painel('Backup', 'Os dados ficam só neste computador. Faça uma cópia para uma pen pelo menos uma vez por semana.', `<p>Último backup manual: <b>${db.ultimoBackup ? fmtData(db.ultimoBackup) : 'nunca'}</b></p>
      ${NATIVO ? `<p class="t-suave" style="margin-top:6px;font-size:12.5px">O programa também guarda sozinho uma cópia por dia (últimos 30 dias) em:<br><code style="font-size:11.5px">${esc(infoNativa?.pastaBackups || '…')}</code></p>` : ''}
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">${btn(ic('descarregar', 15) + 'Criar backup…', 'backup', '', 'pri')}${admin ? (NATIVO ? btn(ic('carregar', 15) + 'Restaurar backup…', 'restaurar') : `<label class="btn">${ic('carregar', 15)}Restaurar backup<input type="file" accept=".json,.hdbackup" id="restaurar" hidden></label>`) : ''}${NATIVO ? btn(ic('bd', 15) + 'Abrir pasta dos dados', 'abrir-pasta') : ''}</div>
      <div class="alerta c-ambar mt">${ic('alerta', 16)}<span>Restaurar substitui todos os dados actuais pelos do ficheiro. Antes de restaurar, o programa guarda uma cópia dos dados actuais.</span></div>
      ${admin ? `<div style="margin-top:22px;border-top:1px solid var(--linha-suave);padding-top:14px"><b>Zona perigosa</b><p class="t-suave" style="margin:4px 0 10px">Apaga tudo e volta ao assistente inicial.</p>${btn('Apagar todos os dados', 'apagar-tudo', '', 'perigo')}</div>` : ''}`)}</div>
    <div class="mt">${painel('Registo de actividade', 'Últimas acções no sistema', `<table><thead><tr><th>Quando</th><th>Quem</th><th>Acção</th></tr></thead><tbody>${aud.map(a => `<tr><td>${fmtData(a.quando)} ${a.quando.slice(11, 16)}</td><td>${esc(a.quem)}</td><td>${esc(a.accao)} <span class="t-suave">${esc(a.det || '')}</span></td></tr>`).join('') || '<tr><td colspan="3" class="vazio">Sem actividade registada.</td></tr>'}</tbody></table>`, '', true)}</div>`;
};
PG.semacesso = () => cabecalho('Sem negócios', 'A sua conta não tem acesso a nenhum negócio activo. Fale com o administrador.');

/* ==================================================================
   ECRÃS INICIAIS — login e assistente de configuração
   ================================================================== */
function ladoArte(titulo, texto) {
  return `<div class="login-arte"><div class="login-logo"><img src="img/logo-branco.png" alt="HD Serviços"><span>${APP.nome}</span></div>
    <div><h1>${titulo}</h1><p>${texto}</p><div class="negs">${ORDEM_MOD.map(m => `<div><i style="background:${COR_NEG[m]}"></i>${esc(db ? nomeNeg(m) : MODULOS[m].nomePadrao)}</div>`).join('')}</div></div>
    <div class="rod"><span>${db ? esc(db.empresa.nome) : 'HD Serviços'}</span><span>Versão ${APP.versao} · funciona sem internet</span></div></div>`;
}
function ecraLogin() {
  return `<div class="login">${ladoArte('O grupo inteiro.<br><em>Num só sistema.</em>', 'Produção de blocos, frota de camiões, clientes e finanças. Entre uma vez e escolha onde quer trabalhar.')}
    <div class="login-form"><form id="f-login" autocomplete="off"><img class="logo-movel" src="img/logo-cor.png" alt="HD Serviços"><h2>Entrar</h2><div class="t-suave">${esc(db.empresa.nome)}</div><div id="l-erro"></div>
    <div class="campo"><label>Utilizador</label><input id="l-user" name="u"></div><div class="campo"><label>Palavra-passe</label><input id="l-pass" type="password" name="p"></div>
    <label style="display:flex;gap:8px;align-items:center;margin-top:14px;font-size:13px;color:var(--tinta-media)"><input type="checkbox" id="l-lembrar"> Manter sessão neste computador</label>
    <button class="btn pri" type="submit">Entrar</button>${db.demo ? `<div class="dica"><b style="color:var(--tinta-media);font-weight:500">Contas de demonstração</b><br>Administrador <code>admin</code> / <code>admin123</code><br>Gestor da fábrica <code>ana</code> / <code>gestor123</code><br>Operador <code>operador</code> / <code>1234</code></div>` : ''}</form></div></div>`;
}
let passoAssist = 1; const dadosAssist = {};
function ecraAssistente() {
  document.body.className = 'mod-g';
  const p = passoAssist, v = dadosAssist;
  const passos = `<div class="passos">${[1, 2, 3].map(i => `<span class="${i <= p ? 'feito' : ''}"></span>`).join('')}</div><div class="t-suave" style="font-size:12px">Passo ${p} de 3</div>`;
  let corpo = '';
  if (p === 1) corpo = `<h2>Dados do grupo</h2>${passos}<div id="a-erro"></div>
    <div class="campo"><label>Nome do grupo / empresa *</label><input name="empresa" value="${esc(v.empresa ?? 'HD Serviços, Lda')}"></div>
    <div class="form" style="margin-top:0"><div class="campo"><label>NUIT</label><input name="nuit" value="${esc(v.nuit || '')}"></div><div class="campo"><label>Telefone</label><input name="telefone" value="${esc(v.telefone || '')}"></div></div>
    <div class="form" style="margin-top:0"><div class="campo"><label>Cidade</label><input name="cidade" value="${esc(v.cidade ?? 'Beira')}"></div><div class="campo"><label>Província</label><input name="provincia" value="${esc(v.provincia ?? 'Sofala')}"></div></div>`;
  else if (p === 2) corpo = `<h2>Negócios do grupo</h2>${passos}<div id="a-erro"></div><div class="t-suave" style="margin-top:6px">Escolha os negócios que vai gerir e o nome de cada um. Pode mudar depois nas Definições.</div>
    ${ORDEM_MOD.map(m => `<label class="escolha-neg"><input type="checkbox" name="act-${m}" ${v['act-' + m] === false ? '' : 'checked'}><div style="flex:1"><b>${esc(MODULOS[m].descricao)}</b><div class="t-suave" style="font-size:12px">${esc(MODULOS[m].resumoTxt)}</div><div class="campo" style="margin-top:8px"><input name="nome-${m}" value="${esc(v['nome-' + m] ?? MODULOS[m].nomePadrao)}"></div></div></label>`).join('')}`;
  else corpo = `<h2>Conta do administrador</h2>${passos}<div id="a-erro"></div>
    <div class="campo"><label>O seu nome *</label><input name="nome" value="${esc(v.nome || '')}"></div>
    <div class="form" style="margin-top:0"><div class="campo"><label>Utilizador *</label><input name="username" value="${esc(v.username ?? 'admin')}"></div><div class="campo"><label>Palavra-passe *</label><input name="senha" type="password"></div></div>
    <div class="campo"><label>Confirmar palavra-passe *</label><input name="senha2" type="password"></div>
    <div class="alerta c-ambar mt">${ic('alerta', 16)}<span><b>Guarde bem esta palavra-passe.</b> O programa funciona sem internet, por isso não há recuperação por email.</span></div>
    <label style="display:flex;gap:7px;align-items:center;margin-top:10px;font-size:13px"><input type="checkbox" name="demo"> Carregar dados de demonstração (para experimentar)</label>`;
  return `<div class="login">${ladoArte('Bem-vindo.<br><em>Vamos começar.</em>', 'Configure o sistema do grupo em 2 minutos. Os dados ficam guardados neste computador e o sistema funciona sem internet.')}
    <div class="login-form"><form id="f-assistente" autocomplete="off" style="width:min(440px,100%)">${corpo}
    <div style="display:flex;gap:8px;margin-top:20px">${p > 1 ? `<button class="btn" type="button" data-acc="assist-voltar" style="width:auto;margin:0">${ic('voltar', 15)}Voltar</button>` : ''}<button class="btn pri" type="submit" style="margin:0;flex:1">${p < 3 ? 'Continuar' : 'Concluir'}</button></div></form></div></div>`;
}
ACC['assist-voltar'] = () => { Object.assign(dadosAssist, Object.fromEntries(new FormData($('#f-assistente')))); passoAssist--; $('#raiz').innerHTML = ecraAssistente(); };

async function criarGrupo({ empresa, negocios, admin, demo }) {
  db = dbVazia();
  db.empresa = Object.assign({ nome: 'HD Serviços, Lda', cidade: 'Beira', provincia: 'Sofala' }, empresa);
  for (const m of ORDEM_MOD) Object.assign(db.negocios[m], negocios?.[m] || {});
  const sal = novoSal();
  inserir('users', { nome: admin.nome, username: admin.username, papel: 'ADMINISTRADOR', activo: true, negocios: [...ORDEM_MOD], sal, hash: await hashSenha(admin.senha, sal) });
  for (const m of ORDEM_MOD) MODULOS[m].base?.();
  if (demo) await gerarDemoGrupo();
  completarDB(); guardarDB();
}
async function gerarDemoGrupo() {
  db.demo = true;
  for (const [nome, username, papel, senha, negocios] of [['Ana Muchanga', 'ana', 'GESTOR', 'gestor123', ['f']], ['Carlos Tembe', 'operador', 'OPERADOR', '1234', ['f', 't']], ['Rosa Macuácua', 'rosa', 'FINANCEIRO', '1234', ['f', 't']]]) {
    const sal = novoSal(); inserir('users', { nome, username, papel, activo: true, negocios, sal, hash: await hashSenha(senha, sal) });
  }
  const clientes = [
    ['Construções Chiveve, Lda', '84 512 3344', 'Ponta-Gêa', 'Beira', '400 112 873'],
    ['Imobiliária Macuti, SA', '86 300 2211', 'Macuti', 'Beira', '400 337 109'],
    ['Ferragens Munhava', '87 771 0402', 'Munhava', 'Beira', ''],
    ['Obras Públicas Dondo (empreiteiro)', '84 900 1188', 'Dondo', 'Dondo', '400 561 002'],
    ['Sr. João Mabunda', '84 233 9011', 'Manga', 'Beira', ''],
    ['Condomínio Palmeiras', '85 140 7766', 'Estoril', 'Beira', '401 009 554'],
    ['Cimentos do Centro, SA', '84 610 2290', 'Zona industrial', 'Dondo', '400 228 911'],
    ['Agro Pungué, Lda', '86 777 1203', 'Estrada Nacional 6', 'Nhamatanda', '400 845 310'],
    ['Distribuidora Zambeze, Lda', '87 455 0099', 'Baixa', 'Tete', '401 112 776'],
    ['Mercado Grossista de Chimoio', '84 233 4400', 'Centro', 'Chimoio', ''],
  ].map(([nome, telefone, local, cidade, nuit]) => inserir('clientes', { nome, telefone, local, cidade, nuit, notas: '' }));
  for (const m of ORDEM_MOD) await MODULOS[m].demo(clientes);
}
async function demoRapido() {
  await criarGrupo({ empresa: { nome: 'HD Serviços, Lda', telefone: '84 000 0000', cidade: 'Beira', provincia: 'Sofala', nuit: '400 123 456' }, admin: { nome: 'Denilson Mesquita', username: 'admin', senha: 'admin123' }, demo: true });
}

document.addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target;
  if (f.id === 'f-login') {
    const u = db.users.find(x => x.username.toLowerCase() === f.u.value.trim().toLowerCase() && x.activo);
    if (!u || (await hashSenha(f.p.value, u.sal)) !== u.hash) { $('#l-erro').innerHTML = `<div class="erro-form mt">Utilizador ou palavra-passe errados.</div>`; return; }
    sessionStorage.setItem(CHAVE_SESSAO, u.id); if ($('#l-lembrar').checked) localStorage.setItem(CHAVE_SESSAO, u.id); else localStorage.removeItem(CHAVE_SESSAO);
    u.ultimoAcesso = new Date().toISOString(); auditar('Entrou no sistema'); guardarDB();
    $('#raiz').innerHTML = ''; ir(rotaInicial(u)); desenhar();
  } else if (f.id === 'f-assistente') {
    const v = Object.assign(dadosAssist, Object.fromEntries(new FormData(f)));
    const erro = m => { $('#a-erro').innerHTML = `<div class="erro-form mt">${m}</div>`; };
    if (passoAssist === 1) { if (!v.empresa?.trim()) return erro('Escreva o nome do grupo / empresa.'); passoAssist = 2; $('#raiz').innerHTML = ecraAssistente(); return; }
    if (passoAssist === 2) {
      for (const m of ORDEM_MOD) dadosAssist['act-' + m] = !!f.elements['act-' + m].checked;
      if (!ORDEM_MOD.some(m => dadosAssist['act-' + m])) return erro('Escolha pelo menos um negócio.');
      passoAssist = 3; $('#raiz').innerHTML = ecraAssistente(); return;
    }
    const e = !v.nome?.trim() ? 'Escreva o seu nome.' : !v.username?.trim() ? 'Escolha um nome de utilizador.' : (v.senha || '').length < 4 ? 'A palavra-passe precisa de pelo menos 4 caracteres.' : v.senha !== v.senha2 ? 'As palavras-passe não são iguais.' : '';
    if (e) return erro(e);
    await criarGrupo({ empresa: { nome: v.empresa.trim(), nuit: v.nuit, telefone: v.telefone, cidade: v.cidade, provincia: v.provincia },
      negocios: Object.fromEntries(ORDEM_MOD.map(m => [m, { activo: dadosAssist['act-' + m], nome: (v['nome-' + m] || '').trim() || MODULOS[m].nomePadrao }])),
      admin: { nome: v.nome.trim(), username: v.username.trim(), senha: v.senha }, demo: !!v.demo });
    const u = db.users[0]; sessionStorage.setItem(CHAVE_SESSAO, u.id);
    u.ultimoAcesso = new Date().toISOString(); auditar('Configurou o sistema'); guardarDB();
    $('#raiz').innerHTML = ''; ir(rotaInicial(u)); desenhar(); toast('Sistema configurado. Bem-vindo!');
  }
});

/* ==================================================================
   MODAIS E FORMULÁRIOS
   ================================================================== */
let modalActual = null;
function abrirModal({ titulo, corpo, rodape, largo, aoGuardar }) {
  fecharModal();
  const el = document.createElement('div');
  el.className = 'fundo-modal';
  el.innerHTML = `<div class="modal ${largo ? 'largo' : ''}"><div class="modal-cab"><h2>${titulo}</h2><button class="icone-btn" data-acc="fechar-modal">${ic('fechar', 18)}</button></div><div class="modal-corpo"><div class="m-erro"></div>${corpo}</div><div class="modal-rodape">${rodape ?? `<button class="btn" data-acc="fechar-modal">Cancelar</button><button class="btn pri" data-acc="guardar-modal">Guardar</button>`}</div></div>`;
  el.addEventListener('mousedown', e => { if (e.target === el) fecharModal(); });
  document.body.appendChild(el);
  modalActual = { el, aoGuardar };
  setTimeout(() => el.querySelector('input:not([type=hidden]):not([readonly]),select,textarea')?.focus(), 40);
}
function fecharModal() { if (modalActual) { modalActual.el.remove(); modalActual = null; } }
function erroModal(msg) { modalActual.el.querySelector('.m-erro').innerHTML = msg ? `<div class="erro-form">${msg}</div>` : ''; }

function campoHTML(c, v) {
  const val = v ?? c.def ?? '';
  const attrs = `name="${c.n}" ${c.req ? 'required' : ''} ${c.min != null ? `min="${c.min}"` : ''} ${c.step ? `step="${c.step}"` : ''} ${c.ro ? 'readonly' : ''} ${c.lista ? `list="dl-${c.n}"` : ''}`;
  let input;
  if (c.t === 'select') input = `<select ${attrs}>${opcoes(c.opts, val, c.vazio)}</select>`;
  else if (c.t === 'textarea') input = `<textarea ${attrs}>${esc(val)}</textarea>`;
  else if (c.t === 'checkbox') input = `<label style="display:flex;gap:7px;align-items:center;font-weight:400"><input type="checkbox" name="${c.n}" ${val ? 'checked' : ''} style="width:auto;height:auto"> ${c.txt || ''}</label>`;
  else input = `<input type="${c.t || 'text'}" ${attrs} value="${esc(val)}" ${c.ph ? `placeholder="${esc(c.ph)}"` : ''}>` + (c.lista ? `<datalist id="dl-${c.n}">${c.lista.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : '');
  return `<div class="campo ${c.cheio ? 'cheio' : ''}"><label>${c.l}${c.req ? ' *' : ''}</label>${input}${c.ajuda ? `<div class="ajuda">${c.ajuda}</div>` : ''}</div>`;
}
function abrirForm({ titulo, campos, valores = {}, guardar, largo, extra = '', anexos: comAnexos }) {
  if (comAnexos) campos = [...campos, { n: 'requisicao', l: 'Nº da requisição / documento', ph: 'Ex.: REQ-0153' }, { html: campoAnexos(valores.anexos, comAnexos === true ? undefined : comAnexos) }];
  abrirModal({ titulo, largo, corpo: `<form class="form" id="f-modal">${campos.map(c => c.html ? `<div class="campo cheio">${c.html}</div>` : campoHTML(c, valores[c.n])).join('')}${extra}</form>`,
    aoGuardar: async () => {
      const f = $('#f-modal'); const v = {};
      for (const c of campos) {
        if (!c.n) continue;
        const el = f.elements[c.n]; if (!el) continue;
        let x = c.t === 'checkbox' ? el.checked : el.value.trim();
        if (c.req && (x === '' || x == null)) return erroModal(`Preencha: ${c.l}`);
        if (c.t === 'number' && x !== '') { x = +x; if (isNaN(x)) return erroModal(`Número inválido: ${c.l}`); if (c.min != null && x < c.min) return erroModal(`${c.l}: não pode ser menor que ${c.min}`); }
        if (c.t === 'number' && x === '') x = c.nulo ? null : 0;
        if (c.int && x !== '' && x != null) x = parseInt(x, 10);
        if (c.int && (x === '' || Number.isNaN(x))) x = null;
        v[c.n] = x;
      }
      const ax = f.querySelector('.anexos-campo'); if (ax) v.anexos = JSON.parse(ax.dataset.lista || '[]');
      const erro = await guardar(v, f);
      if (erro) return erroModal(erro);
      if (ax) confirmarAnexos(ax);
      guardarDB(); fecharModal(); redesenhar();
    } });
}
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = ic('ok', 17) + esc(msg); document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

/* ---------- impressão, PDF, CSV, ficheiros ---------- */
function cssTexto() { let s = ''; for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) s += r.cssText + '\n'; } catch { } } return s; }
// tabelas com muitas colunas não cabiam na folha A4 (ficavam cortadas à direita): aperta-as até caberem
function ajusteFolha(corpo) {
  if (!corpo.includes('class="relatorio')) return '';
  const cx = document.createElement('div'); cx.style.cssText = 'position:absolute;left:-9999px;top:0;width:640px;visibility:hidden'; cx.className = 'folha-medida'; document.body.appendChild(cx);
  const css = n => `.relatorio :is(td,th){padding:${n < 11 ? '3px 4px' : '5px 5px'}}.relatorio :is(table,td,th,td b){font-size:${n}px}.relatorio td .l2{font-size:${n - 1}px}`;
  const st = document.createElement('style'); let r = '';
  try {
    cx.innerHTML = corpo; const rel = cx.querySelector('.relatorio'); if (!rel) return ''; rel.style.cssText = 'border:0;padding:0;max-width:none'; cx.appendChild(st);
    const cabe = () => [...rel.querySelectorAll('table')].every(t => t.offsetWidth <= rel.clientWidth + 1);
    for (const n of [0, 12, 11, 10, 9, 8]) { r = n ? css(n) : ''; st.textContent = r.replace(/\.relatorio/g, '.folha-medida .relatorio'); if (cabe()) break; }
  } finally { cx.remove(); }
  return r;
}
function documentoHTML(corpo, titulo) { const largura = ajusteFolha(corpo); return `<!DOCTYPE html><html lang="pt"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>${cssTexto()} body{background:#fff;padding:24px} .relatorio{border:0;padding:0;max-width:none} ${largura}</style></head><body>${corpo}</body></html>`; }
function imprimirHTML(corpo, titulo) {
  const fr = document.createElement('iframe'); fr.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.appendChild(fr);
  fr.srcdoc = documentoHTML(corpo, titulo);
  fr.onload = () => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 2000); };
}
async function pdfHTML(corpo, nome) {
  if (NATIVO) { const r = await hd.pdf(documentoHTML(corpo, nome), nome + '.pdf'); if (r) toast('PDF guardado: ' + r); }
  else imprimirHTML(corpo, nome);
}
async function guardarFicheiro(conteudo, nome, tipo = 'text/csv;charset=utf-8') {
  if (NATIVO) { const r = await hd.guardarComo(conteudo, nome); if (r) toast('Guardado: ' + r); return r; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([conteudo], { type: tipo })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); return nome;
}
function exportarCSV() {
  const rel = $('#relatorio'); if (!rel) return;
  const linhas = [];
  for (const t of rel.querySelectorAll('table')) {
    const h3 = t.previousElementSibling?.textContent; if (h3) linhas.push([h3]);
    for (const tr of t.querySelectorAll('tr')) linhas.push([...tr.children].filter(td => !td.classList.contains('nao-imprimir')).map(td => td.innerText.replace(/\s+/g, ' ').trim()));
    linhas.push([]);
  }
  const csv = '﻿' + linhas.map(l => l.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  guardarFicheiro(csv, `${(rel.dataset.titulo || 'relatorio').toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-${hoje()}.csv`);
}

/* ==================================================================
   EVENTOS
   ================================================================== */
async function aoClicar(ev) {
  const el = ev.target.closest('[data-acc]');
  if (!el) { if (!ev.target.closest('.pesquisa')) { const r = $('.resultados'); if (r) r.hidden = true; } if (!ev.target.closest('.lateral,.menu-btn')) $('.lateral')?.classList.remove('aberta'); return; }
  const a = el.dataset.acc, d = el.dataset;
  const f = ACC[a];
  if (f) { ev.preventDefault(); if (!podeAccao(a)) return toast('Não tem permissão para isto. Fale com o administrador.'); await f(d, el, ev); }
}
Object.assign(ACC, {
  menu: () => $('.lateral').classList.toggle('aberta'),
  sair: () => { if (db) { auditar('Saiu do sistema'); guardarDB(); } sessionStorage.removeItem(CHAVE_SESSAO); localStorage.removeItem(CHAVE_SESSAO); $('#raiz').innerHTML = ''; history.replaceState(null, '', location.pathname + location.search); desenhar(); },
  abrir: d => ir(d.href),
  'fechar-modal': () => fecharModal(),
  'guardar-modal': () => modalActual?.aoGuardar?.(),
  'novo-cliente': () => FORMS.clientes(),
  'novo-utilizador': () => FORMS.users(),
  editar: d => { const reg = porId(d.t, d.id); if (reg) FORMS[d.t](reg); },
  apagar: d => {
    const reg = porId(d.t, d.id); if (!reg) return;
    const msg = REGRAS_APAGAR[d.t]?.(reg, 'verificar');
    if (msg) return toast(msg);
    if (!confirm('Apagar este registo? Esta acção não pode ser desfeita.')) return;
    REGRAS_APAGAR[d.t]?.(reg, 'limpar');
    remover(d.t, d.id); auditar('Apagou registo', d.t + ' #' + d.id); guardarDB(); redesenhar(); toast('Registo apagado');
  },
  'limpar-filtros': d => { filtros[d.pag] = {}; for (const m of ORDEM_MOD) MODULOS[m].filtrosLimpos?.(d.pag); redesenhar(); },
  imprimir: () => { const rel = $('#relatorio'); if (rel) imprimirHTML(rel.outerHTML, rel.dataset.titulo || 'Relatório'); else window.print(); },
  pdf: () => { const rel = $('#relatorio'); if (rel) pdfHTML(rel.outerHTML, `${rel.dataset.titulo || 'Relatório'} ${hoje()}`); },
  csv: () => exportarCSV(),
  'guardar-empresa': () => {
    const f = $('#f-empresa'); for (const n of ['nome', 'nuit', 'telefone', 'email', 'endereco', 'cidade']) db.empresa[n] = f[n].value.trim();
    for (const m of ORDEM_MOD) { db.negocios[m].nome = f['neg-nome-' + m].value.trim() || MODULOS[m].nomePadrao; if (ehAdmin()) db.negocios[m].activo = f['neg-act-' + m].checked; }
    if (!ORDEM_MOD.some(negocioActivo)) { db.negocios[ORDEM_MOD[0]].activo = true; toast('Tem de ficar pelo menos um negócio activo.'); }
    db.definicoes.custoIndirecto = f.custoIndirecto.checked; auditar('Alterou definições'); guardarDB(); $('#raiz').innerHTML = ''; desenhar(); toast('Definições guardadas');
  },
  backup: async () => {
    const nome = `backup-hd-gestao-${hoje()}.hdbackup`;
    const r = await guardarFicheiro(JSON.stringify(db, (k, v) => k === '_sinc' ? undefined : v), nome, 'application/json');
    if (r) { db.ultimoBackup = hoje(); auditar('Criou backup', r); guardarDB(); redesenhar(); }
  },
  restaurar: async () => { const txt = await hd.abrirBackup(); if (txt) restaurarTexto(txt); },
  'abrir-pasta': () => hd.abrirPasta(),
  'apagar-tudo': () => {
    if (!(confirm('Apagar TODOS os dados deste computador?') && confirm('Tem a certeza? Faça um backup antes.'))) return;
    sessionStorage.clear(); localStorage.removeItem(CHAVE_SESSAO);
    if (NATIVO) hd.apagarTudo().then(() => location.reload()); else { localStorage.removeItem(CHAVE_DB); location.hash = ''; location.reload(); }
  },
});
function restaurarTexto(txt) {
  try {
    const x = JSON.parse(txt); if (!x.users || !x.empresa || !x.clientes) throw 0;
    if (!confirm(`Substituir todos os dados pelos do backup de "${x.empresa.nome}"?` + (db?._sinc ? '\n\nEste computador está ligado aos outros: os dados do backup vão substituir os dados em TODOS os computadores da empresa.' : ''))) return;
    const ligacao = db?._sinc; db = x; delete db._sinc; if (ligacao) db._sinc = ligacao; completarDB(); guardarDB(); sessionStorage.clear(); localStorage.removeItem(CHAVE_SESSAO); location.hash = ''; location.reload();
  } catch { alert('Ficheiro de backup inválido.'); }
}

function aoEscrever(ev) {
  const el = ev.target;
  if (el.dataset.filtro && el.type === 'search') { const [p, k] = el.dataset.filtro.split('.'); (filtros[p] = filtros[p] || {})[k] = el.value; clearTimeout(aoEscrever.t); aoEscrever.t = setTimeout(() => { redesenhar(); const n = document.querySelector(`[data-filtro="${p}.${k}"]`); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220); }
  if (el.id === 'pesquisa-global') pesquisar(el.value);
  for (const m of ORDEM_MOD) MODULOS[m].aoEscrever?.(el);
}
function aoMudar(ev) {
  const el = ev.target;
  if (el.dataset.filtro && el.type !== 'search') { const [p, k] = el.dataset.filtro.split('.'); (filtros[p] = filtros[p] || {})[k] = el.value; redesenhar(); }
  if (el.id === 'restaurar' && el.files[0]) { const r = new FileReader(); r.onload = () => restaurarTexto(r.result); r.readAsText(el.files[0]); }
  for (const m of ORDEM_MOD) MODULOS[m].aoMudar?.(el);
}
function pesquisar(q) {
  const box = $('.resultados'); q = q.trim();
  if (q.length < 2) { box.hidden = true; return; }
  const r = [];
  const mods = modulosDe(eu());
  if (verDinheiro() && mods.length) for (const c of db.clientes) if (contem(c.nome + ' ' + (c.telefone || '') + ' ' + (c.nuit || ''), q)) r.push(`<a href="#/${mods[0]}/clientes">${esc(c.nome)}<small>Cliente · ${esc(c.telefone || '')}</small></a>`);
  for (const m of mods) for (const x of MODULOS[m].pesquisa(q)) r.push(x);
  r.unshift(...fin.pesquisa(q).slice(0, 6));
  box.innerHTML = r.slice(0, 14).join('') || '<div style="padding:12px" class="t-suave">Nada encontrado.</div>';
  box.hidden = false;
}
