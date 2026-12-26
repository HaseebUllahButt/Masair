// Runs one tool against its own server of this folder, and stops the server at the end. For the "why" PC, where no server runs:
//   wq <commit> node tools/with_server.mjs tools/town_live.mjs --part=ride --q=medium
import { spawn } from 'node:child_process';
import { createServer } from 'vite';
const s = await createServer({ server: { host: '127.0.0.1', port: 5600 + process.pid % 380, /* two jobs may run at the same time */ hmr: false, watch: null }, logLevel: 'error' }); await s.listen(); const base = `http://127.0.0.1:${s.httpServer.address().port}`;
const code = await new Promise(ok => spawn(process.execPath, process.argv.slice(2), { stdio: 'inherit', env: { ...process.env, BASE: base } }).on('exit', ok)); await s.close(); process.exit(code ?? 1);
