import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const apiDir = join(root, 'apps', 'api');
const webDir = join(root, 'apps', 'web');
const node = process.execPath;
const bin = (...paths) => join(root, 'node_modules', ...paths);
const apiPort = process.env.PREVIEW_API_PORT || '4000';
const publicUrl = new URL(process.env.RENDER_EXTERNAL_URL ?? '').origin;
const { PREVIEW_ADMIN_PASSWORD: previewAdminPassword, ...inheritedEnv } = process.env;
const env = {
  ...inheritedEnv,
  NODE_ENV: 'production',
  NEXT_PUBLIC_SITE_URL: publicUrl,
  NEXT_PUBLIC_API_URL: `${publicUrl}/api/v1`,
  SERVER_API_URL: `http://127.0.0.1:${apiPort}/api/v1`,
  NEXT_PUBLIC_PREVIEW: 'true',
  API_PUBLIC_URL: `${publicUrl}/api/v1`,
  FRONTEND_URL: publicUrl,
  CORS_ORIGIN: publicUrl,
  API_PORT: apiPort,
  API_HOST: '127.0.0.1',
  PREVIEW_API_ORIGIN: `http://127.0.0.1:${apiPort}`,
};
const nextCli = bin('next', 'dist', 'bin', 'next');

function run(args, cwd, overrides = {}) {
  const child = spawnSync(node, args, { cwd, env: { ...env, ...overrides }, stdio: 'inherit' });
  if (child.error) throw child.error;
  if (child.status !== 0) process.exit(child.status ?? 1);
}

if (process.argv[2] === 'build') {
  run([nextCli, 'build'], webDir);
} else if (process.argv[2] === 'start') {
  if (!env.DATABASE_URL || !env.JWT_SECRET || !env.PORT) throw new Error('Missing preview database, JWT secret, or public port');
  const previewAdminEnv = {
    PREVIEW_ADMIN_ENABLED: 'true',
    ...(previewAdminPassword && { PREVIEW_ADMIN_PASSWORD: previewAdminPassword }),
  };
  run([bin('prisma', 'build', 'index.js'), 'db', 'push', '--skip-generate'], apiDir);
  run([bin('tsx', 'dist', 'cli.mjs'), 'prisma/seed.ts'], apiDir, { ...previewAdminEnv, SEED_CATALOG_ONLY: 'true' });
  run([bin('tsx', 'dist', 'cli.mjs'), 'prisma/import-magazine.ts'], apiDir);

  const children = [
    spawn(node, ['dist/main.js'], { cwd: apiDir, env: { ...env, ...previewAdminEnv }, stdio: 'inherit' }),
    spawn(node, [nextCli, 'start', '-H', '0.0.0.0', '-p', env.PORT], { cwd: webDir, env, stdio: 'inherit' }),
  ];
  let stopping = false;
  function stop(code) {
    if (stopping) return;
    stopping = true;
    process.exitCode = code;
    for (const child of children) child.kill();
  }
  for (const child of children) {
    child.on('error', (error) => { console.error(error); stop(1); });
    child.on('exit', (code) => stop(code || 1));
  }
  process.on('SIGTERM', () => stop(0));
  process.on('SIGINT', () => stop(0));
} else {
  throw new Error('Expected build or start command');
}
