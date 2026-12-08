/* HD Gestão — ecrã de entrada: escolher o negócio (depois do login) */
'use strict';

/* ---------- ilustrações (SVG desenhado à mão, sem imagens externas) ---------- */
function iluBlocos() {
  // blocos de cimento ocos em projecção isométrica, empilhados numa palete
  const s = 15, c = Math.cos(Math.PI / 6), sn = 0.5, ox = 170, oy = 96;
  const P = (x, y, z) => [ox + (x - y) * c * s, oy + (x + y) * sn * s - z * s];
  const poli = (pts, fill, extra = '') => `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="#15181c" stroke-width="1.1" stroke-linejoin="round" ${extra}/>`;
  const bloco = (x, y, z, dest) => {
    const L = 4, W = 2, H = 2, topo = dest ? '#ffd9c4' : '#ffffff', dir = dest ? '#f47230' : '#e6e4df', esq = dest ? '#d95c1f' : '#d2cfc8';
    let g = poli([P(x, y + W, z), P(x + L, y + W, z), P(x + L, y + W, z + H), P(x, y + W, z + H)], esq);       // frente-esquerda
    g += poli([P(x + L, y, z), P(x + L, y + W, z), P(x + L, y + W, z + H), P(x + L, y, z + H)], dir);          // frente-direita
    g += poli([P(x, y, z + H), P(x + L, y, z + H), P(x + L, y + W, z + H), P(x, y + W, z + H)], topo);         // topo
    for (const hx of [0.55, 2.25]) g += poli([P(x + hx, y + .5, z + H), P(x + hx + 1.2, y + .5, z + H), P(x + hx + 1.2, y + 1.5, z + H), P(x + hx, y + 1.5, z + H)], dest ? '#c44f17' : '#8f8b83');
    return g;
  };
  // palete
  let g = poli([P(-.4, -.4, 0), P(12.4, -.4, 0), P(12.4, 4.4, 0), P(-.4, 4.4, 0)], '#f3f2ef');
  g += poli([P(-.4, 4.4, 0), P(12.4, 4.4, 0), P(12.4, 4.4, -.6), P(-.4, 4.4, -.6)], '#e0ddd6') + poli([P(12.4, -.4, 0), P(12.4, 4.4, 0), P(12.4, 4.4, -.6), P(12.4, -.4, -.6)], '#cfcbc2');
  const blocos = [];
  for (const y of [0, 2]) for (const x of [0, 4, 8]) blocos.push([x, y, 0]);
  for (const y of [0, 2]) for (const x of [2, 6]) blocos.push([x, y, 2]);
  blocos.push([4, 0, 4, 1], [4, 2, 4]);
  blocos.sort((a, b) => a[2] - b[2] || (a[0] + a[1]) - (b[0] + b[1]));
  for (const [x, y, z, d] of blocos) g += bloco(x, y, z, d);
  return `<svg viewBox="0 0 340 210" aria-hidden="true">${g}</svg>`;
}
function iluCamiao(ang = 0) {
  // camião articulado: tractor (cabine-cama, eixo duplo traseiro) + semi-reboque de caixa com três eixos
  const k = '#15181c', az = '#257de0';
  const roda = (x, cy = 160, r = 11) => `<g transform="translate(${x} ${cy})"><circle r="${r}" fill="#fff"/><circle r="${r - 4.5}" fill="none" stroke="#cfcfca"/><g transform="rotate(${ang})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(r - 7.5) * Math.cos(a * Math.PI / 180)}" cy="${(r - 7.5) * Math.sin(a * Math.PI / 180)}" r="1" fill="${k}" stroke="none"/>`).join('')}</g><circle r="2.2" fill="${k}" stroke="none"/></g>`;
  return `<svg viewBox="0 0 340 210" aria-hidden="true" fill="none" stroke="${k}" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round">
    <line x1="4" y1="171.5" x2="336" y2="171.5" stroke="#cfcfca"/>
    <g stroke="#e3e3df" stroke-dasharray="16 12"><line x1="4" y1="188" x2="336" y2="188"/></g>
    <!-- semi-reboque -->
    <rect x="8" y="58" width="214" height="84" rx="2" fill="#fff"/>
    <rect x="8" y="114" width="214" height="9" fill="${az}" stroke="none"/>
    <line x1="8" y1="114" x2="222" y2="114"/><line x1="8" y1="123" x2="222" y2="123"/>
    ${[44, 80, 116, 152, 188].map(x => `<line x1="${x}" y1="64" x2="${x}" y2="108" stroke="#dcdad5"/>`).join('')}
    <line x1="10" y1="142" x2="10" y2="150"/><rect x="6" y="148" width="12" height="4" rx="1" fill="#fff"/>
    <path d="M14 142v6h68v-6" fill="#f3f2ef"/>
    <path d="M150 142v18m6-18v18m-9 0h12" />
    <rect x="196" y="142" width="22" height="5" fill="${k}" stroke="none"/>
    <!-- tractor cabine avançada (tipo Scania / Howo): quinta roda, chassis, tanque, cabine -->
    <path d="M198 146h36" stroke-width="2.6"/>
    <path d="M196 150h126"/>
    <rect x="252" y="146" width="30" height="9" rx="4.5" fill="#f3f2ef"/>
    <path d="M244 70l8-13h50l6 13" fill="#f3f2ef"/>
    <path d="M236 146V80q0-10 10-10h60q10 0 10 10v66z" fill="#fff"/>
    <line x1="264" y1="76" x2="264" y2="140" stroke="#dcdad5"/>
    <path d="M276 78h28q4 0 4 4v22h-32z" fill="#e8f0fc"/>
    <path d="M276 108h32" stroke="#dcdad5"/><line x1="280" y1="116" x2="287" y2="116"/>
    <path d="M312 118h4v28h-4z" fill="#15181c" stroke="none"/>
    <rect x="309" y="124" width="7" height="5" rx="1.2" fill="#ffd36b"/>
    <path d="M316 84h5m0-4v14" stroke-width="1.6"/>
    <path d="M284 136h14m-14 5h14" stroke="#cfcfca"/>
    ${[26, 50, 74].map(x => roda(x)).join('')}
    ${[204, 228, 298].map(x => roda(x)).join('')}
  </svg>`;
}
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

/* ---------- ecrã ---------- */
function ecraEscolha() {
  const u = eu(), ops = opcoesEntrada(u), t = hoje(), ini = mesDe(t) + '-01', d30 = somarDias(t, -29);
  const ini2 = u.nome.split(' ').map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const dataTxt = new Date(t + 'T12:00').toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const portas = ops.map((m, i) => {
    let titulo, desc, ilu, nums, cor, href;
    if (m === 'g') {
      const { tot } = resumoGrupo(d30, t);
      const nAl = modulosDe(u).reduce((n, x) => n + MODULOS[x].alertas().length, 0);
      titulo = 'Visão geral do grupo'; desc = 'Os negócios lado a lado: lucro, contas a receber, alertas e relatório consolidado.';
      ilu = iluGrupo(); cor = '#15181c'; href = '#/g/inicio';
      nums = [[fmtCurto(tot.lucro), 'lucro, 30 dias'], [fmtCurto(tot.porReceber), 'a receber'], [nAl, 'alertas']];
    } else {
      const M = MODULOS[m], op = M.operacional();
      titulo = nomeNeg(m); desc = M.descricao + '.'; ilu = m === 'f' ? iluBlocos() : iluCamiao(); cor = COR_NEG[m]; href = `#/${m}/painel`;
      nums = op.slice(0, 2).map(([l, v]) => [v, l.toLowerCase()]);
      nums.push(verDinheiro() ? [fmtCurto(M.resumo(ini, t).receita), (M.rotuloReceita || 'receita').toLowerCase() + ' do mês'] : (op[2] ? [op[2][1], op[2][0].toLowerCase()] : ['', '']));
    }
    return `<a class="porta" href="${href}" style="--c:${cor}" data-tecla="${i + 1}">
      <div class="cab"><i></i>${m === 'g' ? esc(db.empresa.nome) : 'Negócio'}<kbd>${i + 1}</kbd></div>
      <span class="ir">${ic('seta', 16)}</span>
      <h2>${esc(titulo)}</h2><div class="desc">${esc(desc)}</div>
      <div class="ilu">${ilu}</div>
      <div class="nums">${nums.map(([v, l]) => `<div><b>${esc(String(v))}</b><small>${esc(l)}</small></div>`).join('')}</div></a>`;
  }).join('');
  return `<div class="escolha">
    <div class="escolha-topo"><div class="marca-icone">HD</div><div><div class="marca-nome">${esc(APP.nome)}</div><div class="marca-sub">${esc(db.empresa.nome)}</div></div>
      <div class="utilizador"><div><div class="nome">${esc(u.nome)}</div><div class="papel">${PAPEIS[u.papel]}</div></div><div class="avatar">${esc(ini2)}</div><button class="icone-btn" title="Sair" data-acc="sair">${ic('sair', 18)}</button></div></div>
    <div class="escolha-corpo"><div class="data">${esc(dataTxt.charAt(0).toUpperCase() + dataTxt.slice(1))}</div><h1>${saud()}, ${esc(u.nome.split(' ')[0])}.<br><span>Onde vamos trabalhar hoje?</span></h1>
      <div class="portas" style="--n:${ops.length}">${portas}</div></div>
    <div class="escolha-rod"><span>Carregue em ${ops.map((_, i) => `<b>${i + 1}</b>`).join(', ')} para abrir</span><span>${APP.nome} ${APP.versao} · ${NATIVO ? 'funciona sem internet' : 'modo de demonstração'}</span></div></div>`;
}
document.addEventListener('keydown', e => {
  if (location.hash !== '#/g/escolher' || e.ctrlKey || e.altKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  const a = document.querySelector(`.porta[data-tecla="${e.key}"]`); if (a) location.hash = a.getAttribute('href');
});
PG.escolher = () => '';
