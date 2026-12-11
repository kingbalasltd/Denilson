'use strict';
/* HD Gestão — Transportes: combustível em stock (depósito da empresa).
   - Comprar para o depósito: os litros entram no stock (ainda não é despesa: é combustível guardado).
   - Abastecer: do DEPÓSITO (sai do stock, ao custo médio) ou num POSTO (compra directa).
     Nos dois casos o custo vai para a despesa do camião — assim o lucro de cada camião fica certo.
   - Acerto: medição real do depósito; uma perda vira despesa ao custo médio. */
MODULOS.t.tabelas.push('cdeposito');
Object.assign(CORES_ETQ, { 'Depósito': 'azul', 'Posto': 'cinza', 'Compra': 'verde', 'Acerto': 'ambar', 'Saída': 'roxo' });
ACC_EDITAR.add('t-acertar-dep').add('t-dep-minimo');
const FORNECEDORES_COMB = ['Petromoc', 'Galp', 'Total', 'Puma', 'Engen', 'Vivo Energy'];

const deposito = {
  // percorre os movimentos por data: compras entram, abastecimentos do depósito saem, acertos corrigem
  movimentos(ate = '9999-12-31') {
    const ev = [
      ...db.cdeposito.filter(c => c.data <= ate).map(c => ({ data: c.data, id: c.id, k: c.tipo === 'Compra' ? 'Compra' : 'Acerto', r: c, tab: 'cdeposito' })),
      ...db.abastecimentos.filter(a => a.origem === 'Depósito' && a.data <= ate).map(a => ({ data: a.data, id: a.id, k: 'Saída', r: a, tab: 'abastecimentos' })),
    ].sort((x, y) => x.data.localeCompare(y.data) || String(x.r.criado || '').localeCompare(String(y.r.criado || '')) || x.id - y.id);
    let L = 0, V = 0;
    for (const e of ev) {
      const med = L > 0 ? V / L : 0, l = +e.r.litros || 0;
      if (e.k === 'Compra') { L += l; V += +e.r.total || 0; }
      else if (e.k === 'Saída') { V -= Math.min(V, l * med); L -= l; }
      else { if (l < 0) V -= Math.min(V, -l * med); L += l; }
      if (L <= 0.0001) V = 0;
      e.saldo = L;
    }
    return ev;
  },
  estado(ate) {
    const ev = this.movimentos(ate);
    let L = 0, V = 0;
    for (const e of ev) { const med = L > 0 ? V / L : 0, l = +e.r.litros || 0; if (e.k === 'Compra') { L += l; V += +e.r.total || 0; } else if (e.k === 'Saída') { V -= Math.min(V, l * med); L -= l; } else { if (l < 0) V -= Math.min(V, -l * med); L += l; } if (L <= 0.0001) V = 0; }
    const ultCompra = [...db.cdeposito].filter(c => c.tipo === 'Compra').sort((a, b) => b.data.localeCompare(a.data))[0];
    return { litros: arred(L, 2), valor: arred(Math.max(0, V)), custoMedio: L > 0.0001 && V > 0 ? V / L : (ultCompra?.precoLitro || 0), minimo: +db.definicoes.depositoMinimo || 0, usado: db.cdeposito.length > 0 };
  },
};

function sincDespesaAcerto(c) {
  const d = db.vdespesas.find(x => x.depositoId === c.id);
  if (c.tipo === 'Acerto' && c.litros < 0 && c.valorPerda > 0) {
    const dados = { data: c.data, categoria: 'Combustível', descricao: `Acerto do depósito: ${fmtQ(-c.litros)} L em falta${c.motivo ? ' — ' + c.motivo : ''}`, valor: c.valorPerda, depositoId: c.id, origem: 'DEPOSITO' };
    d ? Object.assign(d, dados) : inserir('vdespesas', dados);
  } else if (d) remover('vdespesas', d.id);
}

/* ---------- formulários ---------- */
FORMS.abastecimentos = (reg, pre = {}) => {
  const est = deposito.estado();
  const origemPadrao = est.litros > 0 ? 'Depósito' : 'Posto';
  const val = reg ? { ...reg, quem: reg.trabalhadorId ? 'T:' + reg.trabalhadorId : reg.motoristaId ? 'M:' + reg.motoristaId : '' } : { data: hoje(), origem: origemPadrao, metodo: 'Numerário', precoLitro: db.abastecimentos.filter(a => a.origem !== 'Depósito').at(-1)?.precoLitro || 87.5, ...pre };
  if (reg && !reg.origem) val.origem = 'Posto';
  if (!reg && val.motoristaId && !val.quem) val.quem = 'M:' + val.motoristaId;
  if (!reg && val.veiculoId) val.odometro = porId('veiculos', val.veiculoId)?.km || '';
  abrirForm({ titulo: reg ? 'Editar abastecimento' : 'Registar abastecimento', largo: true, valores: val, anexos: 'Foto da requisição / recibo',
    campos: [
      { n: 'origem', l: 'De onde veio o combustível', t: 'select', opts: [['Depósito', `Depósito da empresa (stock: ${fmtQ(est.litros)} L)`], ['Posto', 'Posto de abastecimento (compra)']], req: 1, cheio: 1 },
      { n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'veiculoId', l: 'Veículo', t: 'select', opts: optVeic(!!reg), req: 1, int: 1 }, { n: 'quem', l: 'Motorista / operador', t: 'select', opts: optQuem(!!reg), vazio: '—', ajuda: 'Motoristas e todos os trabalhadores registados' },
      { n: 'viagemId', l: 'Viagem (opcional)', t: 'select', opts: db.viagens.filter(x => x.estado !== 'Cancelada').slice(-40).reverse().map(x => [x.id, `${x.numero} — ${nomeVeic(x.veiculoId)} — ${x.origem} → ${x.destino}`]), vazio: '— Nenhuma —', int: 1 },
      { n: 'litros', l: 'Litros', t: 'number', min: 0.1, step: 0.01, req: 1 }, { n: 'odometro', l: 'Odómetro / horímetro', t: 'number', min: 0, nulo: 1, ajuda: 'km nas viaturas, horas nas máquinas — serve para calcular o consumo' },
      { n: 'posto', l: 'Posto', lista: FORNECEDORES_COMB }, { n: 'precoLitro', l: 'Preço por litro (MZN)', t: 'number', min: 0, step: 0.01 },
      { n: 'metodo', l: 'Pago por', t: 'select', opts: [...METODOS, 'Cartão de frota', 'Crédito no posto'] }, { n: 'recibo', l: 'Nº do recibo' }],
    guardar(v) {
      if (v.origem === 'Depósito') {
        const e = deposito.estado(), disp = e.litros + (reg?.origem === 'Depósito' ? +reg.litros || 0 : 0);
        if (v.litros > disp + 0.01) return `O depósito só tem ${fmtQ(disp)} L. Registe primeiro a compra para o depósito, ou escolha "Posto".`;
        v.precoLitro = reg?.origem === 'Depósito' && reg.precoLitro ? reg.precoLitro : arred(e.custoMedio, 2);
        v.posto = 'Depósito'; v.metodo = 'Stock'; v.recibo = '';
      } else {
        if (!(v.precoLitro > 0)) return 'Indique o preço por litro.';
        if (v.posto === 'Depósito') v.posto = '';
      }
      v.total = arred(v.litros * v.precoLitro);
      const ve = porId('veiculos', v.veiculoId);
      if (v.odometro && ve && !reg && v.odometro + 1 < (ve.km || 0) - 50000) return `A leitura parece errada (muito abaixo dos ${fmtLeit(ve)} registados).`;
      const q = String(v.quem || ''); delete v.quem; v.motoristaId = q.startsWith('M:') ? +q.slice(2) : null; v.trabalhadorId = q.startsWith('T:') ? +q.slice(2) : null;
      const vi = porId('viagens', v.viagemId); if (vi && !v.motoristaId && !v.trabalhadorId) v.motoristaId = vi.motoristaId;
      const a = reg ? actualizar('abastecimentos', reg.id, v) : inserir('abastecimentos', v);
      sincDespesaAbast(a); auditar('Abastecimento', `${nomeVeic(v.veiculoId)} — ${fmtQ(v.litros)} L (${v.origem === 'Depósito' ? 'do depósito' : 'posto'})`);
      setTimeout(() => toast(v.origem === 'Depósito' ? `Abastecimento do depósito: ${fmtQ(v.litros)} L. Ficam ${fmtQ(deposito.estado().litros)} L no depósito.` : `Abastecimento registado: ${fmtQ(v.litros)} L — ${fmtMT(v.total)}`), 50);
    } });
  setTimeout(() => acertarFormAbast(), 0);
};
function acertarFormAbast() {
  const f = $('#f-modal'); if (!f?.elements.origem) return;
  const dep = f.elements.origem.value === 'Depósito', e = deposito.estado();
  for (const n of ['posto', 'precoLitro', 'metodo', 'recibo']) { const c = f.elements[n]?.closest('.campo'); if (c) c.style.display = dep ? 'none' : ''; }
  let info = f.querySelector('#dep-info');
  if (!info) { info = Object.assign(document.createElement('div'), { id: 'dep-info', className: 'campo cheio' }); f.elements.origem.closest('.campo').after(info); }
  info.innerHTML = dep ? `<div class="alerta ${e.litros > 0 ? 'c-azul' : 'c-vermelho'}">${ic(e.litros > 0 ? 'info' : 'alerta', 15)}<span>No depósito: <b>${fmtQ(e.litros)} L</b>${verDinheiro() && e.custoMedio ? ` · custo médio ${fmtMT(e.custoMedio)}/L` : ''}. Os litros saem do stock.</span></div>` : '';
}
document.addEventListener('change', e => { if (e.target.matches?.('#f-modal [name=origem]')) acertarFormAbast(); });

FORMS.cdeposito = (reg) => {
  if (reg?.tipo === 'Acerto') return formAcertoDep(reg);
  const val = reg || { data: hoje(), tipo: 'Compra', metodo: 'Transferência', precoLitro: db.cdeposito.filter(c => c.tipo === 'Compra').at(-1)?.precoLitro || '' };
  abrirForm({ titulo: reg ? 'Editar compra para o depósito' : 'Comprar combustível para o depósito', valores: val, anexos: 'Foto da factura / requisição',
    campos: [{ n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'fornecedor', l: 'Fornecedor', lista: FORNECEDORES_COMB, req: 1 },
      { n: 'litros', l: 'Litros', t: 'number', min: 1, step: 0.01, req: 1 }, { n: 'precoLitro', l: 'Preço por litro (MZN)', t: 'number', min: 0.01, step: 0.01, req: 1 },
      { n: 'metodo', l: 'Pago por', t: 'select', opts: [...METODOS, 'Crédito no fornecedor'] }, { n: 'recibo', l: 'Nº da factura / recibo' },
      { n: 'nota', l: 'Nota', cheio: 1 }],
    guardar(v) {
      if (reg) { const ate = deposito.estado().litros - (+reg.litros || 0) + v.litros; if (ate < -0.01) return `Com esta alteração o depósito ficava negativo (${fmtQ(ate)} L).`; }
      v.tipo = 'Compra'; v.total = arred(v.litros * v.precoLitro);
      reg ? actualizar('cdeposito', reg.id, v) : inserir('cdeposito', v);
      auditar('Compra de combustível para o depósito', `${fmtQ(v.litros)} L — ${fmtMT(v.total)}`);
      setTimeout(() => toast(`Entraram ${fmtQ(v.litros)} L. O depósito tem agora ${fmtQ(deposito.estado().litros)} L.`), 50);
    } });
};
function formAcertoDep(reg) {
  const e = deposito.estado();
  abrirForm({ titulo: reg ? 'Editar acerto do depósito' : 'Acertar o depósito (medição)', valores: reg ? { ...reg, medido: arred(e.litros, 2) } : { data: hoje(), medido: arred(e.litros, 2), motivo: 'Medição' }, anexos: 'Foto (opcional)',
    campos: [{ html: `<div class="alerta c-azul">${ic('info', 15)}<span>Pelo sistema, o depósito tem <b>${fmtQ(e.litros)} L</b>. Escreva quanto mediu de facto; a diferença fica registada.</span></div>` },
      { n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'medido', l: 'Litros medidos no depósito', t: 'number', min: 0, step: 0.01, req: 1 },
      { n: 'motivo', l: 'Motivo', t: 'select', opts: ['Medição', 'Evaporação / perda', 'Derrame', 'Roubo', 'Erro de registo', 'Outro'] }, { n: 'nota', l: 'Nota', cheio: 1 }],
    guardar(v) {
      const base = e.litros - (reg ? +reg.litros || 0 : 0), dif = arred(v.medido - base, 2);
      if (!reg && Math.abs(dif) < 0.01) return 'A medição é igual ao que o sistema tem — não há nada a acertar.';
      const r = { data: v.data, tipo: 'Acerto', litros: dif, motivo: v.motivo, nota: v.nota, valorPerda: dif < 0 ? arred(-dif * e.custoMedio) : 0, anexos: v.anexos || [], requisicao: v.requisicao || '' };
      const c = reg ? actualizar('cdeposito', reg.id, r) : inserir('cdeposito', r);
      sincDespesaAcerto(c); auditar('Acerto do depósito de combustível', `${dif > 0 ? '+' : ''}${fmtQ(dif)} L (${v.motivo})`);
      setTimeout(() => toast(`Depósito acertado: ${dif > 0 ? '+' : ''}${fmtQ(dif)} L`), 50);
    } });
}
REGRAS_APAGAR.cdeposito = (reg, fase) => {
  if (fase === 'verificar' && reg.tipo === 'Compra' && deposito.estado().litros - (+reg.litros || 0) < -0.01) return 'Não pode apagar: esse combustível já foi usado nos abastecimentos.';
  if (fase === 'limpar') db.vdespesas = db.vdespesas.filter(d => d.depositoId !== reg.id);
};

/* ---------- página ---------- */
{
  const _pc = PT.combustivel;
  PT.combustivel = () => {
    const h = _pc(), e = deposito.estado(), din = verDinheiro(), P = 't-comb';
    const de = filtro(P, 'de', '') || '0000', ate = filtro(P, 'ate', '') || '9999';
    const mov = deposito.movimentos().filter(m => m.data >= de && m.data <= ate).reverse();
    const ent = soma(mov.filter(m => m.k === 'Compra'), m => m.r.litros), sai = soma(mov.filter(m => m.k === 'Saída'), m => m.r.litros);
    const baixo = e.minimo && e.litros < e.minimo, pct = e.minimo ? Math.min(100, Math.round(e.litros / (e.minimo * 3) * 100)) : null;
    const cartao = `<div class="cartao dep-cartao mb">
      <div class="dep-cab"><div class="dep-icone">${ic('bomba', 22)}</div><div><h3>Depósito da empresa</h3><div class="t-suave">Combustível comprado e guardado. Os abastecimentos "do depósito" saem daqui.</div></div>
        <div class="dep-accoes">${btn(ic('mais', 15) + 'Comprar para o depósito', 't-nova-compra-dep', '', 'pri')}${btn('Acertar (medição)', 't-acertar-dep')}${din ? btn('Alerta de mínimo', 't-dep-minimo') : ''}</div></div>
      <div class="grelha g4 dep-kpis">
        <div><div class="t-suave">No depósito agora</div><b class="dep-litros ${baixo ? 'dep-baixo' : ''}">${fmtQ(Math.round(e.litros))} L</b>${e.minimo ? `<div class="dep-barra"><i style="width:${pct}%" class="${baixo ? 'baixo' : ''}"></i></div><small class="t-suave">mínimo ${fmtQ(e.minimo)} L${baixo ? ' — <b style="color:var(--vermelho)">abaixo do mínimo</b>' : ''}</small>` : ''}</div>
        ${din ? `<div><div class="t-suave">Valor em stock</div><b>${fmtMT(e.valor)}</b><small class="t-suave">custo médio ${e.custoMedio ? fmtMT(e.custoMedio) + '/L' : '—'}</small></div>` : ''}
        <div><div class="t-suave">Entrou no período</div><b>${fmtQ(Math.round(ent))} L</b><small class="t-suave">${mov.filter(m => m.k === 'Compra').length} compra(s)</small></div>
        <div><div class="t-suave">Saiu para camiões</div><b>${fmtQ(Math.round(sai))} L</b><small class="t-suave">${mov.filter(m => m.k === 'Saída').length} abastecimento(s)</small></div>
      </div></div>`;
    const tabela = painel('Movimentos do depósito', 'Compras, saídas para camiões e acertos, no período', `<div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Movimento</th><th>Detalhe</th><th class="num">Litros</th>${din ? '<th class="num">Preço/L</th><th class="num">Valor</th>' : ''}<th class="num">Saldo</th><th></th></tr></thead><tbody>
      ${mov.map(m => { const r = m.r, lit = m.k === 'Saída' ? -r.litros : +r.litros;
        const det = m.k === 'Compra' ? `${esc(r.fornecedor || '')}${r.recibo ? `<div class="l2">Factura ${esc(r.recibo)}</div>` : ''}` : m.k === 'Saída' ? `${esc(nomeVeic(r.veiculoId))}<div class="l2">${esc(nomeQuem(r))}</div>` : `${esc(r.motivo || '')}${r.nota ? `<div class="l2">${esc(r.nota)}</div>` : ''}`;
        const val = m.k === 'Compra' ? r.total : m.k === 'Saída' ? r.total : r.valorPerda ? -r.valorPerda : 0;
        return `<tr><td>${fmtData(m.data)}</td><td>${etq(m.k)}${r.requisicao ? `<div class="l2">Req. ${esc(r.requisicao)}</div>` : ''}</td><td>${det}</td><td class="num ${lit < 0 ? 'dep-menos' : 'dep-mais'}"><b>${lit > 0 ? '+' : ''}${fmtQ(lit)}</b></td>${din ? `<td class="num">${m.k !== 'Acerto' ? fmtMT(r.precoLitro) : ''}</td><td class="num">${val ? fmtMT(val) : ''}</td>` : ''}<td class="num">${fmtQ(Math.round(m.saldo))}</td>${accLinha(m.tab, r.id, clipAnexos(r, m.tab))}</tr>`; }).join('') || `<tr><td colspan="8" class="vazio">${e.usado || db.abastecimentos.some(a => a.origem === 'Depósito') ? 'Sem movimentos no período.' : 'Ainda não registou nenhuma compra para o depósito.'}</td></tr>`}
      </tbody></table></div>`, '', true);
    const i = h.indexOf('<div class="grelha g4">');
    return (i < 0 ? h : h.slice(0, i) + cartao + h.slice(i)) + `<div class="mt">${tabela}</div>`;
  };
}

/* ---------- acções ---------- */
Object.assign(ACC, {
  't-nova-compra-dep': () => FORMS.cdeposito(null),
  't-acertar-dep': () => formAcertoDep(null),
  't-dep-minimo': () => abrirForm({ titulo: 'Alerta de mínimo do depósito', valores: { minimo: db.definicoes.depositoMinimo || '' },
    campos: [{ n: 'minimo', l: 'Avisar quando o depósito tiver menos de (litros)', t: 'number', min: 0, nulo: 1, ajuda: 'Deixe vazio para não avisar.' }],
    guardar(v) { db.definicoes.depositoMinimo = v.minimo || null; auditar('Alterou o mínimo do depósito', v.minimo ? fmtQ(v.minimo) + ' L' : 'sem alerta'); } }),
});

/* ---------- alerta ---------- */
{
  const _al = calcT.alertas.bind(calcT);
  calcT.alertas = () => {
    const a = _al(), e = deposito.estado();
    if (e.minimo && e.litros < e.minimo) a.unshift({ tipo: e.litros <= 0 ? 'vermelho' : 'ambar', txt: `Depósito de combustível com ${fmtQ(Math.round(e.litros))} L (mínimo ${fmtQ(e.minimo)} L) — compre combustível`, link: '#/t/combustivel' });
    return a;
  };
}

/* ---------- demonstração: um depósito com movimentos ---------- */
MIGRACOES.push(() => {
  if (!db.demo || db.depositoDemo || !db.veiculos?.length) return false;
  db.depositoDemo = true; db.definicoes.depositoMinimo = 1500;
  const d0 = somarDias(hoje(), -40);
  for (const [k, l, p, f] of [[0, 3000, 84.9, 'Petromoc'], [14, 2500, 85.6, 'Galp'], [29, 3000, 86.2, 'Petromoc']]) inserir('cdeposito', { data: somarDias(d0, k), tipo: 'Compra', fornecedor: f, litros: l, precoLitro: p, total: arred(l * p), metodo: 'Transferência', recibo: 'FT ' + (2400 + k), requisicao: 'REQ-' + String(150 + k).padStart(4, '0') });
  inserir('cdeposito', { data: somarDias(d0, 21), tipo: 'Acerto', litros: -35, motivo: 'Evaporação / perda', valorPerda: arred(35 * 85.2) });
  // os abastecimentos dos últimos 40 dias que não foram num posto fora passam a sair do depósito (2 em cada 3)
  let n = 0;
  for (const a of db.abastecimentos.filter(x => x.data >= d0).sort((x, y) => x.data.localeCompare(y.data))) {
    if (n++ % 3 === 2) { a.origem = 'Posto'; continue; }
    if (deposito.estado(a.data).litros < a.litros + 50) { a.origem = 'Posto'; continue; }
    a.origem = 'Depósito'; a.precoLitro = arred(deposito.estado(somarDias(a.data, -1)).custoMedio || a.precoLitro, 2); a.total = arred(a.litros * a.precoLitro); a.posto = 'Depósito'; a.metodo = 'Stock';
    sincDespesaAbast(a);
  }
  for (const c of db.cdeposito) sincDespesaAcerto(c);
  return true;
});

/* ao escolher o veículo/máquina no abastecimento ou manutenção: rótulo em km ou horas e última leitura */
function acertarLeitura() {
  const f = $('#f-modal'); if (!f?.elements.veiculoId || !f.elements.odometro) return;
  const ve = porId('veiculos', +f.elements.veiculoId.value), o = f.elements.odometro, lab = o.closest('.campo')?.querySelector('label');
  if (!ve) return;
  if (lab) lab.textContent = porHoras(ve) ? 'Horímetro (horas de trabalho)' : 'Odómetro (km)';
  o.placeholder = 'Última leitura: ' + fmtLeit(ve);
}
document.addEventListener('change', e => { if (e.target.matches?.('#f-modal [name=veiculoId]')) acertarLeitura(); });
document.addEventListener('focusin', e => { if (e.target.matches?.('#f-modal [name=odometro]')) acertarLeitura(); });
