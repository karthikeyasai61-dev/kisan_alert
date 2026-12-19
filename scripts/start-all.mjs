import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

console.log('Starting Kisan Alert (Node.js API + Vite Frontend)...');

const backend = spawn(process.execPath, ['server/index.js'], {
  stdio: 'inherit',
  env: process.env,
});

const frontend = spawn(npmCmd, ['run', 'dev'], {
  stdio: 'inherit',
  env: process.env,
});

function shutdown() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

backend.on('exit', (code) => {
  if (code !== 0) {
    frontend.kill();
    process.exit(code ?? 1);
  }
});

frontend.on('exit', (code) => {
  backend.kill();
  process.exit(code ?? 0);
});
