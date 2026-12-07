/* HD Gestão — módulo Fábrica de blocos e pavê (baseado no FabriBloco MZ) */
'use strict';
const PF = {};
const CORES_PROD = CORES;

const CATEG_DESPESA = ['Matéria-prima', 'Salários', 'Energia', 'Combustível', 'Manutenção', 'Transporte', 'Água', 'Renda', 'Impostos e taxas', 'Outros'];
const TURNOS = ['Manhã', 'Tarde', 'Noite'];
const MOTIVOS_PARAGEM = ['Falta de energia', 'Avaria mecânica', 'Falta de matéria-prima', 'Troca de molde', 'Limpeza', 'Falta de operador', 'Outro'];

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
      if (s <= 0) a.push({ tipo: 'vermelho', txt: `${m.nome}: sem stock`, link: '#/f/materias' });
      else if (s <= m.stockMinimo) a.push({ tipo: 'ambar', txt: `${m.nome}: stock baixo (${fmtQ(s)} ${m.unidade})`, link: '#/f/materias' });
    }
    for (const p of db.produtos.filter(x => x.activo !== false)) {
      const livre = this.stockProduto(p.id) - this.reservado(p.id);
      if (livre < 0) a.push({ tipo: 'ambar', txt: `${p.nome}: faltam ${fmtQ(-livre)} un para as encomendas`, link: '#/f/produtos' });
    }
    for (const m of db.maquinas) if (m.estado === 'Avariada') a.push({ tipo: 'vermelho', txt: `${m.nome} está avariada`, link: '#/f/maquinas' });
    for (const mn of db.manutencoes) if (mn.estado === 'Agendada' && mn.data <= somarDias(hoje(), 3)) a.push({ tipo: 'azul', txt: `Manutenção agendada: ${porId('maquinas', mn.maquinaId)?.nome} (${fmtData(mn.data)})`, link: '#/f/maquinas' });
    const atraso = db.encomendas.filter(e => !['Entregue', 'Cancelada'].includes(this.estadoEntrega(e)) && e.dataEntrega && e.dataEntrega < hoje());
    if (atraso.length) a.push({ tipo: 'vermelho', txt: `${atraso.length} encomenda(s) com entrega atrasada`, link: '#/f/encomendas' });
    return a;
  },
};

function baseFabrica() {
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

async function demoFabrica(clientes) {
  const r = rng(20261207);
  const ri = (a, b) => Math.floor(a + r() * (b - a + 1));
  const esc = arr => arr[Math.floor(r() * arr.length)];
  const t0 = hoje();
  const inicio = somarDias(t0, -120);

  clientes = clientes.filter((_, i) => i < 6 || i === 7); // construtoras e revendedores compram blocos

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

const nomeProd = id => porId('produtos', id)?.nome || '—';
const nomeMaq = id => porId('maquinas', id)?.nome || '—';

/* ---------- Painel ---------- */
PF.painel = () => {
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
    <div class="mt">${painel('Últimas encomendas', '', tabelaEncomendas(db.encomendas.slice(-6).reverse(), true), `<a class="btn peq" href="#/f/encomendas">Ver todas</a>`, true)}</div>`;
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
PF.producao = () => {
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
PF.maquinas = () => {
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
PF.materias = () => {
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
PF.produtos = () => {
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
  ${lista.map(e => { const tot = calc.totalEncomenda(e), pago = calc.pagoEncomenda(e); return `<tr style="cursor:pointer" data-acc="abrir" data-href="#/f/encomenda/${e.id}"><td><b>${esc(e.numero)}</b><div class="l2">${fmtData(e.data)}</div></td><td>${esc(nomeCli(e.clienteId))}<div class="l2">${esc(e.local || '')}</div></td><td>${e.itens.map(i => `${fmtQ(i.qtd)} × ${esc(nomeProd(i.produtoId))}`).join('<br>')}</td><td class="num"><b>${fmtMT(tot)}</b></td>${curta ? '' : `<td class="num">${fmtMT(pago)}${tot - pago > 0.01 ? `<div class="l2 t-vermelho">falta ${fmtMT(tot - pago)}</div>` : ''}</td>`}<td>${etq(calc.estadoEntrega(e))}</td><td>${etq(e.estado === 'Cancelada' ? 'Cancelada' : calc.estadoPagamento(e))}</td>${curta ? '' : `<td>${fmtData(e.dataEntrega)}</td>`}</tr>`; }).join('') || '<tr><td colspan="8" class="vazio">Sem encomendas.</td></tr>'}
  </tbody>${curta ? '' : `<tfoot><tr><td colspan="3">Total desta lista</td><td class="num">${fmtMT(soma(lista, calc.totalEncomenda.bind(calc)))}</td><td class="num">${fmtMT(soma(lista, calc.pagoEncomenda.bind(calc)))}</td><td colspan="3"></td></tr></tfoot>`}</table></div>`;
}
PF.encomendas = () => {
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

PF.encomenda = id => {
  const e = porId('encomendas', id); if (!e) return cabecalho('Encomenda não encontrada', '');
  const c = porId('clientes', e.clienteId), tot = calc.totalEncomenda(e), pago = calc.pagoEncomenda(e);
  const ents = db.entregas.filter(x => x.encomendaId === e.id), pags = db.pagamentos.filter(x => x.encomendaId === e.id);
  const activa = e.estado !== 'Cancelada';
  return `<div class="nao-imprimir" style="margin-bottom:10px"><a href="#/f/encomendas" class="btn peq">${ic('voltar', 14)}Encomendas</a></div>`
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
PF.entregas = () => {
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
    ${lista.map(x => { const e = porId('encomendas', x.encomendaId); return `<tr><td><b>${esc(x.numero)}</b><div class="l2">${fmtData(x.data)}</div></td><td>${e ? `<a href="#/f/encomenda/${e.id}">${esc(e.numero)}</a>` : '—'}<div class="l2">${esc(nomeCli(e?.clienteId))}</div></td><td>${x.itens.filter(i => i.qtd > 0).map(i => fmtQ(i.qtd) + ' × ' + esc(nomeProd(i.produtoId))).join('<br>')}</td><td>${esc(x.viatura || '')}<div class="l2">${esc(x.motorista || '')}</div></td><td>${esc(x.recebidoPor || '—')}</td><td class="accoes-linha"><button class="icone-btn" title="Imprimir guia" data-acc="guia" data-id="${x.id}">${ic('imprimir', 15)}</button><button class="icone-btn" data-acc="apagar" data-t="entregas" data-id="${x.id}">${ic('lixo', 15)}</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="vazio">Sem entregas no período.</td></tr>'}
    </tbody></table></div></div>`;
};


PF.financeiro = () => {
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

PF.despesas = () => {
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

PF.recebimentos = () => {
  const P = 'recebimentos';
  if (!filtros[P]) filtros[P] = { de: mesDe(hoje()) + '-01', ate: hoje() };
  const fm = filtro(P, 'met', '');
  const lista = db.pagamentos.filter(p => noPeriodo(P, p.data) && (!fm || p.metodo === fm)).sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const porMet = METODOS.map((m, i) => ({ nome: m, valor: soma(lista.filter(p => p.metodo === m), p => p.valor), cor: CORES_PROD[i] })).filter(x => x.valor);
  return cabecalho('Recebimentos', 'Pagamentos dos clientes por encomenda.', btnPri('Registar pagamento', 'novo-pagamento'))
    + `<div class="grelha" style="grid-template-columns:2fr 1fr"><div class="cartao"><div class="filtros">${selFiltro(P, 'met', METODOS, 'Todos os métodos')}${inputFiltro(P, 'de', 'date')}${inputFiltro(P, 'ate', 'date')}${limparFiltros(P)}</div>
    <div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Encomenda / cliente</th><th>Método</th><th>Referência</th><th class="num">Valor</th><th></th></tr></thead><tbody>
    ${lista.map(p => { const e = porId('encomendas', p.encomendaId); return `<tr><td>${fmtData(p.data)}</td><td>${e ? `<a href="#/f/encomenda/${e.id}">${esc(e.numero)}</a>` : '—'}<div class="l2">${esc(nomeCli(e?.clienteId))}</div></td><td>${esc(p.metodo)}</td><td>${esc(p.ref || '')}</td><td class="num"><b>${fmtMT(p.valor)}</b></td><td class="accoes-linha"><button class="icone-btn" data-acc="apagar" data-t="pagamentos" data-id="${p.id}">${ic('lixo', 15)}</button></td></tr>`; }).join('') || '<tr><td colspan="6" class="vazio">Sem recebimentos no período.</td></tr>'}
    </tbody><tfoot><tr><td colspan="4">Total</td><td class="num">${fmtMT(soma(lista, p => p.valor))}</td><td></td></tr></tfoot></table></div></div>
    ${painel('Por método', 'No período', barrasLista(porMet))}</div>`;
};

/* ---------- Relatórios ---------- */
PF.relatorios = () => {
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
  return cabecalho('Relatórios', 'Diários, semanais e mensais — para imprimir, guardar em PDF ou Excel.', btn(ic('descarregar', 15) + 'Excel (CSV)', 'csv') + btn(ic('ficheiro', 15) + 'PDF', 'pdf') + btn(ic('imprimir', 15) + 'Imprimir', 'imprimir', '', 'pri'))
    + `<div class="cartao nao-imprimir" style="margin-bottom:14px"><div class="filtros" style="border:0">${selFiltro(P, 'tipo', Object.entries(nomes))}${per.html}</div></div>`
    + relatorioHTML(nomes[tipo] + ' — ' + nomeNeg('f'), `${per.nome}: ${fmtData(de)} a ${fmtData(ate)}`, corpo);
};

/* ---------- formulários por entidade ---------- */
const optProd = () => db.produtos.filter(p => p.activo !== false).map(p => [p.id, `${p.nome} (${p.medidas})`]);
const optMaq = () => db.maquinas.map(m => [m.id, m.nome]);

Object.assign(FORMS, {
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
});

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
    corpo: `<form class="form" id="f-enc">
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
        guardarDB(); fecharModal(); ir('#/f/encomenda/' + e2.id); toast(`Encomenda ${e2.numero} criada`); return;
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
    corpo: `<form class="form" id="f-ent"><div class="campo cheio"><label>Encomenda *</label><select name="enc" data-acc-change="trocar-enc">${opcoes(pend.map(x => [x.id, `${x.numero} — ${nomeCli(x.clienteId)}`]), e.id)}</select></div>
      ${campoHTML({ n: 'data', l: 'Data', t: 'date', req: 1 }, hoje())}${campoHTML({ n: 'local', l: 'Local' }, e.local)}
      <div class="campo cheio"><label>Quantidades a entregar agora</label><table class="itens-enc"><thead><tr><th>Produto</th><th class="num">Falta</th><th>Entregar</th></tr></thead><tbody>${linhas}</tbody></table></div>
      ${campoHTML({ n: 'viatura', l: 'Viatura', ph: 'Matrícula', lista: negocioActivo('t') ? db.veiculos.filter(v => v.estado !== 'Inactivo').map(v => `${v.matricula} (${v.marca} ${v.modelo})`) : null, ajuda: negocioActivo('t') ? 'Pode escolher um camião da frota do grupo' : '' }, '')}${campoHTML({ n: 'motorista', l: 'Motorista', lista: negocioActivo('t') ? db.motoristas.filter(m => m.estado === 'Activo').map(m => m.nome) : null }, '')}${campoHTML({ n: 'recebidoPor', l: 'Recebido por (cliente)' }, '')}${campoHTML({ n: 'notas', l: 'Notas' }, '')}</form>`,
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
  imprimirHTML(`<div class="relatorio"><div class="rel-cab"><div><h2>Guia de entrega ${esc(x.numero)}</h2><div class="t-suave">${fmtData(x.data)} · Encomenda ${esc(e.numero)}</div></div><div style="text-align:right"><b>${esc(nomeNeg('f'))}</b><div class="t-suave">${esc(E.nome)}<br>${esc([E.nuit && 'NUIT ' + E.nuit, E.telefone, E.cidade].filter(Boolean).join(' · '))}</div></div></div>
    <p><b>Cliente:</b> ${esc(c.nome)} · ${esc(c.telefone || '')}<br><b>Local:</b> ${esc(x.local || e.local || c.local || '')}<br><b>Viatura:</b> ${esc(x.viatura || '')} · <b>Motorista:</b> ${esc(x.motorista || '')}</p>
    <h3>Produtos</h3><table><thead><tr><th>Produto</th><th class="num">Quantidade</th></tr></thead><tbody>${x.itens.map(i => `<tr><td>${esc(nomeProd(i.produtoId))} <span class="t-suave">${esc(porId('produtos', i.produtoId)?.medidas || '')}</span></td><td class="num"><b>${fmtQ(i.qtd)}</b></td></tr>`).join('')}</tbody></table>
    <div style="display:flex;justify-content:space-between;margin-top:70px"><div style="border-top:1px solid #333;width:40%;padding-top:6px;text-align:center">Entregue por</div><div style="border-top:1px solid #333;width:40%;padding-top:6px;text-align:center">Recebido por</div></div></div>`, 'Guia ' + x.numero);
}

/* ==================================================================
   REGISTO DO MÓDULO
   ================================================================== */
FORMS.encomendas = reg => formEncomenda(reg);
REGRAS_APAGAR.entradas = (reg, fase) => { if (fase === 'limpar') db.despesas = db.despesas.filter(x => x.entradaId !== reg.id); };
REGRAS_APAGAR.manutencoes = (reg, fase) => { if (fase === 'limpar') db.despesas = db.despesas.filter(x => x.manutencaoId !== reg.id); };
REGRAS_APAGAR.produtos = reg => { if (db.producao.some(p => p.produtoId === reg.id) || db.encomendas.some(e => e.itens.some(i => i.produtoId === reg.id))) return 'Este produto tem produção ou encomendas — desactive-o em vez de apagar.'; };
REGRAS_APAGAR.maquinas = reg => { if (db.producao.some(p => p.maquinaId === reg.id)) return 'Esta máquina tem produção registada — não pode ser apagada.'; };
REGRAS_APAGAR.materias = reg => { if (db.entradas.some(e => e.materiaId === reg.id) || db.produtos.some(p => p.receita.some(r => r.materiaId === reg.id))) return 'Esta matéria-prima está em uso — não pode ser apagada.'; };

Object.assign(ACC, {
  'nova-producao': () => FORMS.producao(),
  'nova-paragem': d => FORMS.paragens(null, +d.maq || undefined),
  'nova-manutencao': d => FORMS.manutencoes(null, +d.maq || undefined),
  'nova-maquina': () => FORMS.maquinas(),
  'nova-materia': () => FORMS.materias(),
  'nova-entrada': d => FORMS.entradas(null, +d.mat || undefined),
  'novo-produto': () => FORMS.produtos(),
  'nova-despesa': () => FORMS.despesas(),
  'novo-pagamento': d => FORMS.pagamentos(null, +d.enc || undefined),
  'nova-encomenda': () => formEncomenda(),
  'nova-entrega': d => formEntrega(+d.enc),
  'estado-maquina': d => {
    const m = porId('maquinas', d.id);
    abrirForm({ titulo: 'Estado — ' + m.nome, valores: m, campos: [{ n: 'estado', l: 'Estado', t: 'select', opts: ['Operacional', 'Em manutenção', 'Avariada'], cheio: 1 }], guardar(v) { m.estado = v.estado; auditar('Estado da máquina', `${m.nome}: ${v.estado}`); } });
  },
  'concluir-manutencao': d => { const m = porId('manutencoes', d.id); m.estado = 'Concluída'; sincronizarDespesaManutencao(m); auditar('Concluiu manutenção', m.descricao); guardarDB(); redesenhar(); toast('Manutenção concluída — custo lançado nas despesas'); },
  'acertar-stock': d => {
    const p = porId('produtos', d.id), s = calc.stockProduto(p.id);
    abrirForm({ titulo: 'Acertar stock — ' + p.nome, valores: { contagem: s }, campos: [{ n: 'contagem', l: 'Quantidade contada no estaleiro', t: 'number', min: 0, req: 1, cheio: 1, ajuda: `O sistema diz ${fmtQ(s)} unidades. A diferença fica registada.` }],
      guardar(v) { p.stockInicial = (p.stockInicial || 0) + (v.contagem - s); auditar('Acerto de stock', `${p.nome}: ${fmtQ(s)} → ${fmtQ(v.contagem)}`); } });
  },
  'cancelar-encomenda': d => { const e = porId('encomendas', d.id); if (confirm(`Cancelar a encomenda ${e.numero}?`)) { e.estado = 'Cancelada'; auditar('Cancelou encomenda', e.numero); guardarDB(); redesenhar(); } },
  'enc-linha': () => { const tb = $('#enc-linhas'); tb.insertAdjacentHTML('beforeend', modalActual.linha({ produtoId: db.produtos[0].id, qtd: '', preco: db.produtos[0].preco }, tb.children.length)); },
  'enc-tirar': (d, el) => { if ($('#enc-linhas').children.length > 1) { el.closest('tr').remove(); recalcEncomenda(); } },
  'enc-novo-cliente': () => {
    const guardado = modalActual; guardado.el.style.display = 'none'; modalActual = null;
    FORMS.clientes(null, c => { modalActual = guardado; guardado.el.style.display = ''; const s = $('#f-enc').clienteId; s.insertAdjacentHTML('beforeend', `<option value="${c.id}">${esc(c.nome)}</option>`); s.value = c.id; });
    modalActual.el.querySelectorAll('[data-acc=fechar-modal]').forEach(b => b.addEventListener('click', () => setTimeout(() => { if (!modalActual) { modalActual = guardado; guardado.el.style.display = ''; } }, 0)));
  },
  guia: d => imprimirGuia(d.id),
});

MODULOS.f = {
  id: 'f', curto: 'Fábrica', nomePadrao: 'Fábrica de blocos e pavê', descricao: 'Produção e venda de blocos e pavê', icone: 'tijolo',
  resumoTxt: 'Produção por turno, máquinas, matéria-prima, stock, encomendas, entregas e lucro por produto.',
  rotuloReceita: 'Vendas', unidadeCliente: 'encomenda(s)',
  tabelas: ['produtos', 'materias', 'entradas', 'maquinas', 'producao', 'paragens', 'manutencoes', 'encomendas', 'entregas', 'pagamentos', 'despesas'],
  nav: [
    [null, [['painel', 'Painel', 'grid']]],
    ['Produção', [['producao', 'Produção diária', 'fabrica'], ['maquinas', 'Máquinas', 'cog'], ['materias', 'Matéria-prima', 'camadas'], ['produtos', 'Produtos e stock', 'tijolo']]],
    ['Vendas', [['encomendas', 'Encomendas', 'carrinho'], ['entregas', 'Entregas', 'camiao'], ['clientes', 'Clientes', 'clientes']]],
    ['Financeiro', [['financeiro', 'Resumo financeiro', 'grafico'], ['despesas', 'Despesas', 'dinheiro'], ['recebimentos', 'Recebimentos', 'carteira']]],
    ['Gestão', [['relatorios', 'Relatórios', 'ficheiro']]],
  ],
  alias: { encomenda: 'encomendas' },
  acesso: {
    OPERADOR: ['painel', 'producao', 'maquinas', 'materias', 'produtos', 'entregas'],
    FINANCEIRO: ['painel', 'encomendas', 'clientes', 'financeiro', 'despesas', 'recebimentos', 'relatorios', 'produtos'],
  },
  paginas: PF,
  sinal: id => id === 'painel' && verDinheiro() ? calc.alertas().length || '' : '',
  base: baseFabrica,
  demo: demoFabrica,
  resumo: (de, ate) => ({ receita: calc.vendasPeriodo(de, ate), despesas: calc.despesasPeriodo(de, ate), recebido: calc.recebidoPeriodo(de, ate), porReceber: calc.porReceber() }),
  despesasPorCategoria(de, ate) { const r = {}; for (const d of db.despesas) if (d.data >= de && d.data <= ate) r[d.categoria] = (r[d.categoria] || 0) + d.valor; return r; },
  operacional() {
    const t = hoje(), ini = somarDias(t, -29);
    const pend = db.encomendas.filter(e => !['Entregue', 'Cancelada'].includes(calc.estadoEntrega(e))).length;
    const maqOk = db.maquinas.filter(x => x.estado === 'Operacional').length;
    return [['Produção (30 dias)', fmtQ(calc.producaoPeriodo(ini, t)) + ' un'], ['Encomendas por entregar', pend], ['Máquinas a trabalhar', `${maqOk}/${db.maquinas.length}`]];
  },
  alertas: () => calc.alertas(),
  cliente(id, de, ate) {
    const encs = db.encomendas.filter(e => e.clienteId === id && e.estado !== 'Cancelada' && (!de || (e.data >= de && e.data <= ate)));
    return { n: encs.length, total: soma(encs, e => calc.totalEncomenda(e)), divida: soma(encs, e => Math.max(0, calc.totalEncomenda(e) - calc.pagoEncomenda(e))) };
  },
  pesquisa(q) {
    const r = [];
    if (verDinheiro()) for (const e of db.encomendas) if (contem(e.numero + ' ' + nomeCli(e.clienteId), q)) r.push(`<a href="#/f/encomenda/${e.id}">${esc(e.numero)} — ${esc(nomeCli(e.clienteId))}<small>Encomenda · ${fmtData(e.data)} · ${calc.estadoEntrega(e)}</small></a>`);
    for (const p of db.produtos) if (contem(p.nome + p.codigo, q)) r.push(`<a href="#/f/produtos">${esc(p.nome)}<small>Produto · stock ${fmtQ(calc.stockProduto(p.id))}</small></a>`);
    for (const m of db.materias) if (contem(m.nome, q)) r.push(`<a href="#/f/materias">${esc(m.nome)}<small>Matéria-prima · ${fmtQ(arred(calc.stockMateria(m.id), 1))} ${esc(m.unidade)}</small></a>`);
    return r;
  },
  filtrosLimpos(pag) { if (pag === 'producao') filtros[pag] = { de: '', ate: '' }; },
  aoEscrever(el) { if (el.closest('#f-enc')) recalcEncomenda(); },
  aoMudar(el) {
    if (el.closest('#f-enc') && el.name === 'ip') { const p = porId('produtos', el.value); el.closest('tr').querySelector('[name=iv]').value = p.preco; recalcEncomenda(); }
    if (el.dataset.accChange === 'trocar-enc') formEntrega(+el.value);
  },
};
PF.clientes = () => paginaClientes('f');
