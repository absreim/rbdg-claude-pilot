#!/usr/bin/env node
// Builds the package, packs it exactly as `npm publish` would, and checks the
// tarball from the outside:
//
//   1. contents   the tarball holds what "exports" points at, and nothing else
//   2. lint       publint (package.json) and attw (types under each resolution mode)
//   3. consumers  each fixture is copied to a temp dir *outside this repo*, so the
//                 repo's node_modules can't hide a missing dependency, then it
//                 installs the tarball and runs its `smoke` script:
//                   node-ssr     plain Node ESM import + renderToString
//                   typescript   tsc with Bundler and NodeNext resolution, skipLibCheck off
//                   vite         vite build, both stylesheets, Sass variable overrides
//                   nextjs       next build (App Router, Server Component page)
//   4. browser    the vite and nextjs apps are served and smoke/browser/grid.spec.ts
//                 runs against each in Chromium (render, styles, sort, select, no
//                 console errors, which includes hydration mismatches)
//
// Usage: node scripts/verify-package.mjs [--skip-build] [--only=vite,nextjs]
//                                        [--no-browser] [--keep]
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const args = new Set(process.argv.slice(2));
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const consumers = [
  { name: 'node-ssr', dir: 'smoke/node-ssr' },
  { name: 'typescript', dir: 'smoke/typescript' },
  { name: 'vite', dir: 'smoke/vite', port: 4173 },
  { name: 'nextjs', dir: 'examples/nextjs', port: 3101 },
].filter((c) => !only || only.includes(c.name));

const results = [];
const work = mkdtempSync(join(tmpdir(), 'bsdg-smoke-'));

// Runs a command; resolves with its exit code and combined output. With
// `stream`, output also goes to this terminal as it arrives.
function run(cmd, argv, { cwd = root, env, stream = false } = {}) {
  return new Promise((done) => {
    const child = spawn(cmd, argv, {
      cwd,
      env: { ...process.env, ...env },
      shell: process.platform === 'win32',
    });
    let output = '';
    const onData = (chunk) => {
      output += chunk;
      if (stream) process.stdout.write(chunk);
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('close', (code) => done({ code, output }));
  });
}

async function step(name, fn) {
  const start = Date.now();
  process.stdout.write(`\n▶ ${name}\n`);
  let ok = false;
  let detail = '';
  try {
    const res = await fn();
    ok = res.code === 0;
    detail = res.output;
  } catch (err) {
    detail = err.stack ?? String(err);
  }
  const secs = ((Date.now() - start) / 1000).toFixed(1);
  results.push({ name, ok, secs });
  process.stdout.write(`${ok ? '✔' : '✘'} ${name} (${secs}s)\n`);
  if (!ok) process.stdout.write(indent(detail.trim().split('\n').slice(-60).join('\n')) + '\n');
  return ok;
}

const indent = (s) => s.replace(/^/gm, '    ');

async function waitForServer(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`server at ${url} did not start within ${timeoutMs / 1000}s`);
}

// ---------------------------------------------------------------------------

if (!args.has('--skip-build')) {
  const built = await step('build', () => run('npm', ['run', 'build']));
  if (!built) process.exit(1);
}

let tarball;
const packed = await step('pack', async () => {
  const res = await run('npm', ['pack', '--json', '--ignore-scripts', '--pack-destination', work]);
  if (res.code !== 0) return res;
  const [info] = JSON.parse(res.output.slice(res.output.indexOf('[')));
  tarball = join(work, info.filename);
  return checkContents(info.files.map((f) => f.path));
});
if (!packed) process.exit(1);

function checkContents(files) {
  const problems = [];
  const required = ['package.json', 'dist/index.js', 'dist/index.d.ts', 'dist/styles.css', 'dist/scss/_data-grid.scss'];
  for (const f of required) if (!files.includes(f)) problems.push(`missing ${f}`);
  for (const f of files) {
    const allowed = f === 'package.json' || /^(README|LICENSE)/i.test(f) || f.startsWith('dist/');
    if (!allowed || /\.test\.|\/test\//.test(f)) problems.push(`unexpected file ${f}`);
  }
  const listing = files.sort().join('\n');
  return { code: problems.length ? 1 : 0, output: problems.length ? `${problems.join('\n')}\n\n${listing}` : listing };
}

await step('publint', () => run('npx', ['publint', '--strict', tarball]));
await step('attw', () =>
  run('npx', [
    'attw',
    tarball,
    '--profile',
    'esm-only',
    // attw only understands JS/TS entry points; the stylesheets are checked
    // by the node-ssr and vite consumers instead.
    '--exclude-entrypoints',
    'styles.css',
    'scss/data-grid',
  ]),
);

// Install and build the consumers in parallel; each one's output is kept
// and only printed if it fails.
const installed = await Promise.all(
  consumers.map(async (c) => {
    const dir = join(work, c.name);
    cpSync(join(root, c.dir), dir, {
      recursive: true,
      filter: (src) => !/[\\/](node_modules|\.next|dist)([\\/]|$)|\.tgz$/.test(src),
    });
    const manifestPath = join(dir, 'package.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    manifest.dependencies = { ...manifest.dependencies, [pkg.name]: `file:${tarball}` };
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

    const start = Date.now();
    let res = await run('npm', ['install', '--no-audit', '--no-fund'], { cwd: dir });
    if (res.code === 0) res = await run('npm', ['run', 'smoke'], { cwd: dir });
    return { ...c, cwd: dir, res, secs: ((Date.now() - start) / 1000).toFixed(1) };
  }),
);

for (const c of installed) {
  const ok = c.res.code === 0;
  results.push({ name: `consumer: ${c.name}`, ok, secs: c.secs });
  process.stdout.write(`\n${ok ? '✔' : '✘'} consumer: ${c.name} (${c.secs}s)\n`);
  if (!ok) process.stdout.write(indent(c.res.output.trim().split('\n').slice(-60).join('\n')) + '\n');
}

if (!args.has('--no-browser')) {
  for (const c of installed.filter((c) => c.port && c.res.code === 0)) {
    await step(`browser: ${c.name}`, async () => {
      const url = `http://localhost:${c.port}`;
      const server = spawn('npm', ['run', 'serve', '--', '--port', String(c.port)], {
        cwd: c.cwd,
        detached: process.platform !== 'win32',
        shell: process.platform === 'win32',
        stdio: 'ignore',
      });
      try {
        await waitForServer(url);
        return await run('npx', ['playwright', 'test', '-c', 'smoke/playwright.config.ts'], {
          env: { SMOKE_URL: url },
          stream: true,
        });
      } finally {
        // Kill the whole group: npm → vite/next.
        try {
          process.platform === 'win32' ? server.kill() : process.kill(-server.pid);
        } catch {}
      }
    });
  }
}

// ---------------------------------------------------------------------------

const failed = results.filter((r) => !r.ok);
console.log('\nSummary');
for (const r of results) console.log(`  ${r.ok ? '✔' : '✘'} ${r.name.padEnd(22)} ${r.secs}s`);

if (failed.length || args.has('--keep')) {
  console.log(`\nWork dir kept for inspection: ${work}`);
} else {
  rmSync(work, { recursive: true, force: true });
}
process.exit(failed.length ? 1 : 0);
