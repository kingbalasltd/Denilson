// HD Gestão — servidor de actualizações. Só lê: o manifesto e os pacotes são publicados com publicar.mjs.
// Os pacotes são assinados (Ed25519); o programa recusa qualquer pacote cuja assinatura não confira.
const H = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método não permitido', { status: 405, headers: H });
    if (u.pathname === '/saude') return Response.json({ ok: true }, { headers: H });
    if (u.pathname === '/manifesto.json') {
      const m = await env.ACT.get('manifesto');
      return new Response(m || '{}', { headers: { ...H, 'content-type': 'application/json; charset=utf-8' } });
    }
    const p = /^\/pacote\/(\d+\.\d+\.\d+)$/.exec(u.pathname);
    if (p) {
      const b = await env.ACT.get('pacote-' + p[1], { type: 'arrayBuffer' });
      if (!b) return new Response('Não encontrado', { status: 404, headers: H });
      return new Response(b, { headers: { ...H, 'content-type': 'application/octet-stream', 'content-length': String(b.byteLength) } });
    }
    return new Response('Não encontrado', { status: 404, headers: H });
  },
};
