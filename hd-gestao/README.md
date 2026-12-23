# HD Gestão

An offline Windows desktop app for the HD Serviços group: one login for both businesses.

- **Visão geral do grupo**: combined figures for both businesses.
- **Fábrica de blocos e pavê**: the block and paving factory.
- **Transportes e frota**: trucks, drivers, trips and fuel, rebuilt from the TransLog MZ design.

Built with Electron. All data stays on the computer: one JSON file in `%APPDATA%\HD Gestão\dados`, plus a daily automatic backup.

## Folders

- `app/`: the interface, in plain JavaScript.
  - `nucleo.js`: the shell, group pages, users, backup.
  - `fabrica.js`: the factory module.
  - `transporte.js`: the transport module.
- `electron/`: the main process (file storage, backups, PDF) and the preload script.
- `build/`: the icon, `afterPack.mjs` (sets the .exe icon and version without wine), and `instalador.nsi` (the NSIS installer).
- `pacote/`: `LEIA-ME.txt` and the installation guide (PDF and the HTML source).

## Development

- Run the app: `npm install && npm start`
- Try it in a browser: open `app/index.html?demo` from a local server. Demo logins:
  - `admin` / `admin123`
  - `ana` / `gestor123`
  - `operador` / `1234`

## Building for Windows (from Linux)

Needs `makensis` (the `nsis` apt package). Run:

```
npm run dist:win
```

This produces `dist/HDGestao_Setup_1.0.0.exe` and `dist/HDGestao-portatil.zip`.

## Actualizações (desde 1.2.0)

O programa procura versões novas sozinho (ao abrir e a cada 6 horas) em
`https://hd-gestao-actualizacoes.apps-mz.workers.dev`. Quando há, aparece o botão
**Actualizar para X** no canto de cima; um clique descarrega, verifica a assinatura e reinicia.

Publicar uma actualização (só muda a pasta `app/`):

1. Faça as alterações em `app/` e aumente `APP.versao` em `app/nucleo.js` (ex.: `1.2.1`).
2. `NODE_USE_ENV_PROXY=1 node servidor/actualizacoes/publicar.mjs --notas "O que mudou" --notas "Outra coisa"`
   (precisa de `entrega/CHAVE-ASSINATURA-ACTUALIZACOES.pem` — nunca no git).

- Os pacotes ficam em `%APPDATA%\HD Gestão\actualizacoes\<versão>`; os dados nunca são tocados.
- Se uma versão nova não arrancar, o programa volta sozinho à anterior e não a oferece de novo.
- Alterações em `electron/` (main.js, preload.js) ou na versão do Electron precisam do instalador:
  publique com `--requer-instalador` (ou `--minimo-base X.Y.Z`) e o programa manda descarregar o instalador.

## Departamento financeiro (desde 1.6.0)

Área do grupo (fora dos negócios) em `app/financas.js`: painel (entradas, saídas, saldo, contas a pagar/receber),
movimentos (os recebimentos e despesas da fábrica e dos transportes entram sozinhos; o resto lança-se ali, com ficheiros),
documentos (arquivo de PDF, fotos, Word, Excel, CSV — ver e descarregar) e relatórios (PDF, impressão, CSV/Excel).
É uma vista de caixa: combustível do depósito e material do armazém contam na compra, não no uso (`fin.soStock`, `fin.compras`).
Compras a crédito ficam por pagar até alguém carregar em "Pago" (`credPago`, `credMetodo` no registo de origem).
Contas "todos os meses" (`repete: 'mes'`) criam a do mês seguinte ao serem pagas (`fin.criarSeguinte`).
**Pasta do mês** (1.7.0, `app/pasta.js`): vendas, compras, salários e comprovativos de um mês/trimestre para imprimir (ou ZIP) e entregar
ao contabilista/AT. Documento de apoio: nunca inventa valores fiscais; o que falta aparece como em falta. Dados da factura no campo `fis` do registo.
Regime e NUIT em `definicoes.fiscal`, `empresa.nuit`, `negocios[m].nuit`. Taxas em `IVA_TAXAS`, `INSS_TRAB`, `INSS_EMP`.
Tabelas novas `finmov` e `findoc` (sincronizam como as outras). Permissões em Utilizadores → Grupo → Departamento financeiro.
