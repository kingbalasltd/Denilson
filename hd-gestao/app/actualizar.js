'use strict';
/* HD Gestão — actualizações com um clique.
   O programa procura sozinho uma versão nova (ao abrir e a cada 6 horas). Quando há, aparece um botão
   "Actualizar" no canto de cima. A actualização é descarregada, verificada (assinatura digital) e o
   programa reinicia já na versão nova. Os dados não são tocados. */
const act = {
  info: null, aInstalar: false, erro: '', ult: null,
  disponivel() { return NATIVO && !!window.hd?.actVerificar; },
  async verificar(manual) {
    if (!this.disponivel()) return null;
    try { this.info = await hd.actVerificar(); this.erro = ''; this.ult = Date.now(); }
    catch (e) { this.erro = 'Sem ligação ao servidor de actualizações.'; if (manual) toast(this.erro); }
    this.pintar();
    if (rota?.pag === 'definicoes' && !modalActual && !document.activeElement?.matches?.('input,textarea,select')) redesenhar();
    return this.info;
  },
  pintar() {
    const el = document.getElementById('act-estado'); if (!el) return;
    const d = this.info?.disponivel;
    el.innerHTML = d && db && eu() ? `<button class="sinc-pilula c-act" data-acc="act-abrir" title="Há uma versão nova do HD Gestão">${ic('actualizar', 14)}Actualizar para ${esc(d.versao)}</button>` : '';
  },
};

{
  const _d = desenhar;
  desenhar = function () { _d(); act.pintar(); };
  const _def = PG.definicoes;
  PG.definicoes = () => _def() + (act.disponivel() ? `<div class="mt">${painelAct()}</div>` : '');
}

function painelAct() {
  const i = act.info, d = i?.disponivel;
  const quando = act.ult ? new Date(act.ult).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '';
  const estado = act.erro ? `<span class="t-suave">${esc(act.erro)}</span>`
    : !i ? '<span class="t-suave">A verificar…</span>'
    : d ? `<b>Há uma versão nova: ${esc(d.versao)}</b>`
    : `<span style="color:#1f9d5a;font-weight:600">✓ Tem a versão mais recente</span>${quando ? ` <span class="t-suave">· verificado às ${quando}</span>` : ''}`;
  return painel('Actualizações', 'O programa procura versões novas sozinho', `<div class="grelha g3" style="gap:14px">
      <div><div class="t-suave" style="font-size:12px">Versão instalada</div><b>${esc(APP.versao)}</b></div>
      <div style="grid-column:span 2"><div class="t-suave" style="font-size:12px">Estado</div>${estado}</div></div>
    ${d ? notasAct(d) : ''}
    <p class="t-suave" style="font-size:12.5px;margin-top:8px">Actualizar não apaga nem altera os dados. Faça a actualização em cada computador.</p>
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">${d ? btn(ic('actualizar', 15) + 'Actualizar agora', 'act-abrir', '', 'pri') : ''}${btn(ic('actualizar', 15) + 'Procurar actualizações', 'act-procurar')}</div>`);
}
function notasAct(d) { return d.notas?.length ? `<div class="mt" style="font-size:13.5px"><div class="t-suave" style="font-size:12px;margin-bottom:4px">O que há de novo</div><ul style="margin:0;padding-left:18px">${d.notas.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''; }

Object.assign(ACC, {
  'act-procurar': async () => { toast('A procurar actualizações…'); const i = await act.verificar(true); if (i && !i.disponivel) toast('Tem a versão mais recente.'); redesenhar(); },
  'act-abrir': () => {
    const d = act.info?.disponivel; if (!d) return;
    if (d.precisaInstalador) {
      return abrirModal({ titulo: `Versão ${esc(d.versao)}`, corpo: `${notasAct(d)}<div class="alerta c-ambar mt">${ic('alerta', 16)}<span>Esta versão precisa do <b>instalador novo</b>. Descarregue-o, feche o programa e instale por cima — os dados ficam.</span></div>`,
        rodape: `<button class="btn" data-acc="fechar-modal">Mais tarde</button>${d.pagina ? `<a class="btn pri" href="${esc(d.pagina)}" target="_blank" rel="noopener">Abrir página de download</a>` : ''}` });
    }
    abrirModal({ titulo: `Actualizar para a versão ${esc(d.versao)}`,
      corpo: `<p>Versão instalada: <b>${esc(APP.versao)}</b> → nova: <b>${esc(d.versao)}</b>${d.tamanho ? ` <span class="t-suave">(${(d.tamanho / 1048576).toFixed(1)} MB)</span>` : ''}</p>${notasAct(d)}
        <p class="t-suave mt" style="font-size:13px">O programa vai reiniciar sozinho. Os dados ficam como estão. Leva poucos segundos.</p><div id="act-msg" class="mt"></div>`,
      rodape: `<button class="btn" data-acc="fechar-modal">Mais tarde</button><button class="btn pri" data-acc="act-instalar">${ic('actualizar', 15)}Actualizar agora</button>` });
  },
  'act-instalar': async () => {
    if (act.aInstalar) return; act.aInstalar = true;
    const msg = $('#act-msg'), bt = document.querySelector('[data-acc="act-instalar"]'); if (bt) bt.disabled = true;
    if (msg) msg.innerHTML = '<span class="t-suave">A descarregar e a verificar…</span>';
    try {
      const r = await hd.actInstalar();
      auditar('Actualizou o programa', `${APP.versao} → ${r.versao}`); guardarDB();
      if (msg) msg.innerHTML = `<b style="color:#1f9d5a">✓ Versão ${esc(r.versao)} pronta. A reiniciar…</b>`;
      setTimeout(() => hd.reiniciar(), 1200);
    } catch (e) {
      act.aInstalar = false; if (bt) bt.disabled = false;
      if (msg) msg.innerHTML = `<div class="alerta c-vermelho">${ic('alerta', 16)}<span>${esc(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''))}</span></div>`;
    }
  },
});

if (act.disponivel()) {
  setTimeout(() => act.verificar(), 8000);
  setInterval(() => act.verificar(), 6 * 3600 * 1000);
}
