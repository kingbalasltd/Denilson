# TransLog MZ 1.0.0 — build recuperado

Recuperado do instalador `TransLogMZ-portatil.zip` (o `app.asar` da app Electron).
O código-fonte original (TypeScript/React) perdeu-se com o computador; isto é o **build compilado e minificado**.

- `dist/electron/main.js` — processo principal (SQLite via better-sqlite3, IPC, PDFs, backups)
- `dist/renderer/` — interface (bundle React + CSS)
- `dist/e2e*/` — capturas de ecrã de todas as páginas (referência visual)
- `dist/verificacao-pdf/` — exemplos de relatórios PDF/CSV gerados
- `schema.sql` — esquema completo da base de dados, extraído do main.js
- `LEIA-ME.txt`, `Guia-Instalacao-TransLog-MZ.pdf` — documentação original

Serve de referência para reconstruir/rebrandear o sistema (ex.: HD Serviços, Lda).
