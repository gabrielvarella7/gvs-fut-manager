/**
 * Garante que loadEnv('', prefix) + ensureServerGeminiEnv pattern
 * torna GEMINI_API_KEY do .env visível em process.env (bug Vite default).
 * Run: node scripts/smoke-assistente-env.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadEnv } from 'vite';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gvs-assistente-env-'));
const marker = `smoke-gemini-${Date.now()}`;
fs.writeFileSync(path.join(dir, '.env'), `GEMINI_API_KEY=${marker}\nVITE_FOO=bar\n`);

const viteOnly = loadEnv('development', dir, 'VITE_');
assert.equal(viteOnly.GEMINI_API_KEY, undefined, 'prefixo VITE_ não deve expor GEMINI_API_KEY');
assert.equal(viteOnly.VITE_FOO, 'bar');

const all = loadEnv('development', dir, '');
assert.equal(all.GEMINI_API_KEY, marker, 'prefixo vazio deve ler GEMINI_API_KEY do .env');

const saved = process.env.GEMINI_API_KEY;
delete process.env.GEMINI_API_KEY;
if (all.GEMINI_API_KEY?.trim() && !process.env.GEMINI_API_KEY?.trim()) {
  process.env.GEMINI_API_KEY = all.GEMINI_API_KEY.trim();
}
assert.equal(process.env.GEMINI_API_KEY, marker);

if (saved === undefined) delete process.env.GEMINI_API_KEY;
else process.env.GEMINI_API_KEY = saved;

fs.rmSync(dir, { recursive: true, force: true });
console.log('smoke-assistente-env: OK');
