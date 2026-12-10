#!/usr/bin/env node
// Publica uma actualização do HD Gestão (pasta app/) para todos os computadores.
//
//   node servidor/actualizacoes/publicar.mjs --notas "Corrigido X" --notas "Novo Y" [--minimo-base 1.2.0] [--requer-instalador] [--teste DIR]
//
// - A versão é a de APP.versao em app/nucleo.js (tem de ser maior que a publicada).
// - O pacote é assinado com a chave privada (entrega/CHAVE-ASSINATURA-ACTUALIZACOES.pem, ou HD_CHAVE_ASSINATURA).
// - Publica no KV "hd-gestao-actualizacoes" pela API da Cloudflare (CF_CONTA, CF_KV, CF_TOKEN).
// - Com --teste DIR, escreve manifesto.json e pacote-<versão> em DIR em vez de publicar (para testes locais).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2), notas = []; let minimoBase = '1.2.0', requerInstalador = false, teste = null, pagina = process.env.HD_PAGINA_INSTALADOR || '', appDir = path.join(RAIZ, 'app');
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--notas') notas.push(args[++i]);
  else if (a === '--minimo-base') minimoBase = args[++i];
  else if (a === '--requer-instalador') requerInstalador = true;
  else if (a === '--teste') teste = args[++i];
  else if (a === '--app') appDir = path.resolve(args[++i]);
  else if (a === '--pagina') pagina = args[++i];
  else { console.error('Argumento desconhecido:', a); process.exit(2); }
}
const versao = /versao:\s*'(\d+\.\d+\.\d+)'/.exec(fs.readFileSync(path.join(appDir, 'nucleo.js'), 'utf8'))?.[1];
if (!versao) throw new Error('Não encontrei APP.versao em nucleo.js');

const ficheiros = {};
(function juntar(dir, pre) {
  for (const n of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, n), rel = pre ? pre + '/' + n : n;
    if (fs.statSync(p).isDirectory()) juntar(p, rel); else ficheiros[rel] = fs.readFileSync(p).toString('base64');
  }
})(appDir, '');
const pacote = Buffer.from(JSON.stringify({ app: 'hd-gestao', versao, ficheiros }));
const chave = fs.readFileSync(process.env.HD_CHAVE_ASSINATURA || path.join(RAIZ, 'entrega', 'CHAVE-ASSINATURA-ACTUALIZACOES.pem'));
const assinatura = crypto.sign(null, pacote, chave).toString('base64');
const manifesto = { versao, data: new Date().toISOString().slice(0, 10), notas, tamanho: pacote.length,
  sha256: crypto.createHash('sha256').update(pacote).digest('hex'), assinatura, minimoBase, requerInstalador, paginaInstalador: pagina };
console.log(`Versão ${versao} · ${Object.keys(ficheiros).length} ficheiros · ${(pacote.length / 1048576).toFixed(2)} MB`);

if (teste) {
  fs.mkdirSync(teste, { recursive: true });
  fs.writeFileSync(path.join(teste, 'pacote-' + versao), pacote);
  fs.writeFileSync(path.join(teste, 'manifesto.json'), JSON.stringify(manifesto));
  console.log('Escrito em', teste);
} else {
  const CONTA = process.env.CF_CONTA || 'fe8ac422df94f749a1c8132f8032b7b6', KV = process.env.CF_KV || '7ab43a1e591543c2b83e774ab5f449d2';
  const base = `https://api.cloudflare.com/client/v4/accounts/${CONTA}/storage/kv/namespaces/${KV}/values/`;
  const auth = { Authorization: 'Bearer ' + (process.env.CF_TOKEN || 'x') };
  const actual = await fetch(base + 'manifesto', { headers: auth }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  const cmp = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
  if (actual.versao && cmp(versao, actual.versao) < 0) throw new Error(`Já está publicada a ${actual.versao}; aumente APP.versao.`);
  for (const [k, corpo] of [['pacote-' + versao, pacote], ['manifesto', JSON.stringify(manifesto)]]) {
    const r = await fetch(base + k, { method: 'PUT', headers: auth, body: corpo });
    const j = await r.json(); if (!j.success) throw new Error(k + ': ' + JSON.stringify(j.errors));
  }
  console.log('Publicado. Os computadores vêem a actualização em até 6 horas (ou já, em Definições → Procurar actualizações).');
}
