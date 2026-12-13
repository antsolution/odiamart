import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const rootDistDir = path.join(rootDir, 'dist');

const apps = [
  { name: 'customer', dir: path.join(rootDir, 'frontend', 'customer'), basePath: '/' },
  { name: 'admin', dir: path.join(rootDir, 'frontend', 'admin'), basePath: '/admin/' },
  { name: 'store', dir: path.join(rootDir, 'frontend', 'store'), basePath: '/store/' },
  { name: 'pos', dir: path.join(rootDir, 'frontend', 'pos'), basePath: '/pos/' },
  { name: 'delivery', dir: path.join(rootDir, 'frontend', 'delivery'), basePath: '/delivery/' },
];

function resolveViteBin(appDir) {
  const candidates = [
    path.join(appDir, 'package.json'),
    path.join(rootDir, 'package.json'),
  ];

  for (const pkgPath of candidates) {
    try {
      const req = createRequire(pkgPath);
      return req.resolve('vite/bin/vite.js');
    } catch {
      // Try next resolution root
    }
  }

  const fallback = path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
  if (existsSync(fallback)) {
    return fallback;
  }

  throw new Error('Could not locate vite/bin/vite.js. Run npm install or pnpm install first.');
}

function runViteBuild(appDir, basePath, outDir) {
  const viteBin = resolveViteBin(appDir);
  const args = [viteBin, 'build'];
  if (outDir) {
    args.push('--outDir', outDir, '--emptyOutDir');
  }

  const result = spawnSync(process.execPath, args, {
    cwd: appDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_BASE_PATH: basePath,
    },
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

rmSync(rootDistDir, { recursive: true, force: true });
mkdirSync(rootDistDir, { recursive: true });

for (const app of apps) {
  console.log(`\n==> Building @odiamart/app-${app.name} (standalone)`);
  runViteBuild(app.dir, '/');

  if (app.basePath === '/') {
    cpSync(path.join(app.dir, 'dist'), rootDistDir, { recursive: true });
  } else {
    const subDir = app.basePath.replace(/^\/|\/$/g, '');
    console.log(`==> Building @odiamart/app-${app.name} for ${app.basePath}`);
    runViteBuild(app.dir, app.basePath, path.join(rootDistDir, subDir));
  }
}

const apiGatewayPhp = `<?php
// Forward /api/* requests cleanly into Laravel backend/public/index.php
$backendIndex = dirname(__DIR__) . '/backend/public/index.php';
if (!file_exists($backendIndex)) {
    http_response_code(503);
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'OdiaMart API backend directory not found.']);
    exit;
}
$_SERVER['SCRIPT_FILENAME'] = $backendIndex;
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';
require $backendIndex;
`;

const htaccess = `<IfModule mod_rewrite.c>
  RewriteEngine On

  # Route all /api requests through Laravel backend gateway
  RewriteCond %{REQUEST_URI} ^/api(?:/|$)
  RewriteRule ^ /api-gateway.php [L,QSA]

  # Serve existing static files and directories directly
  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]

  # SPA fallbacks for each portal
  RewriteRule ^admin(?:/.*)?$ /admin/index.html [L]
  RewriteRule ^store(?:/.*)?$ /store/index.html [L]
  RewriteRule ^pos(?:/.*)?$ /pos/index.html [L]
  RewriteRule ^delivery(?:/.*)?$ /delivery/index.html [L]
  RewriteRule ^ /index.html [L]
</IfModule>
`;

writeFileSync(path.join(rootDistDir, 'api-gateway.php'), apiGatewayPhp, 'utf8');
writeFileSync(path.join(rootDistDir, '.htaccess'), htaccess, 'utf8');
console.log(`\n==> Unified production bundle ready in ${rootDistDir}`);
