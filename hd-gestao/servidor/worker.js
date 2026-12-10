// HD Gestão — servidor de sincronização (Cloudflare Worker + D1).
// Cada computador guarda uma cópia completa dos dados e trabalha sem internet.
// Quando há internet, envia as suas alterações e recebe as dos outros computadores.
// Regra de conflito: por registo, ganha a alteração mais recente (campo m, em ms).
//
// Os dados ficam numa base SQLite dentro de um Durable Object (classe Loja), com o esquema de schema.sql.
// Ligações:
//   LOJA         — Durable Object (SQLite)
//   CHAVE_ADMIN  — segredo para criar empresas e códigos (só para quem instala o sistema)

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Chave-Admin',
  'Access-Control-Max-Age': '86400',
};
const json = (dados, estado = 200) => new Response(JSON.stringify(dados), { status: estado, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
const erro = (msg, estado = 400) => json({ erro: msg }, estado);

async function sha256(txt) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function aleatorio(n, alfabeto) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return [...b].map(x => alfabeto[x % alfabeto.length]).join('');
}
// códigos fáceis de ditar ao telefone: sem 0/O, 1/I/L
const ALFA_COD = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const novoCodigo = () => { const s = aleatorio(12, ALFA_COD); return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`; };
const normCodigo = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const igualSeguro = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

async function dispositivo(req, env) {
  const tok = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (tok.length < 20) return null;
  const d = await env.DB.prepare('SELECT d.*, g.nome AS grupo_nome FROM dispositivos d JOIN grupos g ON g.id = d.grupo WHERE d.token_hash = ?').bind(await sha256(tok)).first();
  if (!d || d.revogado) return null;
  return d;
}

const MAX_ENVIO = 1000, MAX_RECEBER = 2000, MAX_TAM = 512 * 1024;

// Lógica dos pedidos. env.DB tem a forma de D1: prepare(sql).bind(...).first()/all()/run() e batch([...]).
export async function tratar(req, env) {
  {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url), rota = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (rota === '/' || rota === '/saude') return json({ ok: true, servico: 'HD Gestão — sincronização', hora: Date.now() });

      // ---------- anexos (fotos de requisições, recibos…) — cada empresa só vê os seus ----------
      const ma = /^\/anexo\/([a-f0-9]{24})$/.exec(rota);
      if (ma) {
        const d = await dispositivo(req, env); if (!d) return erro('Computador não autorizado.', 401);
        if (!env.ANEXOS) return erro('Anexos indisponíveis no servidor.', 503);
        const chave = `g${d.grupo}/${ma[1]}`;
        if (req.method === 'PUT') {
          const buf = await req.arrayBuffer();
          if (!buf.byteLength || buf.byteLength > 10 * 1024 * 1024) return erro('Ficheiro vazio ou demasiado grande (máximo 10 MB).', 413);
          await env.ANEXOS.put(chave, buf, { metadata: { tipo: (req.headers.get('Content-Type') || 'application/octet-stream').slice(0, 60), disp: d.disp, quando: Date.now() } });
          return json({ ok: true });
        }
        if (req.method === 'GET') {
          const r = await env.ANEXOS.getWithMetadata(chave, { type: 'arrayBuffer' });
          if (!r?.value) return erro('Anexo não encontrado.', 404);
          return new Response(r.value, { headers: { ...CORS, 'Content-Type': r.metadata?.tipo || 'application/octet-stream', 'Cache-Control': 'private, max-age=31536000, immutable' } });
        }
        return erro('Método não permitido.', 405);
      }

      // ---------- administração (quem instala o sistema) ----------
      if (rota.startsWith('/admin/')) {
        if (!env.CHAVE_ADMIN || !igualSeguro(req.headers.get('X-Chave-Admin') || '', env.CHAVE_ADMIN)) return erro('Sem autorização.', 401);
        const b = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
        if (rota === '/admin/grupos' && req.method === 'POST') {
          const nome = String(b.nome || '').trim(); if (!nome) return erro('Indique o nome.');
          const codigo = novoCodigo();
          const r = await env.DB.prepare('INSERT INTO grupos (nome, codigo_hash, criado) VALUES (?, ?, ?) RETURNING id').bind(nome, await sha256(normCodigo(codigo)), Date.now()).first();
          return json({ id: r.id, nome, codigo });
        }
        if (rota === '/admin/grupos' && req.method === 'GET') {
          const { results } = await env.DB.prepare('SELECT g.id, g.nome, g.seq, g.criado, (SELECT COUNT(*) FROM dispositivos d WHERE d.grupo = g.id AND d.revogado = 0) AS computadores, (SELECT COUNT(*) FROM registos r WHERE r.grupo = g.id) AS registos FROM grupos g ORDER BY g.id').all();
          return json({ grupos: results });
        }
        if (rota === '/admin/novo-codigo' && req.method === 'POST') {
          const codigo = novoCodigo();
          const r = await env.DB.prepare('UPDATE grupos SET codigo_hash = ? WHERE id = ? RETURNING nome').bind(await sha256(normCodigo(codigo)), +b.id).first();
          return r ? json({ id: +b.id, nome: r.nome, codigo }) : erro('Empresa não encontrada.', 404);
        }
        if (rota === '/admin/apagar-grupo' && req.method === 'POST') {
          const id = +b.id; if (!id || b.confirmar !== 'APAGAR') return erro('Confirmação em falta.');
          await env.DB.batch([env.DB.prepare('DELETE FROM registos WHERE grupo = ?').bind(id), env.DB.prepare('DELETE FROM dispositivos WHERE grupo = ?').bind(id), env.DB.prepare('DELETE FROM grupos WHERE id = ?').bind(id)]);
          return json({ ok: true });
        }
        // resumo e cópia dos registos de uma empresa (só leitura)
        if ((rota === '/admin/resumo' || rota === '/admin/exportar') && req.method === 'GET') {
          const id = +url.searchParams.get('id'); if (!id) return erro('Indique a empresa (id).');
          if (rota === '/admin/resumo') {
            const { results } = await env.DB.prepare('SELECT tabela, COUNT(*) AS n FROM registos WHERE grupo = ? AND apagado = 0 GROUP BY tabela ORDER BY tabela').bind(id).all();
            return json({ id, tabelas: results });
          }
          const { results } = await env.DB.prepare('SELECT tabela AS t, id, dados, m FROM registos WHERE grupo = ? AND apagado = 0 ORDER BY tabela, id').bind(id).all();
          return json({ id, hora: Date.now(), registos: results.map(r => ({ t: r.t, id: r.id, m: r.m, d: JSON.parse(r.dados) })) });
        }
        // apaga os registos das tabelas indicadas: ficam marcados como apagados, e cada computador apaga-os ao sincronizar
        if (rota === '/admin/limpar' && req.method === 'POST') {
          const id = +b.id, tabs = Array.isArray(b.tabelas) ? b.tabelas.filter(t => typeof t === 'string' && t.length < 40) : [];
          if (!id || b.confirmar !== 'APAGAR' || !tabs.length) return erro('Confirmação em falta.');
          const { results } = await env.DB.prepare(`SELECT tabela, id, m FROM registos WHERE grupo = ? AND apagado = 0 AND tabela IN (${tabs.map(() => '?').join(',')})`).bind(id, ...tabs).all();
          if (!results.length) return json({ ok: true, apagados: 0 });
          const fim = (await env.DB.prepare('UPDATE grupos SET seq = seq + ? WHERE id = ? RETURNING seq').bind(results.length, id).first()).seq;
          let v = fim - results.length; const agora = Date.now();
          const st = env.DB.prepare('UPDATE registos SET dados = NULL, apagado = 1, m = ?, v = ?, disp = 0 WHERE grupo = ? AND tabela = ? AND id = ?');
          const lote = results.map(r => st.bind(Math.max(agora, r.m + 1), ++v, id, r.tabela, r.id));
          for (let i = 0; i < lote.length; i += 100) await env.DB.batch(lote.slice(i, i + 100));
          return json({ ok: true, apagados: results.length });
        }
        return erro('Rota desconhecida.', 404);
      }

      // ---------- ligar um computador com o código da empresa ----------
      if (rota === '/ligar' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const cod = normCodigo(b.codigo);
        if (cod.length !== 12) return erro('O código tem 12 letras e números (ex.: ABCD-EFGH-JKLM).');
        const g = await env.DB.prepare('SELECT * FROM grupos WHERE codigo_hash = ?').bind(await sha256(cod)).first();
        if (!g) return erro('Código errado. Confirme o código da empresa.', 404);
        const n = await env.DB.prepare('UPDATE grupos SET prox_disp = prox_disp + 1 WHERE id = ? RETURNING prox_disp - 1 AS disp').bind(g.id).first();
        const token = aleatorio(40, 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789');
        const nome = String(b.nome || 'Computador').slice(0, 60);
        await env.DB.prepare('INSERT INTO dispositivos (token_hash, grupo, disp, nome, criado, visto, revogado) VALUES (?, ?, ?, ?, ?, ?, 0)').bind(await sha256(token), g.id, n.disp, nome, Date.now(), Date.now()).run();
        const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM registos WHERE grupo = ? AND apagado = 0').bind(g.id).first();
        return json({ token, disp: n.disp, grupo: g.nome, vazio: !c.n, hora: Date.now() });
      }

      // ---------- a partir daqui é preciso um computador ligado ----------
      const d = await dispositivo(req, env);
      if (!d) return erro('Este computador já não está ligado à empresa. Ligue-o de novo com o código.', 401);

      if (rota === '/sinc' && req.method === 'POST') {
        const b = await req.json().catch(() => null);
        if (!b || !Array.isArray(b.mudancas)) return erro('Pedido inválido.');
        if (b.mudancas.length > MAX_ENVIO) return erro('Demasiadas alterações num envio.');
        // 1) gravar as alterações recebidas (ganha a mais recente)
        const val = b.mudancas.filter(x => x && typeof x.t === 'string' && x.t.length < 40 && x.id != null && Number.isFinite(+x.m));
        if (val.length) {
          const fim = (await env.DB.prepare('UPDATE grupos SET seq = seq + ? WHERE id = ? RETURNING seq').bind(val.length, d.grupo).first()).seq;
          let v = fim - val.length;
          const st = env.DB.prepare('INSERT INTO registos (grupo, tabela, id, dados, m, apagado, v, disp) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (grupo, tabela, id) DO UPDATE SET dados = excluded.dados, m = excluded.m, apagado = excluded.apagado, v = excluded.v, disp = excluded.disp WHERE excluded.m > registos.m');
          const lote = [];
          for (const x of val) {
            const dados = x.x ? null : JSON.stringify(x.d);
            if (dados && dados.length > MAX_TAM) return erro('Registo demasiado grande: ' + x.t);
            lote.push(st.bind(d.grupo, x.t, String(x.id), dados, Math.floor(+x.m), x.x ? 1 : 0, ++v, d.disp));
          }
          for (let i = 0; i < lote.length; i += 100) await env.DB.batch(lote.slice(i, i + 100));
        }
        // 2) devolver o que mudou desde a última vez
        const desde = Math.max(0, +b.desde || 0);
        const { results } = await env.DB.prepare('SELECT tabela AS t, id, dados, m, apagado AS x, v, disp FROM registos WHERE grupo = ? AND v > ? ORDER BY v LIMIT ?').bind(d.grupo, desde, MAX_RECEBER + 1).all();
        const mais = results.length > MAX_RECEBER; if (mais) results.pop();
        await env.DB.prepare('UPDATE dispositivos SET visto = ? WHERE token_hash = ?').bind(Date.now(), d.token_hash).run();
        return json({
          mudancas: results.map(r => ({ t: r.t, id: r.id, d: r.dados ? JSON.parse(r.dados) : null, m: r.m, x: r.x, disp: r.disp })),
          cursor: results.length ? results[results.length - 1].v : desde, mais, hora: Date.now(),
        });
      }

      if (rota === '/dispositivos' && req.method === 'GET') {
        const { results } = await env.DB.prepare('SELECT disp, nome, criado, visto, revogado FROM dispositivos WHERE grupo = ? ORDER BY disp').bind(d.grupo).all();
        return json({ grupo: d.grupo_nome, eu: d.disp, dispositivos: results });
      }
      if (rota === '/dispositivos/desligar' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        await env.DB.prepare('UPDATE dispositivos SET revogado = 1 WHERE grupo = ? AND disp = ?').bind(d.grupo, +b.disp).run();
        return json({ ok: true });
      }
      return erro('Rota desconhecida.', 404);
    } catch (e) {
      return erro('Erro no servidor: ' + (e && e.message || e), 500);
    }
  }
}

const ESQUEMA = `__ESQUEMA__`;

// Adaptador: SQLite do Durable Object com a mesma forma que D1
function comoD1(sql, storage) {
  const st = (q, a = []) => ({
    bind: (...b) => st(q, b),
    first: async () => sql.exec(q, ...a).toArray()[0] ?? null,
    all: async () => ({ results: sql.exec(q, ...a).toArray() }),
    run: async () => { sql.exec(q, ...a).toArray(); return {}; },
    _sinc: () => sql.exec(q, ...a).toArray(),
  });
  return { prepare: q => st(q), batch: async lista => storage.transactionSync(() => lista.map(s => s._sinc())) };
}

export class Loja {
  constructor(state, env) {
    this.env = env; this.storage = state.storage;
    for (const q of ESQUEMA.split(';').map(x => x.replace(/--.*$/gm, '').trim()).filter(Boolean)) this.storage.sql.exec(q);
    this.db = comoD1(this.storage.sql, this.storage);
  }
  fetch(req) { return tratar(req, { DB: this.db, CHAVE_ADMIN: this.env.CHAVE_ADMIN, ANEXOS: this.env.ANEXOS }); }
}

// Todos os pedidos vão para uma só Loja (os dados de cada empresa ficam separados pela coluna grupo)
export default {
  fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    return env.LOJA.get(env.LOJA.idFromName('principal')).fetch(req);
  },
};
