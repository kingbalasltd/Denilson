'use strict';
/* HD Gestão — Departamento financeiro (desde 1.6.0).
   Uma área do grupo (não pertence a nenhum negócio) onde o financeiro vê e lança tudo:
   - Painel: entradas, saídas, saldo, contas a pagar e a receber, gráficos.
   - Movimentos: tudo o que entra e sai. Os recebimentos e despesas dos negócios (fábrica e transportes)
     aparecem sozinhos (só de leitura aqui — corrigem-se no negócio); o resto (renda, impostos, bancos,
     empréstimos, outros) lança-se aqui, com ficheiros anexos (factura, recibo, comprovativo).
   - Documentos: arquivo de ficheiros (facturas, extractos, contratos, impostos…) para ver e descarregar.
   - Relatórios: extracto e resumos para imprimir, guardar em PDF ou abrir no Excel (CSV).
   É uma vista de CAIXA (dinheiro que entrou e saiu): o combustível do depósito e o material do armazém contam
   quando se COMPRAM, não quando se usam. As compras a crédito ficam "por pagar" até alguém as marcar como pagas.
   Tabelas: finmov { data, tipo (Entrada|Saída), categoria, descricao, valor, metodo, negocio ('' | f | t), parte,
                     referencia, estado (Pago|Pendente), vencimento, dataPag, repete ('' | mes), seguinteId, anexos, quem }
            findoc { titulo, categoria, data, referencia, nota, anexos, quem } */
TABELAS_GRUPO.push('finmov', 'findoc');

const FIN_CAT_ENT = ['Vendas e serviços', 'Capital dos sócios', 'Empréstimo recebido', 'Reembolsos', 'Outras entradas'];
const FIN_CAT_SAI = ['Salários e pessoal', 'Renda e instalações', 'Água, luz e comunicações', 'Impostos e taxas', 'Seguros', 'Bancos e comissões', 'Fornecedores', 'Combustível', 'Manutenção', 'Marketing', 'Empréstimo / dívida', 'Levantamento de sócios', 'Outras saídas'];
const FIN_CAT_DOC = ['Facturas e recibos', 'Extractos bancários', 'Contratos', 'Impostos e AT', 'Salários e INSS', 'Seguros', 'Cotações e propostas', 'Outros'];
const FIN_TAB = { f: { ent: 'pagamentos', sai: 'despesas' }, t: { ent: 'recebimentos', sai: 'vdespesas' } };
const FIN_CREDITO = /^Crédito/;   // 'Crédito no fornecedor', 'Crédito no posto': comprado mas ainda por pagar
const finEtq = tipo => `<span class="etq ${tipo === 'Entrada' ? 'verde' : 'vermelho'}">${esc(tipo)}</span>`;
ACC_EDITAR.add('fin-pagar');

const fin = {
  negocios() { return ORDEM_MOD.filter(m => negocioActivo(m) && FIN_TAB[m]); },
  nomeNegocio(m) { return m && MODULOS[m] ? nomeNeg(m) : 'Geral (grupo)'; },
  dataEfectiva: x => (x.estado === 'Pendente' ? x.data : (x.dataPag || x.data)),
  // saídas que são só uso de stock (depósito, armazém): o dinheiro saiu quando se comprou
  soStock: d => d.metodo === 'Stock' || d.origem === 'ARMAZEM' || d.origem === 'DEPOSITO',
  // uma compra a crédito só sai da caixa quando é paga (credPago = data, credMetodo)
  credito(r) {
    if (!FIN_CREDITO.test(r.metodo || '')) return { data: r.data, metodo: r.metodo || '', estado: 'Pago' };
    return r.credPago ? { data: r.credPago, metodo: r.credMetodo || '', estado: 'Pago' } : { data: r.data, metodo: r.metodo, estado: 'Pendente' };
  },
  // os ficheiros de uma despesa automática podem estar no registo que a criou
  fonte(m, d) {
    const [tab, id] = d.abastecimentoId ? ['abastecimentos', d.abastecimentoId] : d.manutencaoId ? [m === 't' ? 'vmanutencoes' : 'manutencoes', d.manutencaoId] : d.entradaId ? ['entradas', d.entradaId] : [FIN_TAB[m].sai, d.id];
    const r = !d.anexos?.length && db[tab] && porId(tab, id); return r ? [tab, r] : [FIN_TAB[m].sai, d];
  },
  compras(m) {
    const L = [];
    if (m === 't') for (const c of db.cdeposito || []) if (c.tipo === 'Compra' && c.total > 0) L.push({ tab: 'cdeposito', r: c, valor: c.total, categoria: 'Combustível', descricao: `${fmtQ(c.litros)} L para o depósito`, parte: c.fornecedor || '', referencia: c.recibo || c.requisicao || '', href: '#/t/combustivel' });
    for (const x of db.armmov || []) if (x.negocio === m && x.tipo === 'Entrada' && x.custoUnit > 0 && x.nota !== 'Stock inicial') { const it = porId('armitens', x.itemId); L.push({ tab: 'armmov', r: x, valor: arred(x.qtd * x.custoUnit), categoria: 'Compras para o armazém', descricao: `${fmtQ(x.qtd)} ${it?.unidade || ''} ${it?.nome || 'Material'}`.replace(/\s+/g, ' '), parte: x.fornecedor || '', referencia: x.requisicao || '', href: `#/${m}/armazem` }); }
    return L;
  },
  descEntrada(m, p) {
    if (m === 'f') { const e = porId('encomendas', p.encomendaId); return e ? `Pagamento ${e.numero} — ${nomeCli(e.clienteId)}` : 'Pagamento de cliente'; }
    const r = porId('receitas', p.receitaId); return r ? `${r.descricao || 'Receita'} — ${nomeCli(r.clienteId)}` : 'Recebimento';
  },
  // todas as linhas do período: automáticas (negócios) + lançadas aqui
  linhas(de, ate) {
    const L = [];
    for (const m of this.negocios()) {
      const T = FIN_TAB[m];
      for (const p of db[T.ent] || []) if (p.data >= de && p.data <= ate) L.push({ chave: T.ent + p.id, tab: T.ent, id: p.id, data: p.data, tipo: 'Entrada', categoria: m === 'f' ? 'Vendas' : 'Receitas de transporte', descricao: this.descEntrada(m, p), valor: +p.valor || 0, metodo: p.metodo || '', neg: m, auto: true, estado: 'Pago', parte: '', referencia: p.ref || '', href: m === 'f' ? '#/f/recebimentos' : '#/t/pagamentos', ftab: T.ent, freg: p });
      for (const d of db[T.sai] || []) {
        if (this.soStock(d)) continue;
        const c = this.credito(d); if (c.data < de || c.data > ate) continue;
        const [ftab, freg] = this.fonte(m, d);
        L.push({ chave: T.sai + d.id, tab: T.sai, id: d.id, ...c, tipo: 'Saída', categoria: d.categoria || 'Outras', descricao: d.descricao || '', valor: +d.valor || 0, neg: m, auto: true, parte: '', referencia: d.requisicao || freg.requisicao || '', href: `#/${m}/despesas`, ftab, freg });
      }
      for (const x of this.compras(m)) {
        const c = this.credito(x.r); if (c.data < de || c.data > ate) continue;
        L.push({ chave: x.tab + x.r.id, tab: x.tab, id: x.r.id, ...c, tipo: 'Saída', categoria: x.categoria, descricao: x.descricao, valor: x.valor, neg: m, auto: true, parte: x.parte, referencia: x.referencia, href: x.href, ftab: x.tab, freg: x.r });
      }
    }
    for (const x of db.finmov) {
      const dt = this.dataEfectiva(x);
      if (dt >= de && dt <= ate) L.push({ chave: 'finmov' + x.id, tab: 'finmov', id: x.id, data: dt, tipo: x.tipo, categoria: x.categoria, descricao: x.descricao, valor: +x.valor || 0, metodo: x.metodo || '', neg: x.negocio || '', auto: false, estado: x.estado || 'Pago', parte: x.parte || '', referencia: x.referencia || '', vencimento: x.vencimento, repete: x.repete, ftab: 'finmov', freg: x });
    }
    return L.sort((a, b) => b.data.localeCompare(a.data) || String(b.chave).localeCompare(String(a.chave)));
  },
  totais(L) {
    const ent = soma(L.filter(x => x.tipo === 'Entrada' && x.estado === 'Pago'), x => x.valor), sai = soma(L.filter(x => x.tipo === 'Saída' && x.estado === 'Pago'), x => x.valor);
    return { ent, sai, saldo: ent - sai };
  },
  pendentes() { return this.linhas('0000', '9999').filter(x => x.estado === 'Pendente').sort((a, b) => (a.vencimento || a.data).localeCompare(b.vencimento || b.data)); },
  alertas() {
    const t = hoje(), lim = somarDias(t, 7);
    return this.pendentes().filter(x => x.vencimento && x.vencimento <= lim).map(x => {
      const v = x.vencimento < t, q = x.parte || x.descricao;
      return { tipo: v ? 'vermelho' : 'ambar', txt: `${x.tipo === 'Entrada' ? 'A receber' : 'A pagar'}: ${q} — ${fmtMT(x.valor)} (${v ? 'venceu a' : x.vencimento === t ? 'vence hoje,' : 'vence a'} ${fmtData(x.vencimento)})`, link: '#/g/finmov', pend: 1 };
    });
  },
  // movimento que se repete: ao ficar pago, cria a conta do mês seguinte (uma só vez)
  maisMes(iso, dia) { const [a, m] = iso.split('-').map(Number), ym = isoData(new Date(a, m, 1, 12)).slice(0, 7), f = fimMes(ym), d = `${ym}-${String(dia).padStart(2, '0')}`; return d > f ? f : d; },
  criarSeguinte(r, venc) {
    if (r.repete !== 'mes' || r.estado !== 'Pago' || r.seguinteId) return null;
    r.diaRep = r.diaRep || +venc.slice(8);
    const prox = this.maisMes(venc, r.diaRep);
    const n = inserir('finmov', { tipo: r.tipo, categoria: r.categoria, descricao: r.descricao, valor: r.valor, parte: r.parte, referencia: '', negocio: r.negocio, metodo: r.metodo, estado: 'Pendente', data: prox, vencimento: prox, dataPag: '', repete: 'mes', diaRep: r.diaRep, anexos: [], quem: r.quem });
    r.seguinteId = n.id; return n;
  },
  // já há um registo automático parecido? (mesmo valor, até 5 dias de diferença)
  parecido(v) { const L = this.linhas(somarDias(v.data, -5), somarDias(v.data, 5)); return L.find(x => x.auto && x.tipo === v.tipo && Math.abs(x.valor - v.valor) < 0.01); },
  porReceberClientes() { return soma(this.negocios(), m => MODULOS[m].resumo(hoje(), hoje()).porReceber); },
  porCategoria(L, tipo) {
    const r = {}; for (const x of L) if (x.tipo === tipo && x.estado === 'Pago') r[x.categoria] = (r[x.categoria] || 0) + x.valor;
    return Object.entries(r).map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor);
  },
  porNegocio(L) {
    const r = {}; for (const x of L) { if (x.estado !== 'Pago') continue; const k = x.neg || 'g'; r[k] = r[k] || { ent: 0, sai: 0 }; r[k][x.tipo === 'Entrada' ? 'ent' : 'sai'] += x.valor; }
    return r;
  },
  mesesEntre(de, ate) { const m = []; for (let ym = de.slice(0, 7); ym <= ate.slice(0, 7); ym = mesDe(somarDias(fimMes(ym), 1))) m.push(ym); return m; },
  corNeg: m => COR_NEG[m] || '#6b7280',
  etqNegocio(m) { return m ? etqNeg(m) : '<span class="etq cinza">Geral</span>'; },
};

/* ---------- ficheiros: ver e descarregar ---------- */
async function finBaixar(a) {
  try {
    const u = await anexos.url(a), l = document.createElement('a');
    l.href = u; l.download = a.nome; document.body.appendChild(l); l.click(); l.remove();
  } catch (e) { toast(e.message); }
}
const finTam = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
function finFicheiros(reg, tab) {
  return (reg.anexos || []).map((a, i) => `<span class="fin-fich"><button type="button" class="btn peq" data-acc="fin-ver" data-t="${tab}" data-id="${reg.id}" data-i="${i}" title="Abrir ${esc(a.nome)}">${ic('anexo', 13)}<span class="fin-nome">${esc(a.nome)}</span></button><button type="button" class="icone-btn" data-acc="fin-baixar" data-t="${tab}" data-id="${reg.id}" data-i="${i}" title="Descarregar (${finTam(a.tam)})">${ic('descarregar', 15)}</button></span>`).join('');
}
Object.assign(ACC, {
  'fin-ver': d => { const r = porId(d.t, d.id); if (r?.anexos?.length) verAnexos(r.anexos, +d.i || 0); },
  'fin-baixar': d => { const r = porId(d.t, d.id), a = r?.anexos?.[+d.i]; if (a) finBaixar(a); },
  'novo-finmov': d => FORMS.finmov(undefined, d.tipo),
  'novo-findoc': () => FORMS.findoc(),
  'fin-pagar': d => {
    const tab = d.t || 'finmov'; if (!['finmov', 'cdeposito', ...Object.values(FIN_TAB).map(x => x.sai)].includes(tab)) return;
    const r = porId(tab, d.id); if (!r) return;
    abrirForm({ titulo: r.tipo === 'Entrada' ? 'Marcar como recebido' : 'Marcar como pago', valores: { data: hoje(), metodo: METODOS.includes(r.metodo) ? r.metodo : 'Transferência' },
      campos: [{ n: 'data', l: r.tipo === 'Entrada' ? 'Data do recebimento' : 'Data do pagamento', t: 'date', req: 1 }, { n: 'metodo', l: 'Método', t: 'select', opts: METODOS }],
      guardar(v) {
        if (tab !== 'finmov') { r.credPago = v.data; r.credMetodo = v.metodo; auditar('Compra a crédito paga', `${r.descricao || r.fornecedor || ''} — ${fmtMT(r.valor ?? r.total)}`); return; }
        r.estado = 'Pago'; r.dataPag = v.data; r.metodo = v.metodo;
        auditar(r.tipo === 'Entrada' ? 'Movimento financeiro recebido' : 'Movimento financeiro pago', `${r.descricao} — ${fmtMT(r.valor)}`);
        const n = fin.criarSeguinte(r, r.vencimento || r.data);
        if (n) setTimeout(() => toast(`Criada a conta do mês seguinte: vence a ${fmtData(n.vencimento)}`), 50);
      } });
  },
  'fin-pendentes': () => { filtros['g-finmov'] = { estado: 'Pendente' }; rota.pag === 'finmov' ? redesenhar() : ir('#/g/finmov'); },
  'fin-csv': () => {   // números sem formatação, para somar no Excel
    const num = v => arred(v).toFixed(2).replace('.', ','), cel = c => `"${String(c ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
    const L = [...fin.filtrados().L].reverse(), cab = ['Data', 'Tipo', 'Categoria', 'Descrição', 'Cliente / fornecedor', 'Nº documento', 'Negócio', 'Método', 'Estado', 'Vencimento', 'Entrada', 'Saída'];
    const csv = '\ufeff' + [cab.map(cel).join(';'), ...L.map(x => [...[fmtData(x.data), x.tipo, x.categoria, x.descricao, x.parte, x.referencia, fin.nomeNegocio(x.neg), x.metodo, x.estado, x.vencimento ? fmtData(x.vencimento) : ''].map(cel), x.tipo === 'Entrada' ? num(x.valor) : '', x.tipo === 'Saída' ? num(x.valor) : ''].join(';'))].join('\r\n');
    return guardarFicheiro(csv, `movimentos-financeiros-${hoje()}.csv`);
  },
});

/* ---------- formulários ---------- */
document.addEventListener('change', e => {   // as categorias mudam com o tipo (entrada / saída)
  if (e.target.name !== 'tipo' || !e.target.closest('#f-modal')) return;
  const dl = document.querySelector('#f-modal #dl-categoria'); if (!dl || !e.target.closest('#f-modal').elements.vencimento) return;
  dl.innerHTML = (e.target.value === 'Entrada' ? FIN_CAT_ENT : FIN_CAT_SAI).map(x => `<option value="${esc(x)}">`).join('');
});
FORMS.finmov = (reg, tipoInicial) => {
  const tipo = reg?.tipo || tipoInicial || 'Saída';
  const avisoNeg = `<div class="alerta c-azul">${ic('info', 15)}<span>Pagamentos de clientes, salários, combustível, manutenção e outras despesas já lançadas nos negócios <b>aparecem aqui sozinhos</b> — não os lance outra vez.</span></div>`;
  abrirForm({ titulo: reg ? 'Editar movimento' : 'Novo movimento financeiro', largo: true,
    valores: reg || { data: hoje(), tipo, estado: 'Pago', metodo: METODOS[0], negocio: '' },
    campos: [
      ...(reg ? [] : [{ html: avisoNeg }]),
      { n: 'tipo', l: 'Tipo', t: 'select', opts: ['Entrada', 'Saída'], req: 1 },
      { n: 'data', l: 'Data', t: 'date', req: 1 },
      { n: 'categoria', l: 'Categoria', req: 1, lista: tipo === 'Entrada' ? FIN_CAT_ENT : FIN_CAT_SAI, ph: 'Escolha ou escreva' },
      { n: 'valor', l: 'Valor (MZN)', t: 'number', step: '0.01', min: 0.01, req: 1 },
      { n: 'descricao', l: 'Descrição', req: 1, cheio: 1, ph: 'Ex.: Renda do escritório' },
      { n: 'parte', l: 'Cliente / fornecedor', ph: 'Quem pagou ou a quem se pagou' },
      { n: 'referencia', l: 'Nº do documento', ph: 'Ex.: FT 2026/118' },
      { n: 'negocio', l: 'Pertence a', t: 'select', opts: [['', 'Geral (grupo)'], ...fin.negocios().map(m => [m, nomeNeg(m)])], ajuda: 'Só para separar no financeiro. Para contar no lucro do negócio, lance em Despesas do negócio.' },
      { n: 'metodo', l: 'Método', t: 'select', opts: METODOS },
      { n: 'estado', l: 'Estado', t: 'select', opts: [['Pago', 'Pago / recebido'], ['Pendente', 'Por pagar / por receber']] },
      { n: 'vencimento', l: 'Vencimento', t: 'date', ajuda: 'Só para o que ainda está por pagar ou receber' },
      { n: 'repete', l: 'Repete-se?', t: 'select', opts: [['', 'Não'], ['mes', 'Todos os meses']], ajuda: 'Renda, internet, seguro… Ao marcar como pago, o programa cria a conta do mês seguinte.' },
      { html: campoAnexos(reg?.anexos, 'Ficheiros (factura, recibo, comprovativo…)', true) },
    ],
    guardar(v) {
      if (!(v.valor > 0)) return 'O valor tem de ser maior que zero.';
      if (v.estado === 'Pendente' && v.vencimento && v.vencimento < v.data) return 'O vencimento não pode ser antes da data.';
      if (!reg && v.estado === 'Pago') {
        const p = fin.parecido(v);
        if (p && !confirm(`Já existe um movimento igual, registado no negócio:\n\n${fmtData(p.data)} — ${p.descricao} — ${fmtMT(p.valor)}\n\nGuardar este também?`)) return 'Não foi guardado: já existe um movimento igual.';
      }
      const venc = v.vencimento || reg?.vencimento || v.data;
      if (v.estado === 'Pago') { v.vencimento = ''; v.dataPag = reg?.dataPag && reg.data === v.data ? reg.dataPag : v.data; } else v.dataPag = '';
      if (reg && reg.repete !== v.repete) reg.diaRep = null;
      const r = reg ? actualizar('finmov', reg.id, v) : inserir('finmov', Object.assign(v, { quem: eu().nome }));
      const n = fin.criarSeguinte(r, venc);
      if (n) setTimeout(() => toast(`Criada a conta do mês seguinte: vence a ${fmtData(n.vencimento)}`), 50);
      auditar('Movimento financeiro', `${v.tipo} ${fmtMT(v.valor)} — ${v.descricao}`);
    } });
};
FORMS.findoc = reg => {
  abrirForm({ titulo: reg ? 'Editar documento' : 'Novo documento financeiro', largo: true,
    valores: reg || { data: hoje(), categoria: FIN_CAT_DOC[0] },
    campos: [
      { n: 'titulo', l: 'Título', req: 1, cheio: 1, ph: 'Ex.: Extracto BCI — Novembro 2026' },
      { n: 'categoria', l: 'Pasta / categoria', t: 'select', opts: FIN_CAT_DOC },
      { n: 'data', l: 'Data do documento', t: 'date', req: 1 },
      { n: 'referencia', l: 'Nº / entidade', ph: 'Ex.: BCI, AT, fornecedor…' },
      { n: 'nota', l: 'Nota', t: 'textarea', cheio: 1 },
      { html: campoAnexos(reg?.anexos, 'Ficheiros (PDF, fotos, Word, Excel, CSV…)', true) },
    ],
    guardar(v) {
      if (!v.anexos?.length) return 'Anexe pelo menos um ficheiro.';
      if (reg) actualizar('findoc', reg.id, v); else { v.quem = eu().nome; inserir('findoc', v); }
      auditar('Documento financeiro', v.titulo);
    } });
};

/* ---------- Painel ---------- */
PG.fin = () => {
  const P = 'g-fin', per = periodoSel(P, 'mes'), { de, ate } = per;
  const L = fin.linhas(de, ate), T = fin.totais(L), t = hoje();
  const meses = ultimosMeses(6), serie = meses.map(ym => fin.totais(fin.linhas(ym + '-01', fimMes(ym))));
  const pend = fin.pendentes(), aReceber = pend.filter(x => x.tipo === 'Entrada'), aPagar = pend.filter(x => x.tipo === 'Saída');
  const vencidos = pend.filter(x => x.vencimento && x.vencimento < t);
  const cats = fin.porCategoria(L, 'Saída'), nSaiOutras = cats.slice(7);
  const itensCat = cats.slice(0, 7).concat(nSaiOutras.length ? [{ nome: 'Outras categorias', valor: soma(nSaiOutras, x => x.valor) }] : []);
  const pn = fin.porNegocio(L), partes = Object.entries(pn).map(([k, v]) => ({ nome: fin.nomeNegocio(k === 'g' ? '' : k), valor: arred(v.ent, 0), cor: k === 'g' ? '#8b94a3' : fin.corNeg(k) })).filter(x => x.valor > 0);
  const linhaPend = x => `<div class="linha-pend"><div><b>${esc(x.parte || x.descricao)}</b><div class="l2">${esc(x.descricao)}${x.vencimento ? ' · vence ' + fmtData(x.vencimento) : x.auto ? ' · a crédito desde ' + fmtData(x.data) : ''}</div></div><div class="pend-dir"><div><b>${fmtMT(x.valor)}</b>${x.vencimento && x.vencimento < t ? '<div>' + etq('Vencido') + '</div>' : ''}</div>${finBtnPagar(x)}</div></div>`;
  const verPend = btn('Ver todas', 'fin-pendentes', '', 'peq');
  const docs = pode('g', 'findoc') ? [...db.findoc].sort((a, b) => (b.criado || '').localeCompare(a.criado || '')).slice(0, 5) : [];
  return cabecalho('Departamento financeiro', `${per.nome} (${fmtData(de)} a ${fmtData(ate)})`,
      `<div class="filtros" style="padding:0;border:0">${per.html}</div>` + btn(ic('mais', 16) + 'Nova entrada', 'novo-finmov', 'data-tipo="Entrada"') + btnPri('Nova saída', 'novo-finmov', 'data-tipo="Saída"'))
    + `<div class="grelha g4">
      ${kpi('Entradas', fmtCurto(T.ent), fmtMT(T.ent) + ' recebidos', 'receita', 'verde')}
      ${kpi('Saídas', fmtCurto(T.sai), fmtMT(T.sai) + ' pagos', 'dinheiro', 'ambar')}
      ${kpi('Saldo do período', fmtCurto(T.saldo), 'Entradas − saídas', 'tendencia', T.saldo >= 0 ? 'verde' : 'vermelho', T.saldo >= 0 ? 't-verde' : 't-vermelho')}
      ${kpi('A pagar', fmtCurto(soma(aPagar, x => x.valor)), aPagar.length + ' conta(s)' + (vencidos.filter(x => x.tipo === 'Saída').length ? ' · ' + vencidos.filter(x => x.tipo === 'Saída').length + ' vencida(s)' : ''), 'relogio', vencidos.some(x => x.tipo === 'Saída') ? 'vermelho' : 'roxo')}
    </div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Entradas e saídas', 'Últimos 6 meses', grafBarras({ labels: meses.map(fmtMes), series: [{ nome: 'Entradas', cor: '#1a7f4b', valores: serie.map(x => x.ent) }, { nome: 'Saídas', cor: '#e08a00', valores: serie.map(x => x.sai) }] }))}
      ${painel('Para onde vai o dinheiro', 'Saídas por categoria — ' + per.nome.toLowerCase(), barrasLista(itensCat))}
    </div>
    <div class="grelha mt g2">
      ${painel('A receber', `${fmtMT(soma(aReceber, x => x.valor))} lançados aqui · clientes dos negócios: ${fmtMT(fin.porReceberClientes())}`, aReceber.slice(0, 6).map(linhaPend).join('') || '<div class="t-suave">Nada por receber lançado aqui.</div>', aReceber.length ? verPend : '')}
      ${painel('A pagar', 'Contas lançadas aqui e compras a crédito dos negócios', aPagar.slice(0, 6).map(linhaPend).join('') || '<div class="t-suave">Nada por pagar.</div>', aPagar.length ? verPend : '')}
    </div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Últimos movimentos', per.nome, tabelaMov(L.slice(0, 8), false), `<a class="btn peq" href="#/g/finmov">Ver todos</a>`, true)}
      ${painel('Entradas por negócio', per.nome.toLowerCase(), grafDonut(partes, fmtCurto(T.ent), 'MZN'))}
    </div>
    ${docs.length || pode('g', 'findoc') ? `<div class="mt">${painel('Últimos documentos', 'Arquivo financeiro', docs.map(d => `<div class="linha-pend"><div><b>${esc(d.titulo)}</b><div class="l2">${esc(d.categoria)} · ${fmtData(d.data)}</div></div><div>${finFicheiros(d, 'findoc')}</div></div>`).join('') || '<div class="t-suave">Ainda não há documentos.</div>', `<a class="btn peq" href="#/g/findoc">Abrir documentos</a>`)}</div>` : ''}`;
};

/* ---------- Movimentos ---------- */
function finBtnPagar(x) {
  return x.estado === 'Pendente' ? `<button class="btn peq" data-acc="fin-pagar" data-t="${x.tab}" data-id="${x.id}">${x.tipo === 'Entrada' ? 'Recebido' : 'Pago'}</button>` : '';
}
function tabelaMov(L, comAccoes) {
  return `<div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Tipo</th><th>Descrição</th><th>Negócio</th><th>Método</th><th>Estado</th><th class="num">Valor</th>${comAccoes ? '<th></th>' : ''}</tr></thead><tbody>
    ${L.map(x => `<tr><td>${fmtData(x.data)}</td><td>${finEtq(x.tipo)}</td><td>${esc(x.descricao)}<div class="l2">${esc([x.categoria, x.parte, x.referencia].filter(Boolean).join(' · '))}${x.auto ? ' · registado no negócio' : x.repete === 'mes' ? ' · todos os meses' : ''}</div></td><td>${fin.etqNegocio(x.neg)}</td><td>${esc(x.metodo)}</td><td>${etq(x.estado)}${x.estado === 'Pendente' && x.vencimento ? `<div class="l2">vence ${fmtData(x.vencimento)}</div>` : ''}</td><td class="num"><b class="${x.tipo === 'Entrada' ? 't-verde' : ''}">${x.tipo === 'Entrada' ? '+' : '−'} ${fmtMT(x.valor)}</b></td>${comAccoes ? (x.auto ? `<td class="accoes-linha">${finBtnPagar(x)}${clipAnexos(x.freg, x.ftab)}${pode(...x.href.slice(2).split('/')) ? `<a class="btn peq" href="${x.href}" title="Corrige-se no negócio">Abrir</a>` : ''}</td>` : accLinha('finmov', x.id, finBtnPagar(x) + clipAnexos(x.freg, 'finmov'))) : ''}</tr>`).join('') || `<tr><td colspan="${comAccoes ? 8 : 7}" class="vazio">Sem movimentos no período.</td></tr>`}
    </tbody></table></div>`;
}
fin.filtrados = () => {
  const P = 'g-finmov';
  if (!filtros[P]) filtros[P] = { de: mesDe(hoje()) + '-01' };   // sem data final: o que se lança hoje aparece sempre
  const q = filtro(P, 'q', ''), ft = filtro(P, 'tipo', ''), fn = filtro(P, 'neg', ''), fe = filtro(P, 'estado', ''), fo = filtro(P, 'origem', ''), fc = filtro(P, 'cat', '');
  const de = filtro(P, 'de', '') || '0000-01-01', ate = filtro(P, 'ate', '') || '9999-12-31';
  const todas = fin.linhas(de, ate), cats = [...new Set(todas.map(x => x.categoria).concat(fc || []))].sort((a, b) => a.localeCompare(b, 'pt'));
  const L = todas.filter(x => (!ft || x.tipo === ft) && (!fn || (fn === 'g' ? !x.neg : x.neg === fn)) && (!fe || x.estado === fe) && (!fo || (fo === 'auto' ? x.auto : !x.auto)) && (!fc || x.categoria === fc) && contem([x.descricao, x.categoria, x.parte, x.referencia].join(' '), q));
  return { P, L, cats };
};
PG.finmov = () => {
  const { P, L, cats } = fin.filtrados(), T = fin.totais(L);
  return cabecalho('Movimentos', 'Tudo o que entra e sai do grupo. Os recebimentos, despesas e compras dos negócios entram sozinhos; lance aqui o resto.',
      btn(ic('descarregar', 15) + 'Excel (CSV)', 'fin-csv') + `<a class="btn" href="#/g/finrel">${ic('imprimir', 15)}Extracto</a>` + btn(ic('mais', 16) + 'Nova entrada', 'novo-finmov', 'data-tipo="Entrada"') + btnPri('Nova saída', 'novo-finmov', 'data-tipo="Saída"'))
    + `<div class="grelha g4">${kpi('Entradas', fmtCurto(T.ent), fmtMT(T.ent), 'receita', 'verde')}${kpi('Saídas', fmtCurto(T.sai), fmtMT(T.sai), 'dinheiro', 'ambar')}${kpi('Saldo', fmtCurto(T.saldo), 'Do que está filtrado', 'tendencia', T.saldo >= 0 ? 'verde' : 'vermelho', T.saldo >= 0 ? 't-verde' : 't-vermelho')}${kpi('Movimentos', String(L.length), L.filter(x => x.estado === 'Pendente').length + ' por pagar/receber', 'ficheiro', 'azul')}</div>
    <div class="cartao mt"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar descrição, cliente, nº…')}${selFiltro(P, 'tipo', ['Entrada', 'Saída'], 'Entradas e saídas')}${selFiltro(P, 'cat', cats, 'Todas as categorias')}${selFiltro(P, 'neg', [['g', 'Geral (grupo)'], ...fin.negocios().map(m => [m, nomeNeg(m)])], 'Todos os negócios')}${selFiltro(P, 'estado', [['Pago', 'Pagos / recebidos'], ['Pendente', 'Por pagar / receber']], 'Todos os estados')}${selFiltro(P, 'origem', [['auto', 'Dos negócios'], ['manual', 'Lançados aqui']], 'Qualquer origem')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    ${tabelaMov(L, true)}</div>`;
};

/* ---------- Documentos ---------- */
PG.findoc = () => {
  const P = 'g-findoc', q = filtro(P, 'q', ''), fc = filtro(P, 'cat', '');
  const lista = db.findoc.filter(d => noPeriodo(P, d.data) && (!fc || d.categoria === fc) && contem([d.titulo, d.nota, d.referencia, d.categoria, ...(d.anexos || []).map(a => a.nome)].join(' '), q)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const nFich = soma(db.findoc, d => (d.anexos || []).length), tam = soma(db.findoc, d => soma(d.anexos || [], a => a.tam));
  const porCat = FIN_CAT_DOC.map(c => [c, db.findoc.filter(d => d.categoria === c).length]);
  return cabecalho('Documentos financeiros', 'Facturas, extractos, contratos, impostos… guarde aqui e descarregue quando precisar.', btnPri('Novo documento', 'novo-findoc'))
    + `<div class="grelha g4">${kpi('Documentos', String(db.findoc.length), 'No arquivo', 'ficheiro', 'azul')}${kpi('Ficheiros', String(nFich), finTam(tam), 'anexo', 'roxo')}${kpi('Este mês', String(db.findoc.filter(d => mesDe(d.data) === mesDe(hoje())).length), 'Documentos novos', 'relogio', 'verde')}${kpi('Pastas em uso', String(porCat.filter(x => x[1]).length), FIN_CAT_DOC.length + ' disponíveis', 'camadas', 'ambar')}</div>
    <div class="cartao mt"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar título, nº, nome do ficheiro…')}${selFiltro(P, 'cat', porCat.map(([c, n]) => [c, `${c} (${n})`]), 'Todas as pastas')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Documento</th><th>Pasta</th><th>Ficheiros</th><th>Enviado por</th><th></th></tr></thead><tbody>
    ${lista.map(d => `<tr><td>${fmtData(d.data)}</td><td><b>${esc(d.titulo)}</b><div class="l2">${esc([d.referencia, d.nota].filter(Boolean).join(' · '))}</div></td><td>${etq(d.categoria)}</td><td><div class="fin-fichs">${finFicheiros(d, 'findoc')}</div></td><td>${esc(d.quem || '—')}</td>${accLinha('findoc', d.id)}</tr>`).join('') || '<tr><td colspan="6" class="vazio">Ainda não há documentos. Carregue em "Novo documento" para anexar o primeiro.</td></tr>'}
    </tbody></table></div></div>`;
};

/* ---------- Relatórios ---------- */
PG.finrel = () => {
  const P = 'g-finrel', per = periodoSel(P, 'mes'), { de, ate } = per, E = db.empresa;
  const L = fin.linhas(de, ate), T = fin.totais(L), meses = fin.mesesEntre(de, ate), pn = fin.porNegocio(L), pend = fin.pendentes();
  const catTab = tipo => { const c = fin.porCategoria(L, tipo), tot = soma(c, x => x.valor); return `<table><thead><tr><th>Categoria</th><th class="num">Valor</th><th class="num">%</th></tr></thead><tbody>${c.map(x => `<tr><td>${esc(x.nome)}</td><td class="num">${fmtMT(x.valor)}</td><td class="num">${fmtPct(tot ? x.valor / tot : 0)}</td></tr>`).join('') || '<tr><td colspan="3">Sem movimentos.</td></tr>'}</tbody><tfoot><tr><td>Total</td><td class="num">${fmtMT(tot)}</td><td></td></tr></tfoot></table>`; };
  const ext = [...L].sort((a, b) => a.data.localeCompare(b.data) || String(a.chave).localeCompare(String(b.chave)));
  const corpo = `<p class="t-suave" style="font-size:12.5px">Dinheiro que entrou e saiu no período. O combustível do depósito e o material do armazém contam na data da compra, por isso este saldo pode ser diferente do lucro mostrado nos negócios.</p>
    <h3>Resumo</h3><table><thead><tr><th class="num">Entradas</th><th class="num">Saídas</th><th class="num">Saldo</th></tr></thead><tbody><tr><td class="num">${fmtMT(T.ent)}</td><td class="num">${fmtMT(T.sai)}</td><td class="num"><b>${fmtMT(T.saldo)}</b></td></tr></tbody></table>
    <h3>Por negócio</h3><table><thead><tr><th>Negócio</th><th class="num">Entradas</th><th class="num">Saídas</th><th class="num">Saldo</th></tr></thead><tbody>${Object.entries(pn).map(([k, v]) => `<tr><td>${esc(fin.nomeNegocio(k === 'g' ? '' : k))}</td><td class="num">${fmtMT(v.ent)}</td><td class="num">${fmtMT(v.sai)}</td><td class="num">${fmtMT(v.ent - v.sai)}</td></tr>`).join('') || '<tr><td colspan="4">Sem movimentos.</td></tr>'}</tbody></table>
    ${meses.length > 1 ? `<h3>Mês a mês</h3><table><thead><tr><th>Mês</th><th class="num">Entradas</th><th class="num">Saídas</th><th class="num">Saldo</th></tr></thead><tbody>${meses.map(ym => { const t = fin.totais(L.filter(x => mesDe(x.data) === ym)); return `<tr><td>${fmtMes(ym)}</td><td class="num">${fmtMT(t.ent)}</td><td class="num">${fmtMT(t.sai)}</td><td class="num">${fmtMT(t.saldo)}</td></tr>`; }).join('')}</tbody></table>` : ''}
    <h3>Entradas por categoria</h3>${catTab('Entrada')}
    <h3>Saídas por categoria</h3>${catTab('Saída')}
    <h3>Contas por pagar e por receber (hoje)</h3><table><thead><tr><th>Tipo</th><th>Vencimento</th><th>Quem</th><th>Descrição</th><th class="num">Valor</th></tr></thead><tbody>${pend.map(x => `<tr><td>${x.tipo === 'Entrada' ? 'A receber' : 'A pagar'}</td><td>${x.vencimento ? fmtData(x.vencimento) : '—'}</td><td>${esc(x.parte || '')}</td><td>${esc(x.descricao)}</td><td class="num">${fmtMT(x.valor)}</td></tr>`).join('') || '<tr><td colspan="5">Nada por pagar ou receber.</td></tr>'}</tbody></table>
    <h3>Extracto detalhado</h3><table><thead><tr><th>Data</th><th>Tipo</th><th>Categoria</th><th>Descrição</th><th>Negócio</th><th>Método</th><th>Estado</th><th class="num">Entrada</th><th class="num">Saída</th></tr></thead><tbody>${ext.map(x => `<tr><td>${fmtData(x.data)}</td><td>${x.tipo}</td><td>${esc(x.categoria)}</td><td>${esc(x.descricao)}${x.parte ? ' — ' + esc(x.parte) : ''}</td><td>${esc(fin.nomeNegocio(x.neg))}</td><td>${esc(x.metodo)}</td><td>${x.estado}</td><td class="num">${x.tipo === 'Entrada' ? fmtMT(x.valor) : ''}</td><td class="num">${x.tipo === 'Saída' ? fmtMT(x.valor) : ''}</td></tr>`).join('') || '<tr><td colspan="9">Sem movimentos.</td></tr>'}</tbody><tfoot><tr><td colspan="7">Total (pagos / recebidos)</td><td class="num">${fmtMT(T.ent)}</td><td class="num">${fmtMT(T.sai)}</td></tr></tfoot></table>`;
  return cabecalho('Relatórios financeiros', 'Extracto e resumos para imprimir, guardar em PDF ou abrir no Excel.', btn(ic('descarregar', 15) + 'Excel (CSV)', 'csv') + btn(ic('ficheiro', 15) + 'PDF', 'pdf') + btn(ic('imprimir', 15) + 'Imprimir', 'imprimir', '', 'pri'))
    + `<div class="cartao nao-imprimir" style="margin-bottom:14px"><div class="filtros" style="border:0">${per.html}</div></div>`
    + relatorioHTML('Relatório financeiro', `${per.nome}: ${fmtData(de)} a ${fmtData(ate)}`, corpo, E.nome);
};

/* ---------- alertas na visão geral e pesquisa ---------- */
{
  const _ini = PG.inicio;
  PG.inicio = () => {
    const h = _ini(); if (!pode('g', 'fin')) return h;
    const a = fin.alertas(); if (!a.length) return h;
    return h.replace('<div class="grelha mt', `<div class="mt">${painel('Contas a pagar e a receber', a.length + ' conta(s) vencida(s) ou a vencer em 7 dias', a.slice(0, 5).map(x => `<a class="alerta c-${x.tipo}" href="#/g/finmov" data-acc="fin-pendentes" style="text-decoration:none">${ic('alerta', 16)}<span>${esc(x.txt)}</span></a>`).join('') + (a.length > 5 ? `<div class="t-suave">+ ${a.length - 5} outras</div>` : ''), btn('Ver todas', 'fin-pendentes', '', 'peq'))}</div><div class="grelha mt`);
  };
}
fin.pesquisa = q => [
  ...(pode('g', 'findoc') ? db.findoc.filter(d => contem([d.titulo, d.referencia, ...(d.anexos || []).map(a => a.nome)].join(' '), q)).slice(0, 5).map(d => `<a href="#/g/findoc" data-acc="fin-achar" data-pag="g-findoc" data-q="${esc(d.titulo)}">${esc(d.titulo)}<small>Documento financeiro · ${esc(d.categoria)}</small></a>`) : []),
  ...(pode('g', 'fin') ? db.finmov.filter(x => contem([x.descricao, x.parte, x.referencia].join(' '), q)).slice(-5).reverse().map(x => `<a href="#/g/finmov" data-acc="fin-achar" data-pag="g-finmov" data-q="${esc(x.descricao)}">${esc(x.descricao)}<small>${esc(x.tipo)} · ${fmtMT(x.valor)}${x.parte ? ' · ' + esc(x.parte) : ''}</small></a>`) : []),
];
ACC['fin-achar'] = d => { filtros[d.pag] = { q: d.q }; const r = $('.resultados'); if (r) r.hidden = true; const p = d.pag.slice(2); rota.mod === 'g' && rota.pag === p ? redesenhar() : ir('#/g/' + p); };

/* ---------- demonstração ---------- */
MIGRACOES.push(() => {
  if (!db.demo || db.finDemo || db._sinc || db.finmov.length || !db.users?.length) return false;
  db.finDemo = true;
  const t = hoje(), m0 = mesDe(t), m1 = mesDe(somarDias(m0 + '-01', -1)), quem = db.users[0].nome;
  const mov = o => inserir('finmov', Object.assign({ tipo: 'Saída', metodo: 'Transferência', negocio: '', parte: '', referencia: '', estado: 'Pago', vencimento: '', dataPag: o.estado === 'Pendente' ? '' : o.data, repete: '', anexos: [], quem }, o));
  mov({ data: m1 + '-05', categoria: 'Renda e instalações', descricao: 'Renda do escritório', valor: 35000, parte: 'Imobiliária Macuti, SA' });
  mov({ data: m1 + '-12', categoria: 'Bancos e comissões', descricao: 'Comissões bancárias', valor: 2450, parte: 'BCI' });
  mov({ data: m1 + '-15', tipo: 'Entrada', categoria: 'Capital dos sócios', descricao: 'Reforço de capital', valor: 250000 });
  mov({ data: t, categoria: 'Renda e instalações', descricao: 'Renda do escritório', valor: 35000, parte: 'Imobiliária Macuti, SA', estado: 'Pendente', vencimento: somarDias(t, 5), repete: 'mes' });
  mov({ data: somarDias(t, -20), categoria: 'Seguros', descricao: 'Seguro das instalações', valor: 18600, parte: 'EMOSE', referencia: 'AP 2026/0418', estado: 'Pendente', vencimento: somarDias(t, -2) });
  return true;
});
