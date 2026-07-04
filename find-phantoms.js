import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Read package.json
const pkgPath = path.join(__dirname, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
const declaredDeps = new Set([
  ...Object.keys(pkg.dependencies || {}),
  ...Object.keys(pkg.devDependencies || {}),
  // Node.js built-ins
  'fs', 'path', 'crypto', 'os', 'child_process', 'electron', 'assert', 'events', 'util', 'stream'
]);

const phantomDeps = new Map();

function scanDir(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.git') {
        scanDir(fullPath);
      }
    } else if (file.endsWith('.js') || file.endsWith('.jsx') || file.endsWith('.ts') || file.endsWith('.tsx')) {
      scanFile(fullPath);
    }
  }
}

function scanFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  // Match standard imports: import ... from 'pkg' or import 'pkg'
  // Also match dynamic imports: import('pkg')
  const importRegex = /import\s+(?:[^'"]+\s+from\s+)?['"]([^'"]+)['"]/g;
  const requireRegex = /require\(['"]([^'"]+)['"]\)/g;
  const dynamicImportRegex = /import\(['"]([^'"]+)['"]\)/g;

  let match;
  while ((match = importRegex.exec(content)) !== null) {
    checkDep(match[1], filePath);
  }
  while ((match = requireRegex.exec(content)) !== null) {
    checkDep(match[1], filePath);
  }
  while ((match = dynamicImportRegex.exec(content)) !== null) {
    checkDep(match[1], filePath);
  }
}

function checkDep(importPath, filePath) {
  // Ignore relative imports
  if (importPath.startsWith('.') || importPath.startsWith('/') || path.isAbsolute(importPath)) {
    return;
  }

  // Get base package name (e.g. '@tiptap/core' from '@tiptap/core/something' or 'lodash' from 'lodash/fp')
  let basePkg = importPath;
  if (importPath.startsWith('@')) {
    const parts = importPath.split('/');
    if (parts.length >= 2) {
      basePkg = `${parts[0]}/${parts[1]}`;
    }
  } else {
    basePkg = importPath.split('/')[0];
  }

  if (!declaredDeps.has(basePkg)) {
    if (!phantomDeps.has(basePkg)) {
      phantomDeps.set(basePkg, []);
    }
    phantomDeps.get(basePkg).push(filePath);
  }
}

console.log("Scanning directories for phantom dependencies...");
scanDir(path.join(__dirname, 'src'));
scanDir(path.join(__dirname, 'electron'));

console.log("\nResults:");
if (phantomDeps.size === 0) {
  console.log("No phantom dependencies found!");
} else {
  for (const [dep, files] of phantomDeps.entries()) {
    console.log(`- ${dep} (imported in ${files.length} files)`);
    console.log(`  First seen in: ${files[0]}`);
  }
}
