'use strict';
// HD Gestão — processo principal (Electron). Guarda tudo num ficheiro JSON local; funciona sem internet
// e, se o computador estiver ligado à empresa, sincroniza pela internet (ver app/sinc.js).
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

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

ipcMain.handle('hd:carregar', () => lerDB());
ipcMain.handle('hd:guardar', (_e, texto) => { if (typeof texto !== 'string' || !texto.startsWith('{')) return false; return guardarDB(texto).then(() => true); });
ipcMain.handle('hd:info', () => ({ versao: app.getVersion(), ficheiro: ficheiroDB(), pastaBackups: pastaBackups() }));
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
  janela.loadFile(path.join(__dirname, '..', 'app', 'index.html'));
  janela.once('ready-to-show', () => { janela.maximize(); janela.show(); });
  // nunca navegar para fora da aplicação; links externos abrem no navegador
  janela.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); } });
  janela.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  janela.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F5' || (i.control && i.key.toLowerCase() === 'r'))) { e.preventDefault(); janela.webContents.reload(); } });
}

app.on('second-instance', () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });
app.whenReady().then(() => { garantirPastas(); backupDiario(); criarJanela(); });
app.on('window-all-closed', async () => { await fila; app.quit(); });
