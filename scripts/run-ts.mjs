// 用 vite 自带的 esbuild 打包并运行一个 TS 脚本：node scripts/run-ts.mjs scripts/check.ts
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [entry, ...args] = process.argv.slice(2);
const out = join(mkdtempSync(join(tmpdir(), 'run-')), 'out.mjs');
await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'warning' });
execFileSync('node', [out, ...args], { stdio: 'inherit' });
