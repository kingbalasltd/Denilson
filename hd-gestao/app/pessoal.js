/* HD Gestão — Pessoal: trabalhadores, descontos (alimentação, faltas, vales, dívidas…) e folha de salários.
   Serve os dois negócios: cada trabalhador pertence à fábrica ('f') ou aos transportes ('t');
   nos transportes os motoristas entram na folha automaticamente. */

const TIPOS_DESC = ['Alimentação', 'Falta', 'Vale / adiantamento', 'Dívida / empréstimo', 'Dano ou perda', 'Outro'];
const GRUPO_DESC = { 'Alimentação': 'ali', 'Falta': 'fal', 'Vale / adiantamento': 'val', 'Dívida / empréstimo': 'val', 'Dano ou perda': 'out', 'Outro': 'out' };
const DESC_SAI_DINHEIRO = ['Vale / adiantamento', 'Dívida / empréstimo']; // dinheiro entregue ao trabalhador
const ESTADOS_TRAB = ['Activo', 'Férias', 'Suspenso', 'Inactivo'];
const FUNCOES = {
  f: ['Encarregado de produção', 'Operador de máquina', 'Operador de prensa', 'Ajudante', 'Controlo de qualidade', 'Fiel de armazém', 'Cozinheira', 'Guarda', 'Motorista', 'Administrativo'],
  t: ['Mecânico', 'Ajudante de mecânico', 'Ajudante de camião', 'Escriturária', 'Despachante', 'Guarda', 'Administrativo'],
};
Object.assign(CORES_ETQ, { 'Alimentação': 'azul', 'Falta': 'vermelho', 'Vale / adiantamento': 'ambar', 'Dívida / empréstimo': 'roxo', 'Dano ou perda': 'cinza', 'Outro': 'cinza' });
const diasMes = () => +db.definicoes.diasTrabalho || 26;
const mesAnt = ym => { const [a, m] = ym.split('-').map(Number); return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`; };
const mesSeg = ym => { const [a, m] = ym.split('-').map(Number); return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`; };
const mesLongo = ym => { const [a, m] = ym.split('-'); return ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'][+m - 1] + ' de ' + a; };
const tabDesp = m => m === 't' ? 'vdespesas' : 'despesas';

const pessoal = {
  pessoas(m, todas) {
    const l = db.trabalhadores.filter(t => t.negocio === m).map(t => ({ k: 'T:' + t.id, nome: t.nome, funcao: t.funcao || '', salario: +t.salario || 0, estado: t.estado || 'Activo', reg: t, tab: 'trabalhadores' }));
    if (m === 't') for (const x of db.motoristas) l.push({ k: 'M:' + x.id, nome: x.nome, funcao: 'Motorista', salario: +x.salario || 0, estado: x.estado || 'Activo', reg: x, tab: 'motoristas' });
    return (todas ? l : l.filter(p => p.estado !== 'Inactivo')).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  },
  pessoa(k) {
    const [t, id] = String(k || '').split(':'); const r = porId(t === 'M' ? 'motoristas' : 'trabalhadores', id);
    return r ? { k, nome: r.nome, funcao: t === 'M' ? 'Motorista' : r.funcao || '', salario: +r.salario || 0, reg: r } : null;
  },
  nome(k) { return this.pessoa(k)?.nome || '—'; },
  descontos(m, mes, k) { return db.descontos.filter(d => d.negocio === m && (!mes || d.mes === mes) && (!k || d.pessoa === k)); },
  pago(m, mes, k) { return db.salarios.find(s => s.negocio === m && s.mes === mes && s.pessoa === k); },
  linha(m, mes, p) {
    const ds = this.descontos(m, mes, p.k), g = { ali: 0, fal: 0, val: 0, out: 0 };
    for (const d of ds) g[GRUPO_DESC[d.tipo] || 'out'] += +d.valor || 0;
    const pg = this.pago(m, mes, p.k), base = pg ? pg.base : p.salario, tot = g.ali + g.fal + g.val + g.out;
    const vp = this.viagensPremio(m, mes, p.k), prem = pg ? +pg.premios || 0 : soma(vp, v => +v.premio || 0);
    return { p, ds, g, base, tot, vp, prem, dias: soma(ds.filter(d => d.tipo === 'Falta'), d => +d.dias || 0), liquido: pg ? pg.liquido : Math.max(0, base + prem - tot), excesso: tot > base + prem + 0.001, pg };
  },
  // prémios por viagem (motoristas): entram no salário do mês da viagem
  viagensPremio(m, mes, k) {
    if (m !== 't' || !String(k).startsWith('M:')) return [];
    const id = +String(k).slice(2);
    return db.viagens.filter(v => v.motoristaId === id && v.estado !== 'Cancelada' && +v.premio > 0 && mesDe(v.data) === mes).sort((a, b) => a.data.localeCompare(b.data));
  },
  folha(m, mes) {
    return this.pessoas(m, true).filter(p => p.estado !== 'Inactivo' || this.pago(m, mes, p.k) || this.descontos(m, mes, p.k).length).map(p => this.linha(m, mes, p));
  },
  valorFalta(k, dias) { const p = this.pessoa(k); return p ? Math.round(p.salario / diasMes() * dias * 100) / 100 : 0; },
  usado(m) { return db.trabalhadores.some(t => t.negocio === m) || db.salarios.some(s => s.negocio === m) || db.descontos.some(d => d.negocio === m); },
  alertas(m) {
    if (!verDinheiro() || !this.usado(m)) return [];
    const a = [], mes = mesDe(hoje()), ant = mesAnt(mes);
    const porPagar = mm => this.folha(m, mm).filter(l => !l.pg && l.base > 0);
    const pa = porPagar(ant);
    if (pa.length && db.salarios.some(s => s.negocio === m)) a.push({ tipo: 'vermelho', txt: `Salários de ${fmtMes(ant)} por pagar (${pa.length} trabalhador${pa.length > 1 ? 'es' : ''})`, link: `#/${m}/salarios` });
    if (+hoje().slice(8) >= 25 && porPagar(mes).length) a.push({ tipo: 'azul', txt: `Salários de ${fmtMes(mes)}: pagar até ao fim do mês`, link: `#/${m}/salarios` });
    for (const l of this.folha(m, mes)) if (l.excesso && !l.pg) a.push({ tipo: 'ambar', txt: `${l.p.nome}: descontos de ${fmtMes(mes)} maiores que o salário`, link: `#/${m}/descontos` });
    return a;
  },
};

/* ---------- páginas (iguais nos dois negócios) ---------- */
function paginasPessoal(m) {
  const pref = m + '-pes';
  return {
    pessoal() {
      const P = pref + 'trab', q = filtro(P, 'q', ''), fe = filtro(P, 'estado', ''), mes = mesDe(hoje());
      const todas = pessoal.pessoas(m, true);
      const lista = todas.filter(p => (!fe ? p.estado !== 'Inactivo' : p.estado === fe) && contem([p.nome, p.funcao, p.reg.telefone, p.reg.bi].join(' '), q));
      const act = todas.filter(p => p.estado !== 'Inactivo'), fol = pessoal.folha(m, mes);
      const nMot = act.filter(p => p.tab === 'motoristas').length;
      return cabecalho('Trabalhadores', m === 't' ? 'Motoristas, mecânicos e restante pessoal — salários e descontos de cada um.' : 'Pessoal da fábrica — salários e descontos de cada um.',
        btn(ic('dinheiro', 15) + 'Novo desconto', 'p-novo-desc') + btnPri('Novo trabalhador', 'p-novo-trab'))
        + `<div class="grelha g4">${kpi('Trabalhadores activos', act.length, nMot ? `incluindo ${nMot} motoristas` : `${todas.length - act.length} inactivo(s)`, 'utilizador', 'azul')}
          ${kpi('Salários por mês', fmtCurto(soma(act, p => p.salario)), fmtMT(soma(act, p => p.salario)), 'carteira', 'roxo')}
          ${kpi(`Descontos de ${fmtMes(mes)}`, fmtCurto(soma(fol, l => l.tot)), `${soma(fol, l => l.ds.length)} registo(s)`, 'dinheiro', 'ambar')}
          ${kpi(`Líquido de ${fmtMes(mes)}`, fmtCurto(soma(fol, l => l.liquido)), fol.every(l => l.pg) && fol.length ? 'Pago' : `${fol.filter(l => !l.pg).length} por pagar`, 'ok', 'verde')}</div>
        <div class="cartao mt"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por nome, função, telefone ou BI…')}${selFiltro(P, 'estado', ESTADOS_TRAB, 'Activos')}${limparFiltros(P)}</div>
        <div class="tabela-wrap"><table><thead><tr><th>Trabalhador</th><th>Função</th><th>Contacto</th><th>Admissão</th><th class="num">Salário</th><th class="num">Descontos (${fmtMes(mes)})</th><th class="num">Líquido (${fmtMes(mes)})</th><th>Estado</th><th></th></tr></thead><tbody>
        ${lista.map(p => { const l = pessoal.linha(m, mes, p);
          return `<tr><td><b>${esc(p.nome)}</b><div class="l2">${p.reg.bi ? 'BI ' + esc(p.reg.bi) : ''}</div></td><td>${esc(p.funcao)}</td><td>${esc(p.reg.telefone || '')}</td><td>${fmtData(p.reg.admissao)}</td>
            <td class="num">${fmtMT(p.salario)}</td><td class="num">${l.tot ? `<a href="#/${m}/descontos" data-acc="p-ver-desc" data-k="${p.k}">${fmtMT(l.tot)}</a>` : '<span class="t-suave">—</span>'}${l.excesso ? '<div class="l2 t-vermelho">maior que o salário</div>' : ''}</td>
            <td class="num"><b>${fmtMT(l.liquido)}</b>${l.pg ? '<div class="l2">pago</div>' : ''}</td><td>${etq(p.estado)}</td>
            <td class="accoes-linha">${btn('Desconto', 'p-novo-desc', `data-k="${p.k}"`, 'peq')}<button class="icone-btn" title="Editar" data-acc="editar" data-t="${p.tab}" data-id="${p.reg.id}">${ic('lapis', 15)}</button>${p.tab === 'trabalhadores' ? `<button class="icone-btn" title="Apagar" data-acc="apagar" data-t="trabalhadores" data-id="${p.reg.id}">${ic('lixo', 15)}</button>` : ''}</td></tr>`; }).join('') || `<tr><td colspan="9" class="vazio">Sem trabalhadores. Carregue em <b>Novo trabalhador</b> para começar.</td></tr>`}
        </tbody><tfoot><tr><td colspan="4">Total (${lista.length})</td><td class="num">${fmtMT(soma(lista, p => p.salario))}</td><td colspan="4"></td></tr></tfoot></table></div></div>
        ${m === 't' ? `<p class="t-suave mt" style="font-size:12.5px">Os motoristas são registados em <a href="#/t/motoristas">Motoristas</a> e entram aqui automaticamente.</p>` : ''}`;
    },

    descontos() {
      const P = pref + 'desc';
      if (!filtros[P]) filtros[P] = { mes: mesDe(hoje()) };
      const mes = filtro(P, 'mes', '') || mesDe(hoje()), fk = filtro(P, 'k', ''), ft = filtro(P, 'tipo', '');
      const lista = pessoal.descontos(m, mes).filter(d => (!fk || d.pessoa === fk) && (!ft || d.tipo === ft)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
      const tg = g => soma(lista.filter(d => GRUPO_DESC[d.tipo] === g), d => +d.valor || 0);
      const dias = soma(lista.filter(d => d.tipo === 'Falta'), d => +d.dias || 0);
      return cabecalho('Descontos', 'Alimentação, faltas, vales, dívidas e outros valores a descontar no salário.', btnPri('Novo desconto', 'p-novo-desc'))
        + `<div class="grelha g4">${kpi('Alimentação', fmtCurto(tg('ali')), fmtMT(tg('ali')), 'carrinho', 'azul')}${kpi('Faltas', fmtCurto(tg('fal')), `${fmtQ(dias)} dia(s) · salário ÷ ${diasMes()} × dias`, 'relogio', 'vermelho')}
          ${kpi('Vales e dívidas', fmtCurto(tg('val')), fmtMT(tg('val')), 'carteira', 'ambar')}${kpi('Total do mês', fmtCurto(soma(lista, d => +d.valor || 0)), `${lista.length} desconto(s) em ${fmtMes(mes)}`, 'dinheiro', 'roxo')}</div>
        <div class="cartao mt"><div class="filtros"><input type="month" data-filtro="${P}.mes" value="${esc(mes)}">${selFiltro(P, 'k', pessoal.pessoas(m, true).map(p => [p.k, p.nome]), 'Todos os trabalhadores')}${selFiltro(P, 'tipo', TIPOS_DESC, 'Todos os tipos')}${limparFiltros(P)}</div>
        <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Trabalhador</th><th>Tipo</th><th>Descrição</th><th class="num">Dias</th><th class="num">Valor</th><th>Salário</th><th></th></tr></thead><tbody>
        ${lista.map(d => { const p = pessoal.pessoa(d.pessoa), pg = pessoal.pago(m, d.mes, d.pessoa);
          return `<tr><td>${fmtData(d.data)}</td><td><b>${esc(p?.nome || '—')}</b><div class="l2">${esc(p?.funcao || '')}</div></td><td>${etq(d.tipo)}</td><td>${esc(d.descricao || '')}${d.prestacao ? `<div class="l2">Prestação ${esc(d.prestacao)}</div>` : ''}${d.despesaId ? '<div class="l2">Dinheiro entregue — registado nas despesas</div>' : ''}</td>
            <td class="num">${d.tipo === 'Falta' ? fmtQ(d.dias) : ''}</td><td class="num"><b>${fmtMT(d.valor)}</b></td><td>${pg ? etq('Pago') : etq('Por descontar')}</td>${pg ? '<td></td>' : accLinha('descontos', d.id)}</tr>`; }).join('') || `<tr><td colspan="8" class="vazio">Sem descontos em ${fmtMes(mes)}.</td></tr>`}
        </tbody><tfoot><tr><td colspan="5">Total</td><td class="num">${fmtMT(soma(lista, d => +d.valor || 0))}</td><td colspan="2"></td></tr></tfoot></table></div></div>
        <p class="t-suave mt" style="font-size:12.5px">Faltas: se não indicar o valor, é calculado como salário ÷ ${diasMes()} dias × dias de falta. Depois de pagar o salário do mês, os descontos desse mês ficam fechados.</p>`;
    },

    salarios() {
      const P = pref + 'sal';
      if (!filtros[P]) filtros[P] = { mes: mesDe(hoje()) };
      const mes = filtro(P, 'mes', '') || mesDe(hoje());
      const fol = pessoal.folha(m, mes), porPagar = fol.filter(l => !l.pg && l.base > 0);
      const T = k => soma(fol, l => k(l));
      const N = v => nfMoeda.format(v || 0);
      const corpo = `<table><thead><tr><th>Nº</th><th>Trabalhador</th><th class="num">Salário base</th>${m === 't' ? '<th class="num">Prémios</th>' : ''}<th class="num">Alimentação</th><th class="num">Faltas</th><th class="num">Vales e dívidas</th><th class="num">Outros</th><th class="num">Total descontos</th><th class="num">Líquido</th><th>Estado</th><th class="nao-imprimir"></th></tr></thead><tbody>
        ${fol.map((l, i) => `<tr><td>${i + 1}</td><td><b>${esc(l.p.nome)}</b><div class="l2">${esc(l.p.funcao)}</div>${l.excesso ? '<div class="l2 t-vermelho">descontos maiores que o salário</div>' : ''}</td><td class="num">${N(l.base)}</td>${m === 't' ? `<td class="num">${l.prem ? '+' + N(l.prem) + (l.vp.length ? `<div class="l2">${l.vp.length} viagem(ns)</div>` : '') : '—'}</td>` : ''}
          <td class="num">${l.g.ali ? N(l.g.ali) : '—'}</td><td class="num">${l.g.fal ? N(l.g.fal) + `<div class="l2">${fmtQ(l.dias)} dia(s)</div>` : '—'}</td><td class="num">${l.g.val ? N(l.g.val) : '—'}</td><td class="num">${l.g.out ? N(l.g.out) : '—'}</td>
          <td class="num">${l.tot ? '−' + N(l.tot) : '—'}</td><td class="num"><b>${N(l.liquido)}</b></td><td>${l.pg ? etq('Pago') + `<div class="l2">${fmtData(l.pg.data)} · ${esc(l.pg.metodo || '')}</div>` : etq('Por pagar')}</td>
          <td class="accoes-linha nao-imprimir"><button class="icone-btn" title="Recibo de salário" data-acc="p-recibo" data-k="${l.p.k}" data-mes="${mes}">${ic('ficheiro', 15)}</button>${l.pg ? btn('Anular', 'p-anular', `data-id="${l.pg.id}"`, 'peq') : l.base > 0 ? btn('Pagar', 'p-pagar', `data-k="${l.p.k}" data-mes="${mes}"`, 'peq pri') : ''}</td></tr>`).join('') || `<tr><td colspan="${m === 't' ? 12 : 11}" class="vazio">Sem trabalhadores neste mês.</td></tr>`}
        </tbody><tfoot><tr><td colspan="2">Total (${fol.length} trabalhadores)</td><td class="num">${N(T(l => l.base))}</td>${m === 't' ? `<td class="num">+${N(T(l => l.prem))}</td>` : ''}<td class="num">${N(T(l => l.g.ali))}</td><td class="num">${N(T(l => l.g.fal))}</td><td class="num">${N(T(l => l.g.val))}</td><td class="num">${N(T(l => l.g.out))}</td><td class="num">−${N(T(l => l.tot))}</td><td class="num">${N(T(l => l.liquido))}</td><td colspan="2"></td></tr></tfoot></table>
        <div style="display:flex;justify-content:space-between;margin-top:60px;gap:40px"><div style="border-top:1px solid #333;flex:1;padding-top:6px;text-align:center;font-size:12px">Preparado por</div><div style="border-top:1px solid #333;flex:1;padding-top:6px;text-align:center;font-size:12px">Aprovado por</div></div>`;
      return cabecalho('Folha de salários', m === 't' ? 'Salário base, prémios das viagens, descontos do mês e valor líquido a pagar.' : 'Salário base, descontos do mês e valor líquido a pagar a cada trabalhador.',
        btn(ic('descarregar', 15) + 'Excel (CSV)', 'csv') + btn(ic('imprimir', 15) + 'Imprimir folha', 'imprimir') + (porPagar.length ? btnPri(`Pagar ${porPagar.length === fol.length ? 'todos' : 'os restantes'} (${porPagar.length})`, 'p-pagar', `data-mes="${mes}"`) : ''))
        + `<div class="grelha g4">${kpi('Salários base', fmtCurto(T(l => l.base)), T(l => l.prem) ? `+ ${fmtMT(T(l => l.prem))} em prémios` : fmtMT(T(l => l.base)), 'carteira', 'azul')}${kpi('Descontos', fmtCurto(T(l => l.tot)), `${soma(fol, l => l.ds.length)} registo(s)`, 'dinheiro', 'ambar')}
          ${kpi('Líquido a pagar', fmtCurto(T(l => l.liquido)), fmtMT(T(l => l.liquido)), 'ok', 'verde')}${kpi('Pagos', `${fol.filter(l => l.pg).length} / ${fol.length}`, porPagar.length ? `${porPagar.length} por pagar · ${fmtMT(soma(porPagar, l => l.liquido))}` : 'Mês fechado', 'carteira', 'roxo')}</div>
        <div class="cartao mt nao-imprimir" style="margin-bottom:14px"><div class="filtros" style="border:0"><label class="t-suave" style="font-size:13px">Mês</label><input type="month" data-filtro="${P}.mes" value="${esc(mes)}"></div></div>`
        + relatorioHTML(`Folha de salários — ${mesLongo(mes)}`, nomeNeg(m) + ' · valores em MZN', corpo).replace('class="relatorio"', 'class="relatorio largo"');
    },
  };
}

/* ---------- formulários ---------- */
FORMS.trabalhadores = reg => {
  const m = reg?.negocio || rota.mod;
  abrirForm({ titulo: reg ? 'Editar trabalhador' : 'Novo trabalhador', largo: true, valores: reg || { estado: 'Activo', admissao: hoje() },
    campos: [{ n: 'nome', l: 'Nome completo', req: 1, cheio: 1 }, { n: 'funcao', l: 'Função', req: 1, lista: FUNCOES[m] }, { n: 'salario', l: 'Salário base mensal (MZN)', t: 'number', min: 0, req: 1 },
      { n: 'telefone', l: 'Telefone' }, { n: 'bi', l: 'Nº do BI' }, { n: 'nuit', l: 'NUIT' }, { n: 'inss', l: 'Nº de segurança social (INSS)' },
      { n: 'admissao', l: 'Data de admissão', t: 'date' }, { n: 'estado', l: 'Estado', t: 'select', opts: ESTADOS_TRAB },
      { n: 'endereco', l: 'Endereço', cheio: 1 }, { n: 'notas', l: 'Notas', t: 'textarea', cheio: 1 }],
    guardar(v) { if (reg) actualizar('trabalhadores', reg.id, v); else inserir('trabalhadores', Object.assign(v, { negocio: m })); auditar('Trabalhador', v.nome); setTimeout(() => toast(reg ? 'Trabalhador actualizado' : 'Trabalhador registado'), 50); } });
};

FORMS.descontos = (reg, pre = {}) => {
  const m = reg?.negocio || rota.mod;
  const pess = pessoal.pessoas(m, !!reg).map(p => [p.k, `${p.nome} — ${p.funcao}${p.salario ? ' · ' + fmtMT(p.salario) : ''}`]);
  if (!pess.length) { toast('Registe primeiro um trabalhador.'); return FORMS.trabalhadores(); }
  const v0 = reg || { pessoa: pre.k || '', tipo: pre.tipo || 'Alimentação', data: hoje(), mes: mesDe(hoje()), prestacoes: 1, saiu: true };
  abrirForm({ titulo: reg ? 'Editar desconto' : 'Novo desconto', largo: true, valores: v0,
    campos: [{ n: 'pessoa', l: 'Trabalhador', t: 'select', opts: pess, vazio: 'Escolha o trabalhador…', req: 1, cheio: 1 },
      { n: 'tipo', l: 'Tipo de desconto', t: 'select', opts: TIPOS_DESC, req: 1 }, { n: 'mes', l: 'Descontar no salário de', t: 'month', req: 1 },
      { n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'dias', l: 'Dias de falta', t: 'number', min: 0, step: 0.5 },
      { n: 'valor', l: 'Valor (MZN)', t: 'number', min: 0, ajuda: 'Faltas: deixe vazio para calcular salário ÷ ' + diasMes() + ' × dias' },
      ...(reg ? [] : [{ n: 'prestacoes', l: 'Dividir em prestações (meses)', t: 'number', min: 1, int: 1, ajuda: 'Ex.: dívida de 9 000 em 3 meses = 3 000 por mês' }]),
      { n: 'descricao', l: 'Descrição', cheio: 1, ph: 'Ex.: refeições na cantina, falta sem justificação, vale de 5/12…' },
      ...(reg ? [] : [{ n: 'saiu', l: 'Dinheiro entregue', t: 'checkbox', txt: 'O dinheiro foi entregue agora ao trabalhador — registar também como despesa', cheio: 1 }])],
    guardar(v) {
      const p = pessoal.pessoa(v.pessoa); if (!p) return 'Escolha o trabalhador.';
      if (v.tipo === 'Falta') { if (!(v.dias > 0)) return 'Indique os dias de falta.'; if (!v.valor) v.valor = pessoal.valorFalta(v.pessoa, v.dias); }
      else v.dias = null;
      if (!(v.valor > 0)) return v.tipo === 'Falta' ? 'Este trabalhador não tem salário registado — indique o valor.' : 'Indique o valor a descontar.';
      v.valor = Math.round(v.valor * 100) / 100;
      const n = reg ? 1 : Math.min(Math.max(+v.prestacoes || 1, 1), 24);
      for (let i = 0, mm = v.mes; i < n; i++, mm = mesSeg(mm)) if (pessoal.pago(m, mm, v.pessoa)) return `O salário de ${p.nome} de ${fmtMes(mm)} já foi pago — escolha outro mês ou anule esse pagamento.`;
      if (reg && pessoal.pago(m, reg.mes, reg.pessoa)) return 'Este desconto já foi descontado num salário pago.';
      v.descricao = v.descricao || { 'Alimentação': 'Alimentação', 'Falta': `Falta de ${fmtQ(v.dias)} dia(s)` }[v.tipo] || v.tipo;
      if (reg) {
        actualizar('descontos', reg.id, { pessoa: v.pessoa, tipo: v.tipo, mes: v.mes, data: v.data, dias: v.dias, valor: v.valor, descricao: v.descricao });
        const dp = reg.despesaId && !reg.grupo ? porId(tabDesp(m), reg.despesaId) : null; if (dp) Object.assign(dp, { valor: v.valor, data: v.data });
        auditar('Editou desconto', `${p.nome} — ${v.tipo} ${fmtMT(v.valor)}`); setTimeout(() => toast('Desconto actualizado'), 50); return;
      }
      let desp = null;
      if (v.saiu && DESC_SAI_DINHEIRO.includes(v.tipo)) desp = inserir(tabDesp(m), { data: v.data, categoria: 'Salários', descricao: `${v.tipo === 'Vale / adiantamento' ? 'Vale' : 'Empréstimo'} a ${p.nome} — ${v.descricao}`, valor: v.valor, metodo: 'Numerário', origem: 'PESSOAL' });
      const parte = Math.round(v.valor / n * 100) / 100, grupo = n > 1 ? Date.now() : null;
      for (let i = 0, mm = v.mes; i < n; i++, mm = mesSeg(mm)) {
        const x = inserir('descontos', { negocio: m, pessoa: v.pessoa, tipo: v.tipo, mes: mm, data: i ? mm + '-01' : v.data, dias: v.dias, valor: i === n - 1 ? Math.round((v.valor - parte * (n - 1)) * 100) / 100 : parte, descricao: v.descricao, prestacao: n > 1 ? `${i + 1}/${n}` : null, grupo, despesaId: desp?.id || null });
        if (desp && !i) desp.descontoId = x.id;
      }
      auditar('Novo desconto', `${p.nome} — ${v.tipo} ${fmtMT(v.valor)}${n > 1 ? ` em ${n} prestações` : ''}`);
      setTimeout(() => toast(n > 1 ? `Desconto registado em ${n} prestações de ${fmtMT(parte)}` : 'Desconto registado'), 50);
    } });
  // mostrar só os campos que interessam ao tipo escolhido
  const f = $('#f-modal'), campo = n => f.elements[n]?.closest('.campo');
  const ajustar = () => {
    const t = f.tipo.value;
    if (campo('dias')) campo('dias').style.display = t === 'Falta' ? '' : 'none';
    if (campo('saiu')) campo('saiu').style.display = DESC_SAI_DINHEIRO.includes(t) ? '' : 'none';
    if (campo('prestacoes')) campo('prestacoes').style.display = ['Dívida / empréstimo', 'Vale / adiantamento', 'Dano ou perda'].includes(t) ? '' : 'none';
    const aj = campo('valor')?.querySelector('.ajuda'); if (aj) aj.style.display = t === 'Falta' ? '' : 'none';
  };
  const previsto = () => { if (f.tipo.value === 'Falta' && f.pessoa.value && +f.dias.value > 0) f.valor.placeholder = 'Calculado: ' + fmtMT(pessoal.valorFalta(f.pessoa.value, +f.dias.value)); else f.valor.placeholder = ''; };
  f.addEventListener('change', () => { ajustar(); previsto(); }); f.addEventListener('input', previsto); ajustar(); previsto();
};

/* ---------- pagar, anular, recibo ---------- */
Object.assign(ACC, {
  'p-novo-trab': () => FORMS.trabalhadores(),
  'p-novo-desc': d => FORMS.descontos(null, { k: d.k }),
  'p-ver-desc': d => { filtros[rota.mod + '-pesdesc'] = { mes: mesDe(hoje()), k: d.k }; ir(`#/${rota.mod}/descontos`); },
  'p-pagar': d => {
    const m = rota.mod, mes = d.mes;
    const linhas = pessoal.folha(m, mes).filter(l => !l.pg && l.base > 0 && (!d.k || l.p.k === d.k));
    if (!linhas.length) return toast('Não há salários por pagar neste mês.');
    const total = soma(linhas, l => l.liquido);
    const resumo = `<div class="campo cheio"><table class="itens-enc"><thead><tr><th>Trabalhador</th><th class="num">Base</th>${linhas.some(l => l.prem) ? '<th class="num">Prémios</th>' : ''}<th class="num">Descontos</th><th class="num">Líquido</th></tr></thead><tbody>${linhas.map(l => `<tr><td>${esc(l.p.nome)}</td><td class="num">${fmtMT(l.base)}</td>${linhas.some(l => l.prem) ? `<td class="num">${l.prem ? '+' + fmtMT(l.prem) : '—'}</td>` : ''}<td class="num">${l.tot ? '−' + fmtMT(l.tot) : '—'}</td><td class="num"><b>${fmtMT(l.liquido)}</b></td></tr>`).join('')}</tbody></table>
      <div style="text-align:right;font-size:17px;margin-top:10px">Total a pagar: <b>${fmtMT(total)}</b></div></div>`;
    abrirForm({ titulo: linhas.length === 1 ? `Pagar salário de ${linhas[0].p.nome} — ${fmtMes(mes)}` : `Pagar salários de ${mesLongo(mes)}`, largo: linhas.length > 1, valores: { data: hoje(), metodo: 'Transferência' },
      campos: [{ html: resumo }, { n: 'data', l: 'Data do pagamento', t: 'date', req: 1 }, { n: 'metodo', l: 'Pago por', t: 'select', opts: METODOS }],
      guardar(v) {
        const desp = inserir(tabDesp(m), { data: v.data, categoria: 'Salários', descricao: linhas.length === 1 ? `Salário de ${linhas[0].p.nome} — ${fmtMes(mes)}` : `Salários de ${fmtMes(mes)} — ${linhas.length} trabalhadores`, valor: Math.round(total * 100) / 100, metodo: v.metodo, origem: 'SALARIOS' });
        for (const l of linhas) inserir('salarios', { negocio: m, mes, pessoa: l.p.k, base: l.base, premios: l.prem, descontos: l.tot, liquido: l.liquido, data: v.data, metodo: v.metodo, despesaId: desp.id });
        auditar('Pagou salários', `${fmtMes(mes)} — ${linhas.length} trabalhador(es), ${fmtMT(total)}`);
        setTimeout(() => toast(`Pago: ${fmtMT(total)} — registado nas despesas (Salários)`), 50);
      } });
  },
  'p-anular': d => {
    const s = porId('salarios', d.id); if (!s) return;
    if (!confirm(`Anular o pagamento do salário de ${pessoal.nome(s.pessoa)} (${fmtMes(s.mes)})? A despesa correspondente também é corrigida.`)) return;
    const dp = porId(tabDesp(s.negocio), s.despesaId);
    if (dp) { dp.valor = Math.round((dp.valor - s.liquido) * 100) / 100; if (dp.valor <= 0.01 || !db.salarios.some(x => x.id !== s.id && x.despesaId === s.despesaId)) remover(tabDesp(s.negocio), dp.id); }
    remover('salarios', s.id); auditar('Anulou pagamento de salário', `${pessoal.nome(s.pessoa)} — ${fmtMes(s.mes)}`); guardarDB(); redesenhar(); toast('Pagamento anulado');
  },
  'p-recibo': d => {
    const m = rota.mod, p = pessoal.pessoa(d.k); if (!p) return;
    const l = pessoal.linha(m, d.mes, p), E = db.empresa;
    const corpo = `<div class="relatorio" style="max-width:720px"><div class="rel-cab"><div><h2>Recibo de salário</h2><div class="t-suave">${mesLongo(d.mes)}</div></div><div style="text-align:right"><b>${esc(E.nome)}</b><div class="t-suave" style="font-size:12px">${esc(nomeNeg(m))}<br>${esc([E.nuit && 'NUIT ' + E.nuit, E.telefone, E.cidade].filter(Boolean).join(' · '))}</div></div></div>
      <p><b>Trabalhador:</b> ${esc(p.nome)}<br><b>Função:</b> ${esc(p.funcao)}${p.reg.bi ? ` · <b>BI:</b> ${esc(p.reg.bi)}` : ''}${p.reg.nuit ? ` · <b>NUIT:</b> ${esc(p.reg.nuit)}` : ''}</p>
      <table><thead><tr><th>Descrição</th><th>Data</th><th class="num">Valor</th></tr></thead><tbody>
      <tr><td><b>Salário base</b></td><td></td><td class="num"><b>${fmtMT(l.base)}</b></td></tr>
      ${l.vp.map(v => `<tr><td>Prémio — viagem ${esc(v.numero)} (${esc(v.origem)} → ${esc(v.destino)})</td><td>${fmtData(v.data)}</td><td class="num">+${fmtMT(v.premio)}</td></tr>`).join('')}${l.pg && l.prem && !l.vp.length ? `<tr><td>Prémios das viagens</td><td></td><td class="num">+${fmtMT(l.prem)}</td></tr>` : ''}
      ${l.ds.map(x => `<tr><td>${esc(x.tipo)} — ${esc(x.descricao || '')}${x.prestacao ? ` (prestação ${esc(x.prestacao)})` : ''}${x.tipo === 'Falta' ? ` · ${fmtQ(x.dias)} dia(s)` : ''}</td><td>${fmtData(x.data)}</td><td class="num">−${fmtMT(x.valor)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="2">Total de descontos</td><td class="num">−${fmtMT(l.tot)}</td></tr><tr><td colspan="2" style="font-size:16px">Líquido a receber</td><td class="num" style="font-size:16px">${fmtMT(l.liquido)}</td></tr></tfoot></table>
      <p style="margin-top:14px">${l.pg ? `Pago em ${fmtData(l.pg.data)} por ${esc(l.pg.metodo || '')}.` : 'Ainda por pagar.'}</p>
      <div style="display:flex;justify-content:space-between;margin-top:70px;gap:40px"><div style="border-top:1px solid #333;flex:1;padding-top:6px;text-align:center">A empresa</div><div style="border-top:1px solid #333;flex:1;padding-top:6px;text-align:center">O trabalhador (recebi)</div></div></div>`;
    imprimirHTML(corpo, `Recibo ${p.nome} ${d.mes}`);
  },
});

/* ---------- regras de apagar / editar registos ligados ---------- */
REGRAS_APAGAR.trabalhadores = (reg, modo) => {
  if (modo === 'verificar' && (db.descontos.some(d => d.pessoa === 'T:' + reg.id) || db.salarios.some(s => s.pessoa === 'T:' + reg.id))) return 'Este trabalhador tem descontos ou salários registados — mude o estado para Inactivo em vez de apagar.';
};
REGRAS_APAGAR.descontos = (reg, modo) => {
  if (modo === 'verificar') return pessoal.pago(reg.negocio, reg.mes, reg.pessoa) ? 'Este desconto já entrou num salário pago — anule primeiro o pagamento.' : '';
  if (reg.despesaId && !db.descontos.some(d => d.id !== reg.id && d.despesaId === reg.despesaId)) remover(tabDesp(reg.negocio), reg.despesaId);
};
for (const t of ['despesas', 'vdespesas']) {
  const antes = REGRAS_APAGAR[t];
  REGRAS_APAGAR[t] = (reg, modo) => ['SALARIOS', 'PESSOAL'].includes(reg.origem) && modo === 'verificar' ? 'Esta despesa vem de Pessoal (salários ou vales) — altere-a lá.' : antes?.(reg, modo);
  const form = FORMS[t];
  if (form) FORMS[t] = (reg, ...r) => reg && ['SALARIOS', 'PESSOAL'].includes(reg.origem) ? toast('Esta despesa vem de Pessoal (salários ou vales) — altere-a lá.') : form(reg, ...r);
}

/* ---------- ligar aos dois negócios ---------- */
for (const m of ['f', 't']) {
  const M = MODULOS[m]; if (!M) continue;
  M.tabelas.push(...(m === 'f' ? ['trabalhadores', 'descontos', 'salarios'] : []));
  Object.assign(M.paginas, paginasPessoal(m));
  const g = M.nav.findIndex(([n]) => n === 'Gestão');
  M.nav.splice(g < 0 ? M.nav.length : g, 0, ['Pessoal', [['pessoal', 'Trabalhadores', 'utilizador'], ['descontos', 'Descontos', 'dinheiro'], ['salarios', 'Salários', 'carteira']]]);
  M.acesso.FINANCEIRO = [...(M.acesso.FINANCEIRO || []), 'pessoal', 'descontos', 'salarios'];
  const pesq = M.pesquisa;
  M.pesquisa = q => [...(pesq ? pesq(q) : []), ...(verDinheiro() ? db.trabalhadores.filter(t => t.negocio === m && contem(t.nome + ' ' + (t.funcao || '') + ' ' + (t.bi || ''), q)).map(t => `<a href="#/${m}/pessoal">${esc(t.nome)}<small>Trabalhador · ${esc(t.funcao || '')}</small></a>`) : [])];
  const sinal = M.sinal;
  M.sinal = id => id === 'salarios' && verDinheiro() ? (pessoal.alertas(m).filter(a => a.tipo === 'vermelho').length || '') : sinal ? sinal(id) : '';
}
{ const a = calc.alertas.bind(calc); calc.alertas = () => [...a(), ...pessoal.alertas('f')]; }
{ const a = calcT.alertas.bind(calcT); calcT.alertas = () => [...a(), ...pessoal.alertas('t')]; }

/* ---------- dados de demonstração (também para quem já tem a demo aberta) ---------- */
MIGRACOES.push(() => {
  if (!db.demo || db.pessoalDemo) return false;
  db.pessoalDemo = true;
  const mes = mesDe(hoje()), ant = mesAnt(mes), d = (mm, dia) => `${mm}-${String(dia).padStart(2, '0')}`;
  const T = (negocio, nome, funcao, salario, bi, tel, adm) => inserir('trabalhadores', { negocio, nome, funcao, salario, bi, telefone: tel, admissao: adm, estado: 'Activo' });
  const f = [
    T('f', 'Joaquim Mabunda', 'Encarregado de produção', 16000, '070100234567B', '84 310 2211', '2021-03-01'), T('f', 'Fernando Cossa', 'Operador de máquina', 9800, '070100455821C', '86 221 4410', '2022-01-10'),
    T('f', 'Alberto Nhantumbo', 'Operador de máquina', 9800, '070100398712A', '84 655 0182', '2022-06-01'), T('f', 'Celestino Muianga', 'Operador de prensa', 10000, '070100511209D', '87 401 3329', '2021-09-15'),
    T('f', 'Luísa Zandamela', 'Controlo de qualidade', 9500, '070100622310B', '84 990 2034', '2023-02-01'), T('f', 'Abílio Sitoe', 'Ajudante', 6800, '070100733421E', '85 302 1187', '2023-04-03'),
    T('f', 'Manuel Chongo', 'Ajudante', 6800, '070100844532F', '84 118 7765', '2023-08-01'), T('f', 'Jacinto Macuácua', 'Ajudante', 6800, '070100955643A', '86 770 2290', '2024-01-08'),
    T('f', 'Teresa Mondlane', 'Cozinheira', 7000, '070101066754B', '84 502 6631', '2022-03-01'), T('f', 'Domingos Langa', 'Guarda', 7000, '070101177865C', '87 223 5480', '2021-03-01'),
    T('f', 'Ernesto Mavie', 'Fiel de armazém', 9000, '070101288976D', '84 873 1102', '2022-11-14')];
  const t = [T('t', 'Rui Bila', 'Mecânico', 15000, '070101399087E', '84 640 3321', '2021-05-03'), T('t', 'Hélio Macamo', 'Ajudante de mecânico', 8000, '070101400198F', '86 551 2087', '2023-07-01'),
    T('t', 'Sónia Chiziane', 'Escriturária', 10000, '070101511209A', '84 229 8813', '2022-02-01'), T('t', 'Paulo Mussa', 'Guarda', 5000, '070101622310B', '87 330 4471', '2024-03-01')];
  const k = x => 'T:' + x.id, mot = db.motoristas.map(x => 'M:' + x.id);
  const D = (negocio, pessoa, tipo, mm, data, valor, descricao, extra = {}) => inserir('descontos', Object.assign({ negocio, pessoa, tipo, mes: mm, data, valor, descricao, dias: null }, extra));
  const vale = (negocio, pessoa, tipo, mm, data, valor, descricao, extra = {}) => { const dp = inserir(tabDesp(negocio), { data, categoria: 'Salários', descricao: `${tipo === 'Vale / adiantamento' ? 'Vale' : 'Empréstimo'} a ${pessoal.nome(pessoa)} — ${descricao}`, valor: extra.total || valor, metodo: 'Numerário', origem: 'PESSOAL' }); delete extra.total; return D(negocio, pessoa, tipo, mm, data, valor, descricao, Object.assign({ despesaId: dp.id }, extra)); };
  const hojeDia = +hoje().slice(8), recente = n => d(mes, Math.max(1, Math.min(hojeDia, n)));
  for (const [mm, quinzena] of [[ant, false], [mes, true]]) for (const x of [f[1], f[2], f[3], f[5], f[6], f[7], f[10]]) D('f', k(x), 'Alimentação', mm, quinzena ? recente(8) : d(mm, 25), quinzena ? 600 : 1200, quinzena ? 'Refeições na cantina — 1ª quinzena' : 'Refeições na cantina');
  for (const x of [t[1], t[3]]) for (const mm of [ant, mes]) D('t', k(x), 'Alimentação', mm, mm === mes ? recente(8) : d(mm, 25), mm === mes ? 500 : 1000, 'Refeições na oficina');
  const falta = (neg, x, mm, data, dias, desc) => D(neg, x, 'Falta', mm, data, pessoal.valorFalta(x, dias), desc, { dias });
  falta('f', k(f[5]), ant, d(ant, 14), 2, 'Faltou sem justificação'); falta('f', k(f[6]), ant, d(ant, 21), 1, 'Falta sem justificação'); falta('f', k(f[7]), mes, recente(4), 1, 'Falta sem justificação');
  falta('t', k(t[1]), ant, d(ant, 18), 1, 'Falta sem justificação'); if (mot[2]) falta('t', mot[2], mes, recente(3), 1, 'Não se apresentou para a viagem');
  vale('f', k(f[1]), 'Vale / adiantamento', ant, d(ant, 12), 3000, 'Adiantamento para despesas de saúde');
  vale('f', k(f[2]), 'Vale / adiantamento', mes, recente(6), 2500, 'Vale');
  if (mot[0]) vale('t', mot[0], 'Vale / adiantamento', mes, recente(5), 4000, 'Adiantamento de salário');
  const g = Date.now(), emp = vale('f', k(f[3]), 'Dívida / empréstimo', ant, d(ant, 5), 3000, 'Empréstimo para material de construção', { prestacao: '1/3', grupo: g, total: 9000 });
  D('f', k(f[3]), 'Dívida / empréstimo', mes, d(mes, 1), 3000, 'Empréstimo para material de construção', { prestacao: '2/3', grupo: g, despesaId: emp.despesaId });
  D('f', k(f[3]), 'Dívida / empréstimo', mesSeg(mes), d(mesSeg(mes), 1), 3000, 'Empréstimo para material de construção', { prestacao: '3/3', grupo: g, despesaId: emp.despesaId });
  D('f', k(f[6]), 'Dano ou perda', mes, recente(7), 1500, 'Molde de bloco danificado por descuido');
  if (mot[1]) D('t', mot[1], 'Outro', mes, recente(2), 2000, 'Multa de trânsito (excesso de velocidade) paga pela empresa');
  // os meses que a demo já tinha com despesas de salários ficam pagos, ligados a essas despesas
  for (const neg of ['f', 't']) for (const mm of [...new Set(db[tabDesp(neg)].filter(x => x.categoria === 'Salários' && !x.origem).map(x => mesDe(x.data)))].sort()) {
    const antigas = db[tabDesp(neg)].filter(x => x.categoria === 'Salários' && !x.origem && mesDe(x.data) === mm);
    if (!antigas.length) continue;
    const linhas = pessoal.folha(neg, mm).filter(l => l.base > 0), tot = soma(linhas, l => l.liquido);
    const dp = antigas[0]; Object.assign(dp, { valor: Math.round(tot * 100) / 100, descricao: `Salários de ${fmtMes(mm)} — ${linhas.length} trabalhadores`, origem: 'SALARIOS', metodo: 'Transferência' });
    for (const x of antigas.slice(1)) remover(tabDesp(neg), x.id);
    for (const l of linhas) inserir('salarios', { negocio: neg, mes: mm, pessoa: l.p.k, base: l.base, premios: l.prem, descontos: l.tot, liquido: l.liquido, data: dp.data, metodo: 'Transferência', despesaId: dp.id });
  }
  return true;
});

/* demonstração: prémios dos motoristas nas viagens do mês corrente (meses já pagos não mexem) */
MIGRACOES.push(() => {
  if (!db.demo || db.premioDemo || !db.viagens?.length) return false;
  db.premioDemo = true;
  let s = 11; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (const v of db.viagens) {
    if (v.estado === 'Cancelada' || !v.motoristaId || mesDe(v.data) < mesDe(hoje()) || pessoal.pago('t', mesDe(v.data), 'M:' + v.motoristaId) || r() < 0.3) continue;
    v.premio = Math.max(500, Math.round((+v.distancia || 300) * 2.5 / 250) * 250);
  }
  return true;
});
