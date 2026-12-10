# JJR Gestão de Obras — demonstração clicável

- Em produção: https://jjr-gestao-demo.apps-mz.workers.dev/ (Worker `jjr-gestao-demo` + Durable Object `Demo`).
- `app.html`: a aplicação (uma página). `python3 build.py` cria `dist/index.html` (imagens embutidas) e `dist/worker.mjs`.
- Publicar: PUT `accounts/{conta}/workers/scripts/jjr-gestao-demo` com `meta-deploy.json` + `dist/worker.mjs`.
- Teste local: `node local.mjs` e abrir http://127.0.0.1:8810/.
- Dados ilustrativos; "Repor demo" volta ao início em todos os aparelhos.
