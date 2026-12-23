'use strict';
/* HD Gestão — Pasta do mês (desde 1.7.0): organiza as vendas, compras, salários e comprovativos de um mês (ou trimestre)
   para imprimir e entregar ao contabilista ou levar à Autoridade Tributária.
   REGRA: é um documento de APOIO. O programa nunca inventa valores fiscais — o que não foi indicado aparece como em falta.
   Os dados da factura ficam no próprio registo (encomenda, receita, despesa, compra…): fis { doc, parte, nuit, data, iva, ivaValor, semDoc }.
   Aqui conta a DATA DA FACTURA (fis.data, ou a data do registo), não a data do pagamento. */
ACC_EDITAR.add('pasta-factura').add('pasta-config').add('pasta-iva-vendas');
const IVA_TAXAS = [['16', '16 %'], ['5', '5 %'], ['0', 'Isento / 0 %']];
const INSS_TRAB = 3, INSS_EMP = 4;
const REGIMES = [['', 'Ainda não sei — perguntar ao contabilista'], ['normal', 'IVA — regime normal'], ['ispc', 'ISPC (imposto simplificado)'], ['isento', 'Isento de IVA']];
const PASTA_SEM_FACTURA = ['Salários e pessoal', 'Impostos e taxas', 'Empréstimo / dívida', 'Levantamento de sócios'];   // saídas que não são compras

const pasta = {
  cfg() { return db.definicoes.fiscal || {}; },
  comIva() { return !['ispc', 'isento'].includes(this.cfg().regime); },
  periodo() {
    const P = 'g-pasta', t = mesDe(hoje()), ant = mesDe(somarDias(t + '-01', -1));
    let mes = filtro(P, 'mes', ''); if (!/^20\d\d-\d\d$/.test(mes)) mes = +hoje().slice(8) <= 20 ? ant : t;   // até dia 20 trata-se do mês anterior
    if (filtro(P, 'tipo', 'mes') !== 'tri') return { P, mes, de: mes + '-01', ate: fimMes(mes), nome: mesLongo(mes), meses: [mes] };
    const a = mes.slice(0, 4), q = Math.floor((+mes.slice(5) - 1) / 3), ms = [1, 2, 3].map(i => `${a}-${String(q * 3 + i).padStart(2, '0')}`);
    return { P, mes, de: ms[0] + '-01', ate: fimMes(ms[2]), nome: `${q + 1}.º trimestre de ${a}`, meses: ms };
  },
  negocios() { const n = filtro('g-pasta', 'neg', ''); return n && n !== 'g' ? fin.negocios().filter(m => m === n) : n === 'g' ? [] : fin.negocios(); },
  nuitValido: n => /^\d{9}$/.test(String(n || '').replace(/\D/g, '')) && !/[a-z]/i.test(n),
  chave: s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' '),
  // NUIT já escrito noutra factura do mesmo fornecedor
  memoria() {
    const M = {}; for (const t of ['despesas', 'vdespesas', 'cdeposito', 'armmov', 'finmov']) for (const r of db[t] || []) if (r.fis?.nuit) { const p = this.chave(r.fis.parte || this.origem(t, r).parte); if (p) M[p] = r.fis.nuit; }
    return M;
  },
  // fornecedor e nº de documento que já estão no registo
  origem(tab, r) {
    if (tab === 'cdeposito') return { parte: r.fornecedor, doc: r.recibo };
    if (tab === 'armmov') return { parte: r.fornecedor, doc: '' };
    if (tab === 'finmov') return { parte: r.parte, doc: r.referencia };
    const f = r.abastecimentoId ? porId('abastecimentos', r.abastecimentoId) : r.entradaId ? porId('entradas', r.entradaId) : r.manutencaoId ? porId(tab === 'vdespesas' ? 'vmanutencoes' : 'manutencoes', r.manutencaoId) : null;
    if (f) return { parte: f.posto || f.fornecedor || f.oficina || '', doc: f.recibo || f.guia || '' };
    return { parte: r.fornecedor || '', doc: r.documento || '' };
  },
  linha(o, M) {
    const f = o.r.fis || {}, g = o.origem || {};
    const x = { ...o, id: o.r.id, data: f.data || o.r.data, parte: f.parte || g.parte || o.parte || '', doc: f.doc || g.doc || '', semDoc: !!f.semDoc, iva: f.iva ?? '' };
    x.nuit = o.cliente ? o.cliente.nuit || '' : f.nuit || M[this.chave(x.parte)] || '';
    x.ivaV = x.semDoc || x.iva === '' ? null : f.ivaValor != null && f.ivaValor !== '' ? +f.ivaValor : arred(x.valor * +x.iva / (100 + +x.iva));
    x.falta = [];
    if (!x.semDoc) {
      if (!x.doc) x.falta.push('nº da factura');
      if (o.compra && !x.nuit) x.falta.push('NUIT'); else if (x.nuit && !this.nuitValido(x.nuit)) x.falta.push('NUIT com 9 números');
      if (this.comIva() && x.iva === '') x.falta.push('IVA');
      if (o.compra && !x.freg.anexos?.length) x.falta.push('ficheiro');
    }
    return x;
  },
  ordenar(L, letra) { L.sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id); L.forEach((x, i) => { x.ref = letra + '-' + String(i + 1).padStart(3, '0'); }); return L; },
  vendas(p) {
    const L = [], M = this.memoria(), add = o => { const x = this.linha(o, M); if (x.data >= p.de && x.data <= p.ate && x.valor > 0) L.push(x); }, n = filtro(p.P, 'neg', '');
    for (const m of this.negocios()) {
      if (m === 'f') for (const e of db.encomendas) if (e.estado !== 'Cancelada') add({ tab: 'encomendas', r: e, neg: m, valor: arred(calc.totalEncomenda(e)), descricao: `Encomenda ${e.numero}`, cliente: porId('clientes', e.clienteId), parte: nomeCli(e.clienteId), freg: e });
      if (m === 't') for (const r of db.receitas) add({ tab: 'receitas', r, neg: m, valor: +r.valor || 0, descricao: r.descricao || 'Receita', cliente: porId('clientes', r.clienteId), parte: nomeCli(r.clienteId), freg: r });
    }
    for (const x of db.finmov) if (x.tipo === 'Entrada' && x.categoria === FIN_CAT_ENT[0] && this.cabe(x, n)) add({ tab: 'finmov', r: x, neg: x.negocio || '', valor: +x.valor || 0, descricao: x.descricao, origem: this.origem('finmov', x), freg: x });
    return this.ordenar(L, 'V');
  },
  cabe: (x, n) => !n || (n === 'g' ? !x.negocio : x.negocio === n),
  compras(p) {
    const L = [], M = this.memoria(), n = filtro(p.P, 'neg', ''), add = o => { const x = this.linha({ ...o, compra: true, origem: this.origem(o.tab, o.r) }, M); if (x.data >= p.de && x.data <= p.ate && x.valor > 0) L.push(x); };
    for (const m of this.negocios()) {
      const T = FIN_TAB[m].sai;
      for (const d of db[T]) if (!fin.soStock(d) && !['SALARIOS', 'PESSOAL'].includes(d.origem) && d.categoria !== 'Salários' && d.categoria !== 'Impostos e taxas') { const [ftab, freg] = fin.fonte(m, d); add({ tab: T, r: d, neg: m, valor: +d.valor || 0, descricao: d.descricao || '', categoria: d.categoria, ftab, freg }); }
      for (const c of fin.compras(m)) add({ tab: c.tab, r: c.r, neg: m, valor: +c.valor || 0, descricao: c.descricao, categoria: c.categoria, ftab: c.tab, freg: c.r });
    }
    for (const x of db.finmov) if (x.tipo === 'Saída' && !PASTA_SEM_FACTURA.includes(x.categoria) && this.cabe(x, n)) add({ tab: 'finmov', r: x, neg: x.negocio || '', valor: +x.valor || 0, descricao: x.descricao, categoria: x.categoria, ftab: 'finmov', freg: x });
    return this.ordenar(L, 'C');
  },
  // entradas e saídas que não são vendas nem compras: mostram-se à parte, para o contabilista as classificar
  outros(p) {
    const n = filtro(p.P, 'neg', ''), dt = x => fin.dataEfectiva(x);
    const L = db.finmov.filter(x => x.estado !== 'Pendente' && this.cabe(x, n) && dt(x) >= p.de && dt(x) <= p.ate && (x.tipo === 'Entrada' ? x.categoria !== FIN_CAT_ENT[0] : PASTA_SEM_FACTURA.includes(x.categoria))).map(x => ({ data: dt(x), tipo: x.tipo, categoria: x.categoria, descricao: x.descricao, valor: +x.valor || 0 }));
    for (const m of this.negocios()) for (const d of db[FIN_TAB[m].sai]) if (d.data >= p.de && d.data <= p.ate && !fin.soStock(d) && (d.categoria === 'Impostos e taxas' || (d.categoria === 'Salários' && !['SALARIOS', 'PESSOAL'].includes(d.origem)))) L.push({ data: d.data, tipo: 'Saída', categoria: d.categoria, descricao: d.descricao || '', valor: +d.valor || 0 });
    return L.sort((a, b) => a.data.localeCompare(b.data));
  },
  salarios(p) {
    const L = []; for (const s of db.salarios) if (p.meses.includes(s.mes) && this.negocios().includes(s.negocio)) {
      const q = pessoal.pessoa(s.pessoa), bruto = arred((+s.base || 0) + (+s.premios || 0)), inss = q?.reg.inss || '';
      L.push({ mes: s.mes, neg: s.negocio, nome: q?.nome || '—', funcao: q?.funcao || '', nuit: q?.reg.nuit || '', inss, bruto, descontos: +s.descontos || 0, liquido: +s.liquido || 0, it: inss ? arred(bruto * INSS_TRAB / 100) : null, ie: inss ? arred(bruto * INSS_EMP / 100) : null });
    }
    return L.sort((a, b) => a.mes.localeCompare(b.mes) || a.nome.localeCompare(b.nome, 'pt'));
  },
  tudo() {
    const p = this.periodo(), V = this.vendas(p), C = this.compras(p), S = this.salarios(p), O = this.outros(p);
    // só conta como IVA das compras o que tem nº de factura e NUIT
    const comFact = C.filter(x => x.ivaV != null && x.doc && this.nuitValido(x.nuit));
    const R = { ven: soma(V, x => x.valor), com: soma(C, x => x.valor), sal: soma(S, x => x.liquido), ivaV: soma(V, x => x.ivaV), ivaC: soma(comFact, x => x.ivaV), semIvaV: V.filter(x => x.ivaV == null && !x.semDoc).length, comFact: comFact.length };
    const tot = V.length + C.length, prontos = [...V, ...C].filter(x => !x.falta.length).length;
    return { p, V, C, S, O, R, tot, prontos };
  },
  identidade(p) {
    const n = filtro(p.P, 'neg', ''), E = db.empresa, N = n && n !== 'g' ? db.negocios[n] : null;
    return { nome: N?.nuit ? `${E.nome} — ${nomeNeg(n)}` : E.nome, nuit: N?.nuit || E.nuit || '', sub: n === 'g' ? 'Geral (grupo)' : n ? nomeNeg(n) : fin.negocios().map(nomeNeg).join(' · ') };
  },
  emFalta(D) {
    const F = [], I = this.identidade(D.p), acrescenta = (n, txt) => n && F.push(`${txt}: ${n}`);
    if (!I.nuit) F.push('Falta o NUIT da empresa (Dados fiscais)'); if (!this.cfg().regime) F.push('Falta indicar o regime fiscal da empresa (Dados fiscais)');
    const cnt = (L, f) => L.filter(x => x.falta.some(y => y.startsWith(f))).length;
    acrescenta(cnt(D.V, 'nº'), 'Vendas sem nº de factura'); acrescenta(cnt(D.V, 'IVA'), 'Vendas sem IVA indicado'); acrescenta(cnt(D.V, 'NUIT'), 'Vendas com NUIT do cliente errado');
    acrescenta(cnt(D.C, 'nº'), 'Compras sem nº de factura'); acrescenta(cnt(D.C, 'NUIT'), 'Compras sem NUIT do fornecedor'); acrescenta(cnt(D.C, 'IVA'), 'Compras sem IVA indicado'); acrescenta(cnt(D.C, 'ficheiro'), 'Compras sem ficheiro da factura');
    acrescenta(D.C.filter(x => x.semDoc).length, 'Compras marcadas "sem factura"');
    acrescenta(new Set(D.S.filter(x => !x.nuit).map(x => x.nome)).size, 'Trabalhadores sem NUIT'); acrescenta(new Set(D.S.filter(x => !x.inss).map(x => x.nome)).size, 'Trabalhadores sem nº do INSS');
    if (!D.S.length) F.push('Sem salários pagos registados neste período');
    return F;
  },
  reg(tab, id) { return ['encomendas', 'receitas', 'despesas', 'vdespesas', 'cdeposito', 'armmov', 'finmov'].includes(tab) ? porId(tab, id) : null; },
  // grava um campo; o NUIT de uma venda pertence ao cliente
  gravar(tab, id, k, v) {
    const r = this.reg(tab, id); if (!r) return; v = String(v ?? '').trim();
    if (k === 'nuit' && r.clienteId && ['encomendas', 'receitas'].includes(tab)) { const c = porId('clientes', r.clienteId); if (c) c.nuit = v; return; }
    const f = { ...(r.fis || {}) }; if (v === '') delete f[k]; else f[k] = v;
    if (k === 'iva') delete f.ivaValor;
    r.fis = f;
  },
  podeMexer() { return ehAdmin() || !!permDe(eu()).editar; },
};

/* ---------- página ---------- */
function pastaTabela(L, compra, lim) {
  const iva = pasta.comIva(), pm = pasta.podeMexer(), d = pm ? '' : 'disabled';
  return `<div class="tabela-wrap"><table class="pasta-tab"><thead><tr><th>Ref.</th><th>Data</th><th>${compra ? 'Compra' : 'Venda'}</th><th class="num">Valor</th><th>Nº da factura</th><th>${compra ? 'NUIT do fornecedor' : 'NUIT do cliente'}</th>${iva ? '<th>IVA</th>' : ''}<th>Situação</th><th></th></tr></thead><tbody>
    ${L.slice(0, lim).map(x => { const a = `data-t="${x.tab}" data-id="${x.id}" ${d}`; return `<tr data-linha-pasta="${x.tab}-${x.id}"><td>${x.ref}</td><td>${fmtData(x.data)}</td><td><b>${esc(x.parte || x.descricao)}</b><div class="l2">${esc(x.descricao)}</div></td><td class="num">${fmtMT(x.valor)}</td>
      <td><input data-pasta="doc" ${a} value="${esc(x.doc)}" ${x.semDoc ? 'disabled placeholder="sem factura"' : 'placeholder="FT…"'} aria-label="Nº da factura"></td>
      <td><input data-pasta="nuit" ${a} value="${esc(x.nuit)}" inputmode="numeric" maxlength="11" class="${x.nuit && !pasta.nuitValido(x.nuit) ? 'mal' : ''}" placeholder="9 números" aria-label="NUIT"></td>
      ${iva ? `<td><select data-pasta="iva" ${a} ${x.semDoc ? 'disabled' : ''} aria-label="IVA">${opcoes(IVA_TAXAS, x.iva, 'Escolha…')}</select></td>` : ''}
      <td data-sit>${pastaSit(x)}</td><td class="accoes-linha">${x.freg.anexos?.length ? clipAnexos(x.freg, x.ftab || x.tab) : ''}${pm ? `<button class="btn peq" data-acc="pasta-factura" data-t="${x.tab}" data-id="${x.id}">Factura…</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="9" class="vazio">${compra ? 'Sem compras' : 'Sem vendas'} para mostrar.</td></tr>`}</tbody></table></div>
    ${L.length > lim ? `<div style="padding:12px">${btn(`Mostrar mais (${L.length - lim})`, 'pasta-mais', '', 'peq')}</div>` : ''}`;
}
const pastaSit = x => x.falta.length ? `<span class="pasta-falta">Falta: ${esc(x.falta.join(', '))}</span>` : `<span class="pasta-ok">✓ ${x.semDoc ? 'Sem factura' : 'Completa'}</span>`;
function pastaResumo(D) {
  const iva = pasta.comIva(), F = pasta.emFalta(D), pct = D.tot ? D.prontos / D.tot : 0;
  return `<div class="grelha g4">${kpi('Vendas', fmtCurto(D.R.ven), `${D.V.length} · ${fmtMT(D.R.ven)}`, 'receita', 'verde')}${kpi('Compras e despesas', fmtCurto(D.R.com), `${D.C.length} · ${fmtMT(D.R.com)}`, 'dinheiro', 'ambar')}
    ${iva ? kpi('IVA das vendas − compras', D.V.some(x => x.ivaV != null) || D.R.comFact ? fmtCurto(D.R.ivaV - D.R.ivaC) : '—', D.R.semIvaV ? `Incompleto: ${D.R.semIvaV} venda(s) sem IVA` : 'Só com o que está preenchido', 'grafico', 'azul') : kpi('Salários pagos', fmtCurto(D.R.sal), `${D.S.length} pagamento(s)`, 'utilizador', 'azul')}
    ${kpi('Pasta pronta', fmtPct(pct), `${D.prontos} de ${D.tot} linhas completas`, 'camadas', pct === 1 ? 'verde' : 'roxo')}</div>
    ${F.length ? `<div class="mt">${painel('O que falta', 'Pode imprimir na mesma: a lista do que falta vai na última página.', `<ul style="margin:0;padding-left:18px;line-height:1.8">${F.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`)}</div>` : ''}`;
}
PG.finpasta = () => {
  const D = pasta.tudo(), { p } = D, folha = filtro(p.P, 'vista', '') === 'folha', so = filtro(p.P, 'so', 'falta'), q = filtro(p.P, 'q', ''), lim = +filtro(p.P, 'lim', 40);
  const barra = `<div class="cartao nao-imprimir"><div class="filtros" style="border:0"><select data-filtro="${p.P}.tipo">${opcoes([['mes', 'Um mês'], ['tri', 'Um trimestre']], filtro(p.P, 'tipo', 'mes'))}</select><input type="month" data-filtro="${p.P}.mes" value="${p.mes}" aria-label="Mês">${selFiltro(p.P, 'neg', [...fin.negocios().map(m => [m, nomeNeg(m)]), ['g', 'Só geral (grupo)']], 'Todos os negócios')}${btn(ic('definicoes', 15) + 'Dados fiscais', 'pasta-config')}</div></div>`;
  if (folha) return cabecalho('Pasta do mês', esc(p.nome), btn('Voltar a organizar', 'pasta-vista', 'data-v=""') + btn(ic('descarregar', 15) + 'Pasta completa (ZIP)', 'pasta-zip') + btn(ic('anexo', 15) + 'Imprimir comprovativos', 'pasta-fotos') + btn(ic('ficheiro', 15) + 'PDF', 'pdf') + btn(ic('imprimir', 15) + 'Imprimir', 'imprimir', '', 'pri')) + barra + `<div class="mt">${pastaFolha(D)}</div>`;
  const ve = L => L.filter(x => (so !== 'falta' || x.falta.length) && contem([x.parte, x.descricao, x.doc, x.nuit, x.ref].join(' '), q));
  const semIva = pasta.comIva() && D.R.semIvaV && pasta.podeMexer();
  return cabecalho('Pasta do mês', `${esc(p.nome)}: organize aqui e entregue ao contabilista ou às Finanças`, btn(ic('descarregar', 15) + 'Pasta completa (ZIP)', 'pasta-zip') + btn(ic('imprimir', 15) + 'Ver e imprimir', 'pasta-vista', 'data-v="folha"', 'pri'))
    + barra + `<div class="mt" id="pasta-resumo">${pastaResumo(D)}</div>
    <div class="cartao mt"><div class="filtros" style="border:0">${inputFiltro(p.P, 'q', 'search', 'Pesquisar nome, factura, NUIT…')}<select data-filtro="${p.P}.so">${opcoes([['falta', 'Só o que falta completar'], ['tudo', 'Mostrar tudo']], so)}</select></div></div>
    <div class="mt">${painel('Vendas', 'Escreva o número da factura. Fica guardado logo que passa à caixa seguinte.', pastaTabela(ve(D.V), false, lim), semIva ? btn('Pôr IVA nas vendas em falta…', 'pasta-iva-vendas', '', 'peq') : '', true)}</div>
    <div class="mt">${painel('Compras e despesas', 'O NUIT de cada fornecedor só se escreve uma vez.', pastaTabela(ve(D.C), true, lim), '', true)}</div>`;
};

/* ---------- folha para imprimir ---------- */
const nfPasta = new Intl.NumberFormat('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
function pastaFolha(D) {
  const { p, V, C, S, O, R } = D, I = pasta.identidade(p), iva = pasta.comIva(), cfg = pasta.cfg(), F = pasta.emFalta(D), E = db.empresa, num = v => nfPasta.format(arred(v || 0)), mt = v => v == null ? '—' : num(v), tri = p.meses.length > 1;
  const lista = (L, quem) => `<table><thead><tr><th>Ref.</th><th>Data</th><th>Nº factura</th><th>${quem}</th><th>NUIT</th><th>Descrição</th>${iva ? '<th class="num">Sem IVA</th><th class="num">Taxa</th><th class="num">IVA</th>' : ''}<th class="num">Total</th></tr></thead><tbody>
    ${L.map(x => `<tr><td>${x.ref}</td><td>${fmtData(x.data)}</td><td>${x.semDoc ? 'sem factura' : esc(x.doc) || '—'}</td><td>${esc(x.parte || '—')}</td><td>${esc(x.nuit || '—')}</td><td>${esc(x.descricao)}</td>${iva ? `<td class="num">${x.ivaV == null ? '—' : num(x.valor - x.ivaV)}</td><td class="num">${x.ivaV == null ? '—' : x.iva + ' %'}</td><td class="num">${mt(x.ivaV)}</td>` : ''}<td class="num">${num(x.valor)}</td></tr>`).join('') || `<tr><td colspan="${iva ? 10 : 7}">Sem registos.</td></tr>`}</tbody>
    <tfoot><tr><td colspan="6">Total</td>${iva ? `<td></td><td></td><td class="num">${num(soma(L, x => x.ivaV))}</td>` : ''}<td class="num">${num(soma(L, x => x.valor))}</td></tr></tfoot></table>`;
  const taxas = L => IVA_TAXAS.map(([t, n]) => { const g = L.filter(x => x.ivaV != null && String(x.iva) === t); return g.length ? [n, g.length, soma(g, x => x.valor - x.ivaV), soma(g, x => x.ivaV)] : null; }).filter(Boolean);
  const cf = C.filter(x => x.ivaV != null && x.doc && pasta.nuitValido(x.nuit));
  const linIva = (tit, L) => taxas(L).map(([n, c, b, v]) => `<tr><td>${tit}</td><td>${n}</td><td class="num">${c}</td><td class="num">${num(b)}</td><td class="num">${num(v)}</td></tr>`).join('');
  const dif = R.ivaV - R.ivaC, semV = V.filter(x => x.ivaV == null && !x.semDoc), semC = C.filter(x => !x.semDoc && !cf.includes(x));
  let n = 0; const h = t => `<h3>${++n}. ${t}</h3>`;
  return `<div class="relatorio pasta-doc" id="relatorio" data-titulo="Pasta ${esc(p.nome)}"><div class="rel-cab"><div><h2>Pasta ${tri ? 'do trimestre' : 'do mês'}</h2><div class="t-suave">${esc(p.nome)} (${fmtData(p.de)} a ${fmtData(p.ate)})</div></div><div style="text-align:right"><b>${esc(I.nome)}</b><div class="t-suave" style="font-size:12px">NUIT ${esc(I.nuit || '________________')}<br>${esc([E.endereco, E.cidade, E.telefone].filter(Boolean).join(' · '))}</div></div></div>
    <p>${esc(I.sub)} · Valores em meticais (MZN)<br>Regime fiscal: <b>${esc(cfg.regime ? REGIMES.find(x => x[0] === cfg.regime)[1] : 'por indicar')}</b>${cfg.contabilista ? `<br>Contabilista: ${esc(cfg.contabilista)}` : ''}</p>
    ${h('Resumo')}<table><thead><tr><th></th><th class="num">Quantidade</th><th class="num">Total</th></tr></thead><tbody><tr><td>Vendas</td><td class="num">${V.length}</td><td class="num">${num(R.ven)}</td></tr><tr><td>Compras e despesas</td><td class="num">${C.length}</td><td class="num">${num(R.com)}</td></tr><tr><td>Salários (líquido pago)</td><td class="num">${S.length}</td><td class="num">${num(R.sal)}</td></tr></tbody></table>
    ${iva ? `${h('IVA')}<table><thead><tr><th></th><th>Taxa</th><th class="num">Facturas</th><th class="num">Valor sem IVA</th><th class="num">IVA</th></tr></thead><tbody>${linIva('Vendas', V)}${linIva('Compras com factura e NUIT', cf) || ''}${!taxas(V).length && !taxas(cf).length ? '<tr><td colspan="5">Ainda não há IVA indicado.</td></tr>' : ''}</tbody><tfoot><tr><td colspan="4">IVA das vendas menos IVA das compras</td><td class="num">${num(dif)}</td></tr></tfoot></table>
      ${semV.length || semC.length ? `<p><b>Atenção — valor incompleto:</b> ficaram de fora ${semV.length} venda(s) (${num(soma(semV, x => x.valor))}) e ${semC.length} compra(s) (${num(soma(semC, x => x.valor))}) a que faltam dados.</p>` : ''}
      <p class="t-suave" style="font-size:11.5px">O IVA está calculado como incluído no total. Nem todo o IVA das compras pode ser descontado (por exemplo, há regras próprias para combustível): confirma o contabilista.</p>` : ''}
    ${h('Vendas')}${lista(V, 'Cliente')}
    ${h('Compras e despesas')}${lista(C, 'Fornecedor')}
    ${h('Salários pagos')}<table><thead><tr>${tri ? '<th>Mês</th>' : ''}<th>Trabalhador</th><th>NUIT</th><th>Nº INSS</th><th class="num">Bruto</th><th class="num">Descontos</th><th class="num">Líquido pago</th><th class="num">INSS trab. ${INSS_TRAB} %</th><th class="num">INSS empresa ${INSS_EMP} %</th><th>IRPS</th></tr></thead><tbody>${S.map(x => `<tr>${tri ? `<td>${fmtMes(x.mes)}</td>` : ''}<td>${esc(x.nome)}<div class="l2">${esc(x.funcao)}</div></td><td>${esc(x.nuit || '—')}</td><td>${esc(x.inss || '—')}</td><td class="num">${num(x.bruto)}</td><td class="num">${num(x.descontos)}</td><td class="num">${num(x.liquido)}</td><td class="num">${mt(x.it)}</td><td class="num">${mt(x.ie)}</td><td>________</td></tr>`).join('') || `<tr><td colspan="${tri ? 10 : 9}">Sem salários pagos registados neste período.</td></tr>`}</tbody>
      ${S.length ? `<tfoot><tr><td colspan="${tri ? 4 : 3}">Total</td><td class="num">${num(soma(S, x => x.bruto))}</td><td class="num">${num(soma(S, x => x.descontos))}</td><td class="num">${num(R.sal)}</td><td class="num">${S.some(x => x.it != null) ? num(soma(S, x => x.it)) : '—'}</td><td class="num">${S.some(x => x.ie != null) ? num(soma(S, x => x.ie)) : '—'}</td><td></td></tr></tfoot>` : ''}</table>
      ${S.length ? '<p class="t-suave" style="font-size:11.5px">INSS: cálculo sobre o bruto, só para quem tem número de INSS. Serve de ajuda e pode não ter sido descontado no salário. O IRPS é preenchido pelo contabilista.</p>' : ''}
    ${O.length ? `${h('Outras entradas e saídas')}<table><thead><tr><th>Data</th><th>Tipo</th><th>Categoria</th><th>Descrição</th><th class="num">Valor</th></tr></thead><tbody>${O.map(x => `<tr><td>${fmtData(x.data)}</td><td>${x.tipo}</td><td>${esc(x.categoria)}</td><td>${esc(x.descricao)}</td><td class="num">${num(x.valor)}</td></tr>`).join('')}</tbody></table>` : ''}
    ${h('Comprovativos')}<table><thead><tr><th>Ref.</th><th>Nº factura</th><th>Ficheiro</th></tr></thead><tbody>${[...V, ...C].filter(x => x.freg.anexos?.length).map(x => `<tr><td>${x.ref}</td><td>${esc(x.doc || '—')}</td><td>${x.freg.anexos.map(a => esc(a.nome)).join('<br>')}</td></tr>`).join('') || '<tr><td colspan="3">Sem ficheiros anexados.</td></tr>'}</tbody></table>
    ${F.length ? `${h('O que falta')}<ul>${F.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    <div class="pasta-assin"><div>Entregue por</div><div>Recebido por</div><div>Data</div></div>
    <p class="t-suave" style="font-size:11.5px;margin-top:26px">Documento de apoio. Não substitui as facturas nem as declarações entregues à Autoridade Tributária e ao INSS. Gerado em ${fmtData(hoje())} por ${esc(eu().nome)} · ${APP.nome}</p></div>`;
}

/* ---------- acções ---------- */
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset?.pasta; if (!k || !pasta.podeMexer()) return;
  pasta.gravar(el.dataset.t, el.dataset.id, k, el.value); guardarDB();
  // actualiza a situação sem redesenhar (para não perder a caixa onde se está a escrever)
  const D = pasta.tudo(), res = $('#pasta-resumo'); if (res) res.innerHTML = pastaResumo(D);
  for (const x of [...D.V, ...D.C]) {
    const tr = document.querySelector(`[data-linha-pasta="${x.tab}-${x.id}"]`); if (!tr) continue;
    tr.querySelector('[data-sit]').innerHTML = pastaSit(x);
    const n = tr.querySelector('[data-pasta=nuit]'); if (n !== document.activeElement) n.value = x.nuit; n.classList.toggle('mal', !!x.nuit && !pasta.nuitValido(x.nuit));
  }
});
const pastaCsv = (cab, L) => { const cel = c => typeof c === 'number' ? arred(c).toFixed(2).replace('.', ',') : `"${String(c ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`; return '\ufeff' + [cab, ...L].map(l => l.map(cel).join(';')).join('\r\n'); };
const pastaNome = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^[-.]+|-+$/g, '').slice(0, 80) || 'ficheiro';
// ZIP simples, sem compressão (as fotos e os PDF já vêm comprimidos)
function fazerZip(fichs) {
  const T = fazerZip.t || (fazerZip.t = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }));
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const d = new Date(), hora = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dia = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
  const partes = [], central = []; let pos = 0;
  for (const { nome, dados } of fichs) {
    const n = new TextEncoder().encode(nome), c = crc(dados), h = new DataView(new ArrayBuffer(30)), g = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(10, hora, true); h.setUint16(12, dia, true); h.setUint32(14, c, true); h.setUint32(18, dados.length, true); h.setUint32(22, dados.length, true); h.setUint16(26, n.length, true);
    g.setUint32(0, 0x02014b50, true); g.setUint16(4, 20, true); g.setUint16(6, 20, true); g.setUint16(8, 0x800, true); g.setUint16(12, hora, true); g.setUint16(14, dia, true); g.setUint32(16, c, true); g.setUint32(20, dados.length, true); g.setUint32(24, dados.length, true); g.setUint16(28, n.length, true); g.setUint32(42, pos, true);
    partes.push(h.buffer, n, dados); central.push(g.buffer, n); pos += 30 + n.length + dados.length;
  }
  const tam = central.reduce((s, x) => s + x.byteLength, 0), f = new DataView(new ArrayBuffer(22));
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, fichs.length, true); f.setUint16(10, fichs.length, true); f.setUint32(12, tam, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...central, f.buffer], { type: 'application/zip' });
}
Object.assign(ACC, {
  'pasta-vista': d => { filtro('g-pasta', 'vista'); filtros['g-pasta'].vista = d.v; redesenhar(); window.scrollTo(0, 0); },
  'pasta-mais': () => { filtros['g-pasta'].lim = +filtro('g-pasta', 'lim', 40) + 60; redesenhar(); },
  'pasta-config': () => {
    const c = pasta.cfg(), ms = fin.negocios();
    abrirForm({ titulo: 'Dados fiscais', valores: { regime: c.regime || '', contabilista: c.contabilista || '', nuit: db.empresa.nuit || '', ...Object.fromEntries(ms.map(m => ['nuit_' + m, db.negocios[m].nuit || ''])) },
      campos: [{ n: 'nuit', l: 'NUIT da empresa', ph: '9 números' }, { n: 'regime', l: 'Regime fiscal', t: 'select', opts: REGIMES, ajuda: 'Se não souber, pergunte ao contabilista. No ISPC e na isenção, a pasta não mostra IVA.' },
        ...ms.map(m => ({ n: 'nuit_' + m, l: `NUIT próprio — ${esc(nomeNeg(m))}`, ph: 'Vazio = usa o da empresa', ajuda: 'Só se este negócio tiver outro NUIT' })), { n: 'contabilista', l: 'Contabilista', cheio: 1, ph: 'Nome e telefone (opcional)' }],
      guardar(v) {
        for (const k of ['nuit', ...ms.map(m => 'nuit_' + m)]) if (v[k] && !pasta.nuitValido(v[k])) return 'O NUIT tem de ter 9 números.';
        db.empresa.nuit = v.nuit; for (const m of ms) { if (v['nuit_' + m]) db.negocios[m].nuit = v['nuit_' + m]; else delete db.negocios[m].nuit; }
        db.definicoes.fiscal = { ...c, regime: v.regime, contabilista: v.contabilista }; auditar('Alterou os dados fiscais');
      } });
  },
  'pasta-factura': d => {
    const D = pasta.tudo(), x = [...D.V, ...D.C].find(y => y.tab === d.t && y.id === +d.id); if (!x) return;
    const f = x.r.fis || {}, iva = pasta.comIva();
    abrirForm({ titulo: `Factura — ${esc(x.descricao)}`, largo: true, valores: { doc: x.doc, parte: x.parte, nuit: x.nuit, data: x.data, iva: x.iva, ivaValor: f.ivaValor ?? '', semDoc: x.semDoc },
      campos: [{ html: `<div class="alerta c-azul">${ic('info', 15)}<span>Valor registado: <b>${fmtMT(x.valor)}</b></span></div>` }, { n: 'doc', l: 'Nº da factura' }, { n: 'data', l: 'Data da factura', t: 'date', req: 1, ajuda: 'É esta data que decide em que mês entra' },
        ...(x.cliente ? [] : [{ n: 'parte', l: x.compra ? 'Fornecedor' : 'Cliente' }]), { n: 'nuit', l: x.compra ? 'NUIT do fornecedor' : 'NUIT do cliente', ph: '9 números' },
        ...(iva ? [{ n: 'iva', l: 'Taxa de IVA', t: 'select', opts: IVA_TAXAS, vazio: 'Por indicar' }, { n: 'ivaValor', l: 'IVA escrito na factura (MZN)', t: 'number', min: 0, step: 0.01, nulo: 1, ajuda: 'Só se for diferente do calculado' }] : []),
        ...(x.compra ? [{ n: 'semDoc', l: 'Sem factura', t: 'checkbox', txt: 'Esta despesa não tem factura' }] : []), { html: campoAnexos(x.freg.anexos, 'Ficheiro da factura (foto ou PDF)', true) }],
      guardar(v) {
        if (v.nuit && !pasta.nuitValido(v.nuit)) return 'O NUIT tem de ter 9 números.';
        if (v.ivaValor != null && v.ivaValor > x.valor) return 'O IVA não pode ser maior do que o valor.';
        const g = k => pasta.gravar(x.tab, x.id, k, v[k]);
        g('doc'); g('nuit'); if (!x.cliente) g('parte'); if (iva) { g('iva'); if (v.iva !== '' && v.ivaValor != null) x.r.fis = { ...x.r.fis, ivaValor: v.ivaValor }; }
        const n = { ...x.r.fis }; if (v.data !== x.r.data) n.data = v.data; else delete n.data; if (v.semDoc) n.semDoc = true; else delete n.semDoc; x.r.fis = n;
        x.freg.anexos = v.anexos || []; auditar('Dados da factura', `${x.descricao}${v.doc ? ' — ' + v.doc : ''}`);
      } });
  },
  'pasta-iva-vendas': () => {
    const L = pasta.tudo().V.filter(x => x.iva === '' && !x.semDoc); if (!L.length) return;
    abrirForm({ titulo: 'IVA das vendas em falta', valores: { iva: '16' }, campos: [{ html: `<div class="alerta c-ambar">${ic('alerta', 15)}<span>Põe a mesma taxa em <b>${L.length} venda(s)</b> deste período que ainda não têm IVA. Confirme que é mesmo a taxa que está nas facturas.</span></div>` }, { n: 'iva', l: 'Taxa de IVA', t: 'select', opts: IVA_TAXAS, req: 1 }],
      guardar(v) { for (const x of L) pasta.gravar(x.tab, x.id, 'iva', v.iva); auditar('IVA das vendas', `${v.iva} % em ${L.length} venda(s)`); } });
  },
  // fotos das facturas, uma por página, com a mesma referência das listas
  'pasta-fotos': async () => {
    const D = pasta.tudo(), F = [...D.V, ...D.C].flatMap(x => (x.freg.anexos || []).map(a => ({ x, a }))), img = F.filter(y => /^image\//.test(y.a.tipo)); let falhas = 0, h = '';
    if (!img.length) return toast(F.length ? 'Só há PDF ou outros ficheiros. Use "Pasta completa (ZIP)".' : 'Não há comprovativos neste período.');
    toast('A preparar…');
    for (const { x, a } of img) try { const b = await anexos.obter(a), u = await new Promise((r, e) => { const l = new FileReader(); l.onload = () => r(l.result); l.onerror = e; l.readAsDataURL(b); }); h += `<div class="pasta-foto"><p><b>${x.ref}</b> · ${fmtData(x.data)} · ${esc(x.parte || x.descricao)} · ${esc(x.doc || 'sem nº')} · ${fmtMT(x.valor)}</p><img src="${u}"></div>`; } catch (_) { falhas++; }
    if (h) imprimirHTML(h, 'Comprovativos ' + D.p.nome);
    const fora = F.length - img.length; if (falhas || fora) toast([falhas && `${falhas} foto(s) sem ligação à internet para abrir`, fora && `${fora} PDF/outros: imprima-os pela pasta ZIP`].filter(Boolean).join(' · '));
  },
  'pasta-zip': async () => {
    const D = pasta.tudo(), iva = pasta.comIva(), txt = s => new TextEncoder().encode(s), fichs = [], falhas = [];
    const L = X => X.map(x => [x.ref, fmtData(x.data), x.semDoc ? 'sem factura' : x.doc, x.parte, x.nuit, x.descricao, fin.nomeNegocio(x.neg), ...(iva ? [x.ivaV == null ? '' : x.valor - x.ivaV, x.ivaV == null ? '' : x.iva + '%', x.ivaV == null ? '' : x.ivaV] : []), x.valor, x.falta.join(', ')]);
    const cab = q => ['Ref.', 'Data', 'Nº factura', q, 'NUIT', 'Descrição', 'Negócio', ...(iva ? ['Sem IVA', 'Taxa', 'IVA'] : []), 'Total', 'Falta'];
    toast('A juntar os ficheiros…');
    fichs.push({ nome: '1-vendas.csv', dados: txt(pastaCsv(cab('Cliente'), L(D.V))) }, { nome: '2-compras.csv', dados: txt(pastaCsv(cab('Fornecedor'), L(D.C))) },
      { nome: '3-salarios.csv', dados: txt(pastaCsv(['Mês', 'Trabalhador', 'NUIT', 'Nº INSS', 'Bruto', 'Descontos', 'Líquido pago', 'INSS trabalhador 3%', 'INSS empresa 4%'], D.S.map(x => [fmtMes(x.mes), x.nome, x.nuit, x.inss, x.bruto, x.descontos, x.liquido, x.it ?? '', x.ie ?? '']))) });
    for (const x of [...D.V, ...D.C]) for (const [i, a] of (x.freg.anexos || []).entries()) try { fichs.push({ nome: `comprovativos/${x.ref}${i ? '-' + (i + 1) : ''}_${pastaNome(a.nome)}`, dados: new Uint8Array(await (await anexos.obter(a)).arrayBuffer()) }); } catch (_) { falhas.push(`${x.ref} — ${a.nome}`); }
    if (falhas.length) fichs.push({ nome: 'FICHEIROS-EM-FALTA.txt', dados: txt('Não foi possível abrir estes ficheiros (é preciso internet):\r\n' + falhas.join('\r\n')) });
    // a folha para imprimir, para quem recebe a pasta a poder abrir em qualquer computador
    const cx = document.createElement('div'); cx.innerHTML = pastaFolha(D); fichs.unshift({ nome: '0-pasta-para-imprimir.html', dados: txt(documentoHTML(cx.innerHTML, 'Pasta ' + D.p.nome)) });
    const u = URL.createObjectURL(fazerZip(fichs)), l = document.createElement('a'); l.href = u; l.download = `pasta-${pastaNome(D.p.nome).toLowerCase()}.zip`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
    toast(falhas.length ? `Pasta criada, mas faltam ${falhas.length} ficheiro(s): é preciso internet` : `Pasta criada com ${fichs.length} ficheiros`);
  },
});
