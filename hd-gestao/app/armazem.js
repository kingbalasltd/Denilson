'use strict';
/* HD Gestão — Armazém: stock de peças, pneus, óleos, ferramentas, material de protecção, escritório…
   Cada negócio tem o seu armazém. Movimentos:
   - Entrada: chegou material (compra ou outra origem). Entra no stock ao custo indicado.
   - Saída: material levantado para um camião, máquina, trabalhador ou outro destino. Sai ao custo médio
     e vira despesa do negócio (no camião, se for para um camião) — como o combustível do depósito.
   - Acerto: contagem física; a diferença fica registada (uma falta vira despesa).
   Artigos: { negocio, nome, codigo, categoria, unidade, minimo, local, catDespesa, activo }
   Movimentos: { negocio, itemId, tipo, data, qtd, custoUnit, fornecedor, destino, levantou, nota, requisicao, anexos } */
MODULOS.f.tabelas.push('armitens', 'armmov');
const CATEG_ARM = {
  t: ['Pneus', 'Óleos e lubrificantes', 'Filtros', 'Peças', 'Baterias', 'Ferramentas', 'Material de protecção', 'Material de escritório', 'Outros'],
  f: ['Peças de máquinas', 'Óleos e lubrificantes', 'Moldes e paletes', 'Ferramentas', 'Material de protecção', 'Material de limpeza', 'Material de escritório', 'Outros'],
};
const UNIDADES_ARM = ['un', 'L', 'kg', 'm', 'par', 'jogo', 'caixa', 'rolo', 'saco', 'lata'];
const MOTIVOS_ACERTO_ARM = ['Contagem', 'Perda / dano', 'Roubo', 'Erro de registo', 'Oferta / devolução', 'Outro'];
Object.assign(CORES_ETQ, { 'Entrada': 'verde', 'Saída': 'roxo', 'Esgotado': 'vermelho' });
ACC_EDITAR.add('arm-acerto');
const tabDespNeg = m => m === 't' ? 'vdespesas' : 'despesas';
const catDespPadrao = (m, cat) => m === 't' ? (cat === 'Pneus' ? 'Pneus' : ['Material de escritório', 'Material de protecção', 'Material de limpeza'].includes(cat) ? 'Outros' : 'Manutenção') : (['Peças de máquinas', 'Óleos e lubrificantes', 'Moldes e paletes', 'Ferramentas'].includes(cat) ? 'Manutenção' : 'Outros');

const arm = {
  itens(m, todos) { return db.armitens.filter(i => i.negocio === m && (todos || i.activo !== false)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt')); },
  // percorre os movimentos do artigo por ordem: calcula saldo, custo médio e o valor de cada saída
  movimentos(itemId, ate = '9999-12-31') {
    const ev = db.armmov.filter(x => x.itemId === itemId && x.data <= ate)
      .sort((a, b) => a.data.localeCompare(b.data) || String(a.criado || '').localeCompare(String(b.criado || '')) || a.id - b.id);
    let Q = 0, V = 0, ult = 0;
    for (const x of ev) {
      const med = Q > 0.0001 ? V / Q : ult, q = +x.qtd || 0;
      if (x.tipo === 'Entrada') { Q += q; V += q * (+x.custoUnit || 0); if (x.custoUnit > 0) ult = +x.custoUnit; x._valor = arred(q * (+x.custoUnit || 0)); }
      else if (x.tipo === 'Saída') { x._valor = arred(q * med); V -= Math.min(V, q * med); Q -= q; }
      else { x._valor = arred(Math.abs(q) * med) * Math.sign(q); if (q < 0) V -= Math.min(V, -q * med); else V += q * med; Q += q; }
      if (Q <= 0.0001) V = 0;
      x._saldo = arred(Q, 3); x._medio = med;
    }
    return ev;
  },
  estado(itemId) {
    const ev = this.movimentos(itemId), u = ev.at(-1), it = porId('armitens', itemId);
    const q = u ? u._saldo : 0, ultCusto = [...ev].reverse().find(x => x.tipo === 'Entrada' && x.custoUnit > 0)?.custoUnit || 0;
    let V = 0, Q = 0; for (const x of ev) { const med = Q > 0.0001 ? V / Q : 0; if (x.tipo === 'Entrada') { Q += +x.qtd; V += x.qtd * (+x.custoUnit || 0); } else if (x.tipo === 'Saída') { V -= Math.min(V, x.qtd * med); Q -= x.qtd; } else { if (x.qtd < 0) V -= Math.min(V, -x.qtd * med); else V += x.qtd * med; Q += +x.qtd; } if (Q <= 0.0001) V = 0; }
    const minimo = +it?.minimo || 0;
    return { qtd: q, valor: arred(Math.max(0, V)), medio: Q > 0.0001 && V > 0 ? V / Q : ultCusto, minimo, baixo: minimo > 0 && q <= minimo, sem: q <= 0.0001, n: ev.length };
  },
  // cada saída (e cada falta num acerto) é uma despesa do negócio; mantém-nas certas depois de qualquer mudança
  sincDespesas(itemId) {
    const it = porId('armitens', itemId); if (!it) return;
    const T = tabDespNeg(it.negocio), ev = this.movimentos(itemId), vivos = new Set();
    for (const x of ev) {
      const custo = x.tipo === 'Saída' ? x._valor : x.tipo === 'Acerto' && x.qtd < 0 ? -x._valor : 0;
      if (!(custo > 0.004)) continue;
      vivos.add(x.id);
      const dest = x.tipo === 'Saída' ? destinoTxt(x.destino, x.destinoOutro) : `acerto (${x.motivo || 'contagem'})`;
      const dados = { data: x.data, categoria: it.catDespesa || catDespPadrao(it.negocio, it.categoria), descricao: `Armazém: ${fmtQ(Math.abs(x.qtd))} ${it.unidade} ${it.nome} → ${dest}`, valor: arred(custo), metodo: 'Do armazém', origem: 'ARMAZEM', armMovId: x.id };
      if (T === 'vdespesas' && String(x.destino || '').startsWith('V:')) dados.veiculoId = +x.destino.slice(2);
      if (T === 'vdespesas' && String(x.destino || '').startsWith('M:')) dados.motoristaId = +x.destino.slice(2);
      const d = db[T].find(y => y.armMovId === x.id);
      d ? Object.assign(d, dados) : inserir(T, dados);
    }
    const ids = new Set(db.armmov.filter(x => x.itemId === itemId).map(x => x.id));
    db[T] = db[T].filter(d => !(d.origem === 'ARMAZEM' && ids.has(d.armMovId) && !vivos.has(d.armMovId)) && !(d.origem === 'ARMAZEM' && d.armMovId && !db.armmov.some(x => x.id === d.armMovId)));
  },
  alertas(m) {
    const a = [];
    for (const it of this.itens(m)) { const e = this.estado(it.id); if (e.minimo && e.baixo) a.push({ tipo: e.sem ? 'vermelho' : 'ambar', txt: `Armazém: ${it.nome} ${e.sem ? 'esgotado' : `com ${fmtQ(e.qtd)} ${it.unidade} (mínimo ${fmtQ(e.minimo)})`}`, link: `#/${m}/armazem` }); }
    return a;
  },
};

// destinos de uma saída: camiões, máquinas, pessoas ou outro
function destinosArm(m) {
  const l = [];
  if (m === 't') for (const v of db.veiculos.filter(v => v.estado !== 'Inactivo')) l.push(['V:' + v.id, `Camião · ${v.matricula}${v.marca ? ' — ' + v.marca + ' ' + (v.modelo || '') : ''}`]);
  if (m === 'f') { for (const q of db.maquinas) l.push(['Q:' + q.id, `Máquina · ${q.nome}`]); l.push(['Produção', 'Produção (uso geral na fábrica)']); }
  for (const p of pessoal.pessoas(m)) l.push([p.k, `${p.funcao === 'Motorista' ? 'Motorista' : 'Trabalhador'} · ${p.nome}`]);
  l.push(['Escritório', 'Escritório'], ['Outro', 'Outro (escrever)']);
  return l;
}
function destinoTxt(d, outro) {
  d = String(d || '');
  if (d.startsWith('V:')) return porId('veiculos', d.slice(2))?.matricula || 'camião';
  if (d.startsWith('Q:')) return porId('maquinas', d.slice(2))?.nome || 'máquina';
  if (/^[TM]:/.test(d)) return pessoal.nome(d);
  if (d === 'Outro') return outro || 'outro';
  return d || '—';
}

/* ---------- formulários ---------- */
FORMS.armitens = (reg) => {
  const m = reg?.negocio || rota.mod, din = verDinheiro();
  const cd = m === 't' ? CATEG_DESP_T : CATEG_DESPESA.filter(c => c !== 'Matéria-prima' && c !== 'Salários');
  abrirForm({ titulo: reg ? 'Editar artigo' : 'Novo artigo do armazém', largo: true, valores: reg || { unidade: 'un', categoria: CATEG_ARM[m][0], activo: true },
    campos: [{ n: 'nome', l: 'Nome do artigo', req: 1, cheio: 1, ph: m === 't' ? 'Ex.: Pneu 315/80 R22.5, Óleo 15W40, Filtro de óleo…' : 'Ex.: Óleo hidráulico, Luvas de trabalho, Disco de corte…' },
      { n: 'categoria', l: 'Categoria', lista: CATEG_ARM[m], req: 1 }, { n: 'unidade', l: 'Unidade', lista: UNIDADES_ARM, req: 1 },
      { n: 'codigo', l: 'Código / referência', ph: 'opcional' }, { n: 'local', l: 'Onde está guardado', ph: 'Ex.: Prateleira A2' },
      { n: 'minimo', l: 'Avisar quando houver menos de', t: 'number', min: 0, step: 0.01, nulo: 1, ajuda: 'Deixe vazio para não avisar' },
      ...(din ? [{ n: 'catDespesa', l: 'Quando sai, é despesa de', t: 'select', opts: cd, vazio: 'Escolha automática' }] : []),
      ...(reg ? [{ n: 'activo', l: 'Estado', t: 'checkbox', txt: 'Artigo activo (desmarque para esconder)' }] : [
        { html: `<div class="campo cheio" style="margin-top:4px"><b>Já existe em stock?</b><div class="t-suave" style="font-size:12.5px">Se já tem este artigo no armazém, escreva a quantidade — fica como primeira entrada.</div></div>` },
        { n: 'qtdInicial', l: 'Quantidade que já existe', t: 'number', min: 0, step: 0.01, nulo: 1 },
        ...(din ? [{ n: 'custoInicial', l: 'Custo por unidade (MZN)', t: 'number', min: 0, step: 0.01, nulo: 1 }] : [])]),
      { n: 'notas', l: 'Notas', cheio: 1 }],
    guardar(v) {
      const nome = v.nome.trim(); if (db.armitens.some(i => i.negocio === m && i.id !== reg?.id && i.nome.trim().toLowerCase() === nome.toLowerCase())) return `Já existe o artigo "${nome}".`;
      const qi = v.qtdInicial, ci = v.custoInicial; delete v.qtdInicial; delete v.custoInicial; v.nome = nome;
      if (!din && reg) v.catDespesa = reg.catDespesa;
      const it = reg ? actualizar('armitens', reg.id, v) : inserir('armitens', Object.assign(v, { negocio: m, activo: true }));
      if (!reg && qi > 0) inserir('armmov', { negocio: m, itemId: it.id, tipo: 'Entrada', data: hoje(), qtd: qi, custoUnit: ci || 0, fornecedor: '', nota: 'Stock inicial' });
      if (reg) arm.sincDespesas(it.id);
      auditar(reg ? 'Editou artigo do armazém' : 'Novo artigo do armazém', nome);
      setTimeout(() => toast(reg ? 'Artigo actualizado' : `Artigo criado${qi > 0 ? ` com ${fmtQ(qi)} ${v.unidade}` : ''}`), 50);
    } });
};

function optItensArm(m, sel) {
  return arm.itens(m, true).filter(i => i.activo !== false || i.id === sel).map(i => { const e = arm.estado(i.id); return [i.id, `${i.nome} — ${fmtQ(e.qtd)} ${i.unidade} em stock`]; });
}
FORMS.armmov = (reg, pre = {}) => {
  if (reg?.tipo === 'Acerto') return formAcertoArm(reg);
  const tipo = reg?.tipo || pre.tipo || 'Entrada', m = reg?.negocio || rota.mod, din = verDinheiro(), ent = tipo === 'Entrada';
  const itens = optItensArm(m, reg?.itemId);
  if (!itens.length) { toast('Crie primeiro o artigo.'); return FORMS.armitens(); }
  const ultimo = id => [...db.armmov].reverse().find(x => x.itemId === id && x.tipo === 'Entrada' && x.custoUnit > 0)?.custoUnit || '';
  const val = reg ? { ...reg } : { data: hoje(), itemId: pre.item ? +pre.item : '', ...(ent && pre.item ? { custoUnit: ultimo(+pre.item) } : {}) };
  abrirForm({ titulo: reg ? `Editar ${ent ? 'entrada' : 'saída'}` : ent ? 'Entrada no armazém' : 'Saída do armazém', largo: true, valores: val, anexos: ent ? 'Foto da factura / guia / requisição' : 'Foto da requisição',
    campos: [{ n: 'itemId', l: 'Artigo', t: 'select', opts: itens, vazio: 'Escolha o artigo…', req: 1, int: 1, cheio: 1 },
      { n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'qtd', l: 'Quantidade', t: 'number', min: 0.01, step: 0.01, req: 1 },
      ...(ent ? [...(din ? [{ n: 'custoUnit', l: 'Custo por unidade (MZN)', t: 'number', min: 0, step: 0.01, ajuda: 'O que pagou por cada unidade' }] : []), { n: 'fornecedor', l: 'Fornecedor / origem', ph: 'Ex.: Auto Peças Beira' }]
        : [{ n: 'destino', l: 'Para onde vai', t: 'select', opts: destinosArm(m), vazio: 'Escolha…', req: 1 }, { n: 'destinoOutro', l: 'Qual? (se escolheu "Outro")' }, { n: 'levantou', l: 'Quem levantou', ph: 'Nome de quem levou o material' }]),
      { n: 'nota', l: 'Nota', cheio: 1 }],
    guardar(v) {
      const it = porId('armitens', v.itemId); if (!it) return 'Escolha o artigo.';
      if (!ent) {
        const e = arm.estado(it.id), disp = e.qtd + (reg && reg.itemId === it.id ? +reg.qtd : 0);
        if (v.qtd > disp + 0.0001) return `Só há ${fmtQ(disp)} ${it.unidade} de ${it.nome} no armazém. Registe primeiro a entrada.`;
        if (v.destino === 'Outro' && !v.destinoOutro?.trim()) return 'Escreva para onde vai o material.';
      } else if (reg) {
        const fica = arm.estado(reg.itemId).qtd - (+reg.qtd) + (reg.itemId === it.id ? v.qtd : 0);
        if (fica < -0.0001) return `Com esta alteração o stock de ${porId('armitens', reg.itemId)?.nome} ficava negativo — esse material já saiu.`;
      }
      if (ent && !din) v.custoUnit = reg ? reg.custoUnit : ultimo(it.id) || 0;
      Object.assign(v, { tipo, negocio: m });
      const x = reg ? actualizar('armmov', reg.id, v) : inserir('armmov', v);
      arm.sincDespesas(it.id); if (reg && reg.itemId !== it.id) arm.sincDespesas(reg.itemId);
      auditar(ent ? 'Entrada no armazém' : 'Saída do armazém', `${fmtQ(v.qtd)} ${it.unidade} ${it.nome}${ent ? '' : ' → ' + destinoTxt(v.destino, v.destinoOutro)}`);
      setTimeout(() => toast(`${ent ? 'Entrada' : 'Saída'} registada. Ficam ${fmtQ(arm.estado(it.id).qtd)} ${it.unidade} de ${it.nome}.`), 50);
    } });
  setTimeout(acertarFormArm, 0);
};
function acertarFormArm() {
  const f = $('#f-modal'); if (!f?.elements.itemId) return;
  const o = f.elements.destinoOutro?.closest('.campo'); if (o) o.style.display = f.elements.destino?.value === 'Outro' ? '' : 'none';
  const it = porId('armitens', f.elements.itemId.value), q = f.elements.qtd;
  if (q && it) { q.closest('.campo').querySelector('label').textContent = `Quantidade (${it.unidade})`; }
}
document.addEventListener('change', e => { if (e.target.matches?.('#f-modal [name=destino], #f-modal [name=itemId]')) acertarFormArm(); });

function formAcertoArm(reg, itemId) {
  const m = reg?.negocio || rota.mod, id = reg?.itemId || +itemId;
  const it = porId('armitens', id); if (!it) return toast('Escolha o artigo.');
  const e = arm.estado(id), base = e.qtd - (reg ? +reg.qtd : 0);
  abrirForm({ titulo: `Acertar stock — ${it.nome}`, valores: reg ? { ...reg, contado: arred(base + +reg.qtd, 3) } : { data: hoje(), contado: e.qtd, motivo: 'Contagem' }, anexos: 'Foto (opcional)',
    campos: [{ html: `<div class="alerta c-azul">${ic('info', 15)}<span>Pelo sistema há <b>${fmtQ(base + (reg ? +reg.qtd : 0))} ${esc(it.unidade)}</b>. Conte o que existe de facto e escreva abaixo; a diferença fica registada.</span></div>` },
      { n: 'data', l: 'Data', t: 'date', req: 1 }, { n: 'contado', l: `Quantidade contada (${it.unidade})`, t: 'number', min: 0, step: 0.01, req: 1 },
      { n: 'motivo', l: 'Motivo', t: 'select', opts: MOTIVOS_ACERTO_ARM }, { n: 'nota', l: 'Nota', cheio: 1 }],
    guardar(v) {
      const dif = arred(v.contado - base, 3);
      if (!reg && Math.abs(dif) < 0.0001) return 'A contagem é igual ao que o sistema tem — não há nada a acertar.';
      const r = { negocio: m, itemId: id, tipo: 'Acerto', data: v.data, qtd: dif, motivo: v.motivo, nota: v.nota, anexos: v.anexos || [], requisicao: v.requisicao || '' };
      reg ? actualizar('armmov', reg.id, r) : inserir('armmov', r);
      arm.sincDespesas(id); auditar('Acerto de stock do armazém', `${it.nome}: ${dif > 0 ? '+' : ''}${fmtQ(dif)} ${it.unidade} (${v.motivo})`);
      setTimeout(() => toast(`Stock acertado: ${dif > 0 ? '+' : ''}${fmtQ(dif)} ${it.unidade}`), 50);
    } });
}

REGRAS_APAGAR.armitens = (reg, fase) => { if (fase === 'verificar' && db.armmov.some(x => x.itemId === reg.id)) return 'Este artigo tem movimentos — em vez de apagar, edite-o e desmarque "Artigo activo".'; };
REGRAS_APAGAR.armmov = (reg, fase) => {
  if (fase === 'verificar' && reg.tipo === 'Entrada') { const fica = arm.estado(reg.itemId).qtd - (+reg.qtd); if (fica < -0.0001) return 'Não pode apagar: esse material já saiu do armazém.'; }
  if (fase === 'limpar') setTimeout(() => { arm.sincDespesas(reg.itemId); guardarDB(); }, 0);
};
for (const t of ['despesas', 'vdespesas']) {
  const antes = REGRAS_APAGAR[t];
  REGRAS_APAGAR[t] = (reg, fase) => reg.origem === 'ARMAZEM' && fase === 'verificar' ? 'Esta despesa vem do Armazém (saída de material) — altere ou apague a saída no Armazém.' : antes?.(reg, fase);
  const form = FORMS[t];
  if (form) FORMS[t] = (reg, ...r) => reg?.origem === 'ARMAZEM' ? toast('Esta despesa vem do Armazém (saída de material) — altere-a no Armazém.') : form(reg, ...r);
}

/* ---------- página ---------- */
function paginaArmazem(m) {
  const P = m + '-arm', din = verDinheiro();
  const q = filtro(P, 'q', ''), fc = filtro(P, 'cat', ''), fe = filtro(P, 'est', ''), fi = +filtro(P, 'item', '') || 0;
  const mes = filtro(P, 'mes', '');
  const itens = arm.itens(m, fe === 'Inactivos').filter(i => fe === 'Inactivos' ? i.activo === false : true);
  const linhas = itens.map(i => ({ i, e: arm.estado(i.id) })).filter(({ i, e }) => contem([i.nome, i.codigo, i.categoria, i.local].join(' '), q) && (!fc || i.categoria === fc) && (fe !== 'Em baixo' || e.baixo) && (fe !== 'Esgotados' || e.sem));
  const todos = arm.itens(m).map(i => ({ i, e: arm.estado(i.id) }));
  const mesAct = mesDe(hoje()), movMes = db.armmov.filter(x => x.negocio === m && mesDe(x.data) === mesAct);
  const valorSaidas = soma(movMes.filter(x => x.tipo === 'Saída'), x => { arm.movimentos(x.itemId); return db.armmov.find(y => y.id === x.id)?._valor || 0; });
  const nBaixo = todos.filter(x => x.e.baixo).length;
  const lista = db.armmov.filter(x => x.negocio === m && (!fi || x.itemId === fi) && (!mes || mesDe(x.data) === mes));
  for (const id of new Set(lista.map(x => x.itemId))) arm.movimentos(id);
  lista.sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
  const mostrar = lista.slice(0, 200);
  const tabItens = `<div class="tabela-wrap"><table><thead><tr><th>Artigo</th><th>Categoria</th><th>Local</th><th class="num">Stock</th><th class="num">Mínimo</th>${din ? '<th class="num">Custo médio</th><th class="num">Valor</th>' : ''}<th>Estado</th><th></th></tr></thead><tbody>
    ${linhas.map(({ i, e }) => `<tr><td><b>${esc(i.nome)}</b>${i.codigo ? `<div class="l2">Ref. ${esc(i.codigo)}</div>` : ''}</td><td>${esc(i.categoria || '')}</td><td>${esc(i.local || '')}</td>
      <td class="num"><b>${fmtQ(e.qtd)}</b> <span class="t-suave">${esc(i.unidade)}</span></td><td class="num">${e.minimo ? fmtQ(e.minimo) : '—'}</td>
      ${din ? `<td class="num">${e.medio ? fmtMT(e.medio) : '—'}</td><td class="num">${fmtMT(e.valor)}</td>` : ''}
      <td>${i.activo === false ? etq('Inactivo') : e.sem ? etq('Esgotado') : e.baixo ? etq('Baixo') : etq('OK')}</td>
      <td class="accoes-linha">${btn('Entrada', 'nova-entrada-arm', `data-item="${i.id}"`, 'peq')}${btn('Saída', 'nova-saida-arm', `data-item="${i.id}"`, 'peq')}<button class="icone-btn" title="Acertar (contagem)" data-acc="arm-acerto" data-item="${i.id}">${ic('camadas', 15)}</button><button class="icone-btn" title="Ver movimentos" data-acc="arm-ver" data-item="${i.id}">${ic('pesquisa', 15)}</button><button class="icone-btn" title="Editar" data-acc="editar" data-t="armitens" data-id="${i.id}">${ic('lapis', 15)}</button><button class="icone-btn" title="Apagar" data-acc="apagar" data-t="armitens" data-id="${i.id}">${ic('lixo', 15)}</button></td></tr>`).join('')
      || `<tr><td colspan="${din ? 9 : 7}" class="vazio">${db.armitens.some(i => i.negocio === m) ? 'Nenhum artigo com estes filtros.' : 'Ainda não há artigos. Carregue em <b>Novo artigo</b> para começar — por exemplo pneus, óleo, filtros, luvas…'}</td></tr>`}
    </tbody></table></div>`;
  const tabMov = `<div class="tabela-wrap"><table><thead><tr><th>Data</th><th>Movimento</th><th>Artigo</th><th>Origem / destino</th><th class="num">Quantidade</th>${din ? '<th class="num">Valor</th>' : ''}<th class="num">Saldo</th><th></th></tr></thead><tbody>
    ${mostrar.map(x => { const it = porId('armitens', x.itemId), sinal = x.tipo === 'Saída' ? -x.qtd : +x.qtd;
      const od = x.tipo === 'Entrada' ? `${esc(x.fornecedor || '')}${x.nota ? `<div class="l2">${esc(x.nota)}</div>` : ''}` : x.tipo === 'Saída' ? `${esc(destinoTxt(x.destino, x.destinoOutro))}${x.levantou ? `<div class="l2">Levantou: ${esc(x.levantou)}</div>` : ''}` : `${esc(x.motivo || '')}${x.nota ? `<div class="l2">${esc(x.nota)}</div>` : ''}`;
      return `<tr><td>${fmtData(x.data)}</td><td>${etq(x.tipo)}${x.requisicao ? `<div class="l2">Req. ${esc(x.requisicao)}</div>` : ''}</td><td><b>${esc(it?.nome || '—')}</b></td><td>${od}</td>
        <td class="num ${sinal < 0 ? 'dep-menos' : 'dep-mais'}"><b>${sinal > 0 ? '+' : ''}${fmtQ(sinal)}</b> <span class="t-suave">${esc(it?.unidade || '')}</span></td>${din ? `<td class="num">${x._valor ? fmtMT(Math.abs(x._valor)) : '—'}</td>` : ''}<td class="num">${fmtQ(x._saldo)}</td>${accLinha('armmov', x.id, clipAnexos(x, 'armmov'))}</tr>`; }).join('')
      || `<tr><td colspan="${din ? 8 : 7}" class="vazio">Sem movimentos${fi || mes ? ' com estes filtros' : ''}.</td></tr>`}
    </tbody></table></div>${lista.length > mostrar.length ? `<div class="rodape-tabela">A mostrar os 200 mais recentes de ${lista.length}. Use os filtros para ver outros.</div>` : ''}`;
  return cabecalho('Stock do armazém', m === 't' ? 'Pneus, óleos, filtros, peças e outro material — entradas, saídas para os camiões e stock.' : 'Peças, óleos, ferramentas, material de protecção e outro — entradas, saídas e stock.',
      btn(ic('mais', 15) + 'Novo artigo', 'novo-artigo-arm') + btn(ic('carregar', 15) + 'Entrada', 'nova-entrada-arm') + btnPri('Saída', 'nova-saida-arm'))
    + `<div class="grelha g4">${kpi('Artigos', fmtQ(todos.length), `${todos.filter(x => x.e.sem).length} esgotado(s)`, 'caixa', 'azul')}
      ${din ? kpi('Valor em stock', fmtCurto(soma(todos, x => x.e.valor)), fmtMT(soma(todos, x => x.e.valor)), 'carteira', 'roxo') : kpi('Movimentos do mês', fmtQ(movMes.length), fmtMes(mesAct), 'ficheiro', 'roxo')}
      ${kpi('Em baixo', fmtQ(nBaixo), nBaixo ? 'abaixo do mínimo — comprar' : 'tudo acima do mínimo', 'alerta', nBaixo ? 'vermelho' : 'verde')}
      ${din ? kpi(`Saídas de ${fmtMes(mesAct)}`, fmtCurto(valorSaidas), `${movMes.filter(x => x.tipo === 'Saída').length} saída(s) · lançadas nas despesas`, 'dinheiro', 'ambar') : kpi(`Saídas de ${fmtMes(mesAct)}`, fmtQ(movMes.filter(x => x.tipo === 'Saída').length), 'levantamentos de material', 'dinheiro', 'ambar')}</div>
    <div class="cartao mt"><div class="filtros">${inputFiltro(P, 'q', 'search', 'Procurar artigo, referência, local…')}${selFiltro(P, 'cat', CATEG_ARM[m], 'Todas as categorias')}${selFiltro(P, 'est', ['Em baixo', 'Esgotados', 'Inactivos'], 'Activos')}${limparFiltros(P)}</div>${tabItens}</div>
    <div class="mt">${painel('Movimentos', fi ? `Só de <b>${esc(porId('armitens', fi)?.nome || '')}</b> · <a href="#" data-acc="arm-ver" data-item="">ver todos</a>` : 'Entradas, saídas e acertos — o mais recente primeiro', `<div class="filtros"><input type="month" data-filtro="${P}.mes" value="${esc(mes)}">${selFiltro(P, 'item', arm.itens(m, true).map(i => [i.id, i.nome]), 'Todos os artigos')}</div>${tabMov}`, '', true)}</div>
    ${din ? `<p class="t-suave mt" style="font-size:12.5px">As entradas ficam em stock (ainda não são despesa). Cada saída é lançada nas despesas do negócio ao custo médio${m === 't' ? ' — e no camião, se for para um camião' : ''}.</p>` : ''}`;
}
for (const m of ['f', 't']) {
  const M = MODULOS[m]; if (!M) continue;
  M.paginas.armazem = () => paginaArmazem(m);
  const g = M.nav.findIndex(([n]) => n === 'Pessoal');
  M.nav.splice(g < 0 ? M.nav.length : g, 0, ['Armazém', [['armazem', 'Stock do armazém', 'caixa']]]);
  for (const papel of ['OPERADOR', 'FINANCEIRO']) M.acesso[papel] = [...(M.acesso[papel] || []), 'armazem'];
  const sinal = M.sinal;
  M.sinal = id => id === 'armazem' ? (arm.itens(m).filter(i => arm.estado(i.id).baixo).length || '') : sinal ? sinal(id) : '';
  const pesq = M.pesquisa;
  M.pesquisa = q => [...(pesq ? pesq(q) : []), ...db.armitens.filter(i => i.negocio === m && contem(i.nome + ' ' + (i.codigo || ''), q)).slice(0, 6).map(i => `<a href="#/${m}/armazem" data-acc="arm-ver" data-item="${i.id}">${esc(i.nome)}<small>Armazém · ${fmtQ(arm.estado(i.id).qtd)} ${esc(i.unidade)}</small></a>`)];
}
{ // alertas de stock baixo nos painéis
  const _af = calc.alertas.bind(calc); calc.alertas = (...a) => [...arm.alertas('f'), ..._af(...a)];
  const _at = calcT.alertas.bind(calcT); calcT.alertas = (...a) => [...arm.alertas('t'), ..._at(...a)];
}

Object.assign(ACC, {
  'novo-artigo-arm': () => FORMS.armitens(),
  'nova-entrada-arm': d => FORMS.armmov(null, { tipo: 'Entrada', item: d.item }),
  'nova-saida-arm': d => FORMS.armmov(null, { tipo: 'Saída', item: d.item }),
  'arm-acerto': d => formAcertoArm(null, d.item),
  'arm-ver': d => { const m = rota.mod; (filtros[m + '-arm'] = filtros[m + '-arm'] || {}).item = d.item || ''; if (rota.pag !== 'armazem') ir(`#/${m}/armazem`); else redesenhar(); setTimeout(() => document.querySelectorAll('.painel')[0]?.scrollIntoView({ behavior: 'smooth' }), 60); },
});

/* ---------- demonstração ---------- */
MIGRACOES.push(() => {
  if (!db.demo || db.armazemDemo || !db.veiculos?.length) return false;
  db.armazemDemo = true;
  const d0 = somarDias(hoje(), -45), vs = db.veiculos, qs = db.maquinas;
  const novo = (m, nome, categoria, unidade, minimo, local) => inserir('armitens', { negocio: m, nome, categoria, unidade, minimo, local, activo: true });
  const E = (it, k, qtd, custo, forn, req) => inserir('armmov', { negocio: it.negocio, itemId: it.id, tipo: 'Entrada', data: somarDias(d0, k), qtd, custoUnit: custo, fornecedor: forn, requisicao: req || '' });
  const S = (it, k, qtd, destino, levantou) => inserir('armmov', { negocio: it.negocio, itemId: it.id, tipo: 'Saída', data: somarDias(d0, k), qtd, destino, levantou });
  const pneu = novo('t', 'Pneu 315/80 R22.5', 'Pneus', 'un', 4, 'Contentor 1'), oleo = novo('t', 'Óleo de motor 15W40', 'Óleos e lubrificantes', 'L', 60, 'Oficina'),
    filtro = novo('t', 'Filtro de óleo (Sinotruk)', 'Filtros', 'un', 4, 'Prateleira A1'), ar = novo('t', 'Filtro de ar (Sinotruk)', 'Filtros', 'un', 3, 'Prateleira A1'),
    past = novo('t', 'Pastilhas de travão', 'Peças', 'jogo', 2, 'Prateleira A2'), colete = novo('t', 'Colete reflector', 'Material de protecção', 'un', 5, 'Escritório');
  E(pneu, 0, 12, 18500, 'Pneus Moçambique', 'REQ-210'); E(oleo, 0, 200, 265, 'Auto Peças Beira', 'REQ-211'); E(filtro, 1, 12, 1450, 'Auto Peças Beira'); E(ar, 1, 6, 2600, 'Auto Peças Beira');
  E(past, 3, 4, 4800, 'Sinotruk Dondo'); E(colete, 3, 10, 350, 'Loja do Trabalhador'); E(oleo, 30, 100, 272, 'Auto Peças Beira', 'REQ-236');
  const V = i => 'V:' + vs[i % vs.length].id;
  S(pneu, 6, 2, V(0), 'Mecânico'); S(pneu, 19, 4, V(1), 'Mecânico'); S(pneu, 33, 2, V(2), 'Mecânico'); S(oleo, 8, 32, V(0)); S(oleo, 15, 32, V(1)); S(oleo, 26, 32, V(2)); S(oleo, 38, 32, V(3)); S(oleo, 42, 36, V(0));
  S(filtro, 8, 2, V(0)); S(filtro, 15, 2, V(1)); S(filtro, 26, 2, V(2)); S(filtro, 38, 2, V(3)); S(ar, 15, 1, V(1)); S(ar, 38, 1, V(3)); S(past, 20, 2, V(2)); S(colete, 10, 4, 'Escritório');
  const oh = novo('f', 'Óleo hidráulico 68', 'Óleos e lubrificantes', 'L', 40, 'Armazém'), luvas = novo('f', 'Luvas de trabalho', 'Material de protecção', 'par', 20, 'Armazém'),
    disco = novo('f', 'Disco de corte 230 mm', 'Ferramentas', 'un', 10, 'Armazém'), massa = novo('f', 'Massa lubrificante', 'Óleos e lubrificantes', 'kg', 5, 'Armazém'), botas = novo('f', 'Botas de protecção', 'Material de protecção', 'par', 4, 'Armazém');
  E(oh, 2, 120, 310, 'Lubrificantes Sofala', 'REQ-120'); E(luvas, 2, 60, 180, 'Loja do Trabalhador'); E(disco, 5, 25, 420, 'Ferragem Central'); E(massa, 5, 15, 650, 'Lubrificantes Sofala'); E(botas, 10, 8, 2100, 'Loja do Trabalhador');
  const Q = i => qs.length ? 'Q:' + qs[i % qs.length].id : 'Produção', T = i => { const p = pessoal.pessoas('f'); return p.length ? p[i % p.length].k : 'Produção'; };
  S(oh, 12, 40, Q(0), 'Encarregado'); S(oh, 34, 45, Q(1), 'Encarregado'); S(luvas, 6, 20, 'Produção'); S(luvas, 25, 22, 'Produção'); S(disco, 9, 8, 'Produção'); S(disco, 30, 10, 'Produção'); S(massa, 14, 6, Q(0)); S(massa, 36, 5, Q(1)); S(botas, 11, 3, T(1)); S(botas, 11, 2, T(2));
  for (const it of db.armitens) arm.sincDespesas(it.id);
  return true;
});
