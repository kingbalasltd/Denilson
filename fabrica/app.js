/* FabriBloco MZ — interface */
'use strict';

/* ---------- ícones (traço, 24×24) ---------- */
const nfQ4 = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 4, useGrouping: 'always' });
const IC = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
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
  chave: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  imprimir: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  descarregar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  carregar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  voltar: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
  bd: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>',
};
const ic = (n, s = 17) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[n] || ''}</svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);

/* ---------- navegação e permissões ---------- */
const NAV = [
  [null, [['painel', 'Painel', 'grid']]],
  ['Produção', [['producao', 'Produção diária', 'fabrica'], ['maquinas', 'Máquinas', 'cog'], ['materias', 'Matéria-prima', 'camadas'], ['produtos', 'Produtos e stock', 'tijolo']]],
  ['Vendas', [['encomendas', 'Encomendas', 'carrinho'], ['entregas', 'Entregas', 'camiao'], ['clientes', 'Clientes', 'clientes']]],
  ['Financeiro', [['financeiro', 'Resumo financeiro', 'grafico'], ['despesas', 'Despesas', 'dinheiro'], ['recebimentos', 'Recebimentos', 'carteira']]],
  ['Gestão', [['relatorios', 'Relatórios', 'ficheiro']]],
  ['Sistema', [['utilizadores', 'Utilizadores', 'utilizador'], ['definicoes', 'Definições e backup', 'definicoes']]],
];
const ACESSO = {
  OPERADOR: ['painel', 'producao', 'maquinas', 'materias', 'produtos', 'entregas'],
  GESTOR: NAV.flatMap(g => g[1].map(i => i[0])).filter(x => x !== 'utilizadores'),
};
const eu = () => sessaoUtilizador();
const pode = pag => { const u = eu(); if (!u) return false; if (u.papel === 'ADMINISTRADOR') return true; return (ACESSO[u.papel] || []).includes(pag); };
const verDinheiro = () => eu()?.papel !== 'OPERADOR';

let rotaActual = '';
const filtros = {};
function ir(h) { location.hash = h; }

/* ---------- arranque ---------- */
window.addEventListener('hashchange', desenhar);
document.addEventListener('click', aoClicar);
document.addEventListener('input', aoEscrever);
document.addEventListener('change', aoMudar);
document.addEventListener('keydown', e => { if (e.key === 'Escape') fecharModal(); });

function iniciar() {
  carregarDB();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  desenhar();
}

function desenhar() {
  const raiz = $('#raiz');
  if (!db) { raiz.innerHTML = ecraAssistente(); return; }
  const u = eu();
  if (!u) { if ($('#f-login')) return; raiz.innerHTML = ecraLogin(); setTimeout(() => $('#l-user')?.focus(), 30); return; }
  const [pag, arg] = (location.hash.replace(/^#\/?/, '') || 'painel').split('/');
  const base = pag === 'encomenda' ? 'encomendas' : pag;
  if (!PAGINAS[pag] || !pode(base)) { ir('#/painel'); if (pag === 'painel') raiz.innerHTML = '<p>Sem acesso.</p>'; return; }
  rotaActual = pag;
  const conteudo = PAGINAS[pag](arg);
  if (!$('.aplicacao')) raiz.innerHTML = moldura();
  $('.lateral').outerHTML = barraLateral(base);
  $('.conteudo').innerHTML = conteudo;
  $('.conteudo').scrollTop = 0;
  document.title = (document.querySelector('.cabecalho h1')?.textContent || 'Painel') + ' — FabriBloco MZ';
}
function redesenhar() { const s = $('.conteudo')?.scrollTop; desenhar(); if (s && $('.conteudo')) $('.conteudo').scrollTop = s; }

function moldura() {
  const u = eu();
  const ini = u.nome.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();
  return `<div class="aplicacao"><aside class="lateral"></aside><div class="area">
    <header class="topo">
      <button class="icone-btn menu-btn" data-acc="menu">${ic('menu', 20)}</button>
      <div class="pesquisa">${ic('pesquisa', 15)}<input id="pesquisa-global" placeholder="Pesquisar clientes, encomendas, produtos…" autocomplete="off"><div class="resultados" hidden></div></div>
      <div class="utilizador"><div><div class="nome">${esc(u.nome)}</div><div class="papel">${PAPEIS[u.papel]}</div></div><div class="avatar">${esc(ini)}</div>
      <button class="icone-btn" title="Sair" data-acc="sair">${ic('sair', 18)}</button></div>
    </header><main class="conteudo"></main></div></div>`;
}

function barraLateral(activa) {
  const nAlertas = calc.alertas().length;
  let h = `<aside class="lateral"><div class="marca"><div class="marca-icone">${ic('tijolo', 18)}</div><div><div class="marca-nome">FabriBloco MZ</div><div class="marca-sub">${esc(db.empresa.nome)}</div></div></div><nav class="nav">`;
  for (const [grupo, itens] of NAV) {
    const vis = itens.filter(i => pode(i[0]));
    if (!vis.length) continue;
    if (grupo) h += `<div class="grupo-nav">${grupo}</div>`;
    for (const [id, nome, icone] of vis) {
      const sinal = id === 'painel' && nAlertas && verDinheiro() ? `<span class="sinal">${nAlertas}</span>` : '';
      h += `<a class="item-nav ${activa === id ? 'activo' : ''}" href="#/${id}">${ic(icone)}<span>${nome}</span>${sinal}</a>`;
    }
  }
  return h + '</nav></aside>';
}

/* ---------- componentes ---------- */
function cabecalho(titulo, sub, accoes = '') { return `<div class="cabecalho"><div><h1>${titulo}</h1><div class="sub">${sub}</div></div><div class="accoes">${accoes}</div></div>`; }
function btn(txt, acc, extra = '', cls = '') { return `<button class="btn ${cls}" data-acc="${acc}" ${extra}>${txt}</button>`; }
function btnPri(txt, acc, extra = '') { return btn(ic('mais', 16) + txt, acc, extra, 'pri'); }
function kpi(rotulo, valor, det, icone, cor, cls = '') {
  return `<div class="cartao kpi"><div class="kpi-icone c-${cor}">${ic(icone, 18)}</div><div><div class="rotulo">${rotulo}</div><div class="valor ${cls}">${valor}</div><div class="det">${det}</div></div></div>`;
}
function painel(titulo, sub, corpo, accoes = '', semPad = false) {
  return `<div class="cartao"><div class="painel-cab"><div><h3>${titulo}</h3>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div class="accoes">${accoes}</div></div>${semPad ? corpo : `<div class="painel-corpo">${corpo}</div>`}</div>`;
}
function etq(txt) {
  const cor = { 'Pago': 'verde', 'Entregue': 'verde', 'Operacional': 'verde', 'Concluída': 'verde', 'Activo': 'verde', 'OK': 'verde',
    'Parcial': 'ambar', 'Entregue parcial': 'ambar', 'Em manutenção': 'ambar', 'Agendada': 'azul', 'Pronta': 'azul', 'Pendente': 'cinza', 'Confirmada': 'cinza',
    'Por pagar': 'vermelho', 'Avariada': 'vermelho', 'Cancelada': 'vermelho', 'Sem stock': 'vermelho', 'Baixo': 'ambar', 'Inactivo': 'cinza', 'Em curso': 'roxo' }[txt] || 'cinza';
  return `<span class="etq ${cor}">${esc(txt)}</span>`;
}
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
const nomeProd = id => porId('produtos', id)?.nome || '—';
const nomeCli = id => porId('clientes', id)?.nome || '—';
const nomeMaq = id => porId('maquinas', id)?.nome || '—';

/* ---------- gráficos SVG ---------- */
function grafBarras({ labels, series, altura = 250, empilhado = false, fmt = fmtCurto }) {
  const L = 900, H = altura, pe = 52, pb = 28, pt = 12, pd = 10;
  const n = labels.length;
  const tot = labels.map((_, i) => empilhado ? soma(series, s => s.valores[i]) : Math.max(...series.map(s => s.valores[i])));
  let max = Math.max(1, ...tot);
  const mag = 10 ** Math.floor(Math.log10(max)); max = Math.ceil(max / mag) * mag; if (max / mag <= 2) max = Math.ceil(max / (mag / 4)) * (mag / 4);
  const ah = H - pb - pt, aw = L - pe - pd, gw = aw / n;
  let g = '';
  for (let k = 0; k <= 4; k++) { const y = pt + ah - ah * k / 4; g += `<line x1="${pe}" x2="${L - pd}" y1="${y}" y2="${y}" stroke="#e6eaee"/><text x="${pe - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#6c7884">${fmt(max * k / 4)}</text>`; }
  labels.forEach((lb, i) => {
    const x0 = pe + gw * i;
    if (empilhado) {
      let acc = 0; const bw = Math.min(46, gw * 0.62), x = x0 + (gw - bw) / 2;
      series.forEach(s => { const v = s.valores[i]; const hh = ah * v / max; const y = pt + ah - ah * (acc + v) / max; g += `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(0, hh)}" fill="${s.cor}" rx="2"><title>${esc(s.nome)}: ${fmtQ(v)}</title></rect>`; acc += v; });
    } else {
      const bw = Math.min(30, gw * 0.7 / series.length), tw = bw * series.length + 4 * (series.length - 1), xs = x0 + (gw - tw) / 2;
      series.forEach((s, j) => { const v = s.valores[i]; const hh = ah * Math.max(0, v) / max; g += `<rect x="${xs + j * (bw + 4)}" y="${pt + ah - hh}" width="${bw}" height="${hh}" fill="${s.cor}" rx="2"><title>${esc(s.nome)}: ${fmtQ(v)}</title></rect>`; });
    }
    const passo = Math.ceil(n / 16);
    if (i % passo === 0) g += `<text x="${x0 + gw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#6c7884">${esc(lb)}</text>`;
  });
  g += `<line x1="${pe}" x2="${L - pd}" y1="${pt + ah}" y2="${pt + ah}" stroke="#b9c3cc"/>`;
  return `<svg class="grafico" viewBox="0 0 ${L} ${H}">${g}</svg><div class="legenda">${series.map(s => `<span><i style="background:${s.cor}"></i>${esc(s.nome)}</span>`).join('')}</div>`;
}
function grafDonut(partes, centro, sub) {
  const tot = soma(partes, p => p.valor) || 1; let a = -Math.PI / 2, g = '';
  const R = 70, r = 46, cx = 85, cy = 85;
  for (const p of partes) {
    const f = p.valor / tot; if (f <= 0) continue;
    const a2 = a + f * Math.PI * 2 - (f >= 1 ? 0.0001 : 0), lg = f > 0.5 ? 1 : 0;
    const P = (rad, ang) => `${cx + rad * Math.cos(ang)},${cy + rad * Math.sin(ang)}`;
    g += `<path d="M${P(R, a)} A${R},${R} 0 ${lg} 1 ${P(R, a2)} L${P(r, a2)} A${r},${r} 0 ${lg} 0 ${P(r, a)}Z" fill="${p.cor}" stroke="#fff" stroke-width="2"><title>${esc(p.nome)}</title></path>`;
    a = a2;
  }
  g += `<text x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="20" font-weight="700" fill="#17202a">${centro}</text><text x="${cx}" y="${cy + 19}" text-anchor="middle" font-size="10.5" fill="#6c7884">${sub}</text>`;
  return `<div class="donut-wrap"><svg width="170" height="170" viewBox="0 0 170 170">${g}</svg><div class="donut-leg">${partes.map(p => `<div><i style="background:${p.cor}"></i>${esc(p.nome)}<b>${fmtQ(p.valor)}</b><span class="t-suave" style="width:52px;text-align:right">${fmtPct(p.valor / tot)}</span></div>`).join('')}</div></div>`;
}
const CORES_PROD = ['#b85a16', '#2c6db0', '#1a7f4b', '#9a6200', '#5b3fa8', '#b3261e', '#48586a'];
function barrasLista(itens, fmt = fmtCurto) {
  const max = Math.max(1, ...itens.map(i => i.valor)); const tot = soma(itens, i => i.valor) || 1;
  return `<div class="lista-barras">${itens.map(i => `<div class="linha"><div class="topo-l"><span>${esc(i.nome)}</span><span class="t-suave">${fmt(i.valor)} <span style="margin-left:6px">${fmtPct(i.valor / tot)}</span></span></div><div class="barra-prog"><div style="width:${100 * i.valor / max}%;background:${i.cor || 'var(--pri-600)'}"></div></div></div>`).join('') || '<div class="t-suave">Sem dados.</div>'}</div>`;
}

/* ---------- períodos ---------- */
function inicioSemana(iso) { const d = new Date(iso + 'T12:00:00'); const k = (d.getDay() + 6) % 7; return somarDias(iso, -k); }
function ultimosMeses(n) { const r = []; const d = new Date(hoje() + 'T12:00:00'); d.setDate(1); for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setMonth(d.getMonth() - i); r.push(isoData(x).slice(0, 7)); } return r; }
function fimMes(ym) { const [a, m] = ym.split('-').map(Number); return isoData(new Date(a, m, 0, 12)); }
const saud = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 19 ? 'Boa tarde' : 'Boa noite'; };

/* ==================================================================
   PÁGINAS
   ================================================================== */
const PAGINAS = {};

/* ---------- Painel ---------- */
PAGINAS.painel = () => {
  const u = eu();
  if (!verDinheiro()) return painelOperador();
  const t = hoje(), ini = somarDias(t, -29);
  const vendas = calc.vendasPeriodo(ini, t), desp = calc.despesasPeriodo(ini, t), lucro = vendas - desp;
  const prodHoje = calc.producaoPeriodo(t, t), prodMes = calc.producaoPeriodo(ini, t), perdas = calc.perdasPeriodo(ini, t);
  const pend = db.encomendas.filter(e => !['Entregue', 'Cancelada'].includes(calc.estadoEntrega(e)));
  const stockBaixo = db.materias.filter(x => calc.stockMateria(x.id) <= x.stockMinimo).length;
  const maqOk = db.maquinas.filter(x => x.estado === 'Operacional').length;
  const alertas = calc.alertas();
  const dias = []; for (let i = 13; i >= 0; i--) dias.push(somarDias(t, -i));
  const somaTipo = (d, tipo) => soma(db.producao.filter(p => p.data === d && porId('produtos', p.produtoId)?.tipo === tipo), p => p.qtd);
  const meses = ultimosMeses(5);
  const prods = db.produtos.filter(p => p.activo !== false);
  return cabecalho(`${saud()}, ${esc(u.nome.split(' ')[0])}`, 'Resumo da fábrica nos últimos 30 dias.',
    btn(ic('mais', 15) + 'Registar produção', 'nova-producao') + btn(ic('mais', 15) + 'Nova encomenda', 'nova-encomenda') + btn(ic('mais', 15) + 'Nova entrega', 'nova-entrega') + btn(ic('mais', 15) + 'Entrada de matéria-prima', 'nova-entrada') + btn(ic('mais', 15) + 'Nova despesa', 'nova-despesa'))
    + `<div class="grelha g4">
      ${kpi('Vendas (30 dias)', fmtCurto(vendas), fmtMT(vendas), 'carteira', 'verde')}
      ${kpi('Despesas (30 dias)', fmtCurto(desp), fmtMT(desp), 'dinheiro', 'ambar')}
      ${kpi('Lucro estimado', fmtCurto(lucro), 'Margem ' + fmtPct(vendas ? lucro / vendas : 0), 'tendencia', lucro >= 0 ? 'verde' : 'vermelho', lucro >= 0 ? 't-verde' : 't-vermelho')}
      ${kpi('Contas a receber', fmtCurto(calc.porReceber()), 'Valor ainda por cobrar', 'relogio', 'roxo')}
    </div>
    <div class="grelha g6 mt">
      ${kpi('Produção hoje', fmtQ(prodHoje), 'unidades', 'fabrica', 'pri')}
      ${kpi('Produção (30 dias)', fmtQ(prodMes), fmtQ(Math.round(prodMes / Math.max(1, new Set(db.producao.filter(p => p.data >= ini).map(p => p.data)).size))) + ' un/dia', 'tijolo', 'azul')}
      ${kpi('Perdas (30 dias)', fmtPct(prodMes ? perdas / prodMes : 0), fmtQ(perdas) + ' unidades partidas', 'alerta', perdas / Math.max(1, prodMes) > 0.03 ? 'vermelho' : 'ambar')}
      ${kpi('Encomendas pendentes', pend.length, fmtQ(soma(pend, e => soma(e.itens, i => Math.max(0, i.qtd - calc.entregueItem(e, i.produtoId))))) + ' un por entregar', 'carrinho', 'azul')}
      ${kpi('Matéria-prima', stockBaixo ? stockBaixo + ' em baixo' : 'OK', stockBaixo ? 'Precisa de compra' : 'Stock suficiente', 'camadas', stockBaixo ? 'vermelho' : 'verde')}
      ${kpi('Máquinas', `${maqOk}/${db.maquinas.length}`, 'operacionais', 'cog', maqOk === db.maquinas.length ? 'verde' : 'ambar')}
    </div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Produção diária', 'Últimos 14 dias, em unidades', grafBarras({ labels: dias.map(d => fmtData(d).slice(0, 5)), series: [{ nome: 'Blocos', cor: '#b85a16', valores: dias.map(d => somaTipo(d, 'Bloco')) }, { nome: 'Pavê', cor: '#2c6db0', valores: dias.map(d => somaTipo(d, 'Pavê')) }], empilhado: true }))}
      ${painel('Alertas', alertas.length ? alertas.length + ' assunto(s) a ver' : 'Tudo em ordem', alertas.map(a => `<a class="alerta c-${a.tipo}" href="${a.link}" style="text-decoration:none">${ic(a.tipo === 'azul' ? 'info' : 'alerta', 16)}<span>${esc(a.txt)}</span></a>`).join('') || `<div class="alerta c-verde">${ic('ok', 16)}Sem alertas.</div>`)}
    </div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Vendas e despesas', 'Últimos 5 meses', grafBarras({ labels: meses.map(fmtMes), series: [{ nome: 'Vendas', cor: '#1a7f4b', valores: meses.map(x => calc.vendasPeriodo(x + '-01', fimMes(x))) }, { nome: 'Despesas', cor: '#c98a2b', valores: meses.map(x => calc.despesasPeriodo(x + '-01', fimMes(x))) }] }))}
      ${painel('Produção por produto', 'Últimos 30 dias', grafDonut(prods.map((p, i) => ({ nome: p.nome, valor: calc.producaoPeriodo(ini, t, p.id), cor: CORES_PROD[i % 7] })), fmtCurto(prodMes), 'unidades'))}
    </div>
    <div class="mt">${painel('Últimas encomendas', '', tabelaEncomendas(db.encomendas.slice(-6).reverse(), true), `<a class="btn peq" href="#/encomendas">Ver todas</a>`, true)}</div>`;
};

function painelOperador() {
  const u = eu(), t = hoje();
  const prods = db.produtos.filter(p => p.activo !== false);
  const pendentes = db.encomendas.filter(e => ['Pendente', 'Pronta', 'Entregue parcial'].includes(calc.estadoEntrega(e)));
  return cabecalho(`${saud()}, ${esc(u.nome.split(' ')[0])}`, 'O que precisa de registar hoje.',
    btnPri('Registar produção', 'nova-producao') + btn(ic('pausa', 15) + 'Registar paragem', 'nova-paragem') + btn(ic('camiao', 15) + 'Registar entrega', 'nova-entrega'))
    + `<div class="grelha g3">${prods.slice(0, 3).map((p, i) => kpi('Hoje · ' + esc(p.nome), fmtQ(calc.producaoPeriodo(t, t, p.id)), 'unidades produzidas', 'tijolo', ['pri', 'azul', 'verde'][i])).join('')}</div>
    <div class="grelha g2 mt">
      ${painel('Stock de produto acabado', 'Unidades no estaleiro', `<table><thead><tr><th>Produto</th><th class="num">Stock</th><th class="num">Reservado</th></tr></thead><tbody>${prods.map(p => `<tr><td>${esc(p.nome)}</td><td class="num"><b>${fmtQ(calc.stockProduto(p.id))}</b></td><td class="num">${fmtQ(calc.reservado(p.id))}</td></tr>`).join('')}</tbody></table>`, '', true)}
      ${painel('Entregas por fazer', pendentes.length + ' encomenda(s)', `<table><thead><tr><th>Encomenda</th><th>Cliente / local</th><th>Previsto</th></tr></thead><tbody>${pendentes.slice(0, 8).map(e => `<tr><td><b>${esc(e.numero)}</b><div class="l2">${e.itens.filter(i => i.qtd - calc.entregueItem(e, i.produtoId) > 0).map(i => fmtQ(i.qtd - calc.entregueItem(e, i.produtoId)) + ' × ' + esc(nomeProd(i.produtoId))).join(', ')}</div></td><td>${esc(nomeCli(e.clienteId))}<div class="l2">${esc(e.local || '')}</div></td><td>${fmtData(e.dataEntrega)}</td></tr>`).join('') || '<tr><td colspan="3" class="vazio">Nada pendente.</td></tr>'}</tbody></table>`, '', true)}
    </div>`;
}

/* ---------- Produção ---------- */
PAGINAS.producao = () => {
  const P = 'producao';
  if (!filtros[P]) filtros[P] = { de: somarDias(hoje(), -13), ate: hoje() };
  const q = filtro(P, 'q', ''), fp = filtro(P, 'produto', ''), fm = filtro(P, 'maquina', ''), ft = filtro(P, 'turno', '');
  const lista = db.producao.filter(p => noPeriodo(P, p.data) && (!fp || p.produtoId == fp) && (!fm || p.maquinaId == fm) && (!ft || p.turno === ft)
    && (contem(nomeProd(p.produtoId) + ' ' + p.operador + ' ' + nomeMaq(p.maquinaId), q))).sort((a, b) => b.data.localeCompare(a.data) || a.turno.localeCompare(b.turno));
  const tot = soma(lista, p => p.qtd), per = soma(lista, p => p.perdas || 0), dias = new Set(lista.map(p => p.data)).size;
  const porDia = {}; for (const p of lista) porDia[p.data] = (porDia[p.data] || 0) + p.qtd;
  const melhor = Object.entries(porDia).sort((a, b) => b[1] - a[1])[0];
  const prods = db.produtos.filter(p => p.activo !== false);
  return cabecalho('Produção diária', 'Registo da produção por turno, máquina e produto.', btnPri('Registar produção', 'nova-producao'))
    + `<div class="grelha g4">${kpi('Produzido no período', fmtQ(tot), 'unidades', 'fabrica', 'pri')}${kpi('Perdas', fmtQ(per), fmtPct(tot ? per / tot : 0) + ' da produção', 'alerta', 'ambar')}${kpi('Média por dia', fmtQ(dias ? Math.round(tot / dias) : 0), dias + ' dias de trabalho', 'tendencia', 'azul')}${kpi('Melhor dia', melhor ? fmtQ(melhor[1]) : '—', melhor ? fmtData(melhor[0]) : '', 'ok', 'verde')}</div>
    <div class="grelha mt" style="grid-template-columns:1fr 2fr">
      ${painel('Por produto', 'No período', barrasLista(prods.map((p, i) => ({ nome: p.nome, valor: soma(lista.filter(x => x.produtoId === p.id), x => x.qtd), cor: CORES_PROD[i] })), fmtQ))}
      ${painel('Produção por dia', 'No período', (() => { const ds = Object.keys(porDia).sort().slice(-21); return grafBarras({ labels: ds.map(d => fmtData(d).slice(0, 5)), series: prods.map((p, i) => ({ nome: p.nome, cor: CORES_PROD[i], valores: ds.map(d => soma(lista.filter(x => x.data === d && x.produtoId === p.id), x => x.qtd)) })), empilhado: true, altura: 220 }); })())}
    </div>
    <div class="cartao mt"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por produto, operador ou máquina…')}${selFiltro(P, 'produto', prods.map(p => [p.id, p.nome]), 'Todos os produtos')}${selFiltro(P, 'maquina', db.maquinas.map(m => [m.id, m.nome]), 'Todas as máquinas')}${selFiltro(P, 'turno', TURNOS, 'Todos os turnos')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    <div class="tabela-wrap"><table><thead><tr><th>Data / turno</th><th>Produto</th><th>Máquina</th><th>Operador</th><th class="num">Produzido</th><th class="num">Perdas</th><th class="num">Boas</th><th class="num">Horas</th><th class="num">Un/hora</th><th></th></tr></thead><tbody>
    ${lista.slice(0, 200).map(p => `<tr><td><b>${fmtData(p.data)}</b><div class="l2">${esc(p.turno)}</div></td><td>${esc(nomeProd(p.produtoId))}</td><td>${esc(nomeMaq(p.maquinaId))}</td><td>${esc(p.operador)}</td><td class="num"><b>${fmtQ(p.qtd)}</b></td><td class="num ${(p.perdas || 0) / p.qtd > 0.03 ? 't-vermelho' : ''}">${fmtQ(p.perdas || 0)}<div class="l2">${fmtPct((p.perdas || 0) / p.qtd)}</div></td><td class="num">${fmtQ(p.qtd - (p.perdas || 0))}</td><td class="num">${fmtQ(p.horas)}</td><td class="num">${p.horas ? fmtQ(Math.round(p.qtd / p.horas)) : '—'}</td>${accLinha('producao', p.id)}</tr>`).join('') || '<tr><td colspan="10" class="vazio">Sem registos no período.</td></tr>'}
    </tbody><tfoot><tr><td colspan="4">Total</td><td class="num">${fmtQ(tot)}</td><td class="num">${fmtQ(per)}</td><td class="num">${fmtQ(tot - per)}</td><td class="num">${fmtQ(soma(lista, p => p.horas))}</td><td></td><td></td></tr></tfoot></table></div>
    <div class="rodape-tabela">A mostrar ${Math.min(200, lista.length)} de ${lista.length} registos</div></div>`;
};

/* ---------- Máquinas ---------- */
PAGINAS.maquinas = () => {
  const t = hoje(), de30 = somarDias(t, -29), ini = de30;
  const par = db.paragens.filter(p => p.data >= de30).sort((a, b) => b.data.localeCompare(a.data));
  const motivos = {}; for (const p of par) motivos[p.motivo] = (motivos[p.motivo] || 0) + p.minutos;
  const mans = [...db.manutencoes].sort((a, b) => b.data.localeCompare(a.data));
  const din = verDinheiro();
  return cabecalho('Máquinas', 'Produção por turno, paragens e manutenção de cada máquina.', btn(ic('pausa', 15) + 'Registar paragem', 'nova-paragem') + (din ? btn(ic('chave', 15) + 'Nova manutenção', 'nova-manutencao') : '') + (din ? btnPri('Nova máquina', 'nova-maquina') : ''))
    + `<div class="grelha ${db.maquinas.length === 2 ? "g2" : "g3"}">${db.maquinas.map(m => {
      const s = calc.maquina(m.id, ini, t);
      return `<div class="cartao maquina"><div class="topo-m"><div class="kpi-icone c-pri">${ic('cog', 18)}</div><div><h3>${esc(m.nome)}</h3><div class="l2 t-suave" style="font-size:12px">${esc(m.tipo || '')}</div></div><div style="margin-left:auto">${etq(m.estado)}</div></div>
        <div class="stats"><div><b>${fmtQ(s.unidades)}</b><small>unidades (30 dias)</small></div><div><b>${fmtQ(s.horas)} h</b><small>horas de trabalho</small></div><div><b>${s.horas ? fmtQ(Math.round(s.unidades / s.horas)) : '—'}</b><small>un por hora</small></div>
        <div><b>${s.paragens}</b><small>paragens</small></div><div><b>${fmtQ(Math.round(s.minPar / 60 * 10) / 10)} h</b><small>tempo parado</small></div><div><b class="${s.disponibilidade < 0.9 && s.horas ? 't-vermelho' : 't-verde'}">${s.horas ? fmtPct(s.disponibilidade) : '—'}</b><small>disponibilidade</small></div></div>
        <div class="barra-prog" title="Disponibilidade"><div style="width:${s.disponibilidade * 100}%;background:${s.disponibilidade < 0.9 ? 'var(--ambar)' : 'var(--verde)'}"></div></div>
        <div style="display:flex;gap:6px;margin-top:12px">${btn('Paragem', 'nova-paragem', `data-maq="${m.id}"`, 'peq')}${din ? btn('Manutenção', 'nova-manutencao', `data-maq="${m.id}"`, 'peq') : ''}${btn('Mudar estado', 'estado-maquina', `data-id="${m.id}"`, 'peq')}${din ? btn(ic('lapis', 13), 'editar', `data-t="maquinas" data-id="${m.id}" title="Editar"`, 'peq') : ''}</div></div>`;
    }).join('')}</div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Paragens', 'Últimos 30 dias', `<div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Máquina</th><th>Motivo</th><th class="num">Tempo</th><th></th></tr></thead><tbody>${par.map(p => `<tr><td>${fmtData(p.data)}<div class="l2">${esc(p.turno || '')}</div></td><td>${esc(nomeMaq(p.maquinaId))}</td><td>${esc(p.motivo)}${p.notas ? `<div class="l2">${esc(p.notas)}</div>` : ''}</td><td class="num">${fmtQ(p.minutos)} min</td>${accLinha('paragens', p.id)}</tr>`).join('') || '<tr><td colspan="5" class="vazio">Sem paragens. 👌</td></tr>'}</tbody></table></div>`, '', true)}
      ${painel('Tempo parado por motivo', 'Últimos 30 dias (minutos)', barrasLista(Object.entries(motivos).sort((a, b) => b[1] - a[1]).map(([nome, valor]) => ({ nome, valor, cor: '#c98a2b' })), v => fmtQ(v) + ' min'))}
    </div>
    <div class="mt">${painel('Manutenções', 'Preventivas e correctivas', `<div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Máquina</th><th>Tipo</th><th>Descrição</th><th>Oficina / técnico</th>${din ? '<th class="num">Custo</th>' : ''}<th>Estado</th><th></th></tr></thead><tbody>${mans.map(m => `<tr><td>${fmtData(m.data)}</td><td>${esc(nomeMaq(m.maquinaId))}</td><td>${esc(m.tipo)}</td><td>${esc(m.descricao)}</td><td>${esc(m.fornecedor || '')}</td>${din ? `<td class="num">${fmtMT(m.custo)}</td>` : ''}<td>${etq(m.estado)}</td>${din ? accLinha('manutencoes', m.id, m.estado !== 'Concluída' ? btn('Concluir', 'concluir-manutencao', `data-id="${m.id}"`, 'peq') : '') : '<td></td>'}</tr>`).join('') || '<tr><td colspan="8" class="vazio">Sem manutenções.</td></tr>'}</tbody></table></div>`, '', true)}</div>`;
};

/* ---------- Matéria-prima ---------- */
PAGINAS.materias = () => {
  const t = hoje(), de30 = somarDias(t, -29), din = verDinheiro();
  const P = 'materias';
  const ents = db.entradas.filter(e => (!filtro(P, 'mat') || e.materiaId == filtro(P, 'mat'))).sort((a, b) => b.data.localeCompare(a.data));
  let valorTotal = 0;
  const linhas = db.materias.map(m => {
    const s = calc.stockMateria(m.id), cons = calc.consumoMateria(m.id, p => p.data >= de30) / 30, dias = cons > 0 ? s / cons : Infinity, cu = calc.custoMateria(m.id);
    valorTotal += Math.max(0, s) * cu;
    const est = s <= 0 ? 'Sem stock' : s <= m.stockMinimo ? 'Baixo' : 'OK';
    const pct = Math.min(100, s / Math.max(1, m.stockMinimo * 3) * 100);
    return `<tr><td><b>${esc(m.nome)}</b><div class="l2">${esc(m.unidade)}</div></td><td class="num" style="min-width:150px"><b>${fmtQ(arred(s, 1))}</b> ${esc(m.unidade)}<div class="barra-prog" style="margin-top:5px"><div style="width:${pct}%;background:${est === 'OK' ? 'var(--verde)' : est === 'Baixo' ? 'var(--ambar)' : 'var(--vermelho)'}"></div></div></td>
      <td class="num">${fmtQ(m.stockMinimo)}</td><td class="num">${fmtQ(arred(cons, 2))}</td><td class="num ${dias < 5 ? 't-vermelho' : ''}">${isFinite(dias) ? fmtQ(Math.floor(dias)) + ' dias' : '—'}</td>
      ${din ? `<td class="num">${fmtMT(cu)}</td><td class="num">${fmtMT(Math.max(0, s) * cu)}</td>` : ''}<td>${etq(est)}</td>
      <td class="accoes-linha">${btn('Entrada', 'nova-entrada', `data-mat="${m.id}"`, 'peq')}${din ? `<button class="icone-btn" data-acc="editar" data-t="materias" data-id="${m.id}">${ic('lapis', 15)}</button>` : ''}</td></tr>`;
  }).join('');
  return cabecalho('Matéria-prima', 'Cimento, areia, pó de pedra e outros — entradas, consumo e stock.', (din ? btn(ic('mais', 15) + 'Nova matéria-prima', 'nova-materia') : '') + btnPri('Registar entrada', 'nova-entrada'))
    + painel('Stock actual', 'O consumo é calculado automaticamente a partir da produção e da receita de cada produto' + (din ? ` · Valor em stock: <b>${fmtMT(valorTotal)}</b>` : ''), `<div class="tabela-wrap"><table><thead><tr><th>Matéria-prima</th><th class="num">Stock</th><th class="num">Mínimo</th><th class="num">Consumo/dia</th><th class="num">Dá para</th>${din ? '<th class="num">Custo médio</th><th class="num">Valor</th>' : ''}<th>Estado</th><th></th></tr></thead><tbody>${linhas}</tbody></table></div>`, '', true)
    + `<div class="cartao mt"><div class="painel-cab"><div><h3>Entradas (compras)</h3><div class="sub">${ents.length} registos</div></div></div><div class="filtros">${selFiltro(P, 'mat', db.materias.map(m => [m.id, m.nome]), 'Todas as matérias')}</div>
    <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Matéria-prima</th><th class="num">Quantidade</th>${din ? '<th class="num">Custo total</th><th class="num">Custo unit.</th>' : ''}<th>Fornecedor</th><th>Guia</th><th></th></tr></thead><tbody>
    ${ents.slice(0, 100).map(e => { const m = porId('materias', e.materiaId); return `<tr><td>${fmtData(e.data)}</td><td>${esc(m?.nome)}</td><td class="num">${fmtQ(e.qtd)} ${esc(m?.unidade)}</td>${din ? `<td class="num">${fmtMT(e.custoTotal)}</td><td class="num">${fmtMT(e.custoTotal / e.qtd)}</td>` : ''}<td>${esc(e.fornecedor)}</td><td>${esc(e.guia || '')}</td>${din ? accLinha('entradas', e.id) : '<td></td>'}</tr>`; }).join('') || '<tr><td colspan="8" class="vazio">Sem entradas.</td></tr>'}
    </tbody></table></div></div>`;
};

/* ---------- Produtos ---------- */
PAGINAS.produtos = () => {
  const t = hoje(), ini = somarDias(t, -29), din = verDinheiro();
  const prods = db.produtos;
  let valor = 0;
  const linhas = prods.map((p, i) => {
    const s = calc.stockProduto(p.id), res = calc.reservado(p.id), disp = s - res, cu = calc.custoUnit(p.id), v = calc.vendidoProduto(p.id, ini, t);
    valor += Math.max(0, s) * cu;
    return `<tr><td><div style="display:flex;gap:10px;align-items:center"><span style="width:8px;height:30px;border-radius:3px;background:${CORES_PROD[i % 7]}"></span><div><b>${esc(p.nome)}</b><div class="l2">${esc(p.codigo)} · ${esc(p.medidas)}</div></div></div></td><td>${esc(p.tipo)}${p.activo === false ? ' ' + etq('Inactivo') : ''}</td>
      <td class="num"><b>${fmtQ(s)}</b></td><td class="num">${fmtQ(res)}</td><td class="num ${disp < 0 ? 't-vermelho' : 't-verde'}"><b>${fmtQ(disp)}</b></td><td class="num">${fmtQ(calc.producaoPeriodo(ini, t, p.id))}</td><td class="num">${fmtQ(v.q)}</td>
      ${din ? `<td class="num">${fmtMT(cu)}</td><td class="num">${fmtMT(p.preco)}</td><td class="num ${p.preco - cu < 0 ? 't-vermelho' : 't-verde'}">${fmtPct((p.preco - cu) / p.preco)}</td>` : ''}
      <td class="accoes-linha">${btn('Acertar stock', 'acertar-stock', `data-id="${p.id}"`, 'peq')}${din ? `<button class="icone-btn" data-acc="editar" data-t="produtos" data-id="${p.id}">${ic('lapis', 15)}</button>` : ''}</td></tr>`;
  }).join('');
  const custoTabela = din ? painel('Como é calculado o custo por unidade', 'Matérias-primas (pela receita) + custos indirectos do mês (salários, energia, renda…) repartidos pela produção', `<div class="tabela-wrap"><table><thead><tr><th>Produto</th>${db.materias.map(m => `<th class="num">${esc(m.nome.split(' ')[0])}</th>`).join('')}<th class="num">Matérias</th><th class="num">Indirectos</th><th class="num">Custo total</th><th class="num">Preço</th><th class="num">Lucro/un</th></tr></thead><tbody>
    ${prods.map(p => { const cm = calc.custoMateriasUnit(p.id), ct = calc.custoUnit(p.id); return `<tr><td><b>${esc(p.nome)}</b></td>${db.materias.map(m => { const r = p.receita.find(x => x.materiaId === m.id); return `<td class="num">${r ? fmtMT(r.qtd * calc.custoMateria(m.id)).replace(' MZN', '') + `<div class="l2">${nfQ4.format(r.qtd)} ${esc(m.unidade)}</div>` : '—'}</td>`; }).join('')}<td class="num">${fmtMT(cm)}</td><td class="num">${fmtMT(ct - cm)}</td><td class="num"><b>${fmtMT(ct)}</b></td><td class="num">${fmtMT(p.preco)}</td><td class="num ${p.preco - ct < 0 ? 't-vermelho' : 't-verde'}"><b>${fmtMT(p.preco - ct)}</b></td></tr>`; }).join('')}
    </tbody></table></div>`, '', true) : '';
  return cabecalho('Produtos e stock', 'Blocos e pavês: stock no estaleiro, reservas das encomendas, custo e margem.', din ? btnPri('Novo produto', 'novo-produto') : '')
    + painel('Produto acabado', din ? `Valor do stock ao custo: <b>${fmtMT(valor)}</b>` : 'Stock = produção boa − entregas', `<div class="tabela-wrap"><table><thead><tr><th>Produto</th><th>Tipo</th><th class="num">Stock</th><th class="num">Reservado</th><th class="num">Disponível</th><th class="num">Produzido (30 d)</th><th class="num">Vendido (30 d)</th>${din ? '<th class="num">Custo/un</th><th class="num">Preço</th><th class="num">Margem</th>' : ''}<th></th></tr></thead><tbody>${linhas}</tbody></table></div>`, '', true)
    + (custoTabela ? '<div class="mt">' + custoTabela + '</div>' : '');
};

/* ---------- Encomendas ---------- */
function tabelaEncomendas(lista, curta) {
  return `<div class="tabela-wrap"><table><thead><tr><th>Encomenda</th><th>Cliente</th><th>Produtos</th><th class="num">Total</th>${curta ? '' : '<th class="num">Pago</th>'}<th>Entrega</th><th>Pagamento</th>${curta ? '' : '<th>Previsto</th>'}</tr></thead><tbody>
  ${lista.map(e => { const tot = calc.totalEncomenda(e), pago = calc.pagoEncomenda(e); return `<tr style="cursor:pointer" data-acc="abrir" data-href="#/encomenda/${e.id}"><td><b>${esc(e.numero)}</b><div class="l2">${fmtData(e.data)}</div></td><td>${esc(nomeCli(e.clienteId))}<div class="l2">${esc(e.local || '')}</div></td><td>${e.itens.map(i => `${fmtQ(i.qtd)} × ${esc(nomeProd(i.produtoId))}`).join('<br>')}</td><td class="num"><b>${fmtMT(tot)}</b></td>${curta ? '' : `<td class="num">${fmtMT(pago)}${tot - pago > 0.01 ? `<div class="l2 t-vermelho">falta ${fmtMT(tot - pago)}</div>` : ''}</td>`}<td>${etq(calc.estadoEntrega(e))}</td><td>${etq(e.estado === 'Cancelada' ? 'Cancelada' : calc.estadoPagamento(e))}</td>${curta ? '' : `<td>${fmtData(e.dataEntrega)}</td>`}</tr>`; }).join('') || '<tr><td colspan="8" class="vazio">Sem encomendas.</td></tr>'}
  </tbody>${curta ? '' : `<tfoot><tr><td colspan="3">Total desta lista</td><td class="num">${fmtMT(soma(lista, calc.totalEncomenda.bind(calc)))}</td><td class="num">${fmtMT(soma(lista, calc.pagoEncomenda.bind(calc)))}</td><td colspan="3"></td></tr></tfoot>`}</table></div>`;
}
PAGINAS.encomendas = () => {
  const P = 'encomendas';
  const q = filtro(P, 'q', ''), fe = filtro(P, 'entrega', ''), fpg = filtro(P, 'pag', ''), fc = filtro(P, 'cli', '');
  const lista = db.encomendas.filter(e => noPeriodo(P, e.data) && (!fe || calc.estadoEntrega(e) === fe) && (!fpg || calc.estadoPagamento(e) === fpg) && (!fc || e.clienteId == fc)
    && contem(e.numero + ' ' + nomeCli(e.clienteId) + ' ' + (e.local || ''), q)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const pend = db.encomendas.filter(e => !['Entregue', 'Cancelada'].includes(calc.estadoEntrega(e)));
  const mes = mesDe(hoje()) + '-01';
  return cabecalho('Encomendas', 'Pedidos dos clientes, entregas e pagamentos.', btnPri('Nova encomenda', 'nova-encomenda'))
    + `<div class="grelha g4">${kpi('Vendas do mês', fmtCurto(calc.vendasPeriodo(mes, hoje())), db.encomendas.filter(e => e.data >= mes).length + ' encomendas', 'carrinho', 'verde')}${kpi('Por entregar', pend.length, 'encomendas pendentes', 'camiao', 'azul')}${kpi('Recebido no mês', fmtCurto(calc.recebidoPeriodo(mes, hoje())), fmtMT(calc.recebidoPeriodo(mes, hoje())), 'carteira', 'verde')}${kpi('A receber', fmtCurto(calc.porReceber()), 'de todas as encomendas', 'relogio', 'roxo')}</div>
    <div class="cartao mt"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por número, cliente ou local…')}${selFiltro(P, 'entrega', ['Pendente', 'Pronta', 'Entregue parcial', 'Entregue', 'Cancelada'], 'Todas as entregas')}${selFiltro(P, 'pag', ['Por pagar', 'Parcial', 'Pago'], 'Todos os pagamentos')}${selFiltro(P, 'cli', db.clientes.map(c => [c.id, c.nome]), 'Todos os clientes')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    ${tabelaEncomendas(lista)}<div class="rodape-tabela">${lista.length} encomendas · clique numa linha para ver a ficha</div></div>`;
};

PAGINAS.encomenda = id => {
  const e = porId('encomendas', id); if (!e) return cabecalho('Encomenda não encontrada', '');
  const c = porId('clientes', e.clienteId), tot = calc.totalEncomenda(e), pago = calc.pagoEncomenda(e);
  const ents = db.entregas.filter(x => x.encomendaId === e.id), pags = db.pagamentos.filter(x => x.encomendaId === e.id);
  const activa = e.estado !== 'Cancelada';
  return `<div class="nao-imprimir" style="margin-bottom:10px"><a href="#/encomendas" class="btn peq">${ic('voltar', 14)}Encomendas</a></div>`
    + cabecalho(`Encomenda ${esc(e.numero)}`, `${fmtData(e.data)} · ${esc(c?.nome)} · ${etq(calc.estadoEntrega(e))} ${etq(activa ? calc.estadoPagamento(e) : 'Cancelada')}`,
      (activa && calc.estadoEntrega(e) !== 'Entregue' ? btn(ic('camiao', 15) + 'Registar entrega', 'nova-entrega', `data-enc="${e.id}"`) : '') + (activa && tot - pago > 0.01 ? btn(ic('carteira', 15) + 'Registar pagamento', 'novo-pagamento', `data-enc="${e.id}"`) : '')
      + btn(ic('imprimir', 15) + 'Imprimir', 'imprimir') + (activa ? btn(ic('lapis', 15) + 'Editar', 'editar', `data-t="encomendas" data-id="${e.id}"`) + btn('Cancelar', 'cancelar-encomenda', `data-id="${e.id}"`, 'perigo') : ''))
    + `<div class="grelha g4">${kpi('Total', fmtCurto(tot), fmtMT(tot), 'carrinho', 'pri')}${kpi('Pago', fmtCurto(pago), fmtMT(pago), 'carteira', 'verde')}${kpi('Em falta', fmtCurto(Math.max(0, tot - pago)), fmtMT(Math.max(0, tot - pago)), 'relogio', tot - pago > 0.01 ? 'vermelho' : 'verde')}${kpi('Entrega prevista', fmtData(e.dataEntrega), esc(e.local || c?.local || ''), 'camiao', 'azul')}</div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Produtos', '', `<table><thead><tr><th>Produto</th><th class="num">Quantidade</th><th class="num">Preço</th><th class="num">Subtotal</th><th class="num">Entregue</th><th class="num">Falta</th></tr></thead><tbody>${e.itens.map(i => { const en = calc.entregueItem(e, i.produtoId); return `<tr><td>${esc(nomeProd(i.produtoId))}</td><td class="num">${fmtQ(i.qtd)}</td><td class="num">${fmtMT(i.preco)}</td><td class="num">${fmtMT(i.qtd * i.preco)}</td><td class="num t-verde">${fmtQ(en)}</td><td class="num ${i.qtd - en > 0 ? 't-ambar' : ''}">${fmtQ(Math.max(0, i.qtd - en))}</td></tr>`; }).join('')}
        ${e.transporte ? `<tr><td colspan="3">Transporte</td><td class="num">${fmtMT(e.transporte)}</td><td colspan="2"></td></tr>` : ''}${e.desconto ? `<tr><td colspan="3">Desconto</td><td class="num">−${fmtMT(e.desconto)}</td><td colspan="2"></td></tr>` : ''}</tbody><tfoot><tr><td colspan="3">Total</td><td class="num">${fmtMT(tot)}</td><td colspan="2"></td></tr></tfoot></table>`, '', true)}
      ${painel('Cliente', '', `<b>${esc(c?.nome)}</b><div class="t-suave" style="margin-top:4px">${esc(c?.telefone || '')}<br>${esc(c?.local || '')}${c?.nuit ? '<br>NUIT ' + esc(c.nuit) : ''}</div>${e.notas ? `<div class="alerta c-azul mt">${ic('info', 15)}${esc(e.notas)}</div>` : ''}`)}
    </div>
    <div class="grelha g2 mt">
      ${painel('Entregas', ents.length + ' guia(s)', `<table><thead><tr><th>Guia</th><th>Data</th><th>Produtos</th><th>Viatura</th><th></th></tr></thead><tbody>${ents.map(x => `<tr><td><b>${esc(x.numero)}</b></td><td>${fmtData(x.data)}</td><td>${x.itens.filter(i => i.qtd > 0).map(i => fmtQ(i.qtd) + ' × ' + esc(nomeProd(i.produtoId))).join('<br>')}</td><td>${esc(x.viatura || '')}<div class="l2">${esc(x.motorista || '')}</div></td><td class="accoes-linha"><button class="icone-btn" data-acc="apagar" data-t="entregas" data-id="${x.id}">${ic('lixo', 15)}</button></td></tr>`).join('') || '<tr><td colspan="5" class="vazio">Ainda sem entregas.</td></tr>'}</tbody></table>`, '', true)}
      ${painel('Pagamentos', pags.length + ' recebimento(s)', `<table><thead><tr><th>Data</th><th>Método</th><th>Referência</th><th class="num">Valor</th><th></th></tr></thead><tbody>${pags.map(x => `<tr><td>${fmtData(x.data)}</td><td>${esc(x.metodo)}</td><td>${esc(x.ref || '')}</td><td class="num"><b>${fmtMT(x.valor)}</b></td><td class="accoes-linha"><button class="icone-btn" data-acc="apagar" data-t="pagamentos" data-id="${x.id}">${ic('lixo', 15)}</button></td></tr>`).join('') || '<tr><td colspan="5" class="vazio">Ainda sem pagamentos.</td></tr>'}</tbody></table>`, '', true)}
    </div>`;
};

/* ---------- Entregas ---------- */
PAGINAS.entregas = () => {
  const P = 'entregas';
  if (!filtros[P]) filtros[P] = { de: somarDias(hoje(), -30), ate: hoje() };
  const q = filtro(P, 'q', '');
  const lista = db.entregas.filter(x => noPeriodo(P, x.data) && contem(x.numero + ' ' + (porId('encomendas', x.encomendaId)?.numero || '') + ' ' + nomeCli(porId('encomendas', x.encomendaId)?.clienteId) + ' ' + x.motorista + ' ' + x.viatura, q)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const pend = db.encomendas.filter(e => ['Pendente', 'Pronta', 'Entregue parcial'].includes(calc.estadoEntrega(e)));
  const unid = soma(lista, x => soma(x.itens, i => i.qtd));
  return cabecalho('Entregas', 'Guias de entrega — o stock sai do estaleiro quando a entrega é registada.', btnPri('Registar entrega', 'nova-entrega'))
    + `<div class="grelha g3">${kpi('Entregas no período', lista.length, fmtQ(unid) + ' unidades entregues', 'camiao', 'azul')}${kpi('Encomendas por entregar', pend.length, fmtQ(soma(pend, e => soma(e.itens, i => Math.max(0, i.qtd - calc.entregueItem(e, i.produtoId))))) + ' unidades', 'carrinho', 'ambar')}${kpi('Atrasadas', pend.filter(e => e.dataEntrega < hoje()).length, 'passaram da data prevista', 'alerta', 'vermelho')}</div>
    ${pend.length ? `<div class="mt">${painel('Por entregar', 'Encomendas confirmadas que ainda faltam sair', `<table><thead><tr><th>Encomenda</th><th>Cliente / local</th><th>Falta entregar</th><th>Previsto</th><th></th></tr></thead><tbody>${pend.map(e => `<tr><td><b>${esc(e.numero)}</b><div class="l2">${fmtData(e.data)}</div></td><td>${esc(nomeCli(e.clienteId))}<div class="l2">${esc(e.local || '')}</div></td><td>${e.itens.filter(i => i.qtd - calc.entregueItem(e, i.produtoId) > 0).map(i => fmtQ(i.qtd - calc.entregueItem(e, i.produtoId)) + ' × ' + esc(nomeProd(i.produtoId))).join('<br>')}</td><td class="${e.dataEntrega < hoje() ? 't-vermelho' : ''}">${fmtData(e.dataEntrega)}</td><td class="accoes-linha">${btn('Entregar', 'nova-entrega', `data-enc="${e.id}"`, 'peq')}</td></tr>`).join('')}</tbody></table>`, '', true)}</div>` : ''}
    <div class="cartao mt"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por guia, encomenda, cliente, motorista…')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    <div class="tabela-wrap"><table><thead><tr><th>Guia</th><th>Encomenda / cliente</th><th>Produtos</th><th>Viatura / motorista</th><th>Recebido por</th><th></th></tr></thead><tbody>
    ${lista.map(x => { const e = porId('encomendas', x.encomendaId); return `<tr><td><b>${esc(x.numero)}</b><div class="l2">${fmtData(x.data)}</div></td><td>${e ? `<a href="#/encomenda/${e.id}">${esc(e.numero)}</a>` : '—'}<div class="l2">${esc(nomeCli(e?.clienteId))}</div></td><td>${x.itens.filter(i => i.qtd > 0).map(i => fmtQ(i.qtd) + ' × ' + esc(nomeProd(i.produtoId))).join('<br>')}</td><td>${esc(x.viatura || '')}<div class="l2">${esc(x.motorista || '')}</div></td><td>${esc(x.recebidoPor || '—')}</td><td class="accoes-linha"><button class="icone-btn" title="Imprimir guia" data-acc="guia" data-id="${x.id}">${ic('imprimir', 15)}</button><button class="icone-btn" data-acc="apagar" data-t="entregas" data-id="${x.id}">${ic('lixo', 15)}</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="vazio">Sem entregas no período.</td></tr>'}
    </tbody></table></div></div>`;
};

/* ---------- Clientes ---------- */
PAGINAS.clientes = () => {
  const P = 'clientes', q = filtro(P, 'q', '');
  const lista = db.clientes.filter(c => contem(c.nome + ' ' + c.telefone + ' ' + c.local, q)).map(c => {
    const encs = db.encomendas.filter(e => e.clienteId === c.id && e.estado !== 'Cancelada');
    return { c, n: encs.length, tot: soma(encs, e => calc.totalEncomenda(e)), divida: soma(encs, e => Math.max(0, calc.totalEncomenda(e) - calc.pagoEncomenda(e))), ult: encs.map(e => e.data).sort().pop() };
  }).sort((a, b) => b.tot - a.tot);
  return cabecalho('Clientes', 'Construtoras, revendedores e particulares.', btnPri('Novo cliente', 'novo-cliente'))
    + `<div class="cartao"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por nome, telefone ou local…')}</div><div class="tabela-wrap"><table><thead><tr><th>Cliente</th><th>Contacto</th><th>Local</th><th class="num">Encomendas</th><th class="num">Total comprado</th><th class="num">Em dívida</th><th>Última compra</th><th></th></tr></thead><tbody>
    ${lista.map(({ c, n, tot, divida, ult }) => `<tr><td><b>${esc(c.nome)}</b>${c.nuit ? `<div class="l2">NUIT ${esc(c.nuit)}</div>` : ''}</td><td>${esc(c.telefone)}</td><td>${esc(c.local)}</td><td class="num">${n}</td><td class="num"><b>${fmtMT(tot)}</b></td><td class="num ${divida > 0 ? 't-vermelho' : ''}">${fmtMT(divida)}</td><td>${fmtData(ult)}</td>${accLinha('clientes', c.id, `<button class="icone-btn" title="Ver encomendas" data-acc="encomendas-cliente" data-id="${c.id}">${ic('carrinho', 15)}</button>`)}</tr>`).join('') || '<tr><td colspan="8" class="vazio">Sem clientes.</td></tr>'}
    </tbody><tfoot><tr><td colspan="4">Total</td><td class="num">${fmtMT(soma(lista, x => x.tot))}</td><td class="num">${fmtMT(soma(lista, x => x.divida))}</td><td colspan="2"></td></tr></tfoot></table></div></div>`;
};

/* ---------- Financeiro ---------- */
function periodoSel(P) {
  const p = filtro(P, 'periodo', 'd30'), t = hoje(), m = mesDe(t);
  const ant = ultimosMeses(2)[0];
  const map = { d30: [somarDias(t, -29), t, 'Últimos 30 dias'], hoje: [t, t, 'Hoje'], semana: [inicioSemana(t), t, 'Esta semana'], mes: [m + '-01', t, 'Este mês'], anterior: [ant + '-01', fimMes(ant), 'Mês anterior'], tri: [ultimosMeses(3)[0] + '-01', t, 'Últimos 3 meses'], ano: [t.slice(0, 4) + '-01-01', t, 'Este ano'], pers: [filtro(P, 'de', m + '-01'), filtro(P, 'ate', t), 'Personalizado'] };
  const [de, ate, nome] = map[p] || map.d30;
  const html = `<select data-filtro="${P}.periodo">${opcoes(Object.entries(map).map(([k, v]) => [k, v[2]]), p)}</select>` + (p === 'pers' ? inputFiltro(P, 'de', 'date') + inputFiltro(P, 'ate', 'date') : '');
  return { de, ate, nome, html };
}
PAGINAS.financeiro = () => {
  const P = 'financeiro', per = periodoSel(P), { de, ate } = per;
  const vendas = calc.vendasPeriodo(de, ate), rec = calc.recebidoPeriodo(de, ate), desp = calc.despesasPeriodo(de, ate), lucro = vendas - desp;
  const meses = ultimosMeses(5);
  const cats = CATEG_DESPESA.map((c, i) => ({ nome: c, valor: soma(db.despesas.filter(d => d.categoria === c && d.data >= de && d.data <= ate), d => d.valor), cor: ['#b85a16', '#2c6db0', '#c98a2b', '#5b3fa8', '#1a7f4b', '#48586a', '#0f8a8a', '#8a4b2c', '#b3261e', '#98a3ad'][i] })).filter(x => x.valor > 0).sort((a, b) => b.valor - a.valor);
  const prods = db.produtos.map(p => {
    const v = calc.vendidoProduto(p.id, de, ate), cm = calc.custoMateriasUnit(p.id), ct = calc.custoUnit(p.id, mesDe(ate));
    return { p, q: v.q, receita: v.v, cMat: cm * v.q, cInd: (ct - cm) * v.q, lucro: v.v - ct * v.q };
  });
  return cabecalho('Resumo financeiro', `${per.nome}: ${fmtData(de)} a ${fmtData(ate)}`, `<div class="filtros" style="padding:0;border:0">${per.html}</div>`)
    + `<div class="grelha" style="grid-template-columns:repeat(5,1fr)">${kpi('Vendas', fmtCurto(vendas), fmtMT(vendas), 'carrinho', 'verde')}${kpi('Recebido', fmtCurto(rec), fmtMT(rec), 'carteira', 'azul')}${kpi('Despesas', fmtCurto(desp), fmtMT(desp), 'dinheiro', 'ambar')}${kpi('Lucro', fmtCurto(lucro), 'Margem ' + fmtPct(vendas ? lucro / vendas : 0), 'tendencia', lucro >= 0 ? 'verde' : 'vermelho', lucro >= 0 ? 't-verde' : 't-vermelho')}${kpi('A receber', fmtCurto(calc.porReceber()), 'total em dívida', 'relogio', 'roxo')}</div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Vendas, despesas e lucro', 'Últimos 5 meses', grafBarras({ labels: meses.map(fmtMes), series: [{ nome: 'Vendas', cor: '#1a7f4b', valores: meses.map(x => calc.vendasPeriodo(x + '-01', fimMes(x))) }, { nome: 'Despesas', cor: '#c98a2b', valores: meses.map(x => calc.despesasPeriodo(x + '-01', fimMes(x))) }, { nome: 'Lucro', cor: '#2c6db0', valores: meses.map(x => calc.vendasPeriodo(x + '-01', fimMes(x)) - calc.despesasPeriodo(x + '-01', fimMes(x))) }] }))}
      ${painel('Despesas por categoria', per.nome, barrasLista(cats))}
    </div>
    <div class="mt">${painel('Lucro por produto', 'Unidades vendidas no período × (preço − custo por unidade)', `<div class="tabela-wrap"><table><thead><tr><th>Produto</th><th class="num">Unidades vendidas</th><th class="num">Receita</th><th class="num">Custo matérias</th><th class="num">Custos indirectos</th><th class="num">Lucro</th><th class="num">Margem</th></tr></thead><tbody>
      ${prods.map(x => `<tr><td><b>${esc(x.p.nome)}</b></td><td class="num">${fmtQ(x.q)}</td><td class="num">${fmtMT(x.receita)}</td><td class="num">${fmtMT(x.cMat)}</td><td class="num">${fmtMT(x.cInd)}</td><td class="num ${x.lucro < 0 ? 't-vermelho' : 't-verde'}"><b>${fmtMT(x.lucro)}</b></td><td class="num">${x.receita ? fmtPct(x.lucro / x.receita) : '—'}</td></tr>`).join('')}
      </tbody><tfoot><tr><td>Total</td><td class="num">${fmtQ(soma(prods, x => x.q))}</td><td class="num">${fmtMT(soma(prods, x => x.receita))}</td><td class="num">${fmtMT(soma(prods, x => x.cMat))}</td><td class="num">${fmtMT(soma(prods, x => x.cInd))}</td><td class="num">${fmtMT(soma(prods, x => x.lucro))}</td><td></td></tr></tfoot></table></div>`, '', true)}</div>`;
};

PAGINAS.despesas = () => {
  const P = 'despesas';
  if (!filtros[P]) filtros[P] = { de: mesDe(hoje()) + '-01', ate: hoje() };
  const q = filtro(P, 'q', ''), fc = filtro(P, 'cat', '');
  const lista = db.despesas.filter(d => noPeriodo(P, d.data) && (!fc || d.categoria === fc) && contem(d.descricao + ' ' + d.categoria, q)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  return cabecalho('Despesas', 'Tudo o que sai: matéria-prima, salários, energia, combustível, manutenção…', btnPri('Nova despesa', 'nova-despesa'))
    + `<div class="cartao"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar descrição…')}${selFiltro(P, 'cat', CATEG_DESPESA, 'Todas as categorias')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th>Pagamento</th><th class="num">Valor</th><th></th></tr></thead><tbody>
    ${lista.map(d => `<tr><td>${fmtData(d.data)}</td><td>${etq(d.categoria)}</td><td>${esc(d.descricao)}${d.entradaId ? '<div class="l2">Criada pela entrada de matéria-prima</div>' : d.manutencaoId ? '<div class="l2">Criada pela manutenção</div>' : ''}</td><td>${esc(d.metodo || '')}</td><td class="num"><b>${fmtMT(d.valor)}</b></td>${d.entradaId || d.manutencaoId ? '<td></td>' : accLinha('despesas', d.id)}</tr>`).join('') || '<tr><td colspan="6" class="vazio">Sem despesas no período.</td></tr>'}
    </tbody><tfoot><tr><td colspan="4">Total</td><td class="num">${fmtMT(soma(lista, d => d.valor))}</td><td></td></tr></tfoot></table></div></div>`;
};

PAGINAS.recebimentos = () => {
  const P = 'recebimentos';
  if (!filtros[P]) filtros[P] = { de: mesDe(hoje()) + '-01', ate: hoje() };
  const fm = filtro(P, 'met', '');
  const lista = db.pagamentos.filter(p => noPeriodo(P, p.data) && (!fm || p.metodo === fm)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const porMet = METODOS.map((m, i) => ({ nome: m, valor: soma(lista.filter(p => p.metodo === m), p => p.valor), cor: CORES_PROD[i] })).filter(x => x.valor);
  return cabecalho('Recebimentos', 'Pagamentos dos clientes por encomenda.', btnPri('Registar pagamento', 'novo-pagamento'))
    + `<div class="grelha" style="grid-template-columns:2fr 1fr"><div class="cartao"><div class="filtros">${selFiltro(P, 'met', METODOS, 'Todos os métodos')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Encomenda / cliente</th><th>Método</th><th>Referência</th><th class="num">Valor</th><th></th></tr></thead><tbody>
    ${lista.map(p => { const e = porId('encomendas', p.encomendaId); return `<tr><td>${fmtData(p.data)}</td><td>${e ? `<a href="#/encomenda/${e.id}">${esc(e.numero)}</a>` : '—'}<div class="l2">${esc(nomeCli(e?.clienteId))}</div></td><td>${esc(p.metodo)}</td><td>${esc(p.ref || '')}</td><td class="num"><b>${fmtMT(p.valor)}</b></td><td class="accoes-linha"><button class="icone-btn" data-acc="apagar" data-t="pagamentos" data-id="${p.id}">${ic('lixo', 15)}</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="vazio">Sem recebimentos no período.</td></tr>'}
    </tbody><tfoot><tr><td colspan="4">Total</td><td class="num">${fmtMT(soma(lista, p => p.valor))}</td><td></td></tr></tfoot></table></div></div>
    ${painel('Por método', 'No período', barrasLista(porMet))}</div>`;
};

/* ---------- Relatórios ---------- */
PAGINAS.relatorios = () => {
  const P = 'relatorios', per = periodoSel(P), { de, ate } = per;
  const tipo = filtro(P, 'tipo', 'producao');
  const E = db.empresa;
  let corpo = '';
  if (tipo === 'producao') {
    const prods = db.produtos.map(p => { const l = db.producao.filter(x => x.produtoId === p.id && x.data >= de && x.data <= ate); return { p, q: soma(l, x => x.qtd), per: soma(l, x => x.perdas || 0) }; });
    const dias = [...new Set(db.producao.filter(x => x.data >= de && x.data <= ate).map(x => x.data))].sort();
    corpo = `<h3>Produção por produto</h3><table><thead><tr><th>Produto</th><th class="num">Produzido</th><th class="num">Perdas</th><th class="num">% perdas</th><th class="num">Boas</th></tr></thead><tbody>${prods.map(x => `<tr><td>${esc(x.p.nome)}</td><td class="num">${fmtQ(x.q)}</td><td class="num">${fmtQ(x.per)}</td><td class="num">${x.q ? fmtPct(x.per / x.q) : '—'}</td><td class="num">${fmtQ(x.q - x.per)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td class="num">${fmtQ(soma(prods, x => x.q))}</td><td class="num">${fmtQ(soma(prods, x => x.per))}</td><td></td><td class="num">${fmtQ(soma(prods, x => x.q - x.per))}</td></tr></tfoot></table>
      <h3>Máquinas</h3><table><thead><tr><th>Máquina</th><th class="num">Unidades</th><th class="num">Horas</th><th class="num">Paragens</th><th class="num">Tempo parado</th><th class="num">Disponibilidade</th></tr></thead><tbody>${db.maquinas.map(m => { const s = calc.maquina(m.id, de, ate); return `<tr><td>${esc(m.nome)}</td><td class="num">${fmtQ(s.unidades)}</td><td class="num">${fmtQ(s.horas)}</td><td class="num">${s.paragens}</td><td class="num">${fmtQ(s.minPar)} min</td><td class="num">${s.horas ? fmtPct(s.disponibilidade) : '—'}</td></tr>`; }).join('')}</tbody></table>
      <h3>Produção por dia</h3><table><thead><tr><th>Data</th>${db.produtos.map(p => `<th class="num">${esc(p.nome)}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>${dias.map(d => `<tr><td>${fmtData(d)}</td>${db.produtos.map(p => `<td class="num">${fmtQ(soma(db.producao.filter(x => x.data === d && x.produtoId === p.id), x => x.qtd)) || '—'}</td>`).join('')}<td class="num"><b>${fmtQ(soma(db.producao.filter(x => x.data === d), x => x.qtd))}</b></td></tr>`).join('')}</tbody></table>`;
  } else if (tipo === 'vendas') {
    const encs = db.encomendas.filter(e => e.estado !== 'Cancelada' && e.data >= de && e.data <= ate).sort((a, b) => a.data.localeCompare(b.data));
    const prods = db.produtos.map(p => ({ p, ...calc.vendidoProduto(p.id, de, ate) }));
    corpo = `<h3>Vendas por produto</h3><table><thead><tr><th>Produto</th><th class="num">Unidades</th><th class="num">Valor</th></tr></thead><tbody>${prods.map(x => `<tr><td>${esc(x.p.nome)}</td><td class="num">${fmtQ(x.q)}</td><td class="num">${fmtMT(x.v)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td class="num">${fmtQ(soma(prods, x => x.q))}</td><td class="num">${fmtMT(soma(prods, x => x.v))}</td></tr></tfoot></table>
      <h3>Encomendas</h3><table><thead><tr><th>Nº</th><th>Data</th><th>Cliente</th><th class="num">Total</th><th class="num">Pago</th><th>Entrega</th></tr></thead><tbody>${encs.map(e => `<tr><td>${esc(e.numero)}</td><td>${fmtData(e.data)}</td><td>${esc(nomeCli(e.clienteId))}</td><td class="num">${fmtMT(calc.totalEncomenda(e))}</td><td class="num">${fmtMT(calc.pagoEncomenda(e))}</td><td>${calc.estadoEntrega(e)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">Total</td><td class="num">${fmtMT(soma(encs, e => calc.totalEncomenda(e)))}</td><td class="num">${fmtMT(soma(encs, e => calc.pagoEncomenda(e)))}</td><td></td></tr></tfoot></table>`;
  } else if (tipo === 'financeiro') {
    const vendas = calc.vendasPeriodo(de, ate), desp = calc.despesasPeriodo(de, ate);
    corpo = `<h3>Resumo</h3><table><tbody><tr><td>Vendas (encomendas do período)</td><td class="num">${fmtMT(vendas)}</td></tr><tr><td>Recebido dos clientes</td><td class="num">${fmtMT(calc.recebidoPeriodo(de, ate))}</td></tr><tr><td>Despesas</td><td class="num">${fmtMT(desp)}</td></tr><tr><td><b>Lucro (vendas − despesas)</b></td><td class="num"><b>${fmtMT(vendas - desp)}</b></td></tr><tr><td>Total a receber (todas as encomendas)</td><td class="num">${fmtMT(calc.porReceber())}</td></tr></tbody></table>
      <h3>Despesas por categoria</h3><table><thead><tr><th>Categoria</th><th class="num">Valor</th></tr></thead><tbody>${CATEG_DESPESA.map(c => [c, soma(db.despesas.filter(d => d.categoria === c && d.data >= de && d.data <= ate), d => d.valor)]).filter(x => x[1]).map(([c, v]) => `<tr><td>${c}</td><td class="num">${fmtMT(v)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td class="num">${fmtMT(desp)}</td></tr></tfoot></table>`;
  } else {
    corpo = `<h3>Produto acabado</h3><table><thead><tr><th>Produto</th><th class="num">Stock</th><th class="num">Reservado</th><th class="num">Disponível</th></tr></thead><tbody>${db.produtos.map(p => `<tr><td>${esc(p.nome)}</td><td class="num">${fmtQ(calc.stockProduto(p.id))}</td><td class="num">${fmtQ(calc.reservado(p.id))}</td><td class="num">${fmtQ(calc.stockProduto(p.id) - calc.reservado(p.id))}</td></tr>`).join('')}</tbody></table>
      <h3>Matéria-prima</h3><table><thead><tr><th>Matéria</th><th class="num">Stock</th><th class="num">Mínimo</th><th class="num">Valor</th></tr></thead><tbody>${db.materias.map(m => `<tr><td>${esc(m.nome)}</td><td class="num">${fmtQ(arred(calc.stockMateria(m.id), 1))} ${esc(m.unidade)}</td><td class="num">${fmtQ(m.stockMinimo)}</td><td class="num">${fmtMT(Math.max(0, calc.stockMateria(m.id)) * calc.custoMateria(m.id))}</td></tr>`).join('')}</tbody></table>`;
  }
  const nomes = { producao: 'Relatório de produção', vendas: 'Relatório de vendas', financeiro: 'Relatório financeiro', stock: 'Relatório de stock' };
  return cabecalho('Relatórios', 'Diários, semanais e mensais — para imprimir ou guardar em PDF.', btn(ic('descarregar', 15) + 'Exportar Excel (CSV)', 'csv') + btn(ic('imprimir', 15) + 'Imprimir / PDF', 'imprimir', '', 'pri'))
    + `<div class="cartao nao-imprimir" style="margin-bottom:14px"><div class="filtros" style="border:0">${selFiltro(P, 'tipo', Object.entries(nomes))}${per.html}</div></div>
    <div class="relatorio" id="relatorio"><div class="rel-cab"><div><h2>${nomes[tipo]}</h2><div class="t-suave">${per.nome}: ${fmtData(de)} a ${fmtData(ate)}</div></div><div style="text-align:right"><b>${esc(E.nome)}</b><div class="t-suave" style="font-size:12px">${esc([E.nuit && 'NUIT ' + E.nuit, E.telefone, E.cidade].filter(Boolean).join(' · '))}</div></div></div>${corpo}
    <p class="t-suave" style="font-size:11.5px;margin-top:26px">Gerado em ${fmtData(hoje())} por ${esc(eu().nome)} · FabriBloco MZ</p></div>`;
};

/* ---------- Utilizadores ---------- */
PAGINAS.utilizadores = () => cabecalho('Utilizadores', 'Quem entra no sistema e o que pode ver. O operador regista produção e entregas sem ver valores.', btnPri('Novo utilizador', 'novo-utilizador'))
  + `<div class="grelha" style="grid-template-columns:2fr 1fr"><div class="cartao"><div class="tabela-wrap"><table><thead><tr><th>Nome</th><th>Utilizador</th><th>Perfil</th><th>Estado</th><th></th></tr></thead><tbody>
  ${db.users.map(u => `<tr><td><b>${esc(u.nome)}</b></td><td>${esc(u.username)}</td><td>${PAPEIS[u.papel]}</td><td>${etq(u.activo ? 'Activo' : 'Inactivo')}</td>${accLinha('users', u.id)}</tr>`).join('')}
  </tbody></table></div></div>${painel('Perfis', '', `<p><b>Administrador</b> — tudo, incluindo utilizadores e backups.</p><p class="mt"><b>Gestor</b> — tudo excepto gerir utilizadores.</p><p class="mt"><b>Operador</b> — regista produção, paragens, entradas de matéria-prima e entregas. <span class="t-suave">Não vê preços, custos, vendas nem lucros.</span></p>`)}</div>`;

/* ---------- Definições ---------- */
PAGINAS.definicoes = () => {
  const E = db.empresa;
  const aud = db.auditoria.slice(-25).reverse();
  return cabecalho('Definições e backup', 'Dados da empresa e cópias de segurança.')
    + `<div class="grelha g2">${painel('Dados da empresa', 'Aparecem nos relatórios, guias e encomendas', `<form id="f-empresa" class="form">${[['nome', 'Nome da empresa'], ['nuit', 'NUIT'], ['telefone', 'Telefone'], ['email', 'Email'], ['endereco', 'Endereço'], ['cidade', 'Cidade']].map(([n, l]) => `<div class="campo"><label>${l}</label><input name="${n}" value="${esc(E[n] || '')}"></div>`).join('')}
      <div class="campo cheio"><label><input type="checkbox" name="custoIndirecto" ${db.definicoes.custoIndirecto ? 'checked' : ''} style="width:auto;height:auto"> Incluir custos indirectos (salários, energia, renda…) no custo por unidade</label></div>
      <div class="campo cheio"><button class="btn pri" type="button" data-acc="guardar-empresa" style="width:max-content">Guardar</button></div></form>`)}
      ${painel('Backup', 'Os dados ficam só neste aparelho. Faça uma cópia pelo menos uma vez por semana.', `<p>Último backup: <b>${db.ultimoBackup ? fmtData(db.ultimoBackup) : 'nunca'}</b></p>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">${btn(ic('descarregar', 15) + 'Criar backup', 'backup', '', 'pri')}<label class="btn">${ic('carregar', 15)}Restaurar backup<input type="file" accept=".json" id="restaurar" hidden></label></div>
      <div class="alerta c-ambar mt">${ic('alerta', 16)}<span>Restaurar substitui todos os dados actuais pelos do ficheiro.</span></div>
      <div style="margin-top:22px;border-top:1px solid var(--linha-suave);padding-top:14px"><b>Zona perigosa</b><p class="t-suave" style="margin:4px 0 10px">Apaga tudo e volta ao assistente inicial.</p>${btn('Apagar todos os dados', 'apagar-tudo', '', 'perigo')}</div>`)}</div>
    <div class="mt">${painel('Registo de actividade', 'Últimas acções no sistema', `<table><thead><tr><th>Quando</th><th>Quem</th><th>Acção</th></tr></thead><tbody>${aud.map(a => `<tr><td>${fmtData(a.quando)} ${a.quando.slice(11, 16)}</td><td>${esc(a.quem)}</td><td>${esc(a.accao)} <span class="t-suave">${esc(a.det || '')}</span></td></tr>`).join('') || '<tr><td colspan="3" class="vazio">Sem actividade registada.</td></tr>'}</tbody></table>`, '', true)}</div>`;
};

/* ==================================================================
   ECRÃS INICIAIS
   ================================================================== */
const ARTE_TIJOLOS = `<svg class="tijolos" width="520" height="380" viewBox="0 0 520 380" fill="none" stroke="#fff" stroke-width="3">${Array.from({ length: 7 }, (_, r) => Array.from({ length: 5 }, (_, c) => `<rect x="${c * 110 + (r % 2 ? 55 : 0)}" y="${r * 55}" width="100" height="45" rx="3"/>`).join('')).join('')}</svg>`;
function ecraLogin() {
  return `<div class="login"><div class="login-arte"><div style="display:flex;gap:10px;align-items:center"><div class="marca-icone">${ic('tijolo', 18)}</div><b style="font-size:16px">FabriBloco MZ</b></div>
    <div><h1>Gestão da fábrica de blocos e pavê.</h1><p>Produção por turno, máquinas, matéria-prima, encomendas, entregas e lucro por produto — tudo num só lugar, mesmo sem internet.</p></div><div style="font-size:12.5px;color:#8fa1b3">${esc(db.empresa.nome)}</div>${ARTE_TIJOLOS}</div>
    <div class="login-form"><form id="f-login" autocomplete="off"><h2>Entrar</h2><div class="t-suave">${esc(db.empresa.nome)}</div><div id="l-erro"></div>
    <div class="campo"><label>Utilizador</label><input id="l-user" name="u"></div><div class="campo"><label>Palavra-passe</label><input id="l-pass" type="password" name="p"></div>
    <label style="display:flex;gap:7px;align-items:center;margin-top:12px;font-size:13px"><input type="checkbox" id="l-lembrar" checked> Manter sessão neste aparelho</label>
    <button class="btn pri" type="submit">Entrar</button>${db.demo ? `<div class="dica"><b>Dados de demonstração</b><br>Administrador: <code>admin</code> / <code>admin123</code><br>Operador: <code>operador</code> / <code>1234</code></div>` : ''}</form></div></div>`;
}
function ecraAssistente() {
  return `<div class="login"><div class="login-arte"><div style="display:flex;gap:10px;align-items:center"><div class="marca-icone">${ic('tijolo', 18)}</div><b style="font-size:16px">FabriBloco MZ</b></div>
    <div><h1>Bem-vindo.</h1><p>Vamos configurar a sua fábrica em 1 minuto. Os dados ficam guardados neste aparelho e o sistema funciona sem internet.</p></div><div></div>${ARTE_TIJOLOS}</div>
    <div class="login-form"><form id="f-assistente" autocomplete="off" style="width:min(420px,100%)"><h2>Configuração inicial</h2><div class="t-suave">Dados da empresa e do administrador</div><div id="a-erro"></div>
    <div class="campo"><label>Nome da empresa *</label><input name="empresa" placeholder="Ex.: Blocos Beira, Lda"></div>
    <div class="form" style="margin-top:0"><div class="campo"><label>Telefone</label><input name="telefone"></div><div class="campo"><label>Cidade</label><input name="cidade" value="Beira"></div></div>
    <div class="campo"><label>O seu nome *</label><input name="nome"></div>
    <div class="form" style="margin-top:0"><div class="campo"><label>Utilizador *</label><input name="username" value="admin"></div><div class="campo"><label>Palavra-passe *</label><input name="senha" type="password"></div></div>
    <div class="campo"><label>Confirmar palavra-passe *</label><input name="senha2" type="password"></div>
    <label style="display:flex;gap:7px;align-items:center;margin-top:14px;font-size:13px"><input type="checkbox" name="demo" checked> Carregar dados de demonstração (4 meses de exemplo)</label>
    <button class="btn pri" type="submit">Começar</button></form></div></div>`;
}
async function demoRapido() {
  await criarEmpresa({ empresa: { nome: 'Fábrica de Blocos Pungué, Lda', telefone: '84 000 0000', cidade: 'Beira', provincia: 'Sofala', nuit: '400 123 456' }, admin: { nome: 'Bilal Adamo', username: 'admin', senha: 'admin123' }, demo: true });
  db.demo = true; guardarDB();
}

document.addEventListener('submit', async ev => {
  ev.preventDefault();
  const f = ev.target;
  if (f.id === 'f-login') {
    const u = db.users.find(x => x.username.toLowerCase() === f.u.value.trim().toLowerCase() && x.activo);
    if (!u || (await hashSenha(f.p.value, u.sal)) !== u.hash) { $('#l-erro').innerHTML = `<div class="erro-form mt">Utilizador ou palavra-passe errados.</div>`; return; }
    sessionStorage.setItem(CHAVE_SESSAO, u.id); if ($('#l-lembrar').checked) localStorage.setItem(CHAVE_SESSAO, u.id);
    u.ultimoAcesso = new Date().toISOString(); auditar('Entrou no sistema'); guardarDB();
    $('#raiz').innerHTML = ''; ir('#/painel'); desenhar();
  } else if (f.id === 'f-assistente') {
    const v = Object.fromEntries(new FormData(f));
    const erro = !v.empresa.trim() ? 'Escreva o nome da empresa.' : !v.nome.trim() ? 'Escreva o seu nome.' : !v.username.trim() ? 'Escolha um nome de utilizador.' : v.senha.length < 4 ? 'A palavra-passe precisa de pelo menos 4 caracteres.' : v.senha !== v.senha2 ? 'As palavras-passe não são iguais.' : '';
    if (erro) { $('#a-erro').innerHTML = `<div class="erro-form mt">${erro}</div>`; return; }
    await criarEmpresa({ empresa: { nome: v.empresa.trim(), telefone: v.telefone, cidade: v.cidade }, admin: { nome: v.nome.trim(), username: v.username.trim(), senha: v.senha }, demo: !!v.demo });
    const u = db.users[0]; sessionStorage.setItem(CHAVE_SESSAO, u.id); localStorage.setItem(CHAVE_SESSAO, u.id);
    if (v.demo) db.demo = true; guardarDB();
    ir('#/painel'); desenhar(); toast('Fábrica configurada. Bem-vindo!');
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
  const attrs = `name="${c.n}" ${c.req ? 'required' : ''} ${c.min != null ? `min="${c.min}"` : ''} ${c.step ? `step="${c.step}"` : ''} ${c.ro ? 'readonly' : ''}`;
  let input;
  if (c.t === 'select') input = `<select ${attrs}>${opcoes(c.opts, val, c.vazio)}</select>`;
  else if (c.t === 'textarea') input = `<textarea ${attrs}>${esc(val)}</textarea>`;
  else if (c.t === 'checkbox') input = `<label style="display:flex;gap:7px;align-items:center;font-weight:400"><input type="checkbox" name="${c.n}" ${val ? 'checked' : ''} style="width:auto;height:auto"> ${c.txt || ''}</label>`;
  else input = `<input type="${c.t || 'text'}" ${attrs} value="${esc(val)}" ${c.ph ? `placeholder="${esc(c.ph)}"` : ''}>`;
  return `<div class="campo ${c.cheio ? 'cheio' : ''}"><label>${c.l}${c.req ? ' *' : ''}</label>${input}${c.ajuda ? `<div class="ajuda">${c.ajuda}</div>` : ''}</div>`;
}
function abrirForm({ titulo, campos, valores = {}, guardar, largo, extra = '' }) {
  abrirModal({ titulo, largo, corpo: `<form class="form" id="f-modal" onsubmit="return false">${campos.map(c => c.html ? `<div class="campo cheio">${c.html}</div>` : campoHTML(c, valores[c.n])).join('')}${extra}</form>`,
    aoGuardar: async () => {
      const f = $('#f-modal'); const v = {};
      for (const c of campos) {
        if (!c.n) continue;
        const el = f.elements[c.n]; if (!el) continue;
        let x = c.t === 'checkbox' ? el.checked : el.value.trim();
        if (c.req && (x === '' || x == null)) return erroModal(`Preencha: ${c.l}`);
        if (c.t === 'number' && x !== '') { x = +x; if (isNaN(x)) return erroModal(`Número inválido: ${c.l}`); if (c.min != null && x < c.min) return erroModal(`${c.l}: não pode ser menor que ${c.min}`); }
        if (c.t === 'number' && x === '') x = 0;
        if (c.int) x = parseInt(x, 10);
        v[c.n] = x;
      }
      const erro = await guardar(v, f);
      if (erro) return erroModal(erro);
      guardarDB(); fecharModal(); redesenhar();
    } });
}
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = ic('ok', 17) + esc(msg); document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

/* ---------- formulários por entidade ---------- */
const optProd = () => db.produtos.filter(p => p.activo !== false).map(p => [p.id, `${p.nome} (${p.medidas})`]);
const optMaq = () => db.maquinas.map(m => [m.id, m.nome]);

const FORMS = {
  producao(reg) {
    abrirForm({ titulo: reg ? 'Editar produção' : 'Registar produção', valores: reg || { data: hoje(), turno: new Date().getHours() < 13 ? 'Manhã' : 'Tarde', operador: eu().nome, horas: 7.5, perdas: 0 },
      campos: [{ n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'turno', l: 'Turno', t: 'select', opts: TURNOS, req: 1 }, { n: 'maquinaId', l: 'Máquina', t: 'select', opts: optMaq(), req: 1, int: 1 }, { n: 'produtoId', l: 'Produto', t: 'select', opts: optProd(), req: 1, int: 1 },
        { n: 'qtd', l: 'Quantidade produzida', t: 'number', min: 1, req: 1, ajuda: 'Total que saiu da máquina, incluindo as partidas' }, { n: 'perdas', l: 'Partidas / rejeitadas', t: 'number', min: 0 },
        { n: 'horas', l: 'Horas de trabalho', t: 'number', min: 0, step: 0.5 }, { n: 'operador', l: 'Operador', req: 1 }, { n: 'notas', l: 'Observações', t: 'textarea', cheio: 1 }],
      guardar(v) {
        if (v.perdas > v.qtd) return 'As partidas não podem ser mais do que a produção.';
        if (v.data > hoje()) return 'A data não pode ser no futuro.';
        if (reg) { actualizar('producao', reg.id, v); auditar('Editou produção', `${fmtData(v.data)} ${nomeProd(v.produtoId)}`); }
        else { inserir('producao', v); auditar('Registou produção', `${fmtQ(v.qtd)} × ${nomeProd(v.produtoId)}`); }
        const falta = porId('produtos', v.produtoId).receita.map(r => porId('materias', r.materiaId)).filter(m => calc.stockMateria(m.id) < 0);
        setTimeout(() => toast(falta.length ? `Guardado. Atenção: stock negativo de ${falta.map(m => m.nome).join(', ')} — registe a entrada.` : `Produção registada: ${fmtQ(v.qtd)} × ${nomeProd(v.produtoId)}`), 50);
      } });
  },
  paragens(reg, maq) {
    abrirForm({ titulo: reg ? 'Editar paragem' : 'Registar paragem de máquina', valores: reg || { data: hoje(), maquinaId: maq, turno: 'Manhã' },
      campos: [{ n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'turno', l: 'Turno', t: 'select', opts: TURNOS }, { n: 'maquinaId', l: 'Máquina', t: 'select', opts: optMaq(), req: 1, int: 1 }, { n: 'motivo', l: 'Motivo', t: 'select', opts: MOTIVOS_PARAGEM, req: 1 },
        { n: 'minutos', l: 'Tempo parado (minutos)', t: 'number', min: 1, req: 1 }, { n: 'notas', l: 'Observações', t: 'textarea', cheio: 1 }],
      guardar(v) { reg ? actualizar('paragens', reg.id, v) : inserir('paragens', v); auditar('Registou paragem', `${nomeMaq(v.maquinaId)} — ${v.motivo}`); setTimeout(() => toast('Paragem registada'), 50); } });
  },
  manutencoes(reg, maq) {
    abrirForm({ titulo: reg ? 'Editar manutenção' : 'Nova manutenção', valores: reg || { data: hoje(), maquinaId: maq, tipo: 'Preventiva', estado: 'Agendada' },
      campos: [{ n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'maquinaId', l: 'Máquina', t: 'select', opts: optMaq(), req: 1, int: 1 }, { n: 'tipo', l: 'Tipo', t: 'select', opts: ['Preventiva', 'Correctiva'] }, { n: 'estado', l: 'Estado', t: 'select', opts: ['Agendada', 'Em curso', 'Concluída'] },
        { n: 'descricao', l: 'O que foi feito', req: 1, cheio: 1 }, { n: 'fornecedor', l: 'Oficina / técnico' }, { n: 'custo', l: 'Custo (MZN)', t: 'number', min: 0, ajuda: 'Ao concluir, o custo entra nas despesas' }],
      guardar(v) {
        const m = reg ? actualizar('manutencoes', reg.id, v) : inserir('manutencoes', v);
        sincronizarDespesaManutencao(m); auditar('Manutenção', `${nomeMaq(v.maquinaId)} — ${v.descricao}`);
      } });
  },
  maquinas(reg) {
    abrirForm({ titulo: reg ? 'Editar máquina' : 'Nova máquina', valores: reg || { estado: 'Operacional' },
      campos: [{ n: 'nome', l: 'Nome', req: 1, cheio: 1 }, { n: 'tipo', l: 'Tipo' }, { n: 'estado', l: 'Estado', t: 'select', opts: ['Operacional', 'Em manutenção', 'Avariada'] }, { n: 'capacidade', l: 'Capacidade (un/turno)', t: 'number', min: 0 }, { n: 'notas', l: 'Notas', cheio: 1 }],
      guardar(v) { reg ? actualizar('maquinas', reg.id, v) : inserir('maquinas', v); auditar('Máquina', v.nome); } });
  },
  materias(reg) {
    abrirForm({ titulo: reg ? 'Editar matéria-prima' : 'Nova matéria-prima', valores: reg || { stockMinimo: 0, stockInicial: 0 },
      campos: [{ n: 'nome', l: 'Nome', req: 1 }, { n: 'unidade', l: 'Unidade', req: 1, ph: 'sacos, m³, kg, litros' }, { n: 'stockMinimo', l: 'Stock mínimo (alerta)', t: 'number', min: 0 }, { n: 'custo', l: 'Custo por unidade (MZN)', t: 'number', min: 0, ajuda: 'Usado até haver entradas registadas' },
        ...(reg ? [] : [{ n: 'stockInicial', l: 'Stock que já existe hoje', t: 'number', min: 0 }])],
      guardar(v) { reg ? actualizar('materias', reg.id, v) : inserir('materias', v); auditar('Matéria-prima', v.nome); } });
  },
  entradas(reg, mat) {
    abrirForm({ titulo: reg ? 'Editar entrada' : 'Entrada de matéria-prima', valores: reg || { data: hoje(), materiaId: mat },
      campos: [{ n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'materiaId', l: 'Matéria-prima', t: 'select', opts: db.materias.map(m => [m.id, `${m.nome} (${m.unidade})`]), req: 1, int: 1 },
        { n: 'qtd', l: 'Quantidade', t: 'number', min: 0.01, step: 0.01, req: 1 }, ...(verDinheiro() ? [{ n: 'custoTotal', l: 'Custo total (MZN)', t: 'number', min: 0, req: 1, ajuda: 'Entra automaticamente nas despesas' }] : []),
        { n: 'fornecedor', l: 'Fornecedor' }, { n: 'guia', l: 'Nº da guia / factura' }],
      guardar(v) {
        if (!verDinheiro()) v.custoTotal = arred(v.qtd * calc.custoMateria(v.materiaId), 0);
        const e = reg ? actualizar('entradas', reg.id, v) : inserir('entradas', v);
        const m = porId('materias', e.materiaId);
        const d = db.despesas.find(x => x.entradaId === e.id);
        const dados = { data: e.data, categoria: 'Matéria-prima', descricao: `${m.nome} — ${fmtQ(e.qtd)} ${m.unidade}${e.fornecedor ? ' (' + e.fornecedor + ')' : ''}`, valor: e.custoTotal, entradaId: e.id, metodo: 'Transferência' };
        d ? Object.assign(d, dados) : inserir('despesas', dados);
        auditar('Entrada de matéria-prima', dados.descricao); setTimeout(() => toast('Entrada registada'), 50);
      } });
  },
  produtos(reg) {
    const valores = Object.assign({ tipo: 'Bloco', activo: true, pesoIndirecto: 1 }, reg || {});
    for (const m of db.materias) valores['r' + m.id] = reg?.receita.find(r => r.materiaId === m.id)?.qtd || '';
    abrirForm({ titulo: reg ? 'Editar produto' : 'Novo produto', largo: true, valores,
      campos: [{ n: 'codigo', l: 'Código', req: 1 }, { n: 'nome', l: 'Nome', req: 1 }, { n: 'tipo', l: 'Tipo', t: 'select', opts: ['Bloco', 'Pavê', 'Lancil', 'Manilha', 'Outro'] }, { n: 'medidas', l: 'Medidas', ph: '40×20×15 cm' },
        { n: 'preco', l: 'Preço de venda por unidade (MZN)', t: 'number', min: 0, req: 1 }, { n: 'pesoIndirecto', l: 'Peso nos custos indirectos', t: 'number', min: 0, step: 0.05, ajuda: '1 = normal. Pavê pequeno ≈ 0,4 (ocupa menos tempo de máquina)' },
        { html: '<b>Receita — quanto gasta cada unidade</b><div class="ajuda">Serve para descontar a matéria-prima automaticamente e calcular o custo.</div>' },
        ...db.materias.map(m => ({ n: 'r' + m.id, l: `${m.nome} (${m.unidade} por unidade)`, t: 'number', min: 0, step: 0.0001 })),
        { n: 'activo', l: 'Estado', t: 'checkbox', txt: 'Produto activo', cheio: 1 }],
      guardar(v) {
        const receita = db.materias.filter(m => v['r' + m.id] > 0).map(m => ({ materiaId: m.id, qtd: v['r' + m.id] }));
        for (const m of db.materias) delete v['r' + m.id];
        v.receita = receita;
        if (db.produtos.some(p => p.codigo.toLowerCase() === v.codigo.toLowerCase() && p.id !== reg?.id)) return 'Já existe um produto com este código.';
        reg ? actualizar('produtos', reg.id, v) : inserir('produtos', Object.assign(v, { stockInicial: 0 }));
        auditar('Produto', v.nome);
      } });
  },
  clientes(reg, depois) {
    abrirForm({ titulo: reg ? 'Editar cliente' : 'Novo cliente', valores: reg || {},
      campos: [{ n: 'nome', l: 'Nome', req: 1, cheio: 1 }, { n: 'telefone', l: 'Telefone' }, { n: 'nuit', l: 'NUIT' }, { n: 'local', l: 'Local / endereço de entrega', cheio: 1 }, { n: 'notas', l: 'Notas', t: 'textarea', cheio: 1 }],
      guardar(v) { const c = reg ? actualizar('clientes', reg.id, v) : inserir('clientes', v); auditar('Cliente', v.nome); if (depois) setTimeout(() => depois(c), 60); } });
  },
  despesas(reg) {
    abrirForm({ titulo: reg ? 'Editar despesa' : 'Nova despesa', valores: reg || { data: hoje(), metodo: 'Numerário' },
      campos: [{ n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'categoria', l: 'Categoria', t: 'select', opts: CATEG_DESPESA.filter(c => c !== 'Matéria-prima'), req: 1 }, { n: 'descricao', l: 'Descrição', req: 1, cheio: 1 }, { n: 'valor', l: 'Valor (MZN)', t: 'number', min: 0.01, req: 1 }, { n: 'metodo', l: 'Pago por', t: 'select', opts: METODOS }],
      guardar(v) { reg ? actualizar('despesas', reg.id, v) : inserir('despesas', v); auditar('Despesa', `${v.descricao} — ${fmtMT(v.valor)}`); setTimeout(() => toast('Despesa guardada'), 50); } });
  },
  pagamentos(reg, enc) {
    const abertas = db.encomendas.filter(e => e.estado !== 'Cancelada' && calc.totalEncomenda(e) - calc.pagoEncomenda(e) > 0.01);
    const e0 = enc && porId('encomendas', enc);
    abrirForm({ titulo: 'Registar pagamento', valores: { data: hoje(), encomendaId: enc, metodo: 'M-Pesa', valor: e0 ? arred(calc.totalEncomenda(e0) - calc.pagoEncomenda(e0)) : '' },
      campos: [{ n: 'encomendaId', l: 'Encomenda', t: 'select', opts: abertas.map(e => [e.id, `${e.numero} — ${nomeCli(e.clienteId)} (falta ${fmtMT(calc.totalEncomenda(e) - calc.pagoEncomenda(e))})`]), req: 1, int: 1, cheio: 1 },
        { n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'valor', l: 'Valor (MZN)', t: 'number', min: 0.01, req: 1 }, { n: 'metodo', l: 'Método', t: 'select', opts: METODOS }, { n: 'ref', l: 'Referência', ph: 'ID da transacção, nº do cheque…' }],
      guardar(v) {
        const e = porId('encomendas', v.encomendaId), falta = calc.totalEncomenda(e) - calc.pagoEncomenda(e);
        if (v.valor > falta + 0.01) return `O valor é maior do que o que falta pagar (${fmtMT(falta)}).`;
        inserir('pagamentos', v); auditar('Pagamento recebido', `${e.numero} — ${fmtMT(v.valor)}`); setTimeout(() => toast(`Pagamento de ${fmtMT(v.valor)} registado`), 50);
      } });
  },
  users(reg) {
    abrirForm({ titulo: reg ? 'Editar utilizador' : 'Novo utilizador', valores: reg || { papel: 'OPERADOR', activo: true },
      campos: [{ n: 'nome', l: 'Nome', req: 1 }, { n: 'username', l: 'Utilizador', req: 1 }, { n: 'papel', l: 'Perfil', t: 'select', opts: Object.entries(PAPEIS) }, { n: 'senha', l: reg ? 'Nova palavra-passe' : 'Palavra-passe', t: 'password', req: !reg, ajuda: reg ? 'Deixe vazio para manter a actual' : '' }, { n: 'activo', l: 'Estado', t: 'checkbox', txt: 'Pode entrar no sistema' }],
      async guardar(v) {
        if (db.users.some(u => u.username.toLowerCase() === v.username.toLowerCase() && u.id !== reg?.id)) return 'Esse nome de utilizador já existe.';
        if (reg && reg.id === eu().id && (v.papel !== 'ADMINISTRADOR' || !v.activo)) return 'Não pode tirar o seu próprio acesso de administrador.';
        if (v.senha && v.senha.length < 4) return 'A palavra-passe precisa de pelo menos 4 caracteres.';
        const senha = v.senha; delete v.senha;
        if (senha) { v.sal = novoSal(); v.hash = await hashSenha(senha, v.sal); }
        reg ? actualizar('users', reg.id, v) : inserir('users', v); auditar('Utilizador', v.username);
      } });
  },
};

function sincronizarDespesaManutencao(m) {
  const d = db.despesas.find(x => x.manutencaoId === m.id);
  if (m.estado === 'Concluída' && m.custo > 0) {
    const dados = { data: m.data, categoria: 'Manutenção', descricao: `${nomeMaq(m.maquinaId)} — ${m.descricao}`, valor: m.custo, manutencaoId: m.id, metodo: 'Numerário' };
    d ? Object.assign(d, dados) : inserir('despesas', dados);
  } else if (d) remover('despesas', d.id);
}

/* ---------- encomenda (formulário com linhas) ---------- */
function formEncomenda(reg) {
  const e = reg || { data: hoje(), dataEntrega: somarDias(hoje(), 3), itens: [{ produtoId: db.produtos[1]?.id, qtd: '', preco: db.produtos[1]?.preco }], transporte: 0, desconto: 0 };
  const linha = (i, k) => `<tr data-linha="${k}"><td style="width:42%"><select name="ip">${opcoes(optProd(), i.produtoId)}</select></td><td><input name="iq" type="number" min="1" value="${i.qtd}" placeholder="Qtd"></td><td><input name="iv" type="number" min="0" step="0.01" value="${i.preco}"></td><td class="num isub" style="width:130px">${fmtMT((+i.qtd || 0) * (+i.preco || 0))}</td><td><button type="button" class="icone-btn" data-acc="enc-tirar">${ic('lixo', 15)}</button></td></tr>`;
  abrirModal({ titulo: reg ? `Editar ${reg.numero}` : 'Nova encomenda', largo: true,
    corpo: `<form class="form" id="f-enc" onsubmit="return false">
      <div class="campo cheio"><label>Cliente *</label><div style="display:flex;gap:8px"><select name="clienteId" style="flex:1">${opcoes(db.clientes.map(c => [c.id, c.nome]), e.clienteId, 'Escolha o cliente…')}</select><button type="button" class="btn" data-acc="enc-novo-cliente">${ic('mais', 14)}Novo</button></div></div>
      ${campoHTML({ n: 'data', l: 'Data da encomenda', t: 'date', req: 1 }, e.data)}${campoHTML({ n: 'dataEntrega', l: 'Entrega prevista', t: 'date' }, e.dataEntrega)}
      ${campoHTML({ n: 'local', l: 'Local de entrega', cheio: 1, ph: 'Deixe vazio para usar o endereço do cliente' }, e.local)}
      <div class="campo cheio"><label>Produtos *</label><table class="itens-enc"><thead><tr><th>Produto</th><th>Quantidade</th><th>Preço/un</th><th class="num">Subtotal</th><th></th></tr></thead><tbody id="enc-linhas">${e.itens.map(linha).join('')}</tbody></table>
      <button type="button" class="btn peq" data-acc="enc-linha" style="width:max-content;margin-top:6px">${ic('mais', 14)}Adicionar produto</button></div>
      ${campoHTML({ n: 'transporte', l: 'Transporte (MZN)', t: 'number', min: 0 }, e.transporte)}${campoHTML({ n: 'desconto', l: 'Desconto (MZN)', t: 'number', min: 0 }, e.desconto)}
      ${reg ? '' : `${campoHTML({ n: 'adiant', l: 'Adiantamento recebido agora (MZN)', t: 'number', min: 0, ajuda: 'Opcional — ex.: 50% no acto da encomenda' }, '')}${campoHTML({ n: 'metodo', l: 'Método do adiantamento', t: 'select', opts: METODOS }, 'M-Pesa')}`}
      ${campoHTML({ n: 'notas', l: 'Notas', t: 'textarea', cheio: 1 }, e.notas)}
      <div class="campo cheio" style="text-align:right;font-size:17px">Total: <b id="enc-total">${fmtMT(calc.totalEncomenda(Object.assign({ itens: [] }, e)))}</b></div></form>`,
    aoGuardar: () => {
      const f = $('#f-enc');
      const itens = [...f.querySelectorAll('[data-linha]')].map(tr => ({ produtoId: +tr.querySelector('[name=ip]').value, qtd: +tr.querySelector('[name=iq]').value, preco: +tr.querySelector('[name=iv]').value })).filter(i => i.qtd > 0);
      if (!f.clienteId.value) return erroModal('Escolha o cliente.');
      if (!itens.length) return erroModal('Adicione pelo menos um produto com quantidade.');
      if (new Set(itens.map(i => i.produtoId)).size !== itens.length) return erroModal('Há produtos repetidos — junte as quantidades numa só linha.');
      const v = { clienteId: +f.clienteId.value, data: f.data.value, dataEntrega: f.dataEntrega.value, local: f.local.value.trim() || porId('clientes', +f.clienteId.value).local, itens, transporte: +f.transporte.value || 0, desconto: +f.desconto.value || 0, notas: f.notas.value.trim() };
      if (!v.data) return erroModal('Indique a data.');
      if (reg) {
        for (const i of reg.itens) if (calc.entregueItem(reg, i.produtoId) > (itens.find(x => x.produtoId === i.produtoId)?.qtd || 0)) return erroModal(`${nomeProd(i.produtoId)}: já foram entregues ${fmtQ(calc.entregueItem(reg, i.produtoId))} unidades.`);
        actualizar('encomendas', reg.id, v); auditar('Editou encomenda', reg.numero);
      } else {
        const ano = v.data.slice(0, 4), n = db.encomendas.filter(x => x.numero.startsWith('EN' + ano)).length + 1;
        const e2 = inserir('encomendas', Object.assign(v, { numero: `EN${ano}-${String(n).padStart(4, '0')}`, estado: 'Confirmada' }));
        const ad = +f.adiant.value || 0;
        if (ad > calc.totalEncomenda(e2) + 0.01) { remover('encomendas', e2.id); return erroModal('O adiantamento é maior do que o total.'); }
        if (ad > 0) inserir('pagamentos', { data: v.data, encomendaId: e2.id, valor: ad, metodo: f.metodo.value, ref: 'Adiantamento' });
        auditar('Nova encomenda', `${e2.numero} — ${nomeCli(v.clienteId)}`);
        guardarDB(); fecharModal(); ir('#/encomenda/' + e2.id); toast(`Encomenda ${e2.numero} criada`); return;
      }
      guardarDB(); fecharModal(); redesenhar();
    } });
  modalActual.linha = linha;
}
function recalcEncomenda() {
  const f = $('#f-enc'); if (!f) return;
  let t = 0;
  for (const tr of f.querySelectorAll('[data-linha]')) { const s = (+tr.querySelector('[name=iq]').value || 0) * (+tr.querySelector('[name=iv]').value || 0); tr.querySelector('.isub').textContent = fmtMT(s); t += s; }
  t += (+f.transporte.value || 0) - (+f.desconto.value || 0);
  $('#enc-total').textContent = fmtMT(t);
}

/* ---------- entrega ---------- */
function formEntrega(encId) {
  const pend = db.encomendas.filter(e => ['Pendente', 'Pronta', 'Entregue parcial'].includes(calc.estadoEntrega(e)));
  if (!pend.length) { toast('Não há encomendas por entregar.'); return; }
  const e = porId('encomendas', encId) || pend[0];
  const linhas = e.itens.map(i => { const falta = Math.max(0, i.qtd - calc.entregueItem(e, i.produtoId)); return `<tr><td>${esc(nomeProd(i.produtoId))}<div class="l2">Encomendado ${fmtQ(i.qtd)} · em stock ${fmtQ(calc.stockProduto(i.produtoId))}</div></td><td class="num">${fmtQ(falta)}</td><td style="width:140px"><input type="number" min="0" name="q${i.produtoId}" value="${Math.min(falta, Math.max(0, calc.stockProduto(i.produtoId)))}"></td></tr>`; }).join('');
  abrirModal({ titulo: 'Registar entrega', largo: true,
    corpo: `<form class="form" id="f-ent" onsubmit="return false"><div class="campo cheio"><label>Encomenda *</label><select name="enc" data-acc-change="trocar-enc">${opcoes(pend.map(x => [x.id, `${x.numero} — ${nomeCli(x.clienteId)}`]), e.id)}</select></div>
      ${campoHTML({ n: 'data', l: 'Data', t: 'date', req: 1 }, hoje())}${campoHTML({ n: 'local', l: 'Local' }, e.local)}
      <div class="campo cheio"><label>Quantidades a entregar agora</label><table class="itens-enc"><thead><tr><th>Produto</th><th class="num">Falta</th><th>Entregar</th></tr></thead><tbody>${linhas}</tbody></table></div>
      ${campoHTML({ n: 'viatura', l: 'Viatura', ph: 'Matrícula' }, '')}${campoHTML({ n: 'motorista', l: 'Motorista' }, '')}${campoHTML({ n: 'recebidoPor', l: 'Recebido por (cliente)' }, '')}${campoHTML({ n: 'notas', l: 'Notas' }, '')}</form>`,
    aoGuardar: () => {
      const f = $('#f-ent');
      const itens = e.itens.map(i => ({ produtoId: i.produtoId, qtd: +f['q' + i.produtoId].value || 0 }));
      if (!itens.some(i => i.qtd > 0)) return erroModal('Indique pelo menos uma quantidade.');
      for (const i of itens) {
        const falta = e.itens.find(x => x.produtoId === i.produtoId).qtd - calc.entregueItem(e, i.produtoId);
        if (i.qtd > falta) return erroModal(`${nomeProd(i.produtoId)}: só faltam ${fmtQ(falta)} unidades.`);
        if (i.qtd > calc.stockProduto(i.produtoId)) return erroModal(`${nomeProd(i.produtoId)}: só há ${fmtQ(calc.stockProduto(i.produtoId))} unidades em stock.`);
      }
      const x = inserir('entregas', { numero: `GE-${String(db.entregas.length + 1).padStart(4, '0')}`, data: f.data.value, encomendaId: e.id, itens: itens.filter(i => i.qtd > 0), viatura: f.viatura.value, motorista: f.motorista.value, recebidoPor: f.recebidoPor.value, local: f.local.value, notas: f.notas.value });
      auditar('Entrega', `${x.numero} — ${e.numero}`);
      guardarDB(); fecharModal(); redesenhar(); toast(`Entrega ${x.numero} registada — stock actualizado`);
    } });
}

/* ---------- impressão de guia ---------- */
function imprimirGuia(id) {
  const x = porId('entregas', id), e = porId('encomendas', x.encomendaId), c = porId('clientes', e.clienteId), E = db.empresa;
  const w = window.open('', '_blank');
  w.document.write(`<html><head><title>${x.numero}</title><link rel="stylesheet" href="styles.css"></head><body style="background:#fff;padding:30px"><div class="relatorio" style="border:0"><div class="rel-cab"><div><h2>Guia de entrega ${esc(x.numero)}</h2><div class="t-suave">${fmtData(x.data)} · Encomenda ${esc(e.numero)}</div></div><div style="text-align:right"><b>${esc(E.nome)}</b><div class="t-suave">${esc([E.nuit && 'NUIT ' + E.nuit, E.telefone, E.cidade].filter(Boolean).join(' · '))}</div></div></div>
    <p><b>Cliente:</b> ${esc(c.nome)} · ${esc(c.telefone || '')}<br><b>Local:</b> ${esc(x.local || e.local || c.local || '')}<br><b>Viatura:</b> ${esc(x.viatura || '')} · <b>Motorista:</b> ${esc(x.motorista || '')}</p>
    <h3>Produtos</h3><table><thead><tr><th>Produto</th><th class="num">Quantidade</th></tr></thead><tbody>${x.itens.map(i => `<tr><td>${esc(nomeProd(i.produtoId))} <span class="t-suave">${esc(porId('produtos', i.produtoId)?.medidas || '')}</span></td><td class="num"><b>${fmtQ(i.qtd)}</b></td></tr>`).join('')}</tbody></table>
    <div style="display:flex;justify-content:space-between;margin-top:70px"><div style="border-top:1px solid #333;width:40%;padding-top:6px;text-align:center">Entregue por</div><div style="border-top:1px solid #333;width:40%;padding-top:6px;text-align:center">Recebido por</div></div></div><script>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
}

/* ---------- CSV ---------- */
function exportarCSV() {
  const rel = $('#relatorio'); if (!rel) return;
  const linhas = [];
  for (const t of rel.querySelectorAll('table')) {
    const h3 = t.previousElementSibling?.textContent; if (h3) linhas.push([h3]);
    for (const tr of t.querySelectorAll('tr')) linhas.push([...tr.children].map(td => td.innerText.replace(/\s+/g, ' ').trim()));
    linhas.push([]);
  }
  const csv = '﻿' + linhas.map(l => l.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  descarregar(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `relatorio-${hoje()}.csv`);
}
function descarregar(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

/* ==================================================================
   EVENTOS
   ================================================================== */
async function aoClicar(ev) {
  const el = ev.target.closest('[data-acc]');
  if (!el) { if (!ev.target.closest('.pesquisa')) { const r = $('.resultados'); if (r) r.hidden = true; } if (!ev.target.closest('.lateral,.menu-btn')) $('.lateral')?.classList.remove('aberta'); return; }
  const a = el.dataset.acc, d = el.dataset;
  switch (a) {
    case 'menu': $('.lateral').classList.toggle('aberta'); break;
    case 'sair': auditar('Saiu do sistema'); guardarDB(); sessionStorage.removeItem(CHAVE_SESSAO); localStorage.removeItem(CHAVE_SESSAO); $('#raiz').innerHTML = ''; history.replaceState(null, '', location.pathname + location.search); desenhar(); break;
    case 'abrir': ir(d.href); break;
    case 'fechar-modal': fecharModal(); break;
    case 'guardar-modal': modalActual?.aoGuardar?.(); break;
    case 'nova-producao': FORMS.producao(); break;
    case 'nova-paragem': FORMS.paragens(null, +d.maq || undefined); break;
    case 'nova-manutencao': FORMS.manutencoes(null, +d.maq || undefined); break;
    case 'nova-maquina': FORMS.maquinas(); break;
    case 'nova-materia': FORMS.materias(); break;
    case 'nova-entrada': FORMS.entradas(null, +d.mat || undefined); break;
    case 'novo-produto': FORMS.produtos(); break;
    case 'novo-cliente': FORMS.clientes(); break;
    case 'nova-despesa': FORMS.despesas(); break;
    case 'novo-pagamento': FORMS.pagamentos(null, +d.enc || undefined); break;
    case 'novo-utilizador': FORMS.users(); break;
    case 'nova-encomenda': formEncomenda(); break;
    case 'nova-entrega': formEntrega(+d.enc); break;
    case 'editar': {
      const reg = porId(d.t, d.id);
      if (d.t === 'encomendas') formEncomenda(reg); else FORMS[d.t](reg);
      break;
    }
    case 'apagar': {
      const reg = porId(d.t, d.id);
      if (d.t === 'users' && reg.id === eu().id) return toast('Não pode apagar o seu próprio utilizador.');
      if (d.t === 'clientes' && db.encomendas.some(e => e.clienteId === reg.id)) return toast('Este cliente tem encomendas — não pode ser apagado.');
      if (!confirm('Apagar este registo? Esta acção não pode ser desfeita.')) return;
      if (d.t === 'entradas') db.despesas = db.despesas.filter(x => x.entradaId !== reg.id);
      if (d.t === 'manutencoes') db.despesas = db.despesas.filter(x => x.manutencaoId !== reg.id);
      remover(d.t, d.id); auditar('Apagou registo', d.t + ' #' + d.id); guardarDB(); redesenhar(); toast('Registo apagado');
      break;
    }
    case 'estado-maquina': {
      const m = porId('maquinas', d.id);
      abrirForm({ titulo: 'Estado — ' + m.nome, valores: m, campos: [{ n: 'estado', l: 'Estado', t: 'select', opts: ['Operacional', 'Em manutenção', 'Avariada'], cheio: 1 }], guardar(v) { m.estado = v.estado; auditar('Estado da máquina', `${m.nome}: ${v.estado}`); } });
      break;
    }
    case 'concluir-manutencao': { const m = porId('manutencoes', d.id); m.estado = 'Concluída'; sincronizarDespesaManutencao(m); auditar('Concluiu manutenção', m.descricao); guardarDB(); redesenhar(); toast('Manutenção concluída — custo lançado nas despesas'); break; }
    case 'acertar-stock': {
      const p = porId('produtos', d.id), s = calc.stockProduto(p.id);
      abrirForm({ titulo: 'Acertar stock — ' + p.nome, valores: { contagem: s }, campos: [{ n: 'contagem', l: 'Quantidade contada no estaleiro', t: 'number', min: 0, req: 1, cheio: 1, ajuda: `O sistema diz ${fmtQ(s)} unidades. A diferença fica registada.` }],
        guardar(v) { p.stockInicial = (p.stockInicial || 0) + (v.contagem - s); auditar('Acerto de stock', `${p.nome}: ${fmtQ(s)} → ${fmtQ(v.contagem)}`); } });
      break;
    }
    case 'cancelar-encomenda': { const e = porId('encomendas', d.id); if (confirm(`Cancelar a encomenda ${e.numero}?`)) { e.estado = 'Cancelada'; auditar('Cancelou encomenda', e.numero); guardarDB(); redesenhar(); } break; }
    case 'encomendas-cliente': filtros.encomendas = { cli: d.id }; ir('#/encomendas'); break;
    case 'enc-linha': { const tb = $('#enc-linhas'); tb.insertAdjacentHTML('beforeend', modalActual.linha({ produtoId: db.produtos[0].id, qtd: '', preco: db.produtos[0].preco }, tb.children.length)); break; }
    case 'enc-tirar': if ($('#enc-linhas').children.length > 1) { el.closest('tr').remove(); recalcEncomenda(); } break;
    case 'enc-novo-cliente': {
      const guardado = modalActual; guardado.el.style.display = 'none'; modalActual = null;
      FORMS.clientes(null, c => { modalActual = guardado; guardado.el.style.display = ''; const s = $('#f-enc').clienteId; s.insertAdjacentHTML('beforeend', `<option value="${c.id}">${esc(c.nome)}</option>`); s.value = c.id; });
      const fm = modalActual; const orig = fm.el.querySelector('[data-acc=fechar-modal]');
      fm.el.querySelectorAll('[data-acc=fechar-modal]').forEach(b => b.addEventListener('click', () => setTimeout(() => { if (!modalActual) { modalActual = guardado; guardado.el.style.display = ''; } }, 0)));
      break;
    }
    case 'limpar-filtros': filtros[d.pag] = {}; if (['producao'].includes(d.pag)) filtros[d.pag] = { de: '', ate: '' }; redesenhar(); break;
    case 'imprimir': window.print(); break;
    case 'csv': exportarCSV(); break;
    case 'guia': imprimirGuia(d.id); break;
    case 'guardar-empresa': {
      const f = $('#f-empresa'); for (const n of ['nome', 'nuit', 'telefone', 'email', 'endereco', 'cidade']) db.empresa[n] = f[n].value.trim();
      db.definicoes.custoIndirecto = f.custoIndirecto.checked; auditar('Alterou definições'); guardarDB(); redesenhar(); toast('Definições guardadas'); break;
    }
    case 'backup': db.ultimoBackup = hoje(); auditar('Criou backup'); guardarDB(); descarregar(new Blob([JSON.stringify(db)], { type: 'application/json' }), `backup-fabribloco-${hoje()}.json`); redesenhar(); toast('Backup criado — guarde o ficheiro numa pen ou no Google Drive'); break;
    case 'apagar-tudo': if (confirm('Apagar TODOS os dados deste aparelho?') && confirm('Tem a certeza? Faça um backup antes.')) { localStorage.removeItem(CHAVE_DB); localStorage.removeItem(CHAVE_SESSAO); sessionStorage.clear(); db = null; location.hash = ''; location.reload(); } break;
  }
}

function aoEscrever(ev) {
  const el = ev.target;
  if (el.dataset.filtro && el.type === 'search') { const [p, k] = el.dataset.filtro.split('.'); (filtros[p] = filtros[p] || {})[k] = el.value; clearTimeout(aoEscrever.t); aoEscrever.t = setTimeout(() => { redesenhar(); const n = document.querySelector(`[data-filtro="${p}.${k}"]`); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220); }
  if (el.closest('#f-enc')) recalcEncomenda();
  if (el.id === 'pesquisa-global') pesquisar(el.value);
}
function aoMudar(ev) {
  const el = ev.target;
  if (el.dataset.filtro && el.type !== 'search') { const [p, k] = el.dataset.filtro.split('.'); (filtros[p] = filtros[p] || {})[k] = el.value; redesenhar(); }
  if (el.closest('#f-enc') && el.name === 'ip') { const p = porId('produtos', el.value); el.closest('tr').querySelector('[name=iv]').value = p.preco; recalcEncomenda(); }
  if (el.dataset.accChange === 'trocar-enc') formEntrega(+el.value);
  if (el.id === 'restaurar' && el.files[0]) {
    const r = new FileReader();
    r.onload = () => { try { const x = JSON.parse(r.result); if (!x.users || !x.producao) throw 0; if (!confirm('Substituir todos os dados pelos do backup?')) return; db = x; guardarDB(); localStorage.removeItem(CHAVE_SESSAO); sessionStorage.clear(); location.hash = ''; location.reload(); } catch { alert('Ficheiro de backup inválido.'); } };
    r.readAsText(el.files[0]);
  }
}
function pesquisar(q) {
  const box = $('.resultados'); q = q.trim();
  if (q.length < 2) { box.hidden = true; return; }
  const r = [];
  if (verDinheiro()) {
    for (const c of db.clientes) if (contem(c.nome + c.telefone, q)) r.push(`<a href="#/clientes" data-acc="abrir" data-href="#/clientes">${esc(c.nome)}<small>Cliente · ${esc(c.telefone)}</small></a>`);
    for (const e of db.encomendas) if (contem(e.numero + ' ' + nomeCli(e.clienteId), q)) r.push(`<a href="#/encomenda/${e.id}">${esc(e.numero)} — ${esc(nomeCli(e.clienteId))}<small>Encomenda · ${fmtData(e.data)} · ${calc.estadoEntrega(e)}</small></a>`);
  }
  for (const p of db.produtos) if (contem(p.nome + p.codigo, q)) r.push(`<a href="#/produtos">${esc(p.nome)}<small>Produto · stock ${fmtQ(calc.stockProduto(p.id))}</small></a>`);
  for (const m of db.materias) if (contem(m.nome, q)) r.push(`<a href="#/materias">${esc(m.nome)}<small>Matéria-prima · ${fmtQ(arred(calc.stockMateria(m.id), 1))} ${esc(m.unidade)}</small></a>`);
  box.innerHTML = r.slice(0, 12).join('') || '<div style="padding:12px" class="t-suave">Nada encontrado.</div>';
  box.hidden = false;
}
document.addEventListener('click', ev => { if (ev.target.closest('.resultados a')) { $('.resultados').hidden = true; $('#pesquisa-global').value = ''; } });
