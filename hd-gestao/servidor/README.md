# HD Gestão — servidor de sincronização

Cloudflare Worker (`hd-gestao-sinc`) com os dados num Durable Object SQLite (classe `Loja`).
URL: https://hd-gestao-sinc.apps-mz.workers.dev — o programa usa-a em `app/sinc.js` (`SINC_URL`).

- `worker.js` — pedidos: `/ligar` (código da empresa → token do computador), `/sinc` (enviar/receber alterações),
  `/dispositivos`, e `/admin/*` (criar empresa, novo código, apagar) protegido por `X-Chave-Admin`.
- `schema.sql` — tabelas `grupos`, `dispositivos`, `registos` (um registo por linha, "ganha o mais recente").
- `python3 build.py` → `dist/worker.mjs` (worker com o esquema embutido) para publicar com as ligações
  `LOJA` (durable_object_namespace, classe `Loja`, migração `new_sqlite_classes`) e `CHAVE_ADMIN` (segredo).

A chave de administração e o código da empresa NÃO estão no repositório.

Criar uma empresa e o seu código:

    curl -X POST https://hd-gestao-sinc.apps-mz.workers.dev/admin/grupos \
      -H "X-Chave-Admin: $CHAVE" -H "Content-Type: application/json" -d '{"nome":"Nome da empresa"}'

Novo código (o antigo deixa de servir para ligar computadores novos; os já ligados continuam):

    curl -X POST .../admin/novo-codigo -H "X-Chave-Admin: $CHAVE" -H "Content-Type: application/json" -d '{"id":3}'
