/* HD Gestão — sincronização entre computadores.
   Cada computador tem uma cópia completa dos dados e trabalha sem internet.
   Quando há internet, envia as alterações que fez e recebe as dos outros.
   Por registo, ganha a alteração mais recente. Nada é apagado no servidor sem um registo de "apagado".
   As alterações são detectadas ao guardar: cada registo tem uma impressão digital (hash);
   se mudou desde a última vez, é marcado para envio. Assim nenhuma alteração escapa. */
'use strict';
const SINC_URL = 'https://hd-gestao-sinc.apps-mz.workers.dev';
const SINC_OBJ = ['empresa', 'definicoes', 'negocios'];   // objectos soltos (não são tabelas)
const SINC_NUMEROS = { encomendas: 1, entregas: 1, viagens: 1 };   // documentos com número (EN…, GE…, VG…)

function hashTxt(s) { // cyrb53 — rápido, suficiente para saber se um registo mudou
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0, c; i < s.length; i++) { c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)) || 1;   // 0 fica reservado para "apagado"
}

const sinc = {
  estadoAct: 'ok', msg: '', aCorrer: false, pendente: null, porDesenhar: false,
  urlBase() { return db?._sinc?.url || localStorage.getItem('hd-sinc-url') || SINC_URL; },
  ligado() { return !!db?._sinc?.token; },
  porEnviar() { return db?._sinc ? Object.keys(db._sinc.p || {}).length : 0; },

  novoEstado(r, nome) { return { url: this.urlBase(), token: r.token, disp: r.disp, grupo: r.grupo, nome: nome || 'Computador', cursor: 0, h: {}, p: {}, mx: r.hora || Date.now(), ligado: Date.now() }; },
  novoM() { const S = db._sinc; S.mx = Math.max(Date.now(), (S.mx || 0) + 1); return S.mx; },
  // ids únicos entre computadores: tempo (ms) × 1000 + número do computador
  novoId() { const S = db._sinc; const base = Math.max(Date.now(), Math.floor((S.ultId || 0) / 1000) + 1); S.ultId = base * 1000 + (S.disp % 1000); return S.ultId; },

  detectar() {
    const S = db._sinc; S.h = S.h || {}; S.p = S.p || {};
    const marcar = (t, id, h) => { (S.h[t] = S.h[t] || {})[id] = [h, this.novoM()]; S.p[t + '|' + id] = 1; };
    for (const t of todasTabelas()) {
      const H = S.h[t] = S.h[t] || {}, vistos = new Set();
      for (const r of db[t] || []) {
        if (!r || r.id == null) continue;
        const id = String(r.id); vistos.add(id);
        const h = hashTxt(JSON.stringify(r)), a = H[id];
        if (!a || a[0] !== h) marcar(t, id, h);
      }
      for (const id in H) if (H[id][0] !== 0 && !vistos.has(id)) marcar(t, id, 0);
    }
    for (const k of SINC_OBJ) {
      if (db[k] == null) continue;
      const h = hashTxt(JSON.stringify(db[k])), a = S.h._obj?.[k];
      if (!a || a[0] !== h) marcar('_obj', k, h);
    }
  },

  // aplica o que veio do servidor; devolve quantos registos mudaram
  aplicar(lista) {
    const S = db._sinc; let n = 0; const idx = {}, apagar = {};
    const indice = t => idx[t] || (idx[t] = new Map(db[t].map((r, i) => [String(r.id), i])));
    for (const x of lista) {
      S.mx = Math.max(S.mx || 0, x.m);
      const t = x.t, id = String(x.id), a = S.h[t]?.[id];
      if (a && a[1] >= x.m) continue;           // já temos esta versão, ou uma mais recente (que será enviada)
      delete S.p[t + '|' + id];
      (S.h[t] = S.h[t] || {})[id] = [x.x ? 0 : hashTxt(JSON.stringify(x.d)), x.m];
      n++;
      if (t === '_obj') { if (!x.x && SINC_OBJ.includes(id)) db[id] = x.d; continue; }
      if (!Array.isArray(db[t])) db[t] = [];
      const I = indice(t), i = I.get(id);
      if (x.x) { if (i != null) (apagar[t] = apagar[t] || new Set()).add(id); continue; }
      if (apagar[t]) apagar[t].delete(id);
      if (i != null) db[t][i] = x.d; else { I.set(id, db[t].length); db[t].push(x.d); }
    }
    for (const t in apagar) if (apagar[t].size) db[t] = db[t].filter(r => !apagar[t].has(String(r.id)));
    return n;
  },

  // dois computadores sem internet podem dar o mesmo número a documentos diferentes.
  // O mais antigo fica com o número; o mais novo recebe outro — e só o computador que o criou o muda.
  renumerar() {
    const S = db._sinc; let n = 0;
    for (const t in SINC_NUMEROS) {
      const arr = db[t]; if (!arr) continue;
      const por = new Map();
      for (const r of arr) if (r.numero) { if (!por.has(r.numero)) por.set(r.numero, []); por.get(r.numero).push(r); }
      for (const [num, rs] of por) {
        if (rs.length < 2) continue;
        rs.sort((a, b) => String(a.criado || '').localeCompare(String(b.criado || '')) || a.id - b.id);
        for (const r of rs.slice(1)) {
          if (!(r.id > 1e12 && r.id % 1000 === S.disp % 1000)) continue;
          const m = num.match(/^(.*?)(\d+)$/); if (!m) continue;
          const novo = proximoNumero(t, m[1], m[2].length);
          r.numero = novo; n++;
          auditar('Número alterado na sincronização', `${num} já existia noutro computador — passou a ${novo}`);
        }
      }
    }
    return n;
  },

  async pedido(rota, corpo, token = db?._sinc?.token) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 30000);
    let res;
    try {
      res = await fetch(this.urlBase() + rota, { method: corpo ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: corpo ? JSON.stringify(corpo) : undefined, signal: ac.signal, cache: 'no-store' });
    } catch (e) { throw Object.assign(new Error('Sem ligação à internet.'), { rede: true }); } finally { clearTimeout(tm); }
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(j.erro || `O servidor respondeu com erro ${res.status}.`), { codigo: res.status });
    return j;
  },

  async ligar(codigo, nome) { return this.pedido('/ligar', { codigo, nome: (nome || '').trim() || 'Computador' }, null); },

  // envia o que está por enviar e recebe o que mudou. lancar=true: os erros são lançados (para quem chamou mostrar)
  async sincronizar(lancar) {
    const S = db?._sinc; if (!S?.token) return 0;
    if (this.aCorrer) return this.aCorrer;
    const tarefa = (async () => {
      this.estado('a'); let total = 0;
      try {
        for (let volta = 0; volta < 2; volta++) {
        for (let ciclo = 0; ciclo < 500; ciclo++) {
          const chaves = Object.keys(S.p || {}).slice(0, 500);
          const mapas = {}, mapa = t => mapas[t] || (mapas[t] = new Map((db[t] || []).map(r => [String(r.id), r])));
          const mud = [];
          for (const c of chaves) {
            const k = c.indexOf('|'), t = c.slice(0, k), id = c.slice(k + 1), a = S.h[t]?.[id];
            if (!a) { delete S.p[c]; continue; }
            const d = a[0] === 0 ? null : t === '_obj' ? db[id] : mapa(t).get(id);
            mud.push(d == null ? { t, id, m: a[1], x: 1 } : { t, id, m: a[1], d });
          }
          const r = await this.pedido('/sinc', { desde: S.cursor || 0, mudancas: mud });
          for (const x of mud) if (S.h[x.t]?.[x.id]?.[1] === x.m) delete S.p[x.t + '|' + x.id];   // se mudou entretanto, volta a ir
          total += this.aplicar(r.mudancas || []);
          S.cursor = r.cursor; S.ult = Date.now();
          if (!r.mais && !(chaves.length === 500 && Object.keys(S.p).length)) break;
        }
        // número repetido noutro computador? muda o nosso e envia já
        if (total && volta === 0 && this.renumerar()) { this.detectar(); continue; }
        break;
        }
        if (total) completarDB();
        guardarDB();
        this.estado(this.porEnviar() ? 'off' : 'ok');
        if (total) this.actualizarEcra();
        return total;
      } catch (e) {
        this.estado(e.codigo === 401 ? 'rev' : e.rede ? 'off' : 'erro', e.message);
        if (lancar) throw e;
        return 0;
      } finally { this.aCorrer = false; }
    })();
    this.aCorrer = tarefa;
    return tarefa;
  },

  agendar() { this.pintar(); if (!this.porEnviar()) return; clearTimeout(this.t); this.t = setTimeout(() => this.sincronizar(), 1500); },

  // só redesenha se ninguém estiver a escrever num formulário
  actualizarEcra() {
    if (!eu()) return desenhar();
    const a = document.activeElement;
    if (modalActual || (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && a.id !== 'pesquisa-global')) { this.porDesenhar = true; return; }
    this.porDesenhar = false; redesenhar();
  },

  estado(e, msg = '') { this.estadoAct = e; this.msg = msg; this.pintar(); if (e !== 'a' && db && rota?.pag === 'definicoes' && eu()) this.actualizarEcra(); },
  pintar() {
    const el = document.getElementById('sinc-estado'); if (!el) return;
    if (!this.ligado()) { el.innerHTML = ''; return; }
    const n = this.porEnviar(), S = db._sinc;
    const hora = S.ult ? new Date(S.ult).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '';
    const [cor, txt, tit] = {
      a: ['azul', 'A sincronizar…', 'A enviar e a receber alterações'],
      ok: ['verde', 'Sincronizado' + (hora ? ' · ' + hora : ''), 'Todos os computadores têm os mesmos dados'],
      off: ['ambar', n ? `Sem internet · ${n} por enviar` : 'Sem internet', 'Pode continuar a trabalhar. As alterações são enviadas quando houver internet.'],
      erro: ['vermelho', 'Erro na sincronização', this.msg],
      rev: ['vermelho', 'Computador desligado', 'Este computador foi desligado da empresa. Vá a Definições para o ligar de novo.'],
    }[this.estadoAct] || ['verde', 'Sincronizado', ''];
    el.innerHTML = `<a href="#/g/definicoes" class="sinc-pilula c-${cor}" title="${esc(tit)}"><i></i>${esc(txt)}</a>`;
  },
};

/* ---------- ligações ao resto do programa ---------- */
IC.ligar = IC.ligar || '<path d="M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.34 8.5 4.5 4.5 0 0 0 6.5 19z"/><path d="M12 16v-5M9.5 13.5 12 11l2.5 2.5"/>';
IC.actualizar = IC.actualizar || '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>';
{
  const _desenhar = desenhar;
  desenhar = function () { if (!db && document.getElementById('f-ligar')) return; _desenhar(); sinc.pintar(); };
  const _criar = criarGrupo;
  criarGrupo = async function (o) { if (sinc.pendente) o = Object.assign({}, o, { demo: false }); await _criar(o); if (sinc.pendente) { db._sinc = sinc.novoEstado(sinc.pendente, sinc.pendente.nome); sinc.pendente = null; guardarDB(); } };
  const _assist = ecraAssistente;
  ecraAssistente = function () {
    let h = _assist();
    // computador ligado à empresa: sem dados de demonstração (iriam para todos os computadores)
    if (sinc.pendente) h = h.replace(/<label[^>]*><input type="checkbox" name="demo">[^<]*<\/label>/, '');
    if (passoAssist !== 1) return h;
    const caixa = sinc.pendente
      ? `<div class="alerta c-verde mt">${ic('ok', 16)}<span>Ligado à empresa <b>${esc(sinc.pendente.grupo)}</b>. Este é o primeiro computador: configure o sistema. Os outros computadores recebem tudo ao ligar.</span></div>`
      : `<div class="ligar-caixa"><b>Já tem a empresa noutro computador?</b><span class="t-suave">Ou recebeu um código da empresa para ligar este computador?</span><button class="btn" type="button" data-acc="sinc-ecra-ligar">${ic('ligar', 15)}Ligar com o código da empresa</button></div>`;
    return h.replace('</form>', caixa + '</form>');
  };
}
function ecraLigar() {
  document.body.className = 'mod-g';
  return `<div class="login">${ladoArte('Ligar este<br><em>computador.</em>', 'Com o código da empresa, este computador recebe todos os dados pela internet. Depois trabalha também sem internet e envia as alterações quando houver ligação.')}
    <div class="login-form"><form id="f-ligar" autocomplete="off" style="width:min(440px,100%)"><h2>Ligar à empresa</h2>
    <div class="t-suave" style="margin-top:4px">Escreva o código da empresa (12 letras e números). Peça-o ao administrador.</div><div id="lg-erro"></div>
    <div class="campo mt"><label>Código da empresa *</label><input name="codigo" placeholder="ABCD-EFGH-JKLM" style="text-transform:uppercase;letter-spacing:.08em" required></div>
    <div class="campo"><label>Nome deste computador</label><input name="nome" placeholder="Ex.: Escritório, Fábrica, Portátil do Denilson"></div>
    <div style="display:flex;gap:8px;margin-top:20px"><button class="btn" type="button" data-acc="sinc-voltar" style="width:auto;margin:0">${ic('voltar', 15)}Voltar</button><button class="btn pri" type="submit" style="margin:0;flex:1">Ligar</button></div></form></div></div>`;
}

document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'f-ligar') return;
  ev.preventDefault();
  const f = ev.target, bt = f.querySelector('[type=submit]');
  const erro = m => { $('#lg-erro').innerHTML = m ? `<div class="erro-form mt">${esc(m)}</div>` : ''; };
  erro(''); bt.disabled = true; bt.textContent = 'A ligar…';
  try {
    const r = await sinc.ligar(f.codigo.value, f.nome.value); r.nome = f.nome.value.trim() || 'Computador';
    if (r.vazio) { sinc.pendente = r; passoAssist = 1; $('#raiz').innerHTML = ecraAssistente(); toast(`Ligado a ${r.grupo}. Agora configure o sistema.`); return; }
    bt.textContent = 'A receber os dados da empresa…';
    db = dbVazia(); db._sinc = sinc.novoEstado(r, r.nome);
    await sinc.sincronizar(true);
    if (!db.empresa || !db.users.length) throw new Error('Não foi possível receber todos os dados. Verifique a internet e tente de novo.');
    completarDB(); guardarDB();
    $('#raiz').innerHTML = ''; location.hash = ''; desenhar(); toast(`Ligado a ${r.grupo}. Entre com o seu utilizador.`);
  } catch (e) { db = null; erro(e.message); bt.disabled = false; bt.textContent = 'Ligar'; }
});

/* ---------- painel nas Definições ---------- */
{
  const _def = PG.definicoes;
  PG.definicoes = () => _def() + `<div class="mt">${painelSinc()}</div>`;
}
function painelSinc() {
  const admin = ehAdmin(), S = db._sinc;
  if (db.demo) return painel('Vários computadores', '', '<p class="t-suave">Os dados de demonstração não são ligados à internet. Na versão instalada, o administrador liga cada computador com o código da empresa.</p>');
  if (!S) return painel('Vários computadores', 'Trabalhar com os mesmos dados em mais de um computador', `<p>Este computador trabalha sozinho. Para usar o sistema em vários computadores com os mesmos dados, ligue-o à empresa com o código que recebeu.</p>
    ${admin ? `<form id="f-sinc" class="form" autocomplete="off" style="margin-top:12px"><div class="campo"><label>Código da empresa</label><input name="codigo" placeholder="ABCD-EFGH-JKLM" style="text-transform:uppercase;letter-spacing:.08em"></div><div class="campo"><label>Nome deste computador</label><input name="nome" placeholder="Ex.: Escritório"></div>
    <div class="campo cheio">${btn(ic('ligar', 15) + 'Ligar este computador', 'sinc-ligar', '', 'pri')}</div></form>` : '<p class="t-suave mt">Só o administrador pode ligar este computador.</p>'}`);
  const n = sinc.porEnviar(), quando = S.ult ? `${fmtData(new Date(S.ult).toISOString())} às ${new Date(S.ult).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}` : 'ainda não';
  const est = { a: 'A sincronizar…', ok: 'Tudo sincronizado', off: 'Sem internet — continua a trabalhar normalmente', erro: 'Erro: ' + sinc.msg, rev: 'Este computador foi desligado da empresa' }[sinc.estadoAct] || '';
  return painel('Vários computadores', 'Os dados são os mesmos em todos os computadores ligados', `<div class="grelha g3" style="gap:14px">
      <div><div class="t-suave" style="font-size:12px">Empresa</div><b>${esc(S.grupo)}</b></div>
      <div><div class="t-suave" style="font-size:12px">Este computador</div><b>${esc(S.nome || 'Computador')}</b> <span class="t-suave">(nº ${S.disp})</span></div>
      <div><div class="t-suave" style="font-size:12px">Última sincronização</div><b>${quando}</b></div></div>
    <p class="mt">${est}${n ? ` · <b>${n}</b> alteração(ões) por enviar` : ''}</p>
    <p class="t-suave" style="font-size:12.5px;margin-top:6px">Sem internet, o programa funciona normalmente. As alterações são enviadas e recebidas sozinhas sempre que há ligação (a cada 30 segundos).</p>
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">${btn(ic('actualizar', 15) + 'Sincronizar agora', 'sinc-agora', '', 'pri')}${admin ? btn(ic('utilizador', 15) + 'Computadores ligados', 'sinc-computadores') + btn('Desligar este computador', 'sinc-sair') : ''}</div>`);
}

Object.assign(ACC, {
  'sinc-ecra-ligar': () => { $('#raiz').innerHTML = ecraLigar(); setTimeout(() => $('#f-ligar [name=codigo]')?.focus(), 30); },
  'sinc-voltar': () => { $('#raiz').innerHTML = ecraAssistente(); },
  'sinc-agora': async () => { try { const n = await sinc.sincronizar(true); toast(n ? `Sincronizado — ${n} alteração(ões) recebida(s)` : 'Sincronizado'); } catch (e) { toast(e.message); } redesenhar(); },
  'sinc-ligar': async () => {
    const f = $('#f-sinc'); if (!f.codigo.value.trim()) return toast('Escreva o código da empresa.');
    let r;
    try { r = await sinc.ligar(f.codigo.value, f.nome.value); } catch (e) { return toast(e.message); }
    const nome = f.nome.value.trim() || 'Computador';
    if (r.vazio) {
      db._sinc = sinc.novoEstado(r, nome); auditar('Ligou o computador à empresa', `${r.grupo} — ${nome}`); guardarDB();
      toast('Ligado. A enviar os dados deste computador…');
      try { await sinc.sincronizar(true); toast('Dados enviados. Já pode ligar os outros computadores com o mesmo código.'); } catch (e) { toast(e.message + ' Os dados são enviados quando houver internet.'); }
      return redesenhar();
    }
    if (!confirm(`A empresa "${r.grupo}" já tem dados noutros computadores.\n\nSubstituir os dados DESTE computador pelos da empresa?\n(Faça antes um backup se quiser guardar os dados actuais deste computador.)`)) return;
    const antigo = db;
    try {
      db = dbVazia(); db._sinc = sinc.novoEstado(r, nome);
      await sinc.sincronizar(true);
      if (!db.empresa || !db.users.length) throw new Error('Não foi possível receber todos os dados.');
      completarDB(); guardarDB();
      sessionStorage.clear(); localStorage.removeItem(CHAVE_SESSAO); location.hash = ''; $('#raiz').innerHTML = ''; desenhar();
      toast(`Ligado a ${r.grupo}. Entre com o seu utilizador.`);
    } catch (e) { db = antigo; guardarDB(); toast(e.message); redesenhar(); }
  },
  'sinc-computadores': async () => {
    let r; try { r = await sinc.pedido('/dispositivos'); } catch (e) { return toast(e.message); }
    const data = t => t ? `${fmtData(new Date(t).toISOString())} ${new Date(t).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}` : '—';
    abrirModal({ titulo: 'Computadores ligados — ' + esc(r.grupo), largo: true, rodape: '<button class="btn" data-acc="fechar-modal">Fechar</button>',
      corpo: `<table><thead><tr><th>Nº</th><th>Nome</th><th>Ligado em</th><th>Última sincronização</th><th></th></tr></thead><tbody>${r.dispositivos.map(d => `<tr><td>${d.disp}</td><td><b>${esc(d.nome || '')}</b>${d.disp === r.eu ? ' <span class="t-suave">(este)</span>' : ''}</td><td>${data(d.criado)}</td><td>${data(d.visto)}</td><td>${d.revogado ? etq('Desligado') : d.disp === r.eu ? '' : btn('Desligar', 'sinc-desligar-pc', `data-disp="${d.disp}"`, 'peq')}</td></tr>`).join('')}</tbody></table>
      <p class="t-suave mt" style="font-size:12.5px">Desligue um computador que foi perdido, roubado ou que já não é usado. Deixa de receber e enviar dados. Para ligar um computador novo, use o código da empresa.</p>` });
  },
  'sinc-desligar-pc': async d => {
    if (!confirm('Desligar este computador? Deixa de receber e enviar dados da empresa.')) return;
    try { await sinc.pedido('/dispositivos/desligar', { disp: +d.disp }); auditar('Desligou um computador', 'nº ' + d.disp); guardarDB(); toast('Computador desligado'); ACC['sinc-computadores'](); } catch (e) { toast(e.message); }
  },
  'sinc-sair': async () => {
    if (!confirm('Desligar ESTE computador da empresa?\n\nOs dados ficam neste computador, mas deixa de enviar e receber alterações dos outros.')) return;
    if (sinc.porEnviar() && !confirm(`Há ${sinc.porEnviar()} alteração(ões) que ainda não foram enviadas e vão ficar só neste computador. Continuar?`)) return;
    try { await sinc.pedido('/dispositivos/desligar', { disp: db._sinc.disp }); } catch { }
    delete db._sinc; auditar('Desligou este computador da empresa'); guardarDB(); redesenhar(); toast('Este computador já não está ligado');
  },
});

/* ---------- ritmo: ao abrir, a cada 30 s, quando volta a internet ---------- */
setInterval(() => { if (sinc.ligado() && document.visibilityState !== 'hidden') sinc.sincronizar(); }, 30000);
window.addEventListener('online', () => sinc.ligado() && sinc.sincronizar());
setTimeout(function primeira() { if (typeof db === 'undefined' || db === undefined) return setTimeout(primeira, 500); if (sinc.ligado()) sinc.sincronizar(); }, 1200);
// quando se fecha um formulário, mostra o que chegou entretanto
document.addEventListener('click', () => setTimeout(() => { if (sinc.porDesenhar && !modalActual) sinc.actualizarEcra(); }, 200));
document.addEventListener('focusout', () => setTimeout(() => { if (sinc.porDesenhar && !modalActual && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || '')) sinc.actualizarEcra(); }, 300));
