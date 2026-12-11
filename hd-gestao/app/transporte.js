/* HD Gestão — módulo Transportes e frota (refeito a partir do TransLog MZ: mesmo esquema de dados e ecrãs) */
'use strict';
const PT = {};

const TIPOS_VEIC = ['Camião', 'Camião basculante', 'Tractor + semi-reboque', 'Camião-cisterna', 'Camião-grua', 'Carrinha', 'Ligeiro', 'Autocarro', 'Mota', 'Reboque'];
// máquinas e equipamentos: medem-se em horas de trabalho (horímetro), não em km
const TIPOS_MAQ = ['Empilhadora', 'Pá carregadora', 'Retroescavadora', 'Escavadora', 'Bulldozer', 'Motoniveladora', 'Cilindro compactador', 'Grua', 'Betoneira', 'Dumper', 'Tractor agrícola', 'Gerador', 'Compressor', 'Bomba de água'];
const TODOS_TIPOS = [...TIPOS_VEIC, ...TIPOS_MAQ];
const porHoras = v => v ? (v.medidor ? v.medidor === 'horas' : TIPOS_MAQ.includes(v.tipo)) : false;
const unid = v => porHoras(v) ? 'h' : 'km';
const fmtLeit = (v, n = v?.km) => n == null || n === '' ? '—' : `${fmtQ(n)} ${unid(v)}`;
const unidCons = v => porHoras(v) ? 'L/h' : 'L/100 km';
const fmtCons = (v, c) => c ? `${fmtQ(arred(c, 1))} ${unidCons(v)}` : '—';
const COMBUST = ['Diesel', 'Gasolina', 'Gás', 'Eléctrico'];
const ESTADOS_VEIC = ['Disponível', 'Em viagem', 'Em manutenção', 'Inactivo'];
const ESTADOS_MOT = ['Activo', 'Férias', 'Suspenso', 'Inactivo'];
const ESTADOS_VIAGEM = ['Planeada', 'Em andamento', 'Concluída', 'Cancelada'];
const CATEG_DESP_T = ['Combustível', 'Portagens', 'Alimentação e ajudas de custo', 'Manutenção', 'Pneus', 'Seguros', 'Salários', 'Licenças e taxas', 'Multas', 'Carga e descarga', 'Lavagem', 'Parqueamento', 'Outros'];
const TIPOS_DOC = {
  Veículo: ['Livrete', 'Seguro', 'Inspecção periódica', 'Licença de transporte (INATRO)', 'Taxa de radiodifusão', 'Manifesto'],
  Motorista: ['Carta de condução', 'BI', 'Certificado médico', 'Contrato de trabalho'],
  Empresa: ['Alvará de transportador', 'Licença de actividade', 'Certidão de quitação (AT)', 'Seguro de carga'],
};

const nomeVeic = id => porId('veiculos', id)?.matricula || '—';
const descVeic = v => v ? `${v.matricula} (${v.marca} ${v.modelo})` : '—';
const nomeMot = id => porId('motoristas', id)?.nome || '—';
// quem abasteceu: um motorista ou um trabalhador (ex.: operador de máquina)
const nomeQuem = a => a?.trabalhadorId ? (porId('trabalhadores', a.trabalhadorId)?.nome || '—') : nomeMot(a?.motoristaId);
const optQuem = (todos) => [
  ...db.motoristas.filter(m => todos || m.estado === 'Activo').map(m => ['M:' + m.id, `${m.nome} — motorista`]),
  ...(db.trabalhadores || []).filter(t => todos || (t.estado || 'Activo') === 'Activo').map(t => ['T:' + t.id, `${t.nome} — ${t.funcao || 'trabalhador'}`])
].sort((a, b) => a[1].localeCompare(b[1]));
const rotaTxt = v => `${esc(v.origem)} → ${esc(v.destino)}`;

/* ---------- cálculos ---------- */
const calcT = {
  despViagem(id) { const v = porId('viagens', id); return soma(db.vdespesas.filter(d => d.viagemId === id), d => d.valor) + this.premio(v); },
  premio(v) { return v && v.estado !== 'Cancelada' ? +v.premio || 0 : 0; },
  receitaDaViagem(v) { return db.receitas.find(r => r.viagemId === v.id); },
  lucroViagem(v) { const rec = v.estado === 'Cancelada' ? 0 : v.preco; return rec - this.despViagem(v.id); },
  kmViagem(v) { return v.kmFinal != null && v.kmInicial != null && v.kmFinal >= v.kmInicial ? v.kmFinal - v.kmInicial : null; },
  pagoReceita(r) { return soma(db.recebimentos.filter(p => p.receitaId === r.id), p => p.valor); },
  estadoReceita(r) { const p = this.pagoReceita(r); if (p <= 0.009) return 'Pendente'; return p + 0.01 >= r.valor ? 'Pago' : 'Parcial'; },
  porReceber() { return soma(db.receitas, r => Math.max(0, r.valor - this.pagoReceita(r))); },
  receitasPeriodo(de, ate) { return soma(db.receitas.filter(r => r.data >= de && r.data <= ate), r => r.valor); },
  despesasPeriodo(de, ate, f) { return soma(db.vdespesas.filter(d => d.data >= de && d.data <= ate && (!f || f(d))), d => d.valor); },
  recebidoPeriodo(de, ate) { return soma(db.recebimentos.filter(p => p.data >= de && p.data <= ate), p => p.valor); },
  estadoDoc(d) { if (!d.validade) return 'Sem data'; if (d.validade < hoje()) return 'Vencido'; if (d.validade <= somarDias(hoje(), 30)) return 'A vencer'; return 'Válido'; },
  entidadeDoc(d) { return d.entidade === 'Veículo' ? descVeic(porId('veiculos', d.entidadeId)) : d.entidade === 'Motorista' ? nomeMot(d.entidadeId) : db.empresa.nome; },
  estadoCarta(m) { return this.estadoDoc({ validade: m.validadeCarta }); },
  viagemActiva(veiculoId) { return db.viagens.find(v => v.veiculoId === veiculoId && v.estado === 'Em andamento'); },
  proximaViagem(veiculoId) { return db.viagens.filter(v => v.veiculoId === veiculoId && v.estado === 'Planeada').sort((a, b) => a.data.localeCompare(b.data))[0]; },
  veiculo(id, de, ate) {
    const vs = db.viagens.filter(v => v.veiculoId === id && v.estado !== 'Cancelada' && v.data >= de && v.data <= ate);
    const ab = db.abastecimentos.filter(a => a.veiculoId === id && a.data >= de && a.data <= ate);
    const receita = soma(vs, v => v.preco), despesas = this.despesasPeriodo(de, ate, d => d.veiculoId === id);
    const km = soma(vs, v => this.kmViagem(v) || 0), litros = soma(ab, a => a.litros);
    return { viagens: vs.length, receita, despesas, lucro: receita - despesas, km, litros, combustivel: soma(ab, a => a.total), consumo: this.consumo(id, de, ate) };
  },
  consumo(id, de, ate) { // litros por 100 km (viaturas) ou litros por hora (máquinas), pelas leituras dos abastecimentos
    const ab = db.abastecimentos.filter(a => a.veiculoId === id && a.odometro && (!de || (a.data >= de && a.data <= ate))).sort((a, b) => a.odometro - b.odometro);
    if (ab.length < 2) return null;
    const km = ab[ab.length - 1].odometro - ab[0].odometro, l = soma(ab.slice(1), a => a.litros);
    return km > 0 ? (porHoras(porId('veiculos', id)) ? l / km : l / km * 100) : null;
  },
  alertas() {
    const a = [];
    const docs = db.documentos.map(d => ({ d, e: this.estadoDoc(d) }));
    const venc = docs.filter(x => x.e === 'Vencido'), av = docs.filter(x => x.e === 'A vencer');
    for (const { d } of venc) a.push({ tipo: 'vermelho', txt: `${d.tipo} vencido — ${this.entidadeDoc(d)} (${fmtData(d.validade)})`, link: '#/t/documentos' });
    for (const { d } of av) a.push({ tipo: 'ambar', txt: `${d.tipo} vence a ${fmtData(d.validade)} — ${this.entidadeDoc(d)}`, link: '#/t/documentos' });
    for (const m of db.motoristas.filter(m => m.estado === 'Activo')) { const e = this.estadoCarta(m); if (e === 'Vencido') a.push({ tipo: 'vermelho', txt: `Carta de condução vencida — ${m.nome}`, link: '#/t/motoristas' }); else if (e === 'A vencer') a.push({ tipo: 'ambar', txt: `Carta de ${m.nome} vence a ${fmtData(m.validadeCarta)}`, link: '#/t/motoristas' }); }
    for (const mn of db.vmanutencoes.filter(x => x.estado === 'Agendada' && x.data <= somarDias(hoje(), 5))) a.push({ tipo: 'azul', txt: `Manutenção agendada: ${nomeVeic(mn.veiculoId)} — ${mn.descricao} (${fmtData(mn.data)})`, link: '#/t/manutencoes' });
    for (const v of db.veiculos.filter(v => v.estado !== 'Inactivo')) {
      const ult = db.vmanutencoes.filter(x => x.veiculoId === v.id && x.estado === 'Concluída' && x.proximaKm).sort((a, b) => b.data.localeCompare(a.data))[0];
      if (ult && v.km >= ult.proximaKm - (porHoras(v) ? 25 : 500)) a.push({ tipo: v.km >= ult.proximaKm ? 'vermelho' : 'ambar', txt: `${v.matricula}: revisão aos ${fmtLeit(v, ult.proximaKm)} (está com ${fmtLeit(v)})`, link: '#/t/manutencoes' });
    }
    const atraso = db.receitas.filter(r => this.estadoReceita(r) !== 'Pago' && r.data < somarDias(hoje(), -30));
    if (atraso.length) a.push({ tipo: 'ambar', txt: `${atraso.length} receita(s) por cobrar há mais de 30 dias (${fmtCurto(soma(atraso, r => r.valor - this.pagoReceita(r)))} MZN)`, link: '#/t/receitas' });
    return a;
  },
};

/* ---------- sincronização automática (como no TransLog) ---------- */
function sincReceitaViagem(v) {
  let r = calcT.receitaDaViagem(v);
  if (v.estado === 'Cancelada' || !(v.preco > 0)) { if (r && !db.recebimentos.some(p => p.receitaId === r.id)) remover('receitas', r.id); return; }
  const dados = { data: v.data, clienteId: v.clienteId, viagemId: v.id, descricao: `Viagem ${v.numero}: ${v.origem} → ${v.destino}`, valor: v.preco, origem: 'VIAGEM' };
  r ? Object.assign(r, dados) : inserir('receitas', dados);
}
function sincDespesaAbast(a) {
  const d = db.vdespesas.find(x => x.abastecimentoId === a.id);
  const dados = { data: a.data, categoria: 'Combustível', descricao: `${fmtQ(a.litros)} L × ${fmtMT(a.precoLitro)}${a.posto ? ' — ' + a.posto : ''}`, valor: a.total, veiculoId: a.veiculoId, motoristaId: a.motoristaId, viagemId: a.viagemId || null, metodo: a.metodo, origem: 'COMBUSTIVEL', abastecimentoId: a.id };
  d ? Object.assign(d, dados) : inserir('vdespesas', dados);
  const v = porId('veiculos', a.veiculoId); if (v && a.odometro > (v.km || 0)) v.km = a.odometro;
}
function sincDespesaManut(m) {
  const d = db.vdespesas.find(x => x.manutencaoId === m.id);
  if (m.estado === 'Concluída' && m.total > 0) {
    const dados = { data: m.data, categoria: 'Manutenção', descricao: `${m.tipo}: ${m.descricao}${m.oficina ? ' — ' + m.oficina : ''}`, valor: m.total, veiculoId: m.veiculoId, origem: 'MANUTENCAO', manutencaoId: m.id, metodo: 'Transferência' };
    d ? Object.assign(d, dados) : inserir('vdespesas', dados);
  } else if (d) remover('vdespesas', d.id);
  const v = porId('veiculos', m.veiculoId);
  if (v && v.estado !== 'Inactivo' && v.estado !== 'Em viagem') v.estado = m.estado === 'Em curso' ? 'Em manutenção' : (v.estado === 'Em manutenção' && !db.vmanutencoes.some(x => x.veiculoId === v.id && x.estado === 'Em curso') ? 'Disponível' : v.estado);
  if (v && m.odometro > (v.km || 0)) v.km = m.odometro;
}
function proximoNumeroViagem(data) { const ano = data.slice(0, 4); const n = db.viagens.filter(x => x.numero.startsWith('VG' + ano)).map(x => +x.numero.slice(7)).reduce((a, b) => Math.max(a, b), 0) + 1; return `VG${ano}-${String(n).padStart(4, '0')}`; }

/* ==================================================================
   PÁGINAS
   ================================================================== */
PT.painel = () => {
  const u = eu();
  if (!verDinheiro()) return painelOperadorT();
  const t = hoje(), ini = mesDe(t) + '-01';
  const rec = calcT.receitasPeriodo(ini, t), desp = calcT.despesasPeriodo(ini, t), lucro = rec - desp;
  const vs = db.veiculos.filter(v => v.estado !== 'Inactivo'), est = e => db.veiculos.filter(v => v.estado === e).length;
  const viMes = db.viagens.filter(v => v.data >= ini && v.estado !== 'Cancelada');
  const abMes = db.abastecimentos.filter(a => a.data >= ini);
  const manPend = db.vmanutencoes.filter(m => m.estado !== 'Concluída').length;
  const docs = db.documentos.map(d => calcT.estadoDoc(d)), nV = docs.filter(e => e === 'Vencido').length, nAV = docs.filter(e => e === 'A vencer').length;
  const meses = ultimosMeses(6);
  const cats = CATEG_DESP_T.map((c, i) => ({ nome: c, valor: soma(db.vdespesas.filter(d => d.categoria === c && d.data >= meses[0] + '-01'), d => d.valor), cor: '#257de0' })).filter(x => x.valor > 0).sort((a, b) => b.valor - a.valor);
  const alertas = calcT.alertas();
  return cabecalho('Painel', `Este mês · ${fmtMes(mesDe(hoje()))}`,
    btn(ic('bomba', 15) + 'Combustível', 't-novo-abast') + btn(ic('dinheiro', 15) + 'Despesa', 't-nova-despesa') + btnPri('Nova viagem', 't-nova-viagem'))
    + `<div class="grelha g4">
      ${kpi('Receita do mês', fmtCurto(rec), fmtMT(rec), 'receita', 'verde')}
      ${kpi('Despesas do mês', fmtCurto(desp), fmtMT(desp), 'dinheiro', 'ambar')}
      ${kpi('Lucro estimado', fmtCurto(lucro), 'Margem ' + fmtPct(rec ? lucro / rec : 0), 'tendencia', lucro >= 0 ? 'verde' : 'vermelho', lucro >= 0 ? 't-verde' : 't-vermelho')}
      ${kpi('Contas a receber', fmtCurto(calcT.porReceber()), 'Valor ainda por cobrar', 'relogio', 'roxo')}
    </div>
    <div class="grelha g6 mt">
      ${kpi('Veículos', vs.length, `${est('Disponível')} disponível · ${est('Em viagem')} em viagem`, 'camiao', 'azul')}
      ${kpi('Motoristas', db.motoristas.filter(m => m.estado !== 'Inactivo').length, db.motoristas.filter(m => m.estado === 'Activo').length + ' activos', 'volante', 'azul')}
      ${kpi('Viagens deste mês', viMes.length, viMes.filter(v => v.estado === 'Em andamento').length + ' em andamento', 'rota', 'azul')}
      ${kpi('Combustível do mês', fmtQ(Math.round(soma(abMes, a => a.litros))) + ' L', fmtMT(soma(abMes, a => a.total)), 'bomba', 'azul')}
      ${kpi('Manutenções pendentes', manPend, 'Agendadas ou em curso', 'ferramenta', manPend ? 'ambar' : 'verde')}
      ${kpi('Documentos', nV + nAV, `${nV} vencidos · ${nAV} a vencer`, 'alerta', nV ? 'vermelho' : nAV ? 'ambar' : 'verde')}
    </div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Receitas e despesas', 'Últimos 6 meses', grafBarras({ labels: meses.map(fmtMes), series: [{ nome: 'Receitas', cor: '#257de0', valores: meses.map(x => calcT.receitasPeriodo(x + '-01', fimMes(x))) }, { nome: 'Despesas', cor: '#f47230', valores: meses.map(x => calcT.despesasPeriodo(x + '-01', fimMes(x))) }] }))}
      ${painel('Utilização da frota', 'Situação actual dos veículos', grafDonut([['Disponível', '#00b894'], ['Em viagem', '#257de0'], ['Em manutenção', '#f47230'], ['Inactivo', '#b4b9bf']].map(([e, cor]) => ({ nome: e, valor: est(e), cor })).filter(x => x.valor || x.nome !== 'Inactivo'), db.veiculos.length, 'veículos'))}
    </div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Viagens por mês', 'Volume de serviço', grafBarras({ labels: meses.map(fmtMes), series: [{ nome: 'Viagens', cor: '#257de0', valores: meses.map(x => db.viagens.filter(v => mesDe(v.data) === x && v.estado !== 'Cancelada').length) }], fmt: v => fmtQ(Math.round(v)) }))}
      ${painel('Alertas', alertas.length ? alertas.length + ' assunto(s) a ver' : 'Tudo em ordem', alertas.slice(0, 9).map(a => `<a class="alerta c-${a.tipo}" href="${a.link}" style="text-decoration:none">${ic(a.tipo === 'azul' ? 'info' : 'alerta', 16)}<span>${esc(a.txt)}</span></a>`).join('') + (alertas.length > 9 ? `<a class="t-suave" href="#/t/documentos">+ ${alertas.length - 9} outros</a>` : '') || `<div class="alerta c-verde">${ic('ok', 16)}Sem alertas.</div>`)}
    </div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Últimas viagens', '', tabelaViagens(db.viagens.slice().sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id).slice(0, 6), true), `<a class="btn peq" href="#/t/viagens">Ver todas</a>`, true)}
      ${painel('Despesas por categoria', 'Últimos 6 meses', barrasLista(cats.slice(0, 8)))}
    </div>`;
};
function painelOperadorT() {
  const u = eu(), t = hoje();
  const activas = db.viagens.filter(v => v.estado === 'Em andamento'), plan = db.viagens.filter(v => v.estado === 'Planeada').sort((a, b) => a.data.localeCompare(b.data));
  return cabecalho('Hoje na frota', 'Viagens, combustível e estado da frota.', btnPri('Registar combustível', 't-novo-abast') + btn(ic('rota', 15) + 'Nova viagem', 't-nova-viagem'))
    + `<div class="grelha g3">${kpi('Em viagem', activas.length, 'camiões na estrada', 'rota', 'azul')}${kpi('Planeadas', plan.length, 'por iniciar', 'relogio', 'ambar')}${kpi('Disponíveis', db.veiculos.filter(v => v.estado === 'Disponível').length, 'prontos para sair', 'camiao', 'verde')}</div>
    <div class="mt">${tabelaDespacho()}</div>`;
}

/* ---------- Viagens ---------- */
function tabelaViagens(lista, curta) {
  const din = verDinheiro();
  return `<div class="tabela-wrap"><table><thead><tr><th>Viagem</th><th>Rota</th><th>Cliente</th><th>Veículo / motorista</th>${din ? `<th class="num">Receita</th>${curta ? '' : '<th class="num">Despesas</th>'}<th class="num">Lucro</th>` : ''}<th>Estado</th></tr></thead><tbody>
  ${lista.map(v => { const dsp = calcT.despViagem(v.id), l = calcT.lucroViagem(v); return `<tr style="cursor:pointer" data-acc="abrir" data-href="#/t/viagem/${v.id}"><td><b>${esc(v.numero)}</b><div class="l2">${fmtData(v.data)}</div></td><td>${rotaTxt(v)}<div class="l2">${esc(v.carga || '')}</div></td><td>${esc(nomeCli(v.clienteId))}</td><td>${esc(nomeVeic(v.veiculoId))}<div class="l2">${esc(nomeMot(v.motoristaId))}</div></td>${din ? `<td class="num">${fmtMT(v.estado === 'Cancelada' ? 0 : v.preco)}</td>${curta ? '' : `<td class="num">${fmtMT(dsp)}</td>`}<td class="num ${l < 0 ? 't-vermelho' : 't-verde'}"><b>${fmtMT(l)}</b>${v.preco ? `<div class="l2">${fmtPct(l / v.preco)}</div>` : ''}</td>` : ''}<td>${etq(v.estado)}</td></tr>`; }).join('') || '<tr><td colspan="8" class="vazio">Sem viagens.</td></tr>'}
  </tbody>${curta || !din ? '' : `<tfoot><tr><td colspan="4">Total desta lista</td><td class="num">${fmtMT(soma(lista.filter(v => v.estado !== 'Cancelada'), v => v.preco))}</td><td class="num">${fmtMT(soma(lista, v => calcT.despViagem(v.id)))}</td><td class="num">${fmtMT(soma(lista, v => calcT.lucroViagem(v)))}</td><td></td></tr></tfoot>`}</table></div>`;
}
PT.viagens = () => {
  const P = 't-viagens';
  const q = filtro(P, 'q', ''), fe = filtro(P, 'estado', ''), fv = filtro(P, 'veic', ''), fc = filtro(P, 'cli', ''), fm = filtro(P, 'mot', '');
  const lista = db.viagens.filter(v => noPeriodo(P, v.data) && (!fe || v.estado === fe) && (!fv || v.veiculoId == fv) && (!fc || v.clienteId == fc) && (!fm || v.motoristaId == fm)
    && contem([v.numero, v.origem, v.destino, v.carga, nomeCli(v.clienteId)].join(' '), q)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  return cabecalho('Viagens', 'Todos os serviços de transporte, com a conta de cada um.', btnPri('Nova viagem', 't-nova-viagem'))
    + `<div class="cartao"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por número, origem, destino ou carga…')}${selFiltro(P, 'estado', ESTADOS_VIAGEM, 'Todos os estados')}${selFiltro(P, 'veic', db.veiculos.map(v => [v.id, v.matricula]), 'Todos os veículos')}${selFiltro(P, 'mot', db.motoristas.map(m => [m.id, m.nome]), 'Todos os motoristas')}${selFiltro(P, 'cli', db.clientes.map(c => [c.id, c.nome]), 'Todos os clientes')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    ${tabelaViagens(lista)}<div class="rodape-tabela">${lista.length} viagens · clique numa linha para ver a ficha</div></div>`;
};
PT.viagem = id => {
  const v = porId('viagens', id); if (!v) return cabecalho('Viagem não encontrada', '');
  const din = verDinheiro();
  const desp = db.vdespesas.filter(d => d.viagemId === v.id).sort((a, b) => a.data.localeCompare(b.data));
  const r = calcT.receitaDaViagem(v), pago = r ? calcT.pagoReceita(r) : 0, tot = calcT.despViagem(v.id), prem = calcT.premio(v), lucro = calcT.lucroViagem(v), km = calcT.kmViagem(v);
  const veic = porId('veiculos', v.veiculoId);
  const acc = (v.estado === 'Planeada' ? btn(ic('play', 15) + 'Iniciar viagem', 't-iniciar', `data-id="${v.id}"`, 'pri') : '') + (v.estado === 'Em andamento' ? btn(ic('ok', 15) + 'Concluir', 't-concluir', `data-id="${v.id}"`, 'pri') : '')
    + (['Planeada', 'Em andamento'].includes(v.estado) ? btn('Cancelar viagem', 't-cancelar', `data-id="${v.id}"`) : '') + btn(ic('lapis', 15) + 'Editar', 'editar', `data-t="viagens" data-id="${v.id}"`)
    + btn(ic('imprimir', 15) + 'Imprimir', 't-ficha-viagem', `data-id="${v.id}"`) + btn(ic('descarregar', 15) + 'PDF', 't-ficha-viagem', `data-id="${v.id}" data-pdf="1"`);
  const dados = linhasFicha([['Número', esc(v.numero)], ['Partida', fmtData(v.data)], ['Regresso', fmtData(v.dataFim)], ['Cliente', esc(nomeCli(v.clienteId))], ['Veículo', esc(descVeic(veic))], ['Motorista', esc(nomeMot(v.motoristaId))], ['Carga', esc(v.carga || '—')], ['Peso', v.peso ? fmtQ(v.peso) + ' kg' : '—'], ['Distância estimada', v.distancia ? fmtQ(v.distancia) + ' km' : '—'], ['Quilometragem', `${v.kmInicial != null ? fmtQ(v.kmInicial) : '--'} → ${v.kmFinal != null ? fmtQ(v.kmFinal) : '--'}`], ['Percorrido', km != null ? fmtQ(km) + ' km' : '—'],
    ...(din ? [['Custo por km', km ? fmtMT(tot / km) : '—'], ['Receita por km', km ? fmtMT(v.preco / km) : '—']] : [])]) + (v.notas ? `<div style="padding:14px 12px 4px"><b>Observações</b><div class="t-suave">${esc(v.notas)}</div></div>` : '');
  return `<div class="nao-imprimir" style="margin-bottom:10px"><a href="#/t/viagens" class="btn peq">${ic('voltar', 14)}Viagens</a></div>`
    + cabecalho(`${esc(v.numero)} ${etq(v.estado)}`, `${rotaTxt(v)} · ${fmtData(v.data)} · ${esc(nomeCli(v.clienteId))}`, acc)
    + (din ? `<div class="grelha g4">${kpi('Receita', fmtCurto(v.estado === 'Cancelada' ? 0 : v.preco), fmtMT(v.estado === 'Cancelada' ? 0 : v.preco), 'receita', 'verde')}${kpi('Despesas', fmtCurto(tot), desp.length + ' registo(s)' + (prem ? ' + prémio' : ''), 'dinheiro', 'ambar')}${kpi('Lucro', fmtCurto(lucro), 'Margem ' + fmtPct(v.preco ? lucro / v.preco : 0), 'tendencia', lucro >= 0 ? 'verde' : 'vermelho', lucro >= 0 ? 't-verde' : 't-vermelho')}${kpi('Saldo a receber', fmtCurto(r ? r.valor - pago : 0), 'Recebido ' + fmtMT(pago), 'relogio', r && r.valor - pago > 0.01 ? 'roxo' : 'verde')}</div>` : '')
    + `<div class="grelha g2 mt">${painel('Dados da viagem', '', dados, '', true)}
      ${painel('Despesas da viagem', 'Combustível, portagens, alimentação e outros custos desta viagem', desp.length || prem ? `<div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th>${din ? '<th class="num">Valor</th>' : ''}<th></th></tr></thead><tbody>${desp.map(d => `<tr><td>${fmtData(d.data)}</td><td>${etq(d.categoria)}</td><td>${esc(din || d.origem !== 'COMBUSTIVEL' ? d.descricao : nomeVeic(d.veiculoId) + ' — abastecimento')}</td>${din ? `<td class="num">${fmtMT(d.valor)}</td>` : ''}${d.origem === 'VIAGEM' ? accLinha('vdespesas', d.id, clipAnexos(d, 'vdespesas')) : '<td></td>'}</tr>`).join('')}${prem && din ? `<tr><td>${fmtData(v.data)}</td><td>${etq('Prémio do motorista')}</td><td>${esc(nomeMot(v.motoristaId))}<div class="l2">Pago junto com o salário de ${fmtMes(mesDe(v.data))}</div></td><td class="num">${fmtMT(prem)}</td><td></td></tr>` : ''}</tbody>${din ? `<tfoot><tr><td colspan="3">Total</td><td class="num">${fmtMT(tot)}</td><td></td></tr></tfoot>` : ''}</table></div>`
        : `<div class="vazio" style="padding:30px 10px">${ic('caixa', 26)}<p style="margin-top:8px"><b>Sem despesas registadas</b></p><p class="t-suave">Registe combustível, portagens, alimentação e outros custos para saber o lucro real.</p></div>`, btn(ic('mais', 14) + 'Adicionar', 't-desp-viagem', `data-id="${v.id}"`, 'peq pri') + btn(ic('bomba', 14) + 'Combustível', 't-novo-abast', `data-viagem="${v.id}"`, 'peq'), true)}</div>`
    + (din && r ? `<div class="mt">${painel('Recebimentos', `${etq(calcT.estadoReceita(r))} · recebido ${fmtMT(pago)} de ${fmtMT(r.valor)}`, `<table><thead><tr><th>Data</th><th>Método</th><th>Referência</th><th class="num">Valor</th><th></th></tr></thead><tbody>${db.recebimentos.filter(p => p.receitaId === r.id).map(p => `<tr><td>${fmtData(p.data)}</td><td>${esc(p.metodo)}</td><td>${esc(p.ref || '')}</td><td class="num"><b>${fmtMT(p.valor)}</b></td><td class="accoes-linha"><button class="icone-btn" data-acc="apagar" data-t="recebimentos" data-id="${p.id}">${ic('lixo', 15)}</button></td></tr>`).join('') || '<tr><td colspan="5" class="vazio">Ainda sem pagamentos do cliente.</td></tr>'}</tbody></table>`, r.valor - pago > 0.01 ? btn(ic('carteira', 14) + 'Registar pagamento', 't-novo-receb', `data-rec="${r.id}"`, 'peq pri') : '', true)}</div>` : '');
};

/* ---------- Despacho ---------- */
function tabelaDespacho() {
  const linhas = db.veiculos.filter(v => v.estado !== 'Inactivo').map(v => {
    const act = calcT.viagemActiva(v.id), prox = calcT.proximaViagem(v.id), vi = act || prox;
    return `<tr><td><b>${esc(v.matricula)}</b><div class="l2">${esc(v.marca)} ${esc(v.modelo)}</div></td><td>${etq(v.estado)}</td><td>${vi ? esc(nomeMot(vi.motoristaId)) : '—'}</td><td>${vi ? `<b>${esc(vi.numero)}</b><div>${etq(vi.estado)}</div>` : '<span class="t-suave">Sem viagem</span>'}</td><td>${vi ? rotaTxt(vi) : '—'}</td><td>${vi ? fmtData(vi.data) : '—'}</td><td>${vi ? fmtData(vi.dataFim) : '—'}</td><td class="accoes-linha">${vi ? `<a class="btn peq" href="#/t/viagem/${vi.id}">Abrir</a>` : ''}</td></tr>`;
  }).join('');
  return painel('Situação da frota', 'Cada linha é um veículo, com a viagem activa ou a próxima planeada', `<div class="tabela-wrap"><table><thead><tr><th>Veículo</th><th>Estado</th><th>Motorista</th><th>Viagem</th><th>Origem → destino</th><th>Partida</th><th>Regresso previsto</th><th></th></tr></thead><tbody>${linhas || '<tr><td colspan="8" class="vazio">Sem veículos.</td></tr>'}</tbody></table></div>`, '', true);
}
PT.despacho = () => {
  const est = e => db.veiculos.filter(v => v.estado === e).length;
  const plan = db.viagens.filter(v => v.estado === 'Planeada').sort((a, b) => a.data.localeCompare(b.data));
  return cabecalho('Despacho', 'Onde está cada veículo, agora.', btn('Actualizar', 't-actualizar') + btnPri('Nova viagem', 't-nova-viagem'))
    + `<div class="grelha g4">${kpi('Disponíveis', est('Disponível'), 'Prontos para sair', 'camiao', 'verde')}${kpi('Em viagem', est('Em viagem'), 'Na estrada', 'rota', 'azul')}${kpi('Em manutenção', est('Em manutenção'), 'Parados na oficina', 'ferramenta', 'ambar')}${kpi('Inactivos', est('Inactivo'), 'Fora de serviço', 'camiao', 'cinza')}</div>
    <div class="mt">${tabelaDespacho()}</div>
    <div class="mt">${painel('Viagens planeadas', 'Por atribuir e por iniciar', `<div class="tabela-wrap"><table><thead><tr><th>Viagem</th><th>Rota</th><th>Cliente</th><th>Veículo</th><th>Motorista</th>${verDinheiro() ? '<th class="num">Preço</th>' : ''}<th></th></tr></thead><tbody>${plan.map(v => `<tr><td><b>${esc(v.numero)}</b><div class="l2">${fmtData(v.data)}</div></td><td>${rotaTxt(v)}</td><td>${esc(nomeCli(v.clienteId))}</td><td>${esc(nomeVeic(v.veiculoId))}</td><td>${esc(nomeMot(v.motoristaId))}</td>${verDinheiro() ? `<td class="num">${fmtMT(v.preco)}</td>` : ''}<td class="accoes-linha">${btn('Atribuir', 'editar', `data-t="viagens" data-id="${v.id}"`, 'peq')}${btn(ic('play', 13) + 'Iniciar', 't-iniciar', `data-id="${v.id}"`, 'peq pri')}</td></tr>`).join('') || '<tr><td colspan="7" class="vazio">Sem viagens planeadas.</td></tr>'}</tbody></table></div>`, `<a class="btn peq" href="#/t/viagens">Ver todas</a>`, true)}</div>`;
};

/* ---------- Veículos ---------- */
PT.veiculos = () => {
  const P = 't-veiculos', q = filtro(P, 'q', ''), fe = filtro(P, 'estado', ''), ft = filtro(P, 'tipo', '');
  const t = hoje(), ini = mesDe(t) + '-01', din = verDinheiro();
  const lista = db.veiculos.filter(v => (!fe || v.estado === fe) && (!ft || (ft === 'Máquinas' ? porHoras(v) : ft === 'Viaturas' ? !porHoras(v) : v.tipo === ft)) && contem([v.matricula, v.marca, v.modelo, v.tipo].join(' '), q));
  return cabecalho('Veículos e máquinas', 'A frota: camiões, viaturas, máquinas, empilhadoras e outros equipamentos — estado, km ou horas, combustível e documentos.', btnPri('Novo veículo / máquina', 't-novo-veiculo'))
    + `<div class="cartao"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por matrícula, marca ou modelo…')}${selFiltro(P, 'tipo', ['Viaturas', 'Máquinas', ...[...new Set(db.veiculos.map(v => v.tipo).filter(Boolean))].sort()], 'Todos os tipos')}${selFiltro(P, 'estado', ESTADOS_VEIC, 'Todos os estados')}${limparFiltros(P)}</div><div class="tabela-wrap"><table><thead><tr><th>Veículo / máquina</th><th>Tipo</th><th class="num">Km / horas</th><th class="num">Consumo</th><th class="num">Viagens (mês)</th>${din ? '<th class="num">Receita (mês)</th><th class="num">Lucro (mês)</th>' : ''}<th>Documentos</th><th>Estado</th><th></th></tr></thead><tbody>
    ${lista.map(v => { const s = calcT.veiculo(v.id, ini, t), docs = db.documentos.filter(d => d.entidade === 'Veículo' && d.entidadeId === v.id).map(d => calcT.estadoDoc(d)); const ed = docs.includes('Vencido') ? 'Vencido' : docs.includes('A vencer') ? 'A vencer' : docs.length ? 'Válido' : 'Sem data'; const c = calcT.consumo(v.id);
      return `<tr style="cursor:pointer" data-acc="abrir" data-href="#/t/veiculo/${v.id}"><td><b>${esc(v.matricula)}</b><div class="l2">${esc(v.marca)} ${esc(v.modelo)}${v.ano ? ' · ' + v.ano : ''}</div></td><td>${esc(v.tipo)}<div class="l2">${v.capacidade ? fmtQ(v.capacidade) + ' t' : ''}</div></td><td class="num">${fmtLeit(v)}</td><td class="num">${fmtCons(v, c)}</td><td class="num">${s.viagens}</td>${din ? `<td class="num">${fmtMT(s.receita)}</td><td class="num ${s.lucro < 0 ? 't-vermelho' : 't-verde'}">${fmtMT(s.lucro)}</td>` : ''}<td>${docs.length ? etq(ed) : '<span class="t-suave">—</span>'}</td><td>${etq(v.estado)}</td>${din ? accLinha('veiculos', v.id) : '<td></td>'}</tr>`; }).join('') || '<tr><td colspan="10" class="vazio">Sem veículos nem máquinas. Comece por registar a frota.</td></tr>'}
    </tbody></table></div><div class="rodape-tabela">${lista.length} veículo(s) / máquina(s) · clique numa linha para ver a ficha</div></div>`;
};
PT.veiculo = id => {
  const v = porId('veiculos', id); if (!v) return cabecalho('Veículo não encontrado', '');
  const din = verDinheiro(), t = hoje(), de = somarDias(t, -89);
  const s = calcT.veiculo(v.id, de, t);
  const docs = db.documentos.filter(d => d.entidade === 'Veículo' && d.entidadeId === v.id);
  const vs = db.viagens.filter(x => x.veiculoId === v.id).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8);
  const ms = db.vmanutencoes.filter(x => x.veiculoId === v.id).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);
  const ab = db.abastecimentos.filter(x => x.veiculoId === v.id).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 6);
  return `<div class="nao-imprimir" style="margin-bottom:10px"><a href="#/t/veiculos" class="btn peq">${ic('voltar', 14)}Veículos e máquinas</a></div>`
    + cabecalho(`${esc(v.matricula)} ${etq(v.estado)}`, `${esc(v.marca)} ${esc(v.modelo)} · ${esc(v.tipo)} · ${fmtLeit(v)}`, btn(ic('rota', 15) + 'Nova viagem', 't-nova-viagem', `data-veic="${v.id}"`) + btn(ic('bomba', 15) + 'Combustível', 't-novo-abast', `data-veic="${v.id}"`) + btn(ic('ferramenta', 15) + 'Manutenção', 't-nova-manut', `data-veic="${v.id}"`) + btn(ic('documento', 15) + 'Documento', 't-novo-doc', `data-ent="V:${v.id}"`) + (din ? btn(ic('lapis', 15) + 'Editar', 'editar', `data-t="veiculos" data-id="${v.id}"`) : ''))
    + `<div class="grelha g4">${din ? kpi('Receita (90 dias)', fmtCurto(s.receita), s.viagens + ' viagens', 'receita', 'verde') + kpi('Despesas (90 dias)', fmtCurto(s.despesas), 'combustível, manutenção…', 'dinheiro', 'ambar') + kpi('Lucro (90 dias)', fmtCurto(s.lucro), s.receita ? 'Margem ' + fmtPct(s.lucro / s.receita) : '—', 'tendencia', s.lucro >= 0 ? 'verde' : 'vermelho', s.lucro >= 0 ? 't-verde' : 't-vermelho') : kpi('Viagens (90 dias)', s.viagens, '', 'rota', 'azul')}${kpi('Consumo médio', fmtCons(v, s.consumo), fmtQ(Math.round(s.litros)) + ' L em 90 dias', 'bomba', 'azul')}</div>
    <div class="grelha g2 mt">${painel(porHoras(v) ? 'Dados da máquina' : 'Dados do veículo', '', linhasFicha([['Matrícula', esc(v.matricula)], ['Marca / modelo', esc(v.marca + ' ' + v.modelo)], ['Ano', v.ano || '—'], ['Tipo', esc(v.tipo)], ['Cor', esc(v.cor || '—')], ['Chassis', esc(v.chassis || '—')], ['Capacidade', v.capacidade ? fmtQ(v.capacidade) + ' t' : '—'], ['Combustível', esc(v.combustivel)], [porHoras(v) ? 'Horas de trabalho (horímetro)' : 'Quilometragem', fmtLeit(v)], ['Notas', esc(v.notas || '—')]]), '', true)}
      ${painel('Documentos', docs.length + ' documento(s)', `<table><thead><tr><th>Tipo</th><th>Número</th><th>Validade</th><th>Estado</th><th></th></tr></thead><tbody>${docs.map(d => `<tr><td>${esc(d.tipo)}</td><td>${esc(d.numero || '')}</td><td>${fmtData(d.validade)}</td><td>${etq(calcT.estadoDoc(d))}</td>${accLinha('documentos', d.id)}</tr>`).join('') || '<tr><td colspan="5" class="vazio">Sem documentos.</td></tr>'}</tbody></table>`, '', true)}</div>
    <div class="mt">${painel('Últimas viagens', '', tabelaViagens(vs, true), '', true)}</div>
    <div class="grelha g2 mt">${painel('Manutenções', '', `<table><thead><tr><th>Data</th><th>Tipo</th><th>Descrição</th>${din ? '<th class="num">Custo</th>' : ''}<th>Estado</th></tr></thead><tbody>${ms.map(m => `<tr><td>${fmtData(m.data)}</td><td>${esc(m.tipo)}</td><td>${esc(m.descricao)}</td>${din ? `<td class="num">${fmtMT(m.total)}</td>` : ''}<td>${etq(m.estado)}</td></tr>`).join('') || '<tr><td colspan="5" class="vazio">Sem manutenções.</td></tr>'}</tbody></table>`, '', true)}
      ${painel('Abastecimentos', '', `<table><thead><tr><th>Data</th><th class="num">Litros</th><th class="num">${porHoras(v) ? 'Horímetro' : 'Odómetro'}</th>${din ? '<th class="num">Total</th>' : ''}</tr></thead><tbody>${ab.map(a => `<tr><td>${fmtData(a.data)}<div class="l2">${esc(a.posto || '')}</div></td><td class="num">${fmtQ(a.litros)}</td><td class="num">${a.odometro ? fmtLeit(v, a.odometro) : '—'}</td>${din ? `<td class="num">${fmtMT(a.total)}</td>` : ''}</tr>`).join('') || '<tr><td colspan="4" class="vazio">Sem abastecimentos.</td></tr>'}</tbody></table>`, '', true)}</div>`;
};

/* ---------- Motoristas ---------- */
PT.motoristas = () => {
  const P = 't-motoristas', q = filtro(P, 'q', ''), fe = filtro(P, 'estado', '');
  const ini = mesDe(hoje()) + '-01', din = verDinheiro();
  const lista = db.motoristas.filter(m => (!fe || m.estado === fe) && contem([m.nome, m.telefone, m.numeroCarta, m.bi].join(' '), q));
  return cabecalho('Motoristas', 'Cartas de condução, contactos e viagens de cada motorista.', btnPri('Novo motorista', 't-novo-motorista'))
    + `<div class="cartao"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por nome, telefone, carta ou BI…')}${selFiltro(P, 'estado', ESTADOS_MOT, 'Todos os estados')}${limparFiltros(P)}</div><div class="tabela-wrap"><table><thead><tr><th>Motorista</th><th>Contacto</th><th>Carta de condução</th><th>Validade</th><th class="num">Viagens (mês)</th><th>Veículo actual</th>${din ? '<th class="num">Salário</th>' : ''}<th>Estado</th><th></th></tr></thead><tbody>
    ${lista.map(m => { const act = db.viagens.find(v => v.motoristaId === m.id && v.estado === 'Em andamento'); const ec = calcT.estadoCarta(m);
      return `<tr><td><b>${esc(m.nome)}</b><div class="l2">${m.bi ? 'BI ' + esc(m.bi) : ''}</div></td><td>${esc(m.telefone || '')}</td><td>${esc(m.numeroCarta || '—')}<div class="l2">${esc(m.categoriaCarta || '')}</div></td><td>${fmtData(m.validadeCarta)} ${m.validadeCarta && ec !== 'Válido' ? etq(ec) : ''}</td><td class="num">${db.viagens.filter(v => v.motoristaId === m.id && v.data >= ini && v.estado !== 'Cancelada').length}</td><td>${act ? `${esc(nomeVeic(act.veiculoId))}<div class="l2">${esc(act.numero)}</div>` : '—'}</td>${din ? `<td class="num">${m.salario ? fmtMT(m.salario) : '—'}</td>` : ''}<td>${etq(m.estado)}</td>${din ? accLinha('motoristas', m.id, btn(ic('documento', 13), 't-novo-doc', `data-ent="M:${m.id}" title="Novo documento"`, 'peq')) : '<td></td>'}</tr>`; }).join('') || '<tr><td colspan="9" class="vazio">Sem motoristas.</td></tr>'}
    </tbody></table></div></div>`;
};

/* ---------- Documentos ---------- */
PT.documentos = () => {
  const P = 't-docs', fe = filtro(P, 'estado', ''), fn = filtro(P, 'ent', ''), q = filtro(P, 'q', '');
  const todos = db.documentos.map(d => ({ d, e: calcT.estadoDoc(d) }));
  const lista = todos.filter(x => (!fe || x.e === fe) && (!fn || x.d.entidade === fn) && contem([x.d.tipo, x.d.numero, calcT.entidadeDoc(x.d)].join(' '), q))
    .sort((a, b) => (a.d.validade || '9999').localeCompare(b.d.validade || '9999'));
  const n = e => todos.filter(x => x.e === e).length;
  return cabecalho('Documentos', 'Livretes, seguros, inspecções, licenças e cartas — com aviso antes de vencerem.', btnPri('Novo documento', 't-novo-doc'))
    + `<div class="grelha g4">${kpi('Vencidos', n('Vencido'), 'Tratar já', 'alerta', n('Vencido') ? 'vermelho' : 'verde')}${kpi('A vencer', n('A vencer'), 'Nos próximos 30 dias', 'relogio', n('A vencer') ? 'ambar' : 'verde')}${kpi('Válidos', n('Válido'), 'Em ordem', 'ok', 'verde')}${kpi('Total', todos.length, 'documentos registados', 'documento', 'azul')}</div>
    <div class="cartao mt"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar por tipo, número, matrícula ou nome…')}${selFiltro(P, 'estado', ['Vencido', 'A vencer', 'Válido', 'Sem data'], 'Todos os estados')}${selFiltro(P, 'ent', Object.keys(TIPOS_DOC), 'Veículos, motoristas e empresa')}${limparFiltros(P)}</div><div class="tabela-wrap"><table><thead><tr><th>Documento</th><th>De</th><th>Número</th><th>Emissão</th><th>Validade</th><th>Estado</th><th></th></tr></thead><tbody>
    ${lista.map(({ d, e }) => `<tr><td><b>${esc(d.tipo)}</b></td><td>${esc(calcT.entidadeDoc(d))}<div class="l2">${esc(d.entidade)}</div></td><td>${esc(d.numero || '')}</td><td>${fmtData(d.emissao)}</td><td>${fmtData(d.validade)}${d.validade ? `<div class="l2">${(() => { const dias = Math.round((new Date(d.validade) - new Date(hoje())) / 864e5); return dias < 0 ? `há ${-dias} dias` : `daqui a ${dias} dias`; })()}</div>` : ''}</td><td>${etq(e)}</td>${accLinha('documentos', d.id, btn('Renovar', 't-renovar-doc', `data-id="${d.id}"`, 'peq'))}</tr>`).join('') || '<tr><td colspan="7" class="vazio">Sem documentos.</td></tr>'}
    </tbody></table></div></div>`;
};

/* ---------- Manutenções ---------- */
PT.manutencoes = () => {
  const P = 't-manut', fe = filtro(P, 'estado', ''), fv = filtro(P, 'veic', ''), din = verDinheiro();
  const lista = db.vmanutencoes.filter(m => (!fe || m.estado === fe) && (!fv || m.veiculoId == fv)).sort((a, b) => b.data.localeCompare(a.data));
  const ini = mesDe(hoje()) + '-01', ano = hoje().slice(0, 4) + '-01-01';
  const custoAno = soma(db.vmanutencoes.filter(m => m.estado === 'Concluída' && m.data >= ano), m => m.total);
  return cabecalho('Manutenções', 'Preventivas e correctivas — custo por veículo e próxima revisão.', btnPri('Nova manutenção', 't-nova-manut'))
    + `<div class="grelha g4">${kpi('Agendadas', db.vmanutencoes.filter(m => m.estado === 'Agendada').length, 'por fazer', 'relogio', 'azul')}${kpi('Em curso', db.vmanutencoes.filter(m => m.estado === 'Em curso').length, 'na oficina', 'ferramenta', 'ambar')}${din ? kpi('Custo do mês', fmtCurto(soma(db.vmanutencoes.filter(m => m.estado === 'Concluída' && m.data >= ini), m => m.total)), 'concluídas este mês', 'dinheiro', 'ambar') + kpi('Custo do ano', fmtCurto(custoAno), fmtMT(custoAno), 'dinheiro', 'roxo') : ''}</div>
    <div class="cartao mt"><div class="filtros">${selFiltro(P, 'estado', ['Agendada', 'Em curso', 'Concluída'], 'Todos os estados')}${selFiltro(P, 'veic', db.veiculos.map(v => [v.id, v.matricula]), 'Todos os veículos')}${limparFiltros(P)}</div><div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Veículo</th><th>Descrição</th><th>Oficina</th>${din ? '<th class="num">Peças</th><th class="num">Mão-de-obra</th><th class="num">Total</th>' : ''}<th>Estado</th><th></th></tr></thead><tbody>
    ${lista.map(m => `<tr><td>${fmtData(m.data)}<div class="l2">${m.odometro ? fmtLeit(porId('veiculos', m.veiculoId), m.odometro) : ''}</div></td><td><a href="#/t/veiculo/${m.veiculoId}">${esc(nomeVeic(m.veiculoId))}</a></td><td>${esc(m.descricao)}<div class="l2">${esc(m.tipo)}</div></td><td>${esc(m.oficina || '')}<div class="l2">${esc(m.mecanico || '')}</div></td>${din ? `<td class="num">${fmtMT(m.custoPecas)}</td><td class="num">${fmtMT(m.custoMaoObra)}</td><td class="num"><b>${fmtMT(m.total)}</b></td>` : ''}<td>${etq(m.estado)}${m.proximaData || m.proximaKm ? `<div class="l2">Próxima: ${[m.proximaData && fmtData(m.proximaData), m.proximaKm && fmtLeit(porId('veiculos', m.veiculoId), m.proximaKm)].filter(Boolean).join(' · ')}</div>` : ''}</td>${accLinha('vmanutencoes', m.id, m.estado !== 'Concluída' ? btn('Concluir', 't-concluir-manut', `data-id="${m.id}"`, 'peq') : '')}</tr>`).join('') || '<tr><td colspan="9" class="vazio">Sem manutenções.</td></tr>'}
    </tbody>${din ? `<tfoot><tr><td colspan="6">Total</td><td class="num">${fmtMT(soma(lista, m => m.total))}</td><td colspan="2"></td></tr></tfoot>` : ''}</table></div></div>`;
};

/* ---------- Combustível ---------- */
PT.combustivel = () => {
  const P = 't-comb';
  if (!filtros[P]) filtros[P] = { de: mesDe(hoje()) + '-01', ate: hoje() };
  const fv = filtro(P, 'veic', ''), din = verDinheiro();
  const lista = db.abastecimentos.filter(a => noPeriodo(P, a.data) && (!fv || a.veiculoId == fv)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const l = soma(lista, a => a.litros), tot = soma(lista, a => a.total);
  const de = filtro(P, 'de', '') || '0000', ate = filtro(P, 'ate', '') || '9999';
  return cabecalho('Combustível', 'Abastecimentos, preço por litro e consumo de cada veículo e máquina.', btnPri('Registar abastecimento', 't-novo-abast'))
    + `<div class="grelha g4">${kpi('Litros', fmtQ(Math.round(l)) + ' L', lista.length + ' abastecimentos', 'bomba', 'azul')}${din ? kpi('Custo', fmtCurto(tot), fmtMT(tot), 'dinheiro', 'ambar') + kpi('Preço médio', l ? fmtMT(tot / l) : '—', 'por litro', 'tendencia', 'roxo') : ''}${kpi('Veículos abastecidos', new Set(lista.map(a => a.veiculoId)).size, 'no período', 'camiao', 'verde')}</div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr"><div class="cartao"><div class="filtros">${selFiltro(P, 'veic', db.veiculos.map(v => [v.id, v.matricula]), 'Todos os veículos')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div><div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Veículo / motorista</th><th>Posto</th><th class="num">Litros</th>${din ? '<th class="num">Preço/L</th><th class="num">Total</th>' : ''}<th class="num">Km / horas</th><th>Viagem</th><th></th></tr></thead><tbody>
    ${lista.map(a => { const vi = porId('viagens', a.viagemId); return `<tr><td>${fmtData(a.data)}</td><td>${esc(nomeVeic(a.veiculoId))}<div class="l2">${esc(nomeQuem(a))}</div></td><td>${esc(a.posto || '')}<div class="l2">${esc(a.metodo || '')}</div></td><td class="num">${fmtQ(a.litros)}</td>${din ? `<td class="num">${fmtMT(a.precoLitro)}</td><td class="num"><b>${fmtMT(a.total)}</b></td>` : ''}<td class="num">${a.odometro ? fmtLeit(porId('veiculos', a.veiculoId), a.odometro) : '—'}</td><td>${vi ? `<a href="#/t/viagem/${vi.id}">${esc(vi.numero)}</a>` : '—'}</td>${accLinha('abastecimentos', a.id, clipAnexos(a, 'abastecimentos'))}</tr>`; }).join('') || '<tr><td colspan="9" class="vazio">Sem abastecimentos no período.</td></tr>'}
    </tbody><tfoot><tr><td colspan="3">Total</td><td class="num">${fmtQ(l)}</td>${din ? `<td></td><td class="num">${fmtMT(tot)}</td>` : ''}<td colspan="3"></td></tr></tfoot></table></div></div>
    ${painel('Consumo de viaturas', 'Litros por 100 km (pelos odómetros)', barrasLista(db.veiculos.filter(v => !porHoras(v)).map((v, i) => ({ nome: v.matricula, valor: arred(calcT.consumo(v.id, de, ate) || calcT.consumo(v.id) || 0, 1), cor: CORES[(i + 1) % CORES.length] })).filter(x => x.valor), v => fmtQ(v) + ' L'))}${db.veiculos.some(porHoras) ? `<div class="mt">${painel('Consumo de máquinas', 'Litros por hora de trabalho (pelos horímetros)', barrasLista(db.veiculos.filter(porHoras).map((v, i) => ({ nome: v.matricula, valor: arred(calcT.consumo(v.id, de, ate) || calcT.consumo(v.id) || 0, 1), cor: CORES[(i + 3) % CORES.length] })).filter(x => x.valor), v => fmtQ(v) + ' L/h'))}</div>` : ''}</div>`;
};

/* ---------- Financeiro ---------- */
PT.financeiro = () => {
  const P = 't-fin', per = periodoSel(P, 'mes'), { de, ate } = per;
  const rec = calcT.receitasPeriodo(de, ate), receb = calcT.recebidoPeriodo(de, ate), desp = calcT.despesasPeriodo(de, ate), lucro = rec - desp;
  const meses = ultimosMeses(6);
  const cats = CATEG_DESP_T.map((c, i) => ({ nome: c, valor: calcT.despesasPeriodo(de, ate, d => d.categoria === c), cor: CORES[i % CORES.length] })).filter(x => x.valor > 0).sort((a, b) => b.valor - a.valor);
  const porV = db.veiculos.map(v => ({ v, ...calcT.veiculo(v.id, de, ate) })).sort((a, b) => b.lucro - a.lucro);
  const fixas = calcT.despesasPeriodo(de, ate, d => !d.veiculoId);
  return cabecalho('Resumo financeiro', `${per.nome}: ${fmtData(de)} a ${fmtData(ate)}`, `<div class="filtros" style="padding:0;border:0">${per.html}</div>`)
    + `<div class="grelha" style="grid-template-columns:repeat(5,1fr)">${kpi('Receita', fmtCurto(rec), fmtMT(rec), 'receita', 'verde')}${kpi('Recebido', fmtCurto(receb), fmtMT(receb), 'carteira', 'azul')}${kpi('Despesas', fmtCurto(desp), fmtMT(desp), 'dinheiro', 'ambar')}${kpi('Lucro', fmtCurto(lucro), 'Margem ' + fmtPct(rec ? lucro / rec : 0), 'tendencia', lucro >= 0 ? 'verde' : 'vermelho', lucro >= 0 ? 't-verde' : 't-vermelho')}${kpi('A receber', fmtCurto(calcT.porReceber()), 'total em dívida', 'relogio', 'roxo')}</div>
    <div class="grelha mt" style="grid-template-columns:2fr 1fr">
      ${painel('Receitas, despesas e lucro', 'Últimos 6 meses', grafBarras({ labels: meses.map(fmtMes), series: [{ nome: 'Receitas', cor: '#257de0', valores: meses.map(x => calcT.receitasPeriodo(x + '-01', fimMes(x))) }, { nome: 'Despesas', cor: '#f47230', valores: meses.map(x => calcT.despesasPeriodo(x + '-01', fimMes(x))) }, { nome: 'Lucro', cor: '#00b894', valores: meses.map(x => calcT.receitasPeriodo(x + '-01', fimMes(x)) - calcT.despesasPeriodo(x + '-01', fimMes(x))) }] }))}
      ${painel('Despesas por categoria', per.nome, barrasLista(cats))}
    </div>
    <div class="mt">${painel('Rentabilidade por veículo', 'Receita das viagens − despesas ligadas ao veículo (combustível, manutenção, portagens…)', `<div class="tabela-wrap"><table><thead><tr><th>Veículo</th><th class="num">Viagens</th><th class="num">Km</th><th class="num">Receita</th><th class="num">Despesas</th><th class="num">Lucro</th><th class="num">Margem</th><th class="num">Receita/km</th></tr></thead><tbody>
      ${porV.map(x => `<tr><td><b>${esc(x.v.matricula)}</b><div class="l2">${esc(x.v.marca)} ${esc(x.v.modelo)}</div></td><td class="num">${x.viagens}</td><td class="num">${fmtQ(x.km)}</td><td class="num">${fmtMT(x.receita)}</td><td class="num">${fmtMT(x.despesas)}</td><td class="num ${x.lucro < 0 ? 't-vermelho' : 't-verde'}"><b>${fmtMT(x.lucro)}</b></td><td class="num">${x.receita ? fmtPct(x.lucro / x.receita) : '—'}</td><td class="num">${x.km ? fmtMT(x.receita / x.km) : '—'}</td></tr>`).join('')}
      <tr><td colspan="4" class="t-suave">Despesas gerais (sem veículo: salários, seguros da empresa, licenças…)</td><td class="num">${fmtMT(fixas)}</td><td class="num t-vermelho">${fmtMT(-fixas)}</td><td colspan="2"></td></tr>
      </tbody><tfoot><tr><td>Total</td><td class="num">${soma(porV, x => x.viagens)}</td><td class="num">${fmtQ(soma(porV, x => x.km))}</td><td class="num">${fmtMT(soma(porV, x => x.receita))}</td><td class="num">${fmtMT(soma(porV, x => x.despesas) + fixas)}</td><td class="num">${fmtMT(soma(porV, x => x.lucro) - fixas)}</td><td colspan="2"></td></tr></tfoot></table></div>`, '', true)}</div>`;
};

/* ---------- Receitas, despesas, pagamentos ---------- */
PT.receitas = () => {
  const P = 't-rec';
  if (!filtros[P]) filtros[P] = { de: ultimosMeses(3)[0] + '-01', ate: hoje() };
  const fe = filtro(P, 'estado', ''), fc = filtro(P, 'cli', '');
  const lista = db.receitas.filter(r => noPeriodo(P, r.data) && (!fe || calcT.estadoReceita(r) === fe) && (!fc || r.clienteId == fc)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  return cabecalho('Receitas', 'O que os clientes devem pagar: criadas automaticamente por cada viagem, ou registadas à mão.', btn(ic('carteira', 15) + 'Registar pagamento', 't-novo-receb') + btnPri('Nova receita', 't-nova-receita'))
    + `<div class="grelha g3">${kpi('Receitas no período', fmtCurto(soma(lista, r => r.valor)), lista.length + ' registos', 'receita', 'verde')}${kpi('Recebido', fmtCurto(soma(lista, r => calcT.pagoReceita(r))), 'destas receitas', 'carteira', 'azul')}${kpi('Por receber', fmtCurto(soma(lista, r => Math.max(0, r.valor - calcT.pagoReceita(r)))), 'destas receitas', 'relogio', 'roxo')}</div>
    <div class="cartao mt"><div class="filtros">${selFiltro(P, 'estado', ['Pendente', 'Parcial', 'Pago'], 'Todos os estados')}${selFiltro(P, 'cli', db.clientes.map(c => [c.id, c.nome]), 'Todos os clientes')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div><div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Cliente</th><th>Descrição</th><th class="num">Valor</th><th class="num">Recebido</th><th>Estado</th><th></th></tr></thead><tbody>
    ${lista.map(r => { const p = calcT.pagoReceita(r), vi = porId('viagens', r.viagemId); return `<tr><td>${fmtData(r.data)}</td><td>${esc(nomeCli(r.clienteId))}</td><td>${vi ? `<a href="#/t/viagem/${vi.id}">${esc(r.descricao)}</a>` : esc(r.descricao)}</td><td class="num"><b>${fmtMT(r.valor)}</b></td><td class="num">${fmtMT(p)}${r.valor - p > 0.01 ? `<div class="l2 t-vermelho">falta ${fmtMT(r.valor - p)}</div>` : ''}</td><td>${etq(calcT.estadoReceita(r))}</td><td class="accoes-linha">${r.valor - p > 0.01 ? btn('Receber', 't-novo-receb', `data-rec="${r.id}"`, 'peq') : ''}${r.origem === 'VIAGEM' ? '' : `<button class="icone-btn" data-acc="editar" data-t="receitas" data-id="${r.id}">${ic('lapis', 15)}</button><button class="icone-btn" data-acc="apagar" data-t="receitas" data-id="${r.id}">${ic('lixo', 15)}</button>`}</td></tr>`; }).join('') || '<tr><td colspan="7" class="vazio">Sem receitas no período.</td></tr>'}
    </tbody><tfoot><tr><td colspan="3">Total</td><td class="num">${fmtMT(soma(lista, r => r.valor))}</td><td class="num">${fmtMT(soma(lista, r => calcT.pagoReceita(r)))}</td><td colspan="2"></td></tr></tfoot></table></div></div>`;
};
PT.despesas = () => {
  const P = 't-desp';
  if (!filtros[P]) filtros[P] = { de: mesDe(hoje()) + '-01', ate: hoje() };
  const q = filtro(P, 'q', ''), fc = filtro(P, 'cat', ''), fv = filtro(P, 'veic', '');
  const lista = db.vdespesas.filter(d => noPeriodo(P, d.data) && (!fc || d.categoria === fc) && (!fv || d.veiculoId == fv) && contem(d.descricao + ' ' + d.categoria + ' ' + (d.fornecedor || ''), q)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const orig = { COMBUSTIVEL: 'Criada pelo abastecimento', MANUTENCAO: 'Criada pela manutenção', VIAGEM: 'Despesa de viagem', ARMAZEM: 'Saída do armazém', DEPOSITO: 'Acerto do depósito' };
  return cabecalho('Despesas', 'Tudo o que sai: combustível, portagens, manutenção, salários, seguros…', btnPri('Nova despesa', 't-nova-despesa'))
    + `<div class="cartao"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Pesquisar descrição ou fornecedor…')}${selFiltro(P, 'cat', CATEG_DESP_T, 'Todas as categorias')}${selFiltro(P, 'veic', db.veiculos.map(v => [v.id, v.matricula]), 'Todos os veículos')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th>Veículo / viagem</th><th>Pagamento</th><th class="num">Valor</th><th></th></tr></thead><tbody>
    ${lista.map(d => { const vi = porId('viagens', d.viagemId); return `<tr><td>${fmtData(d.data)}</td><td>${etq(d.categoria)}</td><td>${esc(d.descricao)}${orig[d.origem] ? `<div class="l2">${orig[d.origem]}</div>` : ''}</td><td>${d.veiculoId ? esc(nomeVeic(d.veiculoId)) : '—'}${vi ? `<div class="l2"><a href="#/t/viagem/${vi.id}">${esc(vi.numero)}</a></div>` : ''}</td><td>${esc(d.metodo || '')}</td><td class="num"><b>${fmtMT(d.valor)}</b></td>${['COMBUSTIVEL', 'MANUTENCAO', 'ARMAZEM'].includes(d.origem) ? '<td></td>' : accLinha('vdespesas', d.id, clipAnexos(d, 'vdespesas'))}</tr>`; }).join('') || '<tr><td colspan="7" class="vazio">Sem despesas no período.</td></tr>'}
    </tbody><tfoot><tr><td colspan="5">Total</td><td class="num">${fmtMT(soma(lista, d => d.valor))}</td><td></td></tr></tfoot></table></div></div>`;
};
PT.pagamentos = () => {
  const P = 't-pag';
  if (!filtros[P]) filtros[P] = { de: mesDe(hoje()) + '-01', ate: hoje() };
  const fm = filtro(P, 'met', '');
  const lista = db.recebimentos.filter(p => noPeriodo(P, p.data) && (!fm || p.metodo === fm)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const porMet = METODOS.map((m, i) => ({ nome: m, valor: soma(lista.filter(p => p.metodo === m), p => p.valor), cor: CORES[i] })).filter(x => x.valor);
  return cabecalho('Pagamentos', 'Dinheiro recebido dos clientes, por receita.', btnPri('Registar pagamento', 't-novo-receb'))
    + `<div class="grelha" style="grid-template-columns:2fr 1fr"><div class="cartao"><div class="filtros">${selFiltro(P, 'met', METODOS, 'Todos os métodos')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Cliente / receita</th><th>Método</th><th>Referência</th><th class="num">Valor</th><th></th></tr></thead><tbody>
    ${lista.map(p => { const r = porId('receitas', p.receitaId); return `<tr><td>${fmtData(p.data)}</td><td>${esc(nomeCli(r?.clienteId))}<div class="l2">${esc(r?.descricao || '')}</div></td><td>${esc(p.metodo)}</td><td>${esc(p.ref || '')}</td><td class="num"><b>${fmtMT(p.valor)}</b></td><td class="accoes-linha"><button class="icone-btn" data-acc="apagar" data-t="recebimentos" data-id="${p.id}">${ic('lixo', 15)}</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="vazio">Sem pagamentos no período.</td></tr>'}
    </tbody><tfoot><tr><td colspan="4">Total</td><td class="num">${fmtMT(soma(lista, p => p.valor))}</td><td></td></tr></tfoot></table></div></div>
    ${painel('Por método', 'No período', barrasLista(porMet))}</div>`;
};
PT.clientes = () => paginaClientes('t');

/* ---------- Relatórios ---------- */
PT.relatorios = () => {
  const P = 't-rel', per = periodoSel(P, 'mes'), { de, ate } = per, tipo = filtro(P, 'tipo', 'frota');
  let corpo = '';
  const vs = db.viagens.filter(v => v.data >= de && v.data <= ate).sort((a, b) => a.data.localeCompare(b.data));
  if (tipo === 'frota') {
    const linhas = db.veiculos.map(v => ({ v, ...calcT.veiculo(v.id, de, ate) }));
    corpo = `<h3>Por veículo</h3><table><thead><tr><th>Veículo</th><th class="num">Viagens</th><th class="num">Km</th><th class="num">Litros</th><th class="num">Consumo</th><th class="num">Receita</th><th class="num">Despesas</th><th class="num">Lucro</th></tr></thead><tbody>${linhas.map(x => `<tr><td>${esc(descVeic(x.v))}</td><td class="num">${x.viagens}</td><td class="num">${fmtQ(x.km)}</td><td class="num">${fmtQ(Math.round(x.litros))}</td><td class="num">${fmtCons(x.v, x.consumo)}</td><td class="num">${fmtMT(x.receita)}</td><td class="num">${fmtMT(x.despesas)}</td><td class="num">${fmtMT(x.lucro)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td class="num">${soma(linhas, x => x.viagens)}</td><td class="num">${fmtQ(soma(linhas, x => x.km))}</td><td class="num">${fmtQ(Math.round(soma(linhas, x => x.litros)))}</td><td></td><td class="num">${fmtMT(soma(linhas, x => x.receita))}</td><td class="num">${fmtMT(soma(linhas, x => x.despesas))}</td><td class="num">${fmtMT(soma(linhas, x => x.lucro))}</td></tr></tfoot></table>
      <h3>Por motorista</h3><table><thead><tr><th>Motorista</th><th class="num">Viagens</th><th class="num">Km</th><th class="num">Receita gerada</th></tr></thead><tbody>${db.motoristas.map(m => { const x = vs.filter(v => v.motoristaId === m.id && v.estado !== 'Cancelada'); return `<tr><td>${esc(m.nome)}</td><td class="num">${x.length}</td><td class="num">${fmtQ(soma(x, v => calcT.kmViagem(v) || 0))}</td><td class="num">${fmtMT(soma(x, v => v.preco))}</td></tr>`; }).join('')}</tbody></table>`;
  } else if (tipo === 'viagens') {
    corpo = `<h3>Viagens</h3><table><thead><tr><th>Nº</th><th>Data</th><th>Rota</th><th>Cliente</th><th>Veículo</th><th>Estado</th><th class="num">Receita</th><th class="num">Despesas</th><th class="num">Lucro</th></tr></thead><tbody>${vs.map(v => `<tr><td>${esc(v.numero)}</td><td>${fmtData(v.data)}</td><td>${rotaTxt(v)}</td><td>${esc(nomeCli(v.clienteId))}</td><td>${esc(nomeVeic(v.veiculoId))}</td><td>${esc(v.estado)}</td><td class="num">${fmtMT(v.estado === 'Cancelada' ? 0 : v.preco)}</td><td class="num">${fmtMT(calcT.despViagem(v.id))}</td><td class="num">${fmtMT(calcT.lucroViagem(v))}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="6">Total</td><td class="num">${fmtMT(soma(vs.filter(v => v.estado !== 'Cancelada'), v => v.preco))}</td><td class="num">${fmtMT(soma(vs, v => calcT.despViagem(v.id)))}</td><td class="num">${fmtMT(soma(vs, v => calcT.lucroViagem(v)))}</td></tr></tfoot></table>`;
  } else if (tipo === 'financeiro') {
    const rec = calcT.receitasPeriodo(de, ate), desp = calcT.despesasPeriodo(de, ate);
    corpo = `<h3>Resumo</h3><table><tbody><tr><td>Receitas (viagens e outras)</td><td class="num">${fmtMT(rec)}</td></tr><tr><td>Recebido dos clientes</td><td class="num">${fmtMT(calcT.recebidoPeriodo(de, ate))}</td></tr><tr><td>Despesas</td><td class="num">${fmtMT(desp)}</td></tr><tr><td><b>Lucro</b></td><td class="num"><b>${fmtMT(rec - desp)}</b></td></tr><tr><td>Total a receber (hoje)</td><td class="num">${fmtMT(calcT.porReceber())}</td></tr></tbody></table>
      <h3>Despesas por categoria</h3><table><thead><tr><th>Categoria</th><th class="num">Valor</th></tr></thead><tbody>${CATEG_DESP_T.map(c => [c, calcT.despesasPeriodo(de, ate, d => d.categoria === c)]).filter(x => x[1]).map(([c, v]) => `<tr><td>${c}</td><td class="num">${fmtMT(v)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td class="num">${fmtMT(desp)}</td></tr></tfoot></table>
      <h3>Clientes com valores em dívida</h3><table><thead><tr><th>Cliente</th><th class="num">Em dívida</th></tr></thead><tbody>${db.clientes.map(c => [c, soma(db.receitas.filter(r => r.clienteId === c.id), r => Math.max(0, r.valor - calcT.pagoReceita(r)))]).filter(x => x[1] > 0.01).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<tr><td>${esc(c.nome)}</td><td class="num">${fmtMT(v)}</td></tr>`).join('') || '<tr><td colspan="2">Nenhum.</td></tr>'}</tbody></table>`;
  } else if (tipo === 'combustivel') {
    const ab = db.abastecimentos.filter(a => a.data >= de && a.data <= ate).sort((a, b) => a.data.localeCompare(b.data));
    corpo = `<h3>Abastecimentos</h3><table><thead><tr><th>Data</th><th>Veículo</th><th>Motorista</th><th>Posto</th><th class="num">Litros</th><th class="num">Preço/L</th><th class="num">Total</th><th class="num">Odómetro</th></tr></thead><tbody>${ab.map(a => `<tr><td>${fmtData(a.data)}</td><td>${esc(nomeVeic(a.veiculoId))}</td><td>${esc(nomeQuem(a))}</td><td>${esc(a.posto || '')}</td><td class="num">${fmtQ(a.litros)}</td><td class="num">${fmtMT(a.precoLitro)}</td><td class="num">${fmtMT(a.total)}</td><td class="num">${a.odometro ? fmtQ(a.odometro) : ''}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="4">Total</td><td class="num">${fmtQ(soma(ab, a => a.litros))}</td><td></td><td class="num">${fmtMT(soma(ab, a => a.total))}</td><td></td></tr></tfoot></table>`;
  } else {
    corpo = `<h3>Documentos</h3><table><thead><tr><th>Documento</th><th>De</th><th>Número</th><th>Validade</th><th>Estado</th></tr></thead><tbody>${db.documentos.slice().sort((a, b) => (a.validade || '9').localeCompare(b.validade || '9')).map(d => `<tr><td>${esc(d.tipo)}</td><td>${esc(calcT.entidadeDoc(d))}</td><td>${esc(d.numero || '')}</td><td>${fmtData(d.validade)}</td><td>${calcT.estadoDoc(d)}</td></tr>`).join('')}</tbody></table>
      <h3>Cartas de condução</h3><table><thead><tr><th>Motorista</th><th>Carta</th><th>Categoria</th><th>Validade</th><th>Estado</th></tr></thead><tbody>${db.motoristas.map(m => `<tr><td>${esc(m.nome)}</td><td>${esc(m.numeroCarta || '')}</td><td>${esc(m.categoriaCarta || '')}</td><td>${fmtData(m.validadeCarta)}</td><td>${calcT.estadoCarta(m)}</td></tr>`).join('')}</tbody></table>`;
  }
  const nomes = { frota: 'Relatório da frota', viagens: 'Relatório de viagens', financeiro: 'Relatório financeiro', combustivel: 'Relatório de combustível', documentos: 'Documentos e validades' };
  return cabecalho('Relatórios', 'Frota, viagens, finanças, combustível e documentos — para imprimir, PDF ou Excel.', btn(ic('descarregar', 15) + 'Excel (CSV)', 'csv') + btn(ic('ficheiro', 15) + 'PDF', 'pdf') + btn(ic('imprimir', 15) + 'Imprimir', 'imprimir', '', 'pri'))
    + `<div class="cartao nao-imprimir" style="margin-bottom:14px"><div class="filtros" style="border:0">${selFiltro(P, 'tipo', Object.entries(nomes))}${per.html}</div></div>`
    + relatorioHTML(nomes[tipo] + ' — ' + nomeNeg('t'), `${per.nome}: ${fmtData(de)} a ${fmtData(ate)}`, corpo);
};

/* ==================================================================
   FORMULÁRIOS
   ================================================================== */
const optVeic = (todos) => db.veiculos.filter(v => todos || v.estado !== 'Inactivo').map(v => [v.id, descVeic(v)]);
const optMot = (todos) => db.motoristas.filter(m => todos || m.estado === 'Activo').map(m => [m.id, m.nome]);
const optCli = () => db.clientes.map(c => [c.id, c.nome]).sort((a, b) => a[1].localeCompare(b[1]));

Object.assign(FORMS, {
  veiculos(reg) {
    const val = reg ? { ...reg, medidor: reg.medidor || (porHoras(reg) ? 'horas' : 'km') } : { tipo: 'Camião', medidor: 'km', combustivel: 'Diesel', estado: 'Disponível', km: 0 };
    abrirForm({ titulo: reg ? (porHoras(reg) ? 'Editar máquina' : 'Editar veículo') : 'Novo veículo / máquina', largo: true, valores: val,
      campos: [{ n: 'tipo', l: 'Tipo', req: 1, lista: TODOS_TIPOS, ph: 'Escolha ou escreva: camião, empilhadora, escavadora…', ajuda: 'Pode escrever um tipo que não esteja na lista' },
        { n: 'medidor', l: 'Como se mede o uso', t: 'select', opts: [['km', 'Quilómetros (conta-quilómetros)'], ['horas', 'Horas de trabalho (horímetro)']], ajuda: 'Camiões e viaturas: km. Máquinas, empilhadoras, geradores: horas.' },
        { n: 'matricula', l: 'Matrícula ou nº interno', req: 1, ph: 'AAA-123-MC ou EMP-01' }, { n: 'marca', l: 'Marca', req: 1 }, { n: 'modelo', l: 'Modelo', req: 1 },
        { n: 'ano', l: 'Ano', t: 'number', min: 1950, nulo: 1 }, { n: 'cor', l: 'Cor' }, { n: 'chassis', l: 'Nº de chassis / série' }, { n: 'capacidade', l: 'Capacidade (t)', t: 'number', min: 0, step: 0.5, nulo: 1 },
        { n: 'combustivel', l: 'Combustível', t: 'select', opts: COMBUST }, { n: 'consumoRef', l: 'Consumo de referência', t: 'number', min: 0, step: 0.5, nulo: 1, ajuda: 'L/100 km para viaturas, L/hora para máquinas' },
        { n: 'km', l: 'Leitura actual (km ou horas)', t: 'number', min: 0, req: 1, ajuda: 'O que marca hoje o conta-quilómetros ou o horímetro' }, { n: 'estado', l: 'Estado', t: 'select', opts: ESTADOS_VEIC }, { n: 'notas', l: 'Notas', t: 'textarea', cheio: 1 }],
      guardar(v) {
        v.matricula = v.matricula.toUpperCase(); v.tipo = v.tipo.trim();
        if (!v.medidor) v.medidor = TIPOS_MAQ.includes(v.tipo) ? 'horas' : 'km';
        if (db.veiculos.some(x => x.matricula.toUpperCase() === v.matricula && x.id !== reg?.id)) return `Já existe um veículo ou máquina com a matrícula / nº ${v.matricula}.`;
        if (v.ano && (v.ano > new Date().getFullYear() + 1)) return 'Ano inválido.';
        reg ? actualizar('veiculos', reg.id, v) : inserir('veiculos', v); auditar(porHoras(v) ? 'Máquina' : 'Veículo', `${v.matricula} (${v.tipo})`);
      } });
  },
  motoristas(reg) {
    abrirForm({ titulo: reg ? 'Editar motorista' : 'Novo motorista', largo: true, valores: reg || { estado: 'Activo', categoriaCarta: 'C' },
      campos: [{ n: 'nome', l: 'Nome completo', req: 1, cheio: 1 }, { n: 'telefone', l: 'Telefone' }, { n: 'bi', l: 'Nº do BI' }, { n: 'nuit', l: 'NUIT' }, { n: 'nascimento', l: 'Data de nascimento', t: 'date' },
        { n: 'numeroCarta', l: 'Nº da carta de condução' }, { n: 'categoriaCarta', l: 'Categoria da carta', ph: 'C, C+E, D…' }, { n: 'validadeCarta', l: 'Validade da carta', t: 'date' },
        { n: 'admissao', l: 'Data de contratação', t: 'date' }, { n: 'salario', l: 'Salário (MZN)', t: 'number', min: 0, nulo: 1 }, { n: 'estado', l: 'Estado', t: 'select', opts: ESTADOS_MOT },
        { n: 'endereco', l: 'Endereço', cheio: 1 }, { n: 'notas', l: 'Notas', t: 'textarea', cheio: 1 }],
      guardar(v) { reg ? actualizar('motoristas', reg.id, v) : inserir('motoristas', v); auditar('Motorista', v.nome); } });
  },
  documentos(reg, ent) {
    const ents = [['E:0', 'Empresa — ' + db.empresa.nome], ...db.veiculos.map(v => ['V:' + v.id, 'Veículo — ' + descVeic(v)]), ...db.motoristas.map(m => ['M:' + m.id, 'Motorista — ' + m.nome])];
    const cod = d => ({ 'Veículo': 'V', 'Motorista': 'M', 'Empresa': 'E' }[d.entidade] + ':' + (d.entidadeId || 0));
    abrirForm({ titulo: reg ? 'Editar documento' : 'Novo documento', valores: reg ? { ...reg, ent: cod(reg) } : { ent: ent || ents[1]?.[0] || 'E:0', emissao: hoje() },
      campos: [{ n: 'ent', l: 'De quem é', t: 'select', opts: ents, req: 1, cheio: 1 }, { n: 'tipo', l: 'Tipo de documento', req: 1, lista: [...new Set(Object.values(TIPOS_DOC).flat())] }, { n: 'numero', l: 'Número' },
        { n: 'emissao', l: 'Emissão', t: 'date' }, { n: 'validade', l: 'Validade', t: 'date', ajuda: 'O sistema avisa 30 dias antes' }, { n: 'notas', l: 'Notas', t: 'textarea', cheio: 1 }],
      guardar(v) {
        const [k, id] = v.ent.split(':'); delete v.ent;
        v.entidade = { V: 'Veículo', M: 'Motorista', E: 'Empresa' }[k]; v.entidadeId = +id || null;
        if (v.validade && v.emissao && v.validade < v.emissao) return 'A validade não pode ser antes da emissão.';
        reg ? actualizar('documentos', reg.id, v) : inserir('documentos', v); auditar('Documento', `${v.tipo} — ${calcT.entidadeDoc(v)}`);
      } });
  },
  viagens(reg, pre = {}) {
    const val = reg ? { ...reg } : { data: hoje(), dataFim: somarDias(hoje(), 2), preco: 0, adiantamento: 0, metodo: 'Transferência', ...pre };
    abrirForm({ titulo: reg ? `Editar ${reg.numero}` : 'Nova viagem', largo: true, valores: val,
      campos: [{ n: 'clienteId', l: 'Cliente', t: 'select', opts: optCli(), vazio: 'Escolha o cliente…', req: 1, int: 1, cheio: 1 },
        { n: 'data', l: 'Partida', t: 'date', req: 1 }, { n: 'dataFim', l: 'Regresso previsto', t: 'date' },
        { n: 'origem', l: 'Origem', req: 1, lista: ['Beira', 'Dondo', 'Chimoio', 'Tete', 'Maputo', 'Quelimane', 'Nampula', 'Nacala', 'Inchope', 'Caia', 'Nhamatanda', 'Gorongosa'] }, { n: 'destino', l: 'Destino', req: 1, lista: ['Beira', 'Dondo', 'Chimoio', 'Tete', 'Maputo', 'Quelimane', 'Nampula', 'Nacala', 'Inchope', 'Caia', 'Nhamatanda', 'Gorongosa', 'Machipanda'] },
        { n: 'veiculoId', l: 'Veículo', t: 'select', opts: optVeic(!!reg), vazio: 'Por atribuir', int: 1 }, { n: 'motoristaId', l: 'Motorista', t: 'select', opts: optMot(!!reg), vazio: 'Por atribuir', int: 1 },
        { n: 'carga', l: 'Carga', ph: 'Cimento ensacado, blocos, combustível…' }, { n: 'peso', l: 'Peso (kg)', t: 'number', min: 0, nulo: 1 },
        { n: 'distancia', l: 'Distância estimada (km)', t: 'number', min: 0, nulo: 1 }, ...(verDinheiro() ? [{ n: 'preco', l: 'Preço do frete (MZN)', t: 'number', min: 0, req: 1, ajuda: 'Cria automaticamente a receita do cliente' }, { n: 'premio', l: 'Prémio do motorista (MZN)', t: 'number', min: 0, nulo: 1, ajuda: 'Soma-se ao salário do motorista no mês da viagem' }] : []),
        ...(reg || !verDinheiro() ? [] : [{ n: 'adiantamento', l: 'Adiantamento recebido (MZN)', t: 'number', min: 0 }, { n: 'metodo', l: 'Método do adiantamento', t: 'select', opts: METODOS }]),
        { n: 'notas', l: 'Observações', t: 'textarea', cheio: 1 }],
      guardar(v) {
        if (v.dataFim && v.dataFim < v.data) return 'O regresso não pode ser antes da partida.';
        if (v.origem.trim().toLowerCase() === v.destino.trim().toLowerCase()) return 'A origem e o destino são iguais.';
        const ve = porId('veiculos', v.veiculoId), mo = porId('motoristas', v.motoristaId);
        if (ve && (!reg || reg.veiculoId !== ve.id) && ['Inactivo', 'Em manutenção'].includes(ve.estado)) return `O veículo ${ve.matricula} está ${ve.estado.toLowerCase()}.`;
        if (mo && (!reg || reg.motoristaId !== mo.id) && mo.estado !== 'Activo') return `O motorista ${mo.nome} está ${mo.estado.toLowerCase()}.`;
        if (mo && mo.validadeCarta && mo.validadeCarta < v.data) return `A carta de condução de ${mo.nome} está vencida (${fmtData(mo.validadeCarta)}).`;
        if (ve && v.peso && ve.capacidade && v.peso > ve.capacidade * 1000) return `A carga (${fmtQ(v.peso)} kg) passa a capacidade do ${ve.matricula} (${fmtQ(ve.capacidade)} t).`;
        if (verDinheiro()) {
          const p0 = reg ? calcT.premio(reg) : 0, mudou = reg && ((+reg.premio || 0) !== (+v.premio || 0) || (p0 && (reg.motoristaId !== v.motoristaId || mesDe(reg.data) !== mesDe(v.data))));
          if (v.premio > 0 && !v.motoristaId) return 'Escolha o motorista para dar o prémio.';
          const fechado = (mid, d) => mid && pessoal.pago('t', mesDe(d), 'M:' + mid);
          if ((mudou && fechado(reg.motoristaId, reg.data)) || (v.premio > 0 && (!reg || mudou) && fechado(v.motoristaId, v.data))) return `O salário de ${fmtMes(mesDe(v.data))} deste motorista já foi pago — o prémio não pode ser alterado (anule o pagamento primeiro).`;
        } else if (reg) v.premio = reg.premio;
        const adiant = v.adiantamento || 0, metodo = v.metodo; delete v.adiantamento; delete v.metodo;
        if (!verDinheiro() && !reg) v.preco = 0;
        if (adiant > (v.preco || 0)) return 'O adiantamento é maior do que o preço.';
        let vi;
        if (reg) { vi = actualizar('viagens', reg.id, v); auditar('Editou viagem', reg.numero); }
        else { vi = inserir('viagens', Object.assign(v, { numero: proximoNumeroViagem(v.data), estado: 'Planeada', kmInicial: null, kmFinal: null })); auditar('Nova viagem', `${vi.numero} — ${v.origem} → ${v.destino}`); }
        sincReceitaViagem(vi);
        if (adiant > 0) { const r = calcT.receitaDaViagem(vi); if (r) inserir('recebimentos', { receitaId: r.id, data: vi.data, valor: adiant, metodo, ref: 'Adiantamento' }); }
        if (!reg) setTimeout(() => { ir('#/t/viagem/' + vi.id); toast(`Viagem ${vi.numero} criada`); }, 30);
      } });
  },
  vdespesas(reg, pre = {}) {
    const viagem = porId('viagens', reg?.viagemId || pre.viagemId);
    abrirForm({ anexos: 'Foto da requisição / recibo', titulo: reg ? 'Editar despesa' : viagem ? `Despesa da viagem ${viagem.numero}` : 'Nova despesa', valores: reg || { data: hoje(), metodo: 'Numerário', categoria: viagem ? 'Portagens' : 'Outros', viagemId: viagem?.id, veiculoId: viagem?.veiculoId, motoristaId: viagem?.motoristaId },
      campos: [{ n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'categoria', l: 'Categoria', t: 'select', opts: CATEG_DESP_T.filter(c => c !== 'Combustível' || reg), req: 1 }, { n: 'descricao', l: 'Descrição', req: 1, cheio: 1 },
        { n: 'valor', l: 'Valor (MZN)', t: 'number', min: 0.01, req: 1 }, { n: 'metodo', l: 'Pago por', t: 'select', opts: METODOS },
        { n: 'veiculoId', l: 'Veículo', t: 'select', opts: optVeic(true), vazio: '— Despesa geral —', int: 1 }, { n: 'viagemId', l: 'Viagem', t: 'select', opts: db.viagens.slice(-60).reverse().map(x => [x.id, `${x.numero} — ${x.origem} → ${x.destino}`]), vazio: '— Nenhuma —', int: 1 },
        { n: 'fornecedor', l: 'Fornecedor' }, { n: 'documento', l: 'Nº do recibo / factura' }],
      guardar(v) {
        const vi = porId('viagens', v.viagemId); if (vi && !v.veiculoId) v.veiculoId = vi.veiculoId;
        if (vi) v.motoristaId = vi.motoristaId;
        v.origem = reg?.origem || (vi ? 'VIAGEM' : 'MANUAL');
        reg ? actualizar('vdespesas', reg.id, v) : inserir('vdespesas', v); auditar('Despesa (transportes)', `${v.descricao} — ${fmtMT(v.valor)}`); setTimeout(() => toast('Despesa guardada'), 50);
      } });
  },
  abastecimentos(reg, pre = {}) {
    const val = reg || { data: hoje(), metodo: 'Numerário', precoLitro: db.abastecimentos.at(-1)?.precoLitro || 87.5, ...pre };
    if (!reg && val.veiculoId) val.odometro = porId('veiculos', val.veiculoId)?.km || '';
    abrirForm({ titulo: reg ? 'Editar abastecimento' : 'Registar abastecimento', valores: val,
      campos: [{ n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'veiculoId', l: 'Veículo', t: 'select', opts: optVeic(!!reg), req: 1, int: 1 }, { n: 'motoristaId', l: 'Motorista', t: 'select', opts: optMot(true), vazio: '—', int: 1 },
        { n: 'viagemId', l: 'Viagem (opcional)', t: 'select', opts: db.viagens.filter(x => x.estado !== 'Cancelada').slice(-40).reverse().map(x => [x.id, `${x.numero} — ${nomeVeic(x.veiculoId)} — ${x.origem} → ${x.destino}`]), vazio: '— Nenhuma —', int: 1 },
        { n: 'posto', l: 'Posto', lista: ['Petromoc', 'Galp', 'Total', 'Puma', 'Engen'] }, { n: 'litros', l: 'Litros', t: 'number', min: 0.1, step: 0.01, req: 1 }, { n: 'precoLitro', l: 'Preço por litro (MZN)', t: 'number', min: 0, step: 0.01, req: 1 },
        { n: 'odometro', l: 'Odómetro / horímetro', t: 'number', min: 0, nulo: 1, ajuda: 'km nas viaturas, horas nas máquinas — serve para calcular o consumo' }, { n: 'metodo', l: 'Pago por', t: 'select', opts: [...METODOS, 'Cartão de frota', 'Crédito no posto'] }, { n: 'recibo', l: 'Nº do recibo' }],
      guardar(v) {
        v.total = arred(v.litros * v.precoLitro);
        const ve = porId('veiculos', v.veiculoId);
        if (v.odometro && ve && !reg && v.odometro + 1 < (ve.km || 0) - 50000) return `A leitura parece errada (muito abaixo dos ${fmtLeit(ve)} registados).`;
        const vi = porId('viagens', v.viagemId); if (vi && !v.motoristaId) v.motoristaId = vi.motoristaId;
        const a = reg ? actualizar('abastecimentos', reg.id, v) : inserir('abastecimentos', v);
        sincDespesaAbast(a); auditar('Abastecimento', `${nomeVeic(v.veiculoId)} — ${fmtQ(v.litros)} L`); setTimeout(() => toast(`Abastecimento registado: ${fmtQ(v.litros)} L — ${fmtMT(v.total)}`), 50);
      } });
  },
  vmanutencoes(reg, pre = {}) {
    abrirForm({ titulo: reg ? 'Editar manutenção' : 'Nova manutenção', largo: true, valores: reg || { data: hoje(), tipo: 'Preventiva', estado: 'Agendada', custoPecas: 0, custoMaoObra: 0, ...pre },
      campos: [{ n: 'veiculoId', l: 'Veículo', t: 'select', opts: optVeic(true), req: 1, int: 1 }, { n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'tipo', l: 'Tipo', t: 'select', opts: ['Preventiva', 'Correctiva'] }, { n: 'estado', l: 'Estado', t: 'select', opts: ['Agendada', 'Em curso', 'Concluída'] },
        { n: 'descricao', l: 'O que foi / vai ser feito', req: 1, cheio: 1 }, { n: 'oficina', l: 'Oficina' }, { n: 'mecanico', l: 'Mecânico' }, { n: 'odometro', l: 'Odómetro / horímetro', t: 'number', min: 0, nulo: 1 },
        { n: 'custoPecas', l: 'Custo das peças (MZN)', t: 'number', min: 0 }, { n: 'custoMaoObra', l: 'Mão-de-obra (MZN)', t: 'number', min: 0 },
        { n: 'proximaData', l: 'Próxima revisão (data)', t: 'date' }, { n: 'proximaKm', l: 'Próxima revisão (km ou horas)', t: 'number', min: 0, nulo: 1 }, { n: 'notas', l: 'Notas', t: 'textarea', cheio: 1 }],
      guardar(v) {
        v.total = arred((v.custoPecas || 0) + (v.custoMaoObra || 0));
        const m = reg ? actualizar('vmanutencoes', reg.id, v) : inserir('vmanutencoes', v);
        sincDespesaManut(m); auditar('Manutenção de veículo', `${nomeVeic(v.veiculoId)} — ${v.descricao}`);
      } });
  },
  receitas(reg) {
    abrirForm({ titulo: reg ? 'Editar receita' : 'Nova receita', valores: reg || { data: hoje() },
      campos: [{ n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'clienteId', l: 'Cliente', t: 'select', opts: optCli(), vazio: 'Escolha…', req: 1, int: 1 }, { n: 'descricao', l: 'Descrição', req: 1, cheio: 1, ph: 'Aluguer de camião, armazenagem…' }, { n: 'valor', l: 'Valor (MZN)', t: 'number', min: 0.01, req: 1 }, { n: 'notas', l: 'Notas', cheio: 1 }],
      guardar(v) { if (reg && v.valor + 0.01 < calcT.pagoReceita(reg)) return 'O valor não pode ser menor do que o já recebido.'; v.origem = 'MANUAL'; reg ? actualizar('receitas', reg.id, v) : inserir('receitas', v); auditar('Receita', `${v.descricao} — ${fmtMT(v.valor)}`); } });
  },
  recebimentos(reg, rec) {
    const abertas = db.receitas.filter(r => r.valor - calcT.pagoReceita(r) > 0.01).sort((a, b) => a.data.localeCompare(b.data));
    if (!abertas.length) return toast('Não há receitas por receber.');
    const r0 = porId('receitas', rec) || abertas[0];
    abrirForm({ titulo: 'Registar pagamento do cliente', valores: { data: hoje(), receitaId: r0.id, metodo: 'Transferência', valor: arred(r0.valor - calcT.pagoReceita(r0)) },
      campos: [{ n: 'receitaId', l: 'Receita', t: 'select', opts: abertas.map(r => [r.id, `${nomeCli(r.clienteId)} — ${r.descricao} (falta ${fmtMT(r.valor - calcT.pagoReceita(r))})`]), req: 1, int: 1, cheio: 1 },
        { n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'valor', l: 'Valor (MZN)', t: 'number', min: 0.01, req: 1 }, { n: 'metodo', l: 'Método', t: 'select', opts: METODOS }, { n: 'ref', l: 'Referência', ph: 'ID da transacção, nº do cheque…' }],
      guardar(v) {
        const r = porId('receitas', v.receitaId), falta = r.valor - calcT.pagoReceita(r);
        if (v.valor > falta + 0.01) return `O valor é maior do que o que falta receber (${fmtMT(falta)}).`;
        inserir('recebimentos', v); auditar('Pagamento recebido (transportes)', `${nomeCli(r.clienteId)} — ${fmtMT(v.valor)}`); setTimeout(() => toast(`Pagamento de ${fmtMT(v.valor)} registado`), 50);
      } });
  },
});

REGRAS_APAGAR.veiculos = reg => { if (db.viagens.some(v => v.veiculoId === reg.id) || db.abastecimentos.some(a => a.veiculoId === reg.id)) return 'Este veículo tem viagens ou abastecimentos — mude o estado para Inactivo em vez de apagar.'; };
REGRAS_APAGAR.motoristas = reg => { if (db.viagens.some(v => v.motoristaId === reg.id)) return 'Este motorista tem viagens — mude o estado para Inactivo em vez de apagar.'; };
REGRAS_APAGAR.viagens = (reg, fase) => {
  const r = calcT.receitaDaViagem(reg);
  if (fase === 'verificar' && r && db.recebimentos.some(p => p.receitaId === r.id)) return 'Esta viagem já tem pagamentos do cliente — cancele-a em vez de apagar.';
  if (fase === 'limpar') { if (r) remover('receitas', r.id); db.vdespesas = db.vdespesas.filter(d => !(d.viagemId === reg.id && d.origem === 'VIAGEM')); for (const a of db.abastecimentos) if (a.viagemId === reg.id) { a.viagemId = null; sincDespesaAbast(a); } }
};
REGRAS_APAGAR.abastecimentos = (reg, fase) => { if (fase === 'limpar') db.vdespesas = db.vdespesas.filter(d => d.abastecimentoId !== reg.id); };
REGRAS_APAGAR.vmanutencoes = (reg, fase) => { if (fase === 'limpar') { db.vdespesas = db.vdespesas.filter(d => d.manutencaoId !== reg.id); } };
REGRAS_APAGAR.vdespesas = reg => { if (['COMBUSTIVEL', 'MANUTENCAO'].includes(reg.origem)) return 'Esta despesa vem de um abastecimento ou manutenção — altere-a lá.'; };
REGRAS_APAGAR.receitas = reg => { if (reg.origem === 'VIAGEM') return 'Esta receita pertence a uma viagem — altere o preço na viagem.'; if (db.recebimentos.some(p => p.receitaId === reg.id)) return 'Esta receita já tem pagamentos — apague-os primeiro.'; };

function fichaViagemHTML(v) {
  const desp = db.vdespesas.filter(d => d.viagemId === v.id), c = porId('clientes', v.clienteId), r = calcT.receitaDaViagem(v);
  return relatorioHTML(`Ficha de viagem ${v.numero}`, `${esc(v.origem)} → ${esc(v.destino)} · ${fmtData(v.data)} · ${esc(v.estado)}`, `
    <h3>Dados da viagem</h3><table><tbody>${[['Cliente', esc(c?.nome || '—') + (c?.nuit ? ' · NUIT ' + esc(c.nuit) : '')], ['Partida / regresso', `${fmtData(v.data)} → ${fmtData(v.dataFim)}`], ['Veículo', esc(descVeic(porId('veiculos', v.veiculoId)))], ['Motorista', esc(nomeMot(v.motoristaId))], ['Carga', esc(v.carga || '—') + (v.peso ? ` (${fmtQ(v.peso)} kg)` : '')], ['Quilometragem', `${v.kmInicial ?? '—'} → ${v.kmFinal ?? '—'}${calcT.kmViagem(v) != null ? ` (${fmtQ(calcT.kmViagem(v))} km)` : ''}`]].map(([k, x]) => `<tr><td style="width:35%">${k}</td><td>${x}</td></tr>`).join('')}</tbody></table>
    <h3>Conta da viagem</h3><table><thead><tr><th>Descrição</th><th class="num">Valor</th></tr></thead><tbody><tr><td><b>Frete</b></td><td class="num"><b>${fmtMT(v.estado === 'Cancelada' ? 0 : v.preco)}</b></td></tr>${desp.map(d => `<tr><td>${esc(d.categoria)} — ${esc(d.descricao)} <span class="t-suave">(${fmtData(d.data)})</span></td><td class="num">−${fmtMT(d.valor)}</td></tr>`).join('')}${calcT.premio(v) ? `<tr><td>Prémio do motorista — ${esc(nomeMot(v.motoristaId))}</td><td class="num">−${fmtMT(calcT.premio(v))}</td></tr>` : ''}</tbody><tfoot><tr><td>Lucro da viagem</td><td class="num">${fmtMT(calcT.lucroViagem(v))}</td></tr></tfoot></table>
    ${r ? `<h3>Pagamento do cliente</h3><table><tbody><tr><td>Valor</td><td class="num">${fmtMT(r.valor)}</td></tr><tr><td>Recebido</td><td class="num">${fmtMT(calcT.pagoReceita(r))}</td></tr><tr><td><b>Em falta</b></td><td class="num"><b>${fmtMT(r.valor - calcT.pagoReceita(r))}</b></td></tr></tbody></table>` : ''}
    ${v.notas ? `<p style="margin-top:14px"><b>Observações:</b> ${esc(v.notas)}</p>` : ''}
    <div style="display:flex;justify-content:space-between;margin-top:60px"><div style="border-top:1px solid #333;width:40%;padding-top:6px;text-align:center">Motorista</div><div style="border-top:1px solid #333;width:40%;padding-top:6px;text-align:center">Responsável</div></div>`, nomeNeg('t'));
}

Object.assign(ACC, {
  't-nova-viagem': d => FORMS.viagens(null, d.veic ? { veiculoId: +d.veic } : {}),
  't-novo-veiculo': () => FORMS.veiculos(),
  't-novo-motorista': () => FORMS.motoristas(),
  't-nova-despesa': () => FORMS.vdespesas(),
  't-desp-viagem': d => FORMS.vdespesas(null, { viagemId: +d.id }),
  't-novo-abast': d => { const vi = porId('viagens', d.viagem); FORMS.abastecimentos(null, vi ? { viagemId: vi.id, veiculoId: vi.veiculoId, motoristaId: vi.motoristaId } : d.veic ? { veiculoId: +d.veic } : {}); },
  't-nova-manut': d => FORMS.vmanutencoes(null, d.veic ? { veiculoId: +d.veic } : {}),
  't-novo-doc': d => FORMS.documentos(null, d.ent),
  't-nova-receita': () => FORMS.receitas(),
  't-novo-receb': d => FORMS.recebimentos(null, +d.rec || undefined),
  't-actualizar': () => { redesenhar(); toast('Actualizado'); },
  't-iniciar': d => {
    const v = porId('viagens', d.id), ve = porId('veiculos', v.veiculoId);
    if (!ve || !v.motoristaId) { toast('Atribua o veículo e o motorista antes de iniciar.'); FORMS.viagens(v); return; }
    const outra = calcT.viagemActiva(ve.id); if (outra && outra.id !== v.id) return toast(`${ve.matricula} já está na viagem ${outra.numero}.`);
    abrirForm({ titulo: `Iniciar ${v.numero}`, valores: { data: v.data > hoje() ? hoje() : v.data, kmInicial: ve.km || 0 }, campos: [{ n: 'data', l: 'Data de partida', t: 'date', req: 1 }, { n: 'kmInicial', l: `Quilometragem à saída (${ve.matricula})`, t: 'number', min: 0, req: 1 }],
      guardar(x) { Object.assign(v, { data: x.data, kmInicial: x.kmInicial, estado: 'Em andamento' }); ve.estado = 'Em viagem'; if (x.kmInicial > ve.km) ve.km = x.kmInicial; sincReceitaViagem(v); auditar('Iniciou viagem', v.numero); setTimeout(() => toast(`${v.numero} em andamento`), 50); } });
  },
  't-concluir': d => {
    const v = porId('viagens', d.id), ve = porId('veiculos', v.veiculoId);
    abrirForm({ titulo: `Concluir ${v.numero}`, valores: { dataFim: hoje(), kmFinal: v.kmInicial != null && v.distancia ? v.kmInicial + v.distancia : ve?.km },
      campos: [{ n: 'dataFim', l: 'Data de chegada', t: 'date', req: 1 }, { n: 'kmFinal', l: 'Quilometragem à chegada', t: 'number', min: 0, req: 1, ajuda: v.kmInicial != null ? `Saiu com ${fmtQ(v.kmInicial)} km` : '' }, { n: 'notas', l: 'Observações', t: 'textarea', cheio: 1 }],
      guardar(x) {
        if (v.kmInicial != null && x.kmFinal < v.kmInicial) return 'A quilometragem final não pode ser menor do que a inicial.';
        if (x.dataFim < v.data) return 'A chegada não pode ser antes da partida.';
        Object.assign(v, { dataFim: x.dataFim, kmFinal: x.kmFinal, estado: 'Concluída' }); if (x.notas) v.notas = (v.notas ? v.notas + '\n' : '') + x.notas;
        if (ve) { if (x.kmFinal > ve.km) ve.km = x.kmFinal; if (ve.estado === 'Em viagem') ve.estado = 'Disponível'; }
        auditar('Concluiu viagem', `${v.numero} — ${fmtQ(calcT.kmViagem(v) || 0)} km`); setTimeout(() => toast(`${v.numero} concluída`), 50);
      } });
  },
  't-cancelar': d => {
    const v = porId('viagens', d.id); if (!confirm(`Cancelar a viagem ${v.numero}?`)) return;
    const r = calcT.receitaDaViagem(v);
    if (r && db.recebimentos.some(p => p.receitaId === r.id)) { alert('Esta viagem tem pagamentos do cliente. Apague ou devolva os pagamentos antes de cancelar.'); return; }
    const ve = porId('veiculos', v.veiculoId); if (v.estado === 'Em andamento' && ve?.estado === 'Em viagem') ve.estado = 'Disponível';
    v.estado = 'Cancelada'; sincReceitaViagem(v); auditar('Cancelou viagem', v.numero); guardarDB(); redesenhar();
  },
  't-concluir-manut': d => { const m = porId('vmanutencoes', d.id); FORMS.vmanutencoes({ ...m, estado: 'Concluída' }); },
  't-renovar-doc': d => { const o = porId('documentos', d.id); FORMS.documentos(null); setTimeout(() => { const f = $('#f-modal'); if (!f) return; f.ent.value = ({ 'Veículo': 'V', 'Motorista': 'M', 'Empresa': 'E' }[o.entidade]) + ':' + (o.entidadeId || 0); f.tipo.value = o.tipo; }, 60); },
  't-ficha-viagem': d => { const v = porId('viagens', d.id); const h = fichaViagemHTML(v); d.pdf ? pdfHTML(h, `Viagem ${v.numero}`) : imprimirHTML(h, `Viagem ${v.numero}`); },
});

/* ==================================================================
   DADOS DE DEMONSTRAÇÃO
   ================================================================== */
async function demoTransportes(clientes) {
  const r = rng(77120326), ri = (a, b) => Math.floor(a + r() * (b - a + 1)), escolhe = arr => arr[Math.floor(r() * arr.length)];
  const t0 = hoje(), inicio = somarDias(t0, -150);
  const V = (matricula, marca, modelo, ano, tipo, capacidade, km, consumoRef) => inserir('veiculos', { matricula, marca, modelo, ano, tipo, capacidade, km, consumoRef, combustivel: 'Diesel', estado: 'Disponível', cor: 'Branco', notas: '' });
  const vs = [V('AFG-214-MC', 'Scania', 'R440', 2018, 'Tractor + semi-reboque', 32, 412300, 38), V('AEX-871-MC', 'Mercedes-Benz', 'Actros 2645', 2017, 'Tractor + semi-reboque', 30, 498700, 40), V('AGB-530-MC', 'Howo', 'Sinotruk 371', 2021, 'Camião basculante', 25, 186400, 42), V('ADT-118-MC', 'Isuzu', 'FVZ 1400', 2016, 'Camião', 12, 352900, 28)];
  const M = (nome, telefone, carta, cat, validade, salario, bi) => inserir('motoristas', { nome, telefone, numeroCarta: carta, categoriaCarta: cat, validadeCarta: validade, salario, bi, estado: 'Activo', admissao: somarDias(t0, -ri(400, 2200)) });
  const ms = [M('Joaquim Manuel Chissano', '84 301 2277', 'SF-0081243', 'C+E', somarDias(t0, 640), 24000, '070100234561B'), M('Armando Sitoe', '86 222 7810', 'SF-0077201', 'C+E', somarDias(t0, 21), 23000, '070200987123M'),
    M('Carlos Alberto Nhamirre', '87 590 1144', 'MN-0012876', 'C', somarDias(t0, 1100), 21000, '061100456789Q'), M('Jorge Cossa', '84 774 3090', 'SF-0090117', 'C', somarDias(t0, 330), 20000, '070300112233F'), M('Ernesto Mavota', '85 118 6620', 'SF-0102991', 'C+E', somarDias(t0, -12), 22000, '070400778899A')];
  ms[4].estado = 'Férias';
  // documentos (alguns a vencer e um vencido, para os alertas)
  const D = (entidade, entidadeId, tipo, numero, emissao, validade) => inserir('documentos', { entidade, entidadeId, tipo, numero, emissao, validade, notas: '' });
  vs.forEach((v, i) => {
    D('Veículo', v.id, 'Seguro', 'APÓL-' + ri(100000, 999999), somarDias(t0, -ri(30, 300)), somarDias(t0, [190, 12, 260, 75][i]));
    D('Veículo', v.id, 'Inspecção periódica', 'INSP-' + ri(10000, 99999), somarDias(t0, -ri(60, 170)), somarDias(t0, [120, 160, -6, 40][i]));
    D('Veículo', v.id, 'Licença de transporte (INATRO)', 'LT-' + ri(1000, 9999), somarDias(t0, -200), somarDias(t0, 165));
    D('Veículo', v.id, 'Livrete', 'LV-' + ri(100000, 999999), '2019-03-12', null);
  });
  D('Empresa', null, 'Alvará de transportador', 'ALV-SF-2291', somarDias(t0, -500), somarDias(t0, 230));
  D('Empresa', null, 'Certidão de quitação (AT)', 'CQ-' + ri(10000, 99999), somarDias(t0, -70), somarDias(t0, 18));
  // rotas (origem, destino, km, carga, cliente, preço por viagem)
  const C = i => clientes[i];
  const rotas = [
    ['Beira', 'Tete', 590, 'Cimento ensacado', C(6), [118000, 132000]], ['Beira', 'Chimoio', 200, 'Mercadoria diversa', C(9), [42000, 52000]], ['Dondo', 'Tete', 570, 'Cimento a granel', C(6), [115000, 128000]],
    ['Beira', 'Quelimane', 470, 'Material de construção', C(8), [88000, 99000]], ['Beira', 'Nhamatanda', 95, 'Blocos e pavê', C(3), [19000, 24000]], ['Beira', 'Machipanda', 290, 'Contentor 20 pés', C(7), [64000, 72000]],
    ['Tete', 'Beira', 590, 'Carvão ensacado', C(8), [98000, 112000]], ['Chimoio', 'Beira', 200, 'Milho', C(7), [38000, 46000]], ['Beira', 'Gorongosa', 165, 'Fertilizantes', C(7), [33000, 39000]], ['Beira', 'Caia', 310, 'Brita', C(3), [61000, 70000]],
  ];
  const diesel = () => arred(86.5 + r() * 2.4, 2);
  const posto = () => escolhe(['Petromoc Munhava', 'Galp Dondo', 'Total Inchope', 'Puma Chimoio', 'Petromoc Tete', 'Engen Caia']);
  const livre = {}; vs.forEach(v => livre[v.id] = inicio);
  const ocup = {}; ms.forEach(m => ocup[m.id] = inicio);
  let d = inicio;
  while (d <= t0) {
    for (const v of vs) {
      if (livre[v.id] > d || r() < 0.35) continue;
      const mot = ms.filter(m => (m.estado === 'Activo' || d < somarDias(t0, -20)) && ocup[m.id] <= d && (v.tipo !== 'Tractor + semi-reboque' || m.categoriaCarta === 'C+E'));
      if (!mot.length) continue;
      const m = escolhe(mot);
      const [origem, destino, km, carga, cli, [p1, p2]] = escolhe(v.capacidade < 20 ? rotas.filter(x => x[2] < 320) : rotas);
      const dias = Math.max(1, Math.ceil(km / 330) * 2 - (km < 120 ? 1 : 0));
      const fim = somarDias(d, dias);
      const preco = Math.round((p1 + r() * (p2 - p1)) * (v.capacidade < 20 ? 0.55 : 1) / 500) * 500;
      const kmReal = Math.round(km * 2 * (0.98 + r() * 0.06));
      const estado = fim < t0 ? 'Concluída' : d <= t0 && fim >= t0 ? 'Em andamento' : 'Planeada';
      const vi = inserir('viagens', { numero: proximoNumeroViagem(d), data: d, dataFim: fim, clienteId: cli.id, veiculoId: v.id, motoristaId: m.id, origem, destino, carga, peso: Math.round(v.capacidade * (0.8 + r() * 0.18) * 1000), distancia: km * 2, preco, estado, kmInicial: v.km, kmFinal: estado === 'Concluída' ? v.km + kmReal : null, notas: '' });
      sincReceitaViagem(vi);
      // combustível: 1–3 abastecimentos por viagem
      const litrosTot = kmReal * (v.consumoRef / 100) * (0.95 + r() * 0.12);
      const nAb = kmReal > 700 ? 2 : 1;
      for (let k = 0; k < nAb; k++) {
        const dd = somarDias(d, Math.min(dias - 1, k * Math.ceil(dias / 2)));
        if (dd > t0) break;
        const litros = arred(litrosTot / nAb, 1), pl = diesel();
        const a = inserir('abastecimentos', { data: dd, veiculoId: v.id, motoristaId: m.id, viagemId: vi.id, posto: posto(), litros, precoLitro: pl, total: arred(litros * pl), odometro: Math.round(v.km + kmReal * k / nAb), metodo: escolhe(['Cartão de frota', 'Numerário', 'M-Pesa']), recibo: 'R' + ri(10000, 99999) });
        sincDespesaAbast(a);
      }
      if (fim <= t0) {
        if (/Tete|Machipanda|Chimoio|Quelimane/.test(origem + destino)) inserir('vdespesas', { data: d, categoria: 'Portagens', descricao: 'Portagens EN6 / EN7 (ida e volta)', valor: ri(4, 9) * 450, veiculoId: v.id, motoristaId: m.id, viagemId: vi.id, metodo: 'Numerário', origem: 'VIAGEM' });
        inserir('vdespesas', { data: d, categoria: 'Alimentação e ajudas de custo', descricao: `Ajudas de custo — ${dias} dia(s)`, valor: dias * 900, veiculoId: v.id, motoristaId: m.id, viagemId: vi.id, metodo: 'M-Pesa', origem: 'VIAGEM' });
        if (r() < 0.3) inserir('vdespesas', { data: fim, categoria: 'Carga e descarga', descricao: 'Estiva no destino', valor: ri(3, 8) * 500, veiculoId: v.id, motoristaId: m.id, viagemId: vi.id, metodo: 'Numerário', origem: 'VIAGEM' });
      }
      // pagamentos do cliente
      const rec = calcT.receitaDaViagem(vi), idade = (new Date(t0) - new Date(fim)) / 864e5;
      if (rec) {
        if (r() < 0.45) inserir('recebimentos', { receitaId: rec.id, data: d, valor: arred(preco * 0.5, 0), metodo: 'Transferência', ref: 'Adiantamento 50%' });
        if (idade > 12 && r() < 0.85) inserir('recebimentos', { receitaId: rec.id, data: somarDias(fim, ri(3, 12)), valor: arred(rec.valor - calcT.pagoReceita(rec), 2), metodo: escolhe(['Transferência', 'Transferência', 'Cheque', 'M-Pesa']), ref: 'TRF' + ri(100000, 999999) });
      }
      if (estado === 'Concluída') v.km += kmReal;
      if (estado === 'Em andamento') v.estado = 'Em viagem';
      livre[v.id] = somarDias(fim, ri(1, 3)); ocup[m.id] = somarDias(fim, 1);
    }
    // despesas fixas
    const dia = +d.slice(8);
    if (dia === 25) inserir('vdespesas', { data: d, categoria: 'Salários', descricao: `Salários dos motoristas — ${fmtMes(mesDe(d))}`, valor: soma(ms, m => m.salario), metodo: 'Transferência', origem: 'MANUAL' });
    if (dia === 25) inserir('vdespesas', { data: d, categoria: 'Salários', descricao: `Salários do escritório e mecânico — ${fmtMes(mesDe(d))}`, valor: 38000, metodo: 'Transferência', origem: 'MANUAL' });
    if (dia === 3) for (const v of vs) inserir('vdespesas', { data: d, categoria: 'Seguros', descricao: `Seguro mensal — ${v.matricula}`, valor: v.capacidade > 20 ? 6800 : 4200, veiculoId: v.id, metodo: 'Transferência', origem: 'MANUAL' });
    if (dia === 15 && r() < 0.6) inserir('vdespesas', { data: d, categoria: 'Lavagem', descricao: 'Lavagem da frota', valor: 4 * 1500, metodo: 'Numerário', origem: 'MANUAL' });
    if (r() < 0.025) { const v = escolhe(vs); inserir('vdespesas', { data: d, categoria: 'Pneus', descricao: `2 pneus 315/80 R22.5 — ${v.matricula}`, valor: 2 * ri(21000, 26000), veiculoId: v.id, metodo: 'Transferência', fornecedor: 'Pneus Beira, Lda', origem: 'MANUAL' }); }
    if (r() < 0.012) { const v = escolhe(vs); inserir('vdespesas', { data: d, categoria: 'Multas', descricao: `Multa de trânsito — ${v.matricula}`, valor: ri(2, 6) * 1000, veiculoId: v.id, metodo: 'M-Pesa', origem: 'MANUAL' }); }
    d = somarDias(d, 1);
  }
  // manutenções
  const MN = (vi, dias, tipo, descricao, oficina, pecas, mao, estado, proxKm) => { const v = vs[vi]; const m = inserir('vmanutencoes', { veiculoId: v.id, data: somarDias(t0, dias), odometro: dias <= 0 ? v.km - ri(2000, 15000) * (dias < -60 ? 1 : 0.2) : null, tipo, descricao, oficina, mecanico: escolhe(['Sr. Faife', 'Sr. Muianga', 'Sr. Nhantumbo']), custoPecas: pecas, custoMaoObra: mao, total: pecas + mao, estado, proximaKm: proxKm, proximaData: null, notas: '' }); m.odometro = m.odometro ? Math.round(m.odometro) : null; sincDespesaManut(m); return m; };
  MN(0, -118, 'Preventiva', 'Revisão 400 000 km: óleo, filtros, correias', 'Scania Beira', 38500, 9000, 'Concluída', null);
  MN(1, -96, 'Correctiva', 'Embraiagem completa', 'Oficina Munhava', 64000, 15000, 'Concluída', null);
  MN(2, -71, 'Preventiva', 'Mudança de óleo e filtros', 'Sinotruk Dondo', 18200, 4500, 'Concluída', vs[2].km + 1200);
  MN(3, -52, 'Correctiva', 'Reparação do sistema de travões', 'Oficina Munhava', 22800, 7000, 'Concluída', null);
  MN(0, -24, 'Correctiva', 'Substituição do alternador', 'Auto Eléctrica Chiveve', 27500, 5000, 'Concluída', null);
  MN(1, -9, 'Preventiva', 'Revisão geral e afinação', 'Mercedes-Benz Beira', 41000, 12000, 'Concluída', vs[1].km + 9000);
  MN(3, 3, 'Preventiva', 'Mudança de óleo e filtros', 'Oficina Munhava', 14500, 3500, 'Agendada', null);
  MN(2, 6, 'Preventiva', 'Revisão da caixa basculante', 'Sinotruk Dondo', 9800, 4000, 'Agendada', null);
  // um camião fica na oficina hoje
  const vm = vs.find(v => v.estado === 'Disponível');
  if (vm) { const m = inserir('vmanutencoes', { veiculoId: vm.id, data: t0, odometro: vm.km, tipo: 'Correctiva', descricao: 'Fuga de óleo na caixa de velocidades', oficina: 'Oficina Munhava', mecanico: 'Sr. Faife', custoPecas: 0, custoMaoObra: 0, total: 0, estado: 'Em curso', notas: '' }); sincDespesaManut(m); }
  // viagens planeadas (saem quando o camião regressar)
  const planear = (v, mot, cli, origem, destino, carga, km, preco, notas) => {
    const act = calcT.viagemActiva(v.id), d0 = act ? somarDias(act.dataFim, 1) : somarDias(t0, 1);
    const vi = inserir('viagens', { numero: proximoNumeroViagem(d0), data: d0, dataFim: somarDias(d0, km > 300 ? 3 : 1), clienteId: cli.id, veiculoId: v.id, motoristaId: mot.id, origem, destino, carga, peso: Math.round(v.capacidade * 900), distancia: km * 2, preco, estado: 'Planeada', kmInicial: null, kmFinal: null, notas });
    sincReceitaViagem(vi);
  };
  planear(vs[3], ms[2], C(0), 'Beira', 'Chimoio', 'Blocos 15 — 4 000 un (da fábrica do grupo)', 200, 26000, 'Entrega para a obra do cliente; carga sai da fábrica de blocos.');
  planear(vs[0], ms[0], C(6), 'Dondo', 'Tete', 'Cimento ensacado — 30 t', 570, 124000, '');
}

/* ==================================================================
   REGISTO DO MÓDULO
   ================================================================== */
MODULOS.t = {
  id: 't', curto: 'Transportes', nomePadrao: 'Transportes e frota', descricao: 'Transportes e frota de camiões', icone: 'camiao',
  resumoTxt: 'Veículos, motoristas, documentos, viagens, despacho, combustível, manutenção, receitas e despesas (como o TransLog).',
  rotuloReceita: 'Receita', unidadeCliente: 'viagem(ns)/receita(s)',
  tabelas: ['veiculos', 'motoristas', 'documentos', 'viagens', 'abastecimentos', 'vmanutencoes', 'vdespesas', 'receitas', 'recebimentos'],
  nav: [
    [null, [['painel', 'Painel', 'grid']]],
    ['Frota', [['veiculos', 'Veículos e máquinas', 'camiao'], ['motoristas', 'Motoristas', 'volante'], ['documentos', 'Documentos', 'documento']]],
    ['Operações', [['viagens', 'Viagens', 'rota'], ['despacho', 'Despacho', 'despacho']]],
    ['Financeiro', [['financeiro', 'Resumo financeiro', 'grafico'], ['receitas', 'Receitas', 'receita'], ['despesas', 'Despesas', 'dinheiro'], ['pagamentos', 'Pagamentos', 'carteira']]],
    ['Manutenção', [['manutencoes', 'Manutenções', 'ferramenta'], ['combustivel', 'Combustível', 'bomba']]],
    ['Gestão', [['clientes', 'Clientes', 'clientes'], ['relatorios', 'Relatórios', 'ficheiro']]],
  ],
  alias: { viagem: 'viagens', veiculo: 'veiculos' },
  acesso: {
    OPERADOR: ['painel', 'veiculos', 'motoristas', 'documentos', 'viagens', 'despacho', 'manutencoes', 'combustivel'],
    FINANCEIRO: ['painel', 'viagens', 'financeiro', 'receitas', 'despesas', 'pagamentos', 'combustivel', 'clientes', 'relatorios', 'veiculos'],
  },
  paginas: PT,
  sinal: id => { if (id !== 'documentos') return ''; return db.documentos.filter(d => ['Vencido', 'A vencer'].includes(calcT.estadoDoc(d))).length || ''; },
  base() { },
  demo: demoTransportes,
  resumo: (de, ate) => ({ receita: calcT.receitasPeriodo(de, ate), despesas: calcT.despesasPeriodo(de, ate), recebido: calcT.recebidoPeriodo(de, ate), porReceber: calcT.porReceber() }),
  despesasPorCategoria(de, ate) { const r = {}; for (const d of db.vdespesas) if (d.data >= de && d.data <= ate) r[d.categoria] = (r[d.categoria] || 0) + d.valor; return r; },
  operacional() {
    const ini = mesDe(hoje()) + '-01';
    return [['Viagens este mês', db.viagens.filter(v => v.data >= ini && v.estado !== 'Cancelada').length], ['Na estrada agora', db.veiculos.filter(v => v.estado === 'Em viagem').length + '/' + db.veiculos.filter(v => v.estado !== 'Inactivo').length], ['Documentos a tratar', db.documentos.filter(d => ['Vencido', 'A vencer'].includes(calcT.estadoDoc(d))).length]];
  },
  alertas: () => calcT.alertas(),
  cliente(id, de, ate) {
    const rs = db.receitas.filter(r => r.clienteId === id && (!de || (r.data >= de && r.data <= ate)));
    const nv = db.viagens.filter(v => v.clienteId === id).length;
    return { n: Math.max(nv, rs.length), total: soma(rs, r => r.valor), divida: soma(rs, r => Math.max(0, r.valor - calcT.pagoReceita(r))) };
  },
  pesquisa(q) {
    const r = [];
    for (const v of db.viagens) if (contem([v.numero, v.origem, v.destino, v.carga, nomeCli(v.clienteId)].join(' '), q)) r.push(`<a href="#/t/viagem/${v.id}">${esc(v.numero)} — ${esc(v.origem)} → ${esc(v.destino)}<small>Viagem · ${fmtData(v.data)} · ${esc(v.estado)}</small></a>`);
    for (const v of db.veiculos) if (contem([v.matricula, v.marca, v.modelo, v.tipo].join(' '), q)) r.push(`<a href="#/t/veiculo/${v.id}">${esc(v.matricula)} — ${esc(v.marca)} ${esc(v.modelo)}<small>${esc(v.tipo || 'Veículo')} · ${esc(v.estado)} · ${fmtLeit(v)}</small></a>`);
    for (const m of db.motoristas) if (contem(m.nome + ' ' + (m.telefone || ''), q)) r.push(`<a href="#/t/motoristas">${esc(m.nome)}<small>Motorista · ${esc(m.telefone || '')}</small></a>`);
    return r.slice(0, 10);
  },
};

/* no formulário do veículo: escolher um tipo de máquina passa a medir em horas; um tipo de viatura, em km */
document.addEventListener('change', e => {
  if (!e.target.matches?.('#f-modal [name=tipo]')) return;
  const m = e.target.form?.elements.medidor, t = e.target.value.trim(); if (!m) return;
  if (TIPOS_MAQ.includes(t)) m.value = 'horas'; else if (TIPOS_VEIC.includes(t)) m.value = 'km';
});
