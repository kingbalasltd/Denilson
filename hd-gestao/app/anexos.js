'use strict';
/* HD Gestão — anexos (fotos de requisições, recibos, facturas).
   Os ficheiros ficam neste computador (IndexedDB) e, se o computador estiver ligado à empresa,
   são enviados para o servidor; os outros computadores descarregam-nos quando alguém os abre.
   No registo fica só a lista: anexos: [{ id, nome, tipo, tam }]. */
const ANEXO_MAX_PDF = 8 * 1024 * 1024, ANEXO_LADO = 1800;
// ficheiros aceites no departamento financeiro (além de fotos e PDF)
const ANEXO_TIPOS_AMPLOS = { doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', csv: 'text/csv', txt: 'text/plain', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' };
const extAnexo = nome => (String(nome || '').split('.').pop() || '').toLowerCase();
const anexos = {
  _db: null, urls: {},
  abrirBD() {
    return this._db ||= new Promise((res, rej) => {
      const r = indexedDB.open('hd-anexos', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('f'); r.result.createObjectStore('enviar'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  },
  async op(loja, modo, fn) {
    const d = await this.abrirBD();
    return new Promise((res, rej) => { const tx = d.transaction(loja, modo); const q = fn(tx.objectStore(loja)); tx.oncomplete = () => res(q?.result); tx.onerror = () => rej(tx.error); });
  },
  guardar(id, blob) { return this.op('f', 'readwrite', s => s.put(blob, id)); },
  obterLocal(id) { return this.op('f', 'readonly', s => s.get(id)); },
  marcar(id) { return this.op('enviar', 'readwrite', s => s.put(1, id)); },
  pendentes() { return this.op('enviar', 'readonly', s => s.getAllKeys()); },
  enviado(id) { return this.op('enviar', 'readwrite', s => s.delete(id)); },
  novoId() { return [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); },

  // reduz fotos (as do telemóvel têm 4–8 MB) para ~200–400 KB, sem perder a leitura do texto
  async preparar(file, amplo) {
    let blob = file, tipo = file.type;
    if (/^image\//.test(tipo)) {
      const bmp = await createImageBitmap(file).catch(() => null);
      if (!bmp) throw new Error(`Não consegui abrir a imagem "${file.name}".`);
      const k = Math.min(1, ANEXO_LADO / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82)); tipo = 'image/jpeg';
    } else if (tipo === 'application/pdf') {
      if (file.size > ANEXO_MAX_PDF) throw new Error(`O PDF "${file.name}" é demasiado grande (máximo 8 MB).`);
    } else if (amplo && ANEXO_TIPOS_AMPLOS[extAnexo(file.name)]) {
      if (file.size > ANEXO_MAX_PDF) throw new Error(`O ficheiro "${file.name}" é demasiado grande (máximo 8 MB).`);
      tipo = file.type || ANEXO_TIPOS_AMPLOS[extAnexo(file.name)]; blob = new Blob([file], { type: tipo });
    } else throw new Error(amplo ? `"${file.name}": só fotos, PDF, Word, Excel, PowerPoint, CSV ou texto.` : `"${file.name}": só fotos ou PDF.`);
    const a = { id: this.novoId(), nome: file.name || 'foto.jpg', tipo, tam: blob.size };
    await this.guardar(a.id, blob);
    return a;
  },

  ligado() { return !!db?._sinc?.token; },
  async obter(a) {
    let b = await this.obterLocal(a.id);
    if (b) return b;
    if (!this.ligado()) throw new Error('Este anexo foi feito noutro computador e este computador não está ligado à empresa.');
    let r;
    try { r = await fetch(sinc.urlBase() + '/anexo/' + a.id, { headers: { Authorization: 'Bearer ' + db._sinc.token }, cache: 'no-store' }); }
    catch (e) { throw new Error('Sem internet — o anexo aparece quando houver ligação.'); }
    if (!r.ok) throw new Error(r.status === 404 ? 'O anexo ainda não chegou ao servidor (o computador que o fez ainda não sincronizou).' : 'Erro ao descarregar o anexo (' + r.status + ').');
    b = await r.blob(); await this.guardar(a.id, b); return b;
  },
  async url(a) { return this.urls[a.id] ||= URL.createObjectURL(await this.obter(a)); },
  async enviarPendentes() {
    if (!this.ligado() || this.aEnviar) return; this.aEnviar = true;
    try {
      for (const id of await this.pendentes()) {
        const b = await this.obterLocal(id); if (!b) { await this.enviado(id); continue; }
        const r = await fetch(sinc.urlBase() + '/anexo/' + id, { method: 'PUT', headers: { Authorization: 'Bearer ' + db._sinc.token, 'Content-Type': b.type || 'application/octet-stream' }, body: b });
        if (r.ok) await this.enviado(id); else break;
      }
    } catch (_) { /* sem internet: tenta na próxima sincronização */ } finally { this.aEnviar = false; }
  },
};

/* ---------- campo de formulário ---------- */
function campoAnexos(lista = [], rotulo = 'Foto da requisição / comprovativo', amplo = false) {
  return `<div class="anexos-campo" data-lista="${esc(JSON.stringify(lista || []))}" data-novos="[]" ${amplo ? 'data-amplo="1"' : ''}>
    <label class="anexos-rot">${esc(rotulo)}</label>
    <div class="anexos-zona"><div class="anexos-lista"></div>
      <label class="anexos-add">${ic('anexo', 16)}<span>${amplo ? 'Anexar ficheiros' : 'Anexar foto ou PDF'}</span><input type="file" accept="${amplo ? 'image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.ppt,.pptx' : 'image/*,application/pdf'}" multiple hidden></label>
      <span class="t-suave anexos-dica">${amplo ? 'ou arraste os ficheiros para aqui' : 'ou arraste a foto para aqui'}</span></div><div class="anexos-erro"></div></div>`;
}
async function pintarAnexosCampo(cx) {
  const lista = JSON.parse(cx.dataset.lista || '[]'), el = cx.querySelector('.anexos-lista');
  el.innerHTML = lista.map((a, i) => `<div class="anexo-mini" data-i="${i}">${/^image\//.test(a.tipo) ? `<img alt="">` : `<div class="anexo-pdf">${a.tipo === 'application/pdf' ? 'PDF' : esc(extAnexo(a.nome).slice(0, 4).toUpperCase() || 'FICH')}</div>`}<button type="button" class="anexo-tirar" data-i="${i}" title="Tirar">×</button></div>`).join('');
  lista.forEach(async (a, i) => { if (/^image\//.test(a.tipo)) { const img = el.querySelector(`[data-i="${i}"] img`); try { img.src = await anexos.url(a); } catch (_) { img.replaceWith(Object.assign(document.createElement('div'), { className: 'anexo-pdf', textContent: '…' })); } } });
}
async function juntarFicheiros(cx, files) {
  const err = cx.querySelector('.anexos-erro'); err.textContent = '';
  const lista = JSON.parse(cx.dataset.lista || '[]'), novos = JSON.parse(cx.dataset.novos || '[]');
  for (const f of files) {
    try { const a = await anexos.preparar(f, cx.dataset.amplo === '1'); lista.push(a); novos.push(a.id); } catch (e) { err.textContent = e.message; }
  }
  cx.dataset.lista = JSON.stringify(lista); cx.dataset.novos = JSON.stringify(novos); pintarAnexosCampo(cx);
}
// depois de guardar o formulário: os anexos novos entram na fila de envio
async function confirmarAnexos(cx) {
  const lista = JSON.parse(cx.dataset.lista || '[]').map(a => a.id);
  for (const id of JSON.parse(cx.dataset.novos || '[]')) if (lista.includes(id)) await anexos.marcar(id);
  if (anexos.ligado()) anexos.enviarPendentes();
}
document.addEventListener('change', e => { const cx = e.target.closest?.('.anexos-campo'); if (cx && e.target.type === 'file') { juntarFicheiros(cx, [...e.target.files]); e.target.value = ''; } });
document.addEventListener('click', e => {
  const t = e.target.closest?.('.anexo-tirar'); if (t) { e.preventDefault(); const cx = t.closest('.anexos-campo'), l = JSON.parse(cx.dataset.lista); l.splice(+t.dataset.i, 1); cx.dataset.lista = JSON.stringify(l); pintarAnexosCampo(cx); return; }
  const m = e.target.closest?.('.anexo-mini'); if (m) { const cx = m.closest('.anexos-campo'); verAnexos(JSON.parse(cx.dataset.lista), +m.dataset.i, true); }
});
document.addEventListener('dragover', e => { const cx = e.target.closest?.('.anexos-campo'); if (cx) { e.preventDefault(); cx.classList.add('arrastar'); } });
document.addEventListener('dragleave', e => { e.target.closest?.('.anexos-campo')?.classList.remove('arrastar'); });
document.addEventListener('drop', e => { const cx = e.target.closest?.('.anexos-campo'); if (cx) { e.preventDefault(); cx.classList.remove('arrastar'); juntarFicheiros(cx, [...e.dataTransfer.files]); } });
document.addEventListener('paste', e => { const cx = document.querySelector('#f-modal .anexos-campo'); const fs = [...(e.clipboardData?.files || [])]; if (cx && fs.length) { e.preventDefault(); juntarFicheiros(cx, fs); } });
// quando um formulário com anexos abre, desenha as miniaturas
new MutationObserver(() => { for (const cx of document.querySelectorAll('.anexos-campo:not([data-pronto])')) { cx.dataset.pronto = 1; pintarAnexosCampo(cx); } }).observe(document.body, { childList: true, subtree: true });

/* ---------- ver anexos ---------- */
function clipAnexos(reg, tab) {
  const n = reg?.anexos?.length || 0;
  return n ? `<button class="icone-btn anexo-clip" title="Ver ${n} anexo(s)" data-acc="ver-anexos" data-t="${tab}" data-id="${reg.id}">${ic('anexo', 15)}${n > 1 ? `<small>${n}</small>` : ''}</button>` : '';
}
let anexoVisor = null;
async function verAnexos(lista, i = 0, sobreposto) {
  const a = lista[i]; if (!a) return;
  const corpo = `<div class="anexo-visor"><div id="anexo-alvo" class="t-suave" style="padding:40px;text-align:center">A abrir…</div></div>
    ${lista.length > 1 ? `<div class="anexo-nav">${lista.map((x, k) => `<button type="button" class="btn peq ${k === i ? 'pri' : ''}" data-anx="${k}">${k + 1}</button>`).join('')}</div>` : ''}`;
  const rod = `<a class="btn" id="anexo-desc" download="${esc(a.nome)}">${ic('descarregar', 15)}Guardar cópia</a><button class="btn pri" type="button" id="anexo-fechar">Fechar</button>`;
  if (sobreposto) {
    // dentro de um formulário aberto: abre por cima, sem fechar o formulário
    anexoVisor?.remove();
    anexoVisor = Object.assign(document.createElement('div'), { className: 'fundo-modal anexo-sobre' });
    anexoVisor.innerHTML = `<div class="modal largo"><div class="modal-cab"><h2>${esc(a.nome)}</h2></div><div class="modal-corpo">${corpo}</div><div class="modal-rodape">${rod}</div></div>`;
    document.body.appendChild(anexoVisor);
  } else abrirModal({ titulo: esc(a.nome), largo: true, corpo, rodape: rod });
  const raiz = sobreposto ? anexoVisor : document;
  raiz.querySelector('#anexo-fechar').onclick = () => sobreposto ? (anexoVisor.remove(), anexoVisor = null) : fecharModal();
  raiz.querySelectorAll('[data-anx]').forEach(b => b.onclick = () => verAnexos(lista, +b.dataset.anx, sobreposto));
  try {
    const u = await anexos.url(a), alvo = raiz.querySelector('#anexo-alvo');
    raiz.querySelector('#anexo-desc').href = u;
    alvo.outerHTML = !/^image\//.test(a.tipo) ? `<div style="padding:30px;text-align:center"><div class="anexo-pdf grande">${a.tipo === 'application/pdf' ? 'PDF' : esc(extAnexo(a.nome).slice(0, 4).toUpperCase() || 'FICH')}</div><p class="mt">${esc(a.nome)} · ${(a.tam / 1024).toFixed(0)} KB</p><p class="t-suave">Carregue em "Guardar cópia" para guardar ou abrir o ficheiro.</p></div>` : `<img src="${u}" alt="${esc(a.nome)}" class="anexo-img">`;
  } catch (e) { const alvo = raiz.querySelector('#anexo-alvo'); if (alvo) alvo.innerHTML = `<div class="alerta c-ambar">${ic('alerta', 16)}<span>${esc(e.message)}</span></div>`; }
}
ACC['ver-anexos'] = d => { const r = porId(d.t, d.id); if (r?.anexos?.length) verAnexos(r.anexos, 0); };

IC.anexo = IC.anexo || '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>';

// envia os anexos pendentes depois de cada sincronização
if (typeof sinc !== 'undefined') {
  const _s = sinc.sincronizar.bind(sinc);
  sinc.sincronizar = async function (...a) { const r = await _s(...a); anexos.enviarPendentes(); return r; };
}
