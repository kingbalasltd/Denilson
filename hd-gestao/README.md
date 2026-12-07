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
