const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const isWin = process.platform === 'win32';

// Find pnpm executable in PATH
function findPnpm() {
  const pathSep = isWin ? ';' : ':';
  const paths = (process.env.PATH || '').split(pathSep);
  const exeName = isWin ? 'pnpm.cmd' : 'pnpm';

  for (const p of paths) {
    const fullPath = path.join(p, exeName);
    try {
      if (fs.existsSync(fullPath)) {
        return fullPath;
      }
    } catch (e) {
      // Ignore errors
    }
  }
  return null;
}

const pnpmPath = findPnpm();
if (pnpmPath) {
  console.log(`[Build Helper] Found pnpm at: ${pnpmPath}`);
  process.env.npm_execpath = pnpmPath;
} else {
  console.warn('[Build Helper] Warning: pnpm not found in PATH.');
}

const args = process.argv.slice(2);
console.log(`[Build Helper] Running: electron-builder ${args.join(' ')}`);

const child = cp.spawn('electron-builder', args, {
  stdio: 'inherit',
  shell: true,
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
