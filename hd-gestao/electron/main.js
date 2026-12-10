'use strict';
// HD Gestão — processo principal (Electron). Guarda tudo num ficheiro JSON local; funciona sem internet
// e, se o computador estiver ligado à empresa, sincroniza pela internet (ver app/sinc.js).
const { app, BrowserWindow, ipcMain, dialog, shell, Menu, net } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

app.setName('HD Gestão');
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

const pastaDados = () => path.join(app.getPath('userData'), 'dados');
const ficheiroDB = () => path.join(pastaDados(), 'hd-gestao.json');
const pastaBackups = () => path.join(pastaDados(), 'backups');
const MANTER_BACKUPS = 30;
let janela = null;

function garantirPastas() { fs.mkdirSync(pastaBackups(), { recursive: true }); }
function hojeISO() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

function escreverAtomico(destino, texto) {
  const tmp = destino + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  try { fs.writeSync(fd, texto); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  if (fs.existsSync(destino)) { try { fs.copyFileSync(destino, destino + '.anterior'); } catch (_) { } }
  fs.renameSync(tmp, destino);
}

function backupDiario() {
  try {
    if (!fs.existsSync(ficheiroDB())) return;
    const alvo = path.join(pastaBackups(), `hd-gestao-${hojeISO()}.json`);
    if (!fs.existsSync(alvo)) fs.copyFileSync(ficheiroDB(), alvo);
    const todos = fs.readdirSync(pastaBackups()).filter(f => /^hd-gestao-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    for (const f of todos.slice(0, Math.max(0, todos.length - MANTER_BACKUPS))) fs.unlinkSync(path.join(pastaBackups(), f));
  } catch (e) { console.error('backup diário falhou', e); }
}

function lerDB() {
  for (const f of [ficheiroDB(), ficheiroDB() + '.anterior']) {
    try { if (fs.existsSync(f)) { const t = fs.readFileSync(f, 'utf8'); JSON.parse(t); return t; } } catch (e) { console.error('ficheiro inválido', f, e); }
  }
  return null;
}

// escritas em fila, para nunca se cruzarem
let fila = Promise.resolve();
function guardarDB(texto) {
  fila = fila.then(() => { backupDiario(); escreverAtomico(ficheiroDB(), texto); }).catch(e => { console.error(e); dialog.showErrorBox('HD Gestão', 'Não foi possível guardar os dados:\n' + e.message); });
  return fila;
}

/* ---------- actualizações (um clique) ----------
   O instalador traz uma versão da aplicação (pasta app/). As actualizações chegam como pacotes assinados
   (Ed25519) e ficam em %APPDATA%\HD Gestão\actualizacoes\<versão>. Os DADOS nunca são tocados.
   Se uma versão nova não arrancar bem, no arranque seguinte volta sozinho à versão anterior. */
const URL_ACT = process.env.HD_ACT_URL || 'https://hd-gestao-actualizacoes.apps-mz.workers.dev';
const CHAVE_PUB = '-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAdmo+IdvVy3N1f+vNcoewF184VBSJEgN6rqBdeVqA0b0=\n-----END PUBLIC KEY-----\n';
const pastaAct = () => path.join(app.getPath('userData'), 'actualizacoes');
const ficheiroEstadoAct = () => path.join(pastaAct(), 'estado.json');
const appEmbutida = () => path.join(__dirname, '..', 'app');
function cmpVersao(a, b) { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; }
function lerEstadoAct() { try { return JSON.parse(fs.readFileSync(ficheiroEstadoAct(), 'utf8')); } catch (_) { return {}; } }
function gravarEstadoAct(e) { fs.mkdirSync(pastaAct(), { recursive: true }); escreverAtomico(ficheiroEstadoAct(), JSON.stringify(e)); }
let activa = { versao: null, pasta: null };
function escolherVersao() {
  activa = { versao: app.getVersion(), pasta: appEmbutida() };
  const e = lerEstadoAct();
  if (!e.versao || cmpVersao(e.versao, app.getVersion()) <= 0) return;
  const pasta = path.join(pastaAct(), e.versao);
  if (!fs.existsSync(path.join(pasta, 'index.html'))) return;
  if (e.aTestar && (e.tentativas || 0) >= 1) {
    // a versão nova não confirmou o arranque da última vez: volta à anterior e não insiste nesta
    e.falhou = [...new Set([...(e.falhou || []), e.versao])]; e.versao = e.anterior || null; e.aTestar = false; e.tentativas = 0;
    gravarEstadoAct(e); return escolherVersao();
  }
  if (e.aTestar) { e.tentativas = (e.tentativas || 0) + 1; gravarEstadoAct(e); }
  activa = { versao: e.versao, pasta };
}
async function obterJSON(url) { const r = await net.fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
async function verificarAct() {
  const m = await obterJSON(URL_ACT + '/manifesto.json');
  const e = lerEstadoAct();
  const nova = m && m.versao && cmpVersao(m.versao, activa.versao) > 0 && !(e.falhou || []).includes(m.versao);
  const precisaInstalador = !!(nova && (m.requerInstalador || (m.minimoBase && cmpVersao(app.getVersion(), m.minimoBase) < 0)));
  return { actual: activa.versao, base: app.getVersion(), disponivel: nova ? { versao: m.versao, data: m.data, notas: m.notas || [], tamanho: m.tamanho, precisaInstalador, pagina: m.paginaInstalador || '' } : null };
}
async function instalarAct() {
  const m = await obterJSON(URL_ACT + '/manifesto.json');
  if (!m.versao || cmpVersao(m.versao, activa.versao) <= 0) throw new Error('Já tem a versão mais recente.');
  if (m.requerInstalador || (m.minimoBase && cmpVersao(app.getVersion(), m.minimoBase) < 0)) throw new Error('Esta actualização precisa do instalador novo.');
  const r = await net.fetch(URL_ACT + '/pacote/' + encodeURIComponent(m.versao), { cache: 'no-store' });
  if (!r.ok) throw new Error('Não foi possível descarregar (HTTP ' + r.status + ').');
  const bytes = Buffer.from(await r.arrayBuffer());
  if (crypto.createHash('sha256').update(bytes).digest('hex') !== m.sha256) throw new Error('O pacote chegou incompleto. Tente de novo.');
  if (!crypto.verify(null, bytes, CHAVE_PUB, Buffer.from(m.assinatura || '', 'base64'))) throw new Error('Pacote com assinatura inválida — não foi instalado.');
  const pac = JSON.parse(bytes.toString('utf8'));
  if (pac.app !== 'hd-gestao' || pac.versao !== m.versao || !pac.ficheiros || !pac.ficheiros['index.html']) throw new Error('Pacote inválido.');
  const destino = path.join(pastaAct(), pac.versao), tmp = destino + '.tmp';
  fs.rmSync(tmp, { recursive: true, force: true });
  for (const [rel, b64] of Object.entries(pac.ficheiros)) {
    const alvo = path.resolve(tmp, rel);
    if (!alvo.startsWith(path.resolve(tmp) + path.sep)) throw new Error('Pacote inválido.');
    fs.mkdirSync(path.dirname(alvo), { recursive: true });
    fs.writeFileSync(alvo, Buffer.from(b64, 'base64'));
  }
  fs.rmSync(destino, { recursive: true, force: true });
  fs.renameSync(tmp, destino);
  const e = lerEstadoAct();
  gravarEstadoAct({ ...e, anterior: activa.versao === app.getVersion() ? null : activa.versao, versao: pac.versao, aTestar: true, tentativas: 0, instalada: new Date().toISOString() });
  // limpa versões antigas (fica a nova e a anterior)
  for (const d of fs.readdirSync(pastaAct())) {
    if (d !== pac.versao && d !== activa.versao && d !== 'estado.json') fs.rmSync(path.join(pastaAct(), d), { recursive: true, force: true });
  }
  return { versao: pac.versao };
}
ipcMain.handle('hd:actVerificar', () => verificarAct());
ipcMain.handle('hd:actInstalar', () => instalarAct());
ipcMain.handle('hd:arranqueOk', () => { const e = lerEstadoAct(); if (e.aTestar && e.versao === activa.versao) { e.aTestar = false; e.tentativas = 0; gravarEstadoAct(e); } return true; });
ipcMain.handle('hd:reiniciar', async () => { await fila; app.relaunch(); app.exit(0); });

ipcMain.handle('hd:carregar', () => lerDB());
ipcMain.handle('hd:guardar', (_e, texto) => { if (typeof texto !== 'string' || !texto.startsWith('{')) return false; return guardarDB(texto).then(() => true); });
ipcMain.handle('hd:info', () => ({ versao: activa.versao, base: app.getVersion(), ficheiro: ficheiroDB(), pastaBackups: pastaBackups() }));
ipcMain.handle('hd:pdf', async (_e, html, nome) => {
  const r = await dialog.showSaveDialog(janela, { title: 'Guardar PDF', defaultPath: path.join(app.getPath('documents'), String(nome || 'documento.pdf').replace(/[\\/:*?"<>|]/g, '-')), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
  if (r.canceled || !r.filePath) return null;
  const w = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true } });
  try {
    await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
    const pdf = await w.webContents.printToPDF({ pageSize: 'A4', printBackground: true, margins: { marginType: 'default' } });
    fs.writeFileSync(r.filePath, pdf);
    return r.filePath;
  } finally { w.destroy(); }
});
ipcMain.handle('hd:guardarComo', async (_e, conteudo, nome) => {
  const ext = path.extname(nome || '').slice(1) || 'txt';
  const r = await dialog.showSaveDialog(janela, { title: 'Guardar', defaultPath: path.join(app.getPath('documents'), String(nome).replace(/[\\/:*?"<>|]/g, '-')), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, conteudo, 'utf8');
  return r.filePath;
});
ipcMain.handle('hd:abrirBackup', async () => {
  const r = await dialog.showOpenDialog(janela, { title: 'Restaurar backup', defaultPath: pastaBackups(), properties: ['openFile'], filters: [{ name: 'Backup HD Gestão', extensions: ['hdbackup', 'json'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  // antes de restaurar, guarda uma cópia dos dados actuais
  if (fs.existsSync(ficheiroDB())) fs.copyFileSync(ficheiroDB(), path.join(pastaBackups(), `antes-de-restaurar-${Date.now()}.json`));
  return fs.readFileSync(r.filePaths[0], 'utf8');
});
ipcMain.handle('hd:abrirPasta', () => shell.openPath(pastaBackups()));
ipcMain.handle('hd:apagarTudo', async () => {
  await fila;
  if (fs.existsSync(ficheiroDB())) { fs.copyFileSync(ficheiroDB(), path.join(pastaBackups(), `antes-de-apagar-${Date.now()}.json`)); fs.unlinkSync(ficheiroDB()); }
  try { fs.unlinkSync(ficheiroDB() + '.anterior'); } catch (_) { }
  return true;
});

function criarJanela() {
  janela = new BrowserWindow({
    width: 1366, height: 860, minWidth: 1100, minHeight: 680, show: false, title: 'HD Gestão', backgroundColor: '#16304f',
    icon: path.join(__dirname, 'icone.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  Menu.setApplicationMenu(null);
  janela.loadFile(path.join(activa.pasta, 'index.html'));
  janela.once('ready-to-show', () => { janela.maximize(); janela.show(); });
  // nunca navegar para fora da aplicação; links externos abrem no navegador
  janela.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); } });
  janela.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  janela.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F5' || (i.control && i.key.toLowerCase() === 'r'))) { e.preventDefault(); janela.webContents.reload(); } });
}

app.on('second-instance', () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });
app.whenReady().then(() => { garantirPastas(); backupDiario(); escolherVersao(); criarJanela(); });
app.on('window-all-closed', async () => { await fila; app.quit(); });
