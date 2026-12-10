'use strict';
/* HD Gestão — Assiduidade (relógio de ponto por impressão digital).
   O relógio guarda as marcações (número do trabalhador + data e hora). Exporta-se o ficheiro do relógio
   (pen USB ou programa do relógio: .dat, .txt ou .csv) e importa-se aqui. O programa liga cada número do
   relógio a um trabalhador, monta o mapa do mês (presente, atraso, falta…) e pode lançar as faltas
   como descontos no salário. Uma presença por pessoa por dia: { pessoa, negocio, data, marc: ['07:58', …] }. */
MODULOS.f.tabelas.push('presencas', 'pontoIds');
const ESTADOS_MANUAIS = ['Falta justificada', 'Férias', 'Doença', 'Folga', 'Falta', 'Presente'];
const SIGLA_DIA = { 'Presente': '✓', 'Atraso': 'A', 'Incompleto': '½', 'Falta': 'F', 'Falta justificada': 'J', 'Férias': 'Fé', 'Doença': 'D', 'Folga': '–' };
const CLASSE_DIA = { 'Presente': 'pd-ok', 'Atraso': 'pd-atr', 'Incompleto': 'pd-inc', 'Falta': 'pd-fal', 'Falta justificada': 'pd-just', 'Férias': 'pd-just', 'Doença': 'pd-just', 'Folga': 'pd-folga' };
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
ACC_EDITAR.add('p-ponto-config');
const minutos = hm => { const [h, m] = String(hm).split(':').map(Number); return h * 60 + (m || 0); };
const semAcentos = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const ponto = {
  cfg() { return Object.assign({ entrada: '07:30', tolerancia: 10, dias: [1, 2, 3, 4, 5, 6] }, db.definicoes.ponto || {}); },
  indexar() { this.idx = new Map(db.presencas.map(p => [p.pessoa + '|' + p.data, p])); const ds = db.presencas.filter(p => p.marc?.length).map(p => p.data).sort(); this.de = ds[0]; this.ate = ds.at(-1); },
  dia(k, data) { return this.idx.get(k + '|' + data); },
  diaTrabalho(data, cfg) { const d = new Date(data + 'T12:00:00').getDay(); return cfg.dias.includes(d === 0 ? 7 : d); },
  horas(marc = []) { const m = marc.map(minutos).sort((a, b) => a - b); if (m.length < 2) return 0; return (m.length >= 4 ? (m[1] - m[0]) + (m[m.length - 1] - m[2]) : m[m.length - 1] - m[0]) / 60; },
  // estado do dia; null = sem informação (fim-de-semana, futuro, antes da admissão, fora do período importado)
  estado(k, data, cfg, inicio) {
    const p = this.dia(k, data);
    if (p?.estado) return p.estado;
    if (p?.marc?.length) return p.marc.length === 1 ? 'Incompleto' : minutos(p.marc[0]) > minutos(cfg.entrada) + (+cfg.tolerancia || 0) ? 'Atraso' : 'Presente';
    if (!this.de || data < this.de || data > this.ate || data >= hoje() || !this.diaTrabalho(data, cfg) || (inicio && data < inicio)) return null;
    return 'Falta';
  },
  mes(m, mes) {
    this.indexar();
    const cfg = this.cfg(), [a, mm] = mes.split('-').map(Number), n = new Date(a, mm, 0).getDate();
    const dias = Array.from({ length: n }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`);
    const linhas = pessoal.pessoas(m, true).filter(p => p.estado !== 'Inactivo' || dias.some(d => this.dia(p.k, d))).map(p => {
      const ests = dias.map(d => this.estado(p.k, d, cfg, p.reg.admissao));
      const c = e => ests.filter(x => x === e).length;
      return { p, ests, pres: c('Presente') + c('Atraso') + c('Incompleto'), atrasos: c('Atraso'), faltas: c('Falta'), just: c('Falta justificada') + c('Doença'), inc: c('Incompleto'),
        diasFalta: dias.filter((d, i) => ests[i] === 'Falta').map(d => +d.slice(8)), horas: soma(dias, d => this.horas(this.dia(p.k, d)?.marc)) };
    });
    return { dias, linhas, cfg };
  },
  relId(k) { return db.pontoIds.find(x => x.pessoa === k)?.rel || ''; },
  pessoaDoRel(rel) { return db.pontoIds.find(x => String(x.rel) === String(rel))?.pessoa || ''; },
  negocioDe(k) { return k.startsWith('M:') ? 't' : porId('trabalhadores', k.split(':')[1])?.negocio || 'f'; },
  todasPessoas() { return ORDEM_MOD.filter(negocioActivo).flatMap(m => pessoal.pessoas(m, true).map(p => ({ ...p, m }))); },
};

/* ---------- ler o ficheiro do relógio ---------- */
// Aceita: attlog.dat / .txt do relógio (ZKTeco e parecidos: "Nº  AAAA-MM-DD HH:MM:SS  …"),
// e CSV/TXT exportado pelo programa do relógio (colunas tipo "No./ID", "Nome/Name", "Data/Hora" ou "Date/Time").
function lerFicheiroPonto(texto) {
  const linhas = texto.replace(/^﻿/, '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!linhas.length) throw new Error('O ficheiro está vazio.');
  const sep = ['\t', ';', ','].map(s => [s, linhas.slice(0, 20).filter(l => l.includes(s)).length]).sort((a, b) => b[1] - a[1])[0];
  const corta = l => sep[1] ? l.split(sep[0]).map(x => x.trim().replace(/^"|"$/g, '')) : l.split(/\s{2,}|\s(?=\d{4}-\d{2}-\d{2})/).map(x => x.trim());
  const reDH = /(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})[ T]+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?|(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})[ T]+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?/;
  const reD = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$|^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/, reH = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?$/;
  const p2 = n => String(n).padStart(2, '0');
  const data = (y, mo, d) => { y = +y < 100 ? 2000 + +y : +y; if (+mo > 12 && +d <= 12) [mo, d] = [d, mo]; return +mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31 ? `${y}-${p2(mo)}-${p2(d)}` : null; };
  const hora = (h, mi, ap) => { h = +h; if (ap) { const pm = /p/i.test(ap); if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; } return h < 24 && +mi < 60 ? `${p2(h)}:${mi}` : null; };
  // cabeçalho?
  let cab = null, ini = 0;
  const c0 = corta(linhas[0]);
  if (!reDH.test(linhas[0]) && c0.some(c => /[a-z]/i.test(c))) {
    const acha = re => c0.findIndex(c => re.test(semAcentos(c)));
    cab = { id: acha(/^(ac-?no\.?|no\.?|n[o.º°]?|id|user ?id|enroll ?(id|no)|pin|employee ?(id|no)|codigo|cod\.?|numero|matricula|badge)$/), nome: acha(/^(nome|name|employee ?name|funcionario|trabalhador)$/),
      dh: acha(/date ?\/? ?time|data ?\/? ?hora|check ?time|datetime/), d: acha(/^(date|data|dia)$/), h: acha(/^(hora|time|horas)$/) };
    if (cab.id < 0) cab.id = acha(/(^|\s)(id|no)\b|numero|codigo/);
    ini = 1;
  }
  const marc = [], erros = [];
  for (const l of linhas.slice(ini)) {
    const c = corta(l); let id = '', nome = '', dt = null, hm = null;
    if (cab && cab.id >= 0) {
      id = c[cab.id] || ''; nome = cab.nome >= 0 ? c[cab.nome] || '' : '';
      const s = cab.dh >= 0 ? c[cab.dh] : `${c[cab.d] || ''} ${c[cab.h] || ''}`;
      const x = reDH.exec(s || ''); if (x) { dt = x[1] ? data(x[1], x[2], x[3]) : data(x[9], x[8], x[7]); hm = x[1] ? hora(x[4], x[5], x[6]) : hora(x[10], x[11], x[12]); }
    } else {
      const x = reDH.exec(l);
      if (x) { dt = x[1] ? data(x[1], x[2], x[3]) : data(x[9], x[8], x[7]); hm = x[1] ? hora(x[4], x[5], x[6]) : hora(x[10], x[11], x[12]); }
      else { const di = c.findIndex(v => reD.test(v)), hi = c.findIndex(v => reH.test(v)); if (di >= 0 && hi >= 0) { const a = reD.exec(c[di]), b = reH.exec(c[hi]); dt = a[1] ? data(a[1], a[2], a[3]) : data(a[6], a[5], a[4]); hm = hora(b[1], b[2], b[3]); } }
      id = c.find(v => /^[A-Za-z]?\d{1,10}$/.test(v) && !reD.test(v)) || '';
      nome = c.find(v => /[a-zà-ú]{3,}/i.test(v) && !reDH.test(v) && !/^(in|out|check|entrada|saida|saída|fp|finger)/i.test(v)) || '';
    }
    id = String(id).replace(/^0+(?=\d)/, '');
    if (id && dt && hm) marc.push({ rel: id, nome: nome.trim(), data: dt, hora: hm }); else erros.push(l);
  }
  if (!marc.length) throw new Error('Não encontrei marcações neste ficheiro. Envie o ficheiro de exemplo ao suporte para o programa o passar a ler.');
  return { marc, ignoradas: erros.length };
}

/* ---------- página ---------- */
function paginaAssiduidade(m) {
  const P = m + '-ponto';
  const mes = filtro(P, 'mes', mesDe(hoje()));
  const { dias, linhas, cfg } = ponto.mes(m, mes);
  const q = semAcentos(filtro(P, 'q', ''));
  const lista = linhas.filter(l => !q || semAcentos(l.p.nome).includes(q));
  const tot = k => soma(lista, l => l[k]);
  const sem = !db.presencas.length;
  const hojeD = hoje();
  const corpo = `<table class="ponto-mapa"><thead><tr><th class="pm-nome">Trabalhador</th>${dias.map(d => { const w = new Date(d + 'T12:00:00').getDay(); return `<th class="${ponto.diaTrabalho(d, cfg) ? '' : 'pm-fds'} ${d === hojeD ? 'pm-hoje' : ''}"><small>${DIAS_SEMANA[w][0]}</small>${+d.slice(8)}</th>`; }).join('')}<th class="num" title="Dias presente">Pres.</th><th class="num" title="Atrasos">Atr.</th><th class="num" title="Faltas sem justificação">Faltas</th><th class="num">Horas</th></tr></thead><tbody>
    ${lista.map(l => `<tr><td class="pm-nome" title="${esc(l.p.nome + (ponto.relId(l.p.k) ? ' — nº ' + ponto.relId(l.p.k) + ' no relógio' : ''))}"><b>${esc(l.p.nome)}</b><div class="l2">${esc(l.p.funcao)}</div></td>
      ${dias.map((d, i) => { const e = l.ests[i], pr = ponto.dia(l.p.k, d); return `<td class="pm-c ${e ? CLASSE_DIA[e] : ponto.diaTrabalho(d, cfg) ? '' : 'pm-fds'}" data-acc="p-dia" data-k="${l.p.k}" data-d="${d}" title="${esc(`${l.p.nome} — ${fmtData(d)}${e ? ': ' + e : ''}${pr?.marc?.length ? '\n' + pr.marc.join(' · ') : ''}${pr?.nota ? '\n' + pr.nota : ''}`)}">${e ? SIGLA_DIA[e] : ''}</td>`; }).join('')}
      <td class="num"><b>${l.pres}</b></td><td class="num">${l.atrasos || ''}</td><td class="num ${l.faltas ? 'pm-tfal' : ''}">${l.faltas || ''}</td><td class="num">${l.horas ? fmtQ(Math.round(l.horas)) : ''}</td></tr>`).join('') || `<tr><td colspan="${dias.length + 5}" class="vazio">Sem trabalhadores registados.</td></tr>`}
    </tbody></table>`;
  return cabecalho('Assiduidade', 'Relógio de ponto: presenças, atrasos e faltas de cada trabalhador.',
      (verDinheiro() ? btn(ic('dinheiro', 15) + 'Lançar faltas no salário', 'p-nova-falta-ponto', `data-m="${m}" data-mes="${mes}"`) : '') + btn(ic('cog', 15) + 'Horário', 'p-ponto-config') + btnPri('Importar do relógio', 'p-novo-ponto', `data-m="${m}"`))
    + (sem ? `<div class="alerta c-azul mb">${ic('info', 16)}<span><b>Como funciona:</b> no relógio de ponto, exporte as marcações para uma pen (ou pelo programa do relógio) e carregue em <b>Importar do relógio</b>. Da primeira vez, o programa pergunta qual trabalhador é cada número do relógio.</span></div>` : '')
    + `<div class="grelha g4">${kpi('Presenças', fmtQ(tot('pres')), 'dias trabalhados no mês', 'ok', 'verde')}${kpi('Atrasos', fmtQ(tot('atrasos')), `entrada depois das ${cfg.entrada} (+${cfg.tolerancia} min)`, 'relogio', 'ambar')}${kpi('Faltas', fmtQ(tot('faltas')), 'dias sem marcação, sem justificação', 'alerta', 'vermelho')}${kpi('Horas', fmtQ(Math.round(tot('horas'))), 'pelas marcações', 'tendencia', 'azul')}</div>
    <div class="cartao mt"><div class="filtros"><input type="month" data-filtro="${P}.mes" value="${esc(mes)}">${inputFiltro(P, 'q', 'search', 'Procurar trabalhador')}
      <span class="pm-legenda">${['Presente', 'Atraso', 'Incompleto', 'Falta', 'Falta justificada'].map(e => `<span><i class="${CLASSE_DIA[e]}">${SIGLA_DIA[e]}</i>${e}</span>`).join('')}</span></div>
      <div class="tabela-wrap pm-wrap">${corpo}</div>
      <p class="t-suave" style="font-size:12.5px;padding:10px 16px 14px;margin:0">Carregue num dia para ver as marcações ou justificar (férias, doença…). Dias sem marcação só contam como falta dentro do período importado (${ponto.de ? `${fmtData(ponto.de)} a ${fmtData(ponto.ate)}` : 'ainda nenhum'}).</p></div>`;
}
for (const m of ['f', 't']) {
  const M = MODULOS[m]; if (!M) continue;
  M.paginas.assiduidade = () => paginaAssiduidade(m);
  const g = M.nav.find(([n]) => n === 'Pessoal');
  if (g) g[1].splice(1, 0, ['assiduidade', 'Assiduidade', 'relogio']);
  M.acesso.FINANCEIRO = [...(M.acesso.FINANCEIRO || []), 'assiduidade'];
}

/* ---------- importar ---------- */
let importPonto = null;
function abrirImportarPonto(m) {
  importPonto = { m };
  abrirModal({ titulo: 'Importar do relógio de ponto', largo: true,
    corpo: `<div id="ip-passo1"><p>Escolha o ficheiro exportado do relógio de ponto (normalmente <b>.dat</b>, <b>.txt</b> ou <b>.csv</b>).</p>
      <label class="anexos-add mt" style="padding:12px 16px">${ic('carregar', 16)}<span>Escolher ficheiro do relógio</span><input type="file" id="ip-fich" accept=".dat,.txt,.csv,.tsv,text/plain,text/csv" hidden></label>
      <div class="t-suave mt" style="font-size:12.5px">Se o programa do relógio só exporta Excel (.xls/.xlsx), abra no Excel e use <b>Guardar como → CSV</b>.</div><div id="ip-erro" class="anexos-erro mt"></div></div>
      <div id="ip-passo2"></div>`,
    rodape: `<button class="btn" data-acc="fechar-modal">Cancelar</button><button class="btn pri" data-acc="p-ponto-importar" id="ip-ok" disabled>Importar</button>` });
}
document.addEventListener('change', async e => {
  if (e.target.id !== 'ip-fich' || !e.target.files[0]) return;
  const f = e.target.files[0], err = $('#ip-erro'); err.textContent = '';
  if (/\.xlsx?$/i.test(f.name)) { err.textContent = 'Este é um ficheiro Excel. Abra-o no Excel e use "Guardar como → CSV", depois escolha o CSV aqui.'; return; }
  try {
    const buf = await f.arrayBuffer();
    let txt = new TextDecoder('utf-8').decode(buf); if (txt.includes('�')) txt = new TextDecoder('windows-1252').decode(buf);
    const r = lerFicheiroPonto(txt);
    importPonto = { ...importPonto, ...r, ficheiro: f.name };
    desenharMapeamentoPonto();
  } catch (x) { err.textContent = x.message; $('#ip-passo2').innerHTML = ''; $('#ip-ok').disabled = true; }
});
function desenharMapeamentoPonto() {
  const { marc, ignoradas, ficheiro } = importPonto;
  const ids = [...new Set(marc.map(x => x.rel))].sort((a, b) => (+a - +b) || a.localeCompare(b));
  const pes = ponto.todasPessoas();
  const porNome = nome => { const n = semAcentos(nome); if (!n) return ''; const p = pes.find(p => semAcentos(p.nome) === n) || pes.find(p => { const a = semAcentos(p.nome).split(' '); const b = n.split(' '); return a[0] === b[0] && a.at(-1) === b.at(-1); }); return p?.k || ''; };
  const datas = marc.map(x => x.data).sort();
  const opts = sel => `<option value="">— Ignorar este número —</option>` + ORDEM_MOD.filter(negocioActivo).map(m => `<optgroup label="${esc(nomeNeg(m))}">${pes.filter(p => p.m === m).map(p => `<option value="${p.k}" ${p.k === sel ? 'selected' : ''}>${esc(p.nome)}${p.funcao ? ' — ' + esc(p.funcao) : ''}</option>`).join('')}</optgroup>`).join('');
  $('#ip-passo2').innerHTML = `<div class="alerta c-verde mt">${ic('ok', 16)}<span><b>${fmtQ(marc.length)} marcações</b> de ${ids.length} número(s), de ${fmtData(datas[0])} a ${fmtData(datas.at(-1))}${ignoradas ? ` · ${ignoradas} linha(s) ignorada(s)` : ''} — ${esc(ficheiro)}</span></div>
    <p class="mt"><b>Quem é cada número do relógio?</b> <span class="t-suave">O programa lembra-se para a próxima vez.</span></p>
    <div class="tabela-wrap" style="max-height:44vh"><table><thead><tr><th>Nº no relógio</th><th>Nome no ficheiro</th><th class="num">Marcações</th><th>Trabalhador</th></tr></thead><tbody>
    ${ids.map(id => { const ms = marc.filter(x => x.rel === id), nome = ms.find(x => x.nome)?.nome || '', sel = ponto.pessoaDoRel(id) || porNome(nome);
      return `<tr><td><b>${esc(id)}</b></td><td>${esc(nome) || '<span class="t-suave">—</span>'}</td><td class="num">${ms.length}</td><td><select data-ip-rel="${esc(id)}" style="min-width:240px">${opts(sel)}</select></td></tr>`; }).join('')}
    </tbody></table></div>`;
  $('#ip-ok').disabled = false;
}
function importarPonto() {
  const { marc } = importPonto || {}; if (!marc) return;
  const mapa = {};
  for (const s of document.querySelectorAll('[data-ip-rel]')) {
    const rel = s.dataset.ipRel, k = s.value; mapa[rel] = k;
    const ex = db.pontoIds.find(x => String(x.rel) === rel);
    if (k) { for (const o of db.pontoIds.filter(x => x.pessoa === k && String(x.rel) !== rel)) remover('pontoIds', o.id); ex ? (ex.pessoa !== k && actualizar('pontoIds', ex.id, { pessoa: k })) : inserir('pontoIds', { rel, pessoa: k }); }
  }
  ponto.indexar();
  const grupos = new Map();
  for (const x of marc) { const k = mapa[x.rel]; if (!k) continue; const ch = k + '|' + x.data; if (!grupos.has(ch)) grupos.set(ch, { k, data: x.data, hs: new Set() }); grupos.get(ch).hs.add(x.hora); }
  let novos = 0, act = 0;
  for (const { k, data, hs } of grupos.values()) {
    const ex = ponto.dia(k, data), todas = [...new Set([...(ex?.marc || []), ...hs])].sort();
    if (ex) { if (todas.length !== (ex.marc || []).length) { actualizar('presencas', ex.id, { marc: todas }); act++; } }
    else { inserir('presencas', { pessoa: k, negocio: ponto.negocioDe(k), data, marc: todas, origem: 'relógio' }); novos++; }
  }
  const ign = marc.filter(x => !mapa[x.rel]).length;
  auditar('Importou o relógio de ponto', `${importPonto.ficheiro}: ${novos} dia(s) novos, ${act} actualizado(s)`);
  guardarDB(); fecharModal(); redesenhar();
  toast(`Importado: ${novos} dia(s) novos${act ? `, ${act} actualizado(s)` : ''}${ign ? ` · ${ign} marcação(ões) ignoradas` : ''}`);
}

/* ---------- um dia ---------- */
function abrirDiaPonto(k, data) {
  ponto.indexar();
  const p = pessoal.pessoa(k), pr = ponto.dia(k, data), cfg = ponto.cfg(), est = ponto.estado(k, data, cfg, p?.reg?.admissao);
  const podeMudar = pr ? podeAccao('editar') : podeAccao('p-novo-dia');
  abrirModal({ titulo: `${esc(p?.nome || '')} — ${DIAS_SEMANA[new Date(data + 'T12:00:00').getDay()]}, ${fmtData(data)}`,
    corpo: `<div class="grelha g3" style="gap:12px"><div><div class="t-suave" style="font-size:12px">Estado</div><b>${est || 'Sem informação'}</b></div><div><div class="t-suave" style="font-size:12px">Marcações</div><b>${pr?.marc?.length ? pr.marc.join(' · ') : '—'}</b></div><div><div class="t-suave" style="font-size:12px">Horas</div><b>${pr?.marc?.length > 1 ? fmtQ(arred(ponto.horas(pr.marc), 1)) + ' h' : '—'}</b></div></div>
      ${podeMudar ? `<form class="form mt" id="f-dia"><div class="campo"><label>Marcações (horas separadas por espaço)</label><input name="marc" value="${esc((pr?.marc || []).join(' '))}" placeholder="07:30 12:00 13:00 17:00"></div>
        <div class="campo"><label>Justificação / estado</label><select name="estado"><option value="">Automático (pelas marcações)</option>${ESTADOS_MANUAIS.map(e => `<option ${pr?.estado === e ? 'selected' : ''}>${e}</option>`).join('')}</select></div>
        <div class="campo cheio"><label>Nota</label><input name="nota" value="${esc(pr?.nota || '')}" placeholder="Ex.: atestado médico, ida ao banco autorizada…"></div></form>` : `<p class="t-suave mt">${pr?.nota ? esc(pr.nota) : ''}</p>`}`,
    rodape: `<button class="btn" data-acc="fechar-modal">Fechar</button>${podeMudar ? `<button class="btn pri" data-acc="p-dia-guardar" data-k="${k}" data-d="${data}">Guardar</button>` : ''}` });
}
function guardarDiaPonto(k, data) {
  const f = $('#f-dia'); if (!f) return;
  const marc = [...new Set((f.marc.value.match(/\d{1,2}[:h.]\d{2}/g) || []).map(h => { const [a, b] = h.split(/[:h.]/); return `${a.padStart(2, '0')}:${b}`; }).filter(h => minutos(h) < 1440))].sort();
  const estado = f.estado.value || null, nota = f.nota.value.trim();
  ponto.indexar(); const pr = ponto.dia(k, data);
  if (pr) actualizar('presencas', pr.id, { marc, estado, nota, editado: true });
  else if (marc.length || estado || nota) inserir('presencas', { pessoa: k, negocio: ponto.negocioDe(k), data, marc, estado, nota, origem: 'manual' });
  auditar('Assiduidade', `${pessoal.nome(k)} ${fmtData(data)}: ${estado || (marc.join(' ') || 'sem marcações')}`);
  guardarDB(); fecharModal(); redesenhar();
}

/* ---------- faltas → descontos no salário ---------- */
function lancarFaltasPonto(m, mes) {
  const { linhas } = ponto.mes(m, mes);
  const acoes = [];
  for (const l of linhas) {
    const ex = db.descontos.find(d => d.origem === 'PONTO' && d.pessoa === l.p.k && d.mes === mes && d.negocio === m);
    if (pessoal.pago(m, mes, l.p.k)) { if (l.faltas) acoes.push({ l, tipo: 'pago' }); continue; }
    if (l.faltas && !l.p.salario) { acoes.push({ l, tipo: 'semsal' }); continue; }
    if (l.faltas) acoes.push({ l, ex, tipo: ex ? (ex.dias === l.faltas ? 'igual' : 'act') : 'novo', valor: pessoal.valorFalta(l.p.k, l.faltas) });
    else if (ex) acoes.push({ l, ex, tipo: 'tirar' });
  }
  const mudar = acoes.filter(a => ['novo', 'act', 'tirar'].includes(a.tipo));
  abrirModal({ titulo: `Faltas de ${mesLongo(mes)} → descontos no salário`, largo: true,
    corpo: acoes.length ? `<p>Faltas <b>sem justificação</b> pelo relógio de ponto. Cada dia desconta salário ÷ ${diasMes()}.</p>
      <div class="tabela-wrap mt"><table><thead><tr><th>Trabalhador</th><th>Dias de falta</th><th class="num">Desconto</th><th>O que acontece</th></tr></thead><tbody>
      ${acoes.map(a => `<tr><td><b>${esc(a.l.p.nome)}</b></td><td>${a.l.faltas ? `${a.l.faltas} (dias ${a.l.diasFalta.join(', ')})` : '0'}</td><td class="num">${a.valor ? fmtMT(a.valor) : ''}</td><td>${{ novo: 'Novo desconto', act: `Actualiza (era ${a.ex?.dias} dia(s))`, igual: '<span class="t-suave">Já lançado</span>', tirar: 'Tira o desconto (já não tem faltas)', semsal: '<span style="color:var(--vermelho)">Sem salário registado — lance à mão</span>', pago: '<span class="t-suave">Salário do mês já pago — não alterado</span>' }[a.tipo]}</td></tr>`).join('')}
      </tbody></table></div><p class="t-suave mt" style="font-size:12.5px">Justifique antes (carregue no dia → Falta justificada / Doença / Férias) o que não deve ser descontado. Salários já pagos não são alterados.</p>`
      : `<div class="alerta c-verde">${ic('ok', 16)}<span>Sem faltas por lançar em ${mesLongo(mes)}.</span></div>`,
    rodape: `<button class="btn" data-acc="fechar-modal">Fechar</button>${mudar.length ? `<button class="btn pri" data-acc="p-faltas-ok" data-m="${m}" data-mes="${mes}">Lançar ${mudar.length} desconto(s)</button>` : ''}` });
  lancarFaltasPonto.acoes = mudar;
}
function confirmarFaltasPonto(m, mes) {
  const fim = `${mes}-${String(new Date(+mes.slice(0, 4), +mes.slice(5), 0).getDate()).padStart(2, '0')}`;
  for (const a of lancarFaltasPonto.acoes || []) {
    const desc = `Faltas (relógio de ponto): dias ${a.l.diasFalta.join(', ')}`;
    if (a.tipo === 'novo') inserir('descontos', { negocio: m, pessoa: a.l.p.k, tipo: 'Falta', mes, data: fim > hoje() ? hoje() : fim, dias: a.l.faltas, valor: a.valor, descricao: desc, origem: 'PONTO' });
    else if (a.tipo === 'act') actualizar('descontos', a.ex.id, { dias: a.l.faltas, valor: a.valor, descricao: desc });
    else if (a.tipo === 'tirar') remover('descontos', a.ex.id);
  }
  auditar('Lançou faltas do relógio de ponto', `${mesLongo(mes)}: ${(lancarFaltasPonto.acoes || []).length} trabalhador(es)`);
  guardarDB(); fecharModal(); redesenhar(); toast('Faltas lançadas nos descontos do mês');
}

/* ---------- horário ---------- */
function abrirHorarioPonto() {
  const c = ponto.cfg();
  abrirModal({ titulo: 'Horário de trabalho', corpo: `<form class="form" id="f-horario"><div class="campo"><label>Hora de entrada</label><input type="time" name="entrada" value="${c.entrada}"></div>
      <div class="campo"><label>Tolerância (minutos)</label><input type="number" name="tolerancia" min="0" value="${c.tolerancia}"><div class="ajuda">Depois disto, a entrada conta como atraso.</div></div>
      <div class="campo cheio"><label>Dias de trabalho</label><div class="chips">${[1, 2, 3, 4, 5, 6, 7].map(d => `<label><input type="checkbox" name="d${d}" ${c.dias.includes(d) ? 'checked' : ''}> ${DIAS_SEMANA[d % 7]}</label>`).join('')}</div><div class="ajuda">Nos outros dias a falta de marcação não conta como falta.</div></div></form>`,
    rodape: `<button class="btn" data-acc="fechar-modal">Cancelar</button><button class="btn pri" data-acc="p-horario-ok">Guardar</button>` });
}

Object.assign(ACC, {
  'p-novo-ponto': d => abrirImportarPonto(d.m),
  'p-ponto-importar': () => importarPonto(),
  'p-dia': d => abrirDiaPonto(d.k, d.d),
  'p-dia-guardar': d => guardarDiaPonto(d.k, d.d),
  'p-nova-falta-ponto': d => { if (!verDinheiro()) return toast('Não tem permissão para isto.'); lancarFaltasPonto(d.m, d.mes); },
  'p-faltas-ok': d => confirmarFaltasPonto(d.m, d.mes),
  'p-ponto-config': () => abrirHorarioPonto(),
  'p-horario-ok': () => {
    const f = $('#f-horario'), dias = [1, 2, 3, 4, 5, 6, 7].filter(d => f['d' + d].checked);
    if (!dias.length) return toast('Escolha pelo menos um dia de trabalho.');
    db.definicoes.ponto = { entrada: f.entrada.value || '07:30', tolerancia: Math.max(0, +f.tolerancia.value || 0), dias };
    auditar('Alterou o horário de trabalho', `${db.definicoes.ponto.entrada} (+${db.definicoes.ponto.tolerancia} min)`); guardarDB(); fecharModal(); redesenhar();
  },
});

/* ---------- demonstração: dois meses de marcações ---------- */
MIGRACOES.push(() => {
  if (!db.demo || db.pontoDemo || !db.trabalhadores?.length) return false;
  db.pontoDemo = true;
  let s = 7; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const pes = ponto.todasPessoas().filter(p => p.estado !== 'Inactivo');
  pes.forEach((p, i) => inserir('pontoIds', { rel: String(i + 1), pessoa: p.k }));
  const cfg = ponto.cfg(), ini = mesAnt(mesDe(hoje())) + '-01', p2 = n => String(n).padStart(2, '0');
  const hm = min => `${p2(Math.floor(min / 60))}:${p2(min % 60)}`;
  for (let d = ini; d < hoje(); d = somarDias(d, 1)) {
    if (!ponto.diaTrabalho(d, cfg)) continue;
    for (const p of pes) {
      const x = r();
      if (x < 0.035) continue; // falta
      const ent = x < 0.12 ? 7 * 60 + 41 + Math.floor(r() * 35) : 7 * 60 + 5 + Math.floor(r() * 30);
      const marc = x > 0.985 ? [hm(ent)] : [hm(ent), hm(12 * 60 + Math.floor(r() * 10)), hm(13 * 60 + Math.floor(r() * 10)), hm(17 * 60 + Math.floor(r() * 35))];
      inserir('presencas', { pessoa: p.k, negocio: p.m, data: d, marc, origem: 'relógio' });
    }
  }
  return true;
});
