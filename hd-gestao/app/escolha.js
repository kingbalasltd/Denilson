/* HD Gestão — ecrã de entrada: escolher o negócio (depois do login) */
'use strict';

/* ---------- ilustrações (gráfico do grupo em SVG; camião e fábrica em img/) ---------- */
function iluGrupo() {
  const al = [[38, 52], [46, 60], [44, 74], [58, 80], [62, 92], [70, 104]];
  let g = '<line x1="20" y1="180" x2="320" y2="180" stroke="#cfcfca"/>';
  al.forEach(([f, t], i) => {
    const x = 34 + i * 48, w = 24, y1 = 180 - f, y2 = y1 - 2 - t;
    g += `<rect x="${x}" y="${y1}" width="${w}" height="${f}" fill="#f47230"/>`;
    g += `<path d="M${x},${y1 - 2}V${y2 + 4}Q${x},${y2} ${x + 4},${y2}H${x + w - 4}Q${x + w},${y2} ${x + w},${y2 + 4}V${y1 - 2}Z" fill="#257de0"/>`;
  });
  const pts = al.map(([f, t], i) => [46 + i * 48, 180 - f - t - 22]);
  g += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#15181c" stroke-width="1.4"/>`;
  g += pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i === pts.length - 1 ? 4.5 : 3}" fill="${i === pts.length - 1 ? '#15181c' : '#fff'}" stroke="#15181c" stroke-width="1.4"/>`).join('');
  return `<svg viewBox="0 0 340 210" aria-hidden="true">${g}</svg>`;
}

function iluFin() {
  let g = '<line x1="20" y1="180" x2="320" y2="180" stroke="#cfcfca"/>';
  [[40, 60], [62, 48], [54, 80], [86, 66], [78, 104], [110, 92]].forEach(([e, s], i) => { const x = 34 + i * 48; g += `<rect x="${x}" y="${180 - e}" width="14" height="${e}" fill="#1a7f4b"/><rect x="${x + 16}" y="${180 - s}" width="14" height="${s}" fill="#e08a00"/>`; });
  g += '<circle cx="290" cy="38" r="22" fill="#fff" stroke="#15181c" stroke-width="1.6"/><path d="M290 27v22M296 31h-9a5 5 0 0 0 0 10h4a5 5 0 0 1 0 10h-10" fill="none" stroke="#15181c" stroke-width="1.6" stroke-linecap="round"/>';
  return `<svg viewBox="0 0 340 210" aria-hidden="true">${g}</svg>`;
}

/* ---------- ecrã ---------- */
function ecraEscolha() {
  const u = eu(), ops = opcoesEntrada(u), t = hoje(), ini = mesDe(t) + '-01', d30 = somarDias(t, -29);
  const ini2 = u.nome.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const dataTxt = new Date(t + 'T12:00').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const portas = ops.map((m, i) => {
    let titulo, desc, ilu, nums, cor, href;
    if (m === 'fin') {
      const L = pode('g', 'fin') ? fin.linhas(ini, t) : null, T = L && fin.totais(L);
      titulo = 'Departamento financeiro'; desc = 'Entradas, saídas, contas a pagar e a receber, documentos e relatórios do grupo.';
      ilu = iluFin(); cor = '#1a7f4b'; href = pode('g', 'fin') ? '#/g/fin' : '#/g/findoc';
      nums = T ? [[fmtCurto(T.ent), 'entradas do mês'], [fmtCurto(T.sai), 'saídas do mês'], [db.findoc.length, 'documentos']] : [[db.findoc.length, 'documentos'], ['', ''], ['', '']];
    } else if (m === 'g') {
      const { tot } = resumoGrupo(d30, t);
      const nAl = modulosDe(u).reduce((n, x) => n + MODULOS[x].alertas().length, 0);
      titulo = 'Visão geral do grupo'; desc = 'Os negócios lado a lado: lucro, contas a receber, alertas e relatório consolidado.';
      ilu = iluGrupo(); cor = '#183a5d'; href = '#/g/inicio';
      nums = [[fmtCurto(tot.lucro), 'lucro, 30 dias'], [fmtCurto(tot.porReceber), 'a receber'], [nAl, 'alertas']];
    } else {
      const M = MODULOS[m], op = M.operacional();
      titulo = nomeNeg(m); desc = M.descricao + '.'; ilu = `<img src="img/${m === 'f' ? 'fabrica' : 'camiao'}.webp" alt="" draggable="false">`; cor = COR_NEG[m]; href = `#/${m}/painel`;
      nums = op.slice(0, 2).map(([l, v]) => [v, l.toLowerCase()]);
      nums.push(verDinheiro() ? [fmtCurto(M.resumo(ini, t).receita), (M.rotuloReceita || 'receita').toLowerCase() + ' do mês'] : (op[2] ? [op[2][1], op[2][0].toLowerCase()] : ['', '']));
    }
    return `<a class="porta" href="${href}" style="--c:${cor}" data-tecla="${i + 1}">
      <div class="cab"><i></i>${m === 'g' ? esc(db.empresa.nome) : m === 'fin' ? 'Departamento' : 'Negócio'}<kbd>${i + 1}</kbd></div>
      <span class="ir">${ic('seta', 16)}</span>
      <h2>${esc(titulo)}</h2><div class="desc">${esc(desc)}</div>
      <div class="ilu">${ilu}</div>
      <div class="nums">${nums.map(([v, l]) => `<div><b>${esc(String(v))}</b><small>${esc(l)}</small></div>`).join('')}</div></a>`;
  }).join('');
  return `<div class="escolha">
    <div class="escolha-topo"><div class="marca-icone"><img src="img/marca.png" alt="HD Serviços"></div><div><div class="marca-nome">${esc(APP.nome)}</div><div class="marca-sub">${esc(db.empresa.nome)}</div></div>
      <div id="act-estado"></div><div id="sinc-estado"></div><div class="utilizador"><div><div class="nome">${esc(u.nome)}</div><div class="papel">${PAPEIS[u.papel]}</div></div><div class="avatar">${esc(ini2)}</div><button class="icone-btn" title="Sair" data-acc="sair">${ic('sair', 18)}</button></div></div>
    <div class="escolha-corpo"><div class="data">${esc(dataTxt.charAt(0).toUpperCase() + dataTxt.slice(1))}</div><h1>${saud()}, ${esc(u.nome.split(' ')[0])}.<br><span>Onde vamos trabalhar hoje?</span></h1>
      <div class="portas" style="--n:${ops.length}">${portas}</div></div>
    <div class="escolha-rod"><span>Carregue em ${ops.map((_, i) => `<b>${i + 1}</b>`).join(', ')} para abrir</span><span>${APP.nome} ${APP.versao} · ${NATIVO ? 'funciona sem internet' : 'modo de demonstração'}</span></div></div>`;
}
document.addEventListener('keydown', e => {
  if (location.hash !== '#/g/escolher' || e.ctrlKey || e.altKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  const a = document.querySelector(`.porta[data-tecla="${e.key}"]`); if (a) location.hash = a.getAttribute('href');
});
PG.escolher = () => '';
