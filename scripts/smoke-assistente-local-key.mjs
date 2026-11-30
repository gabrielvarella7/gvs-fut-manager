/**
 * Proxy-first Assistente: jogadores não colam chave; fallback local só em DEV.
 * Modelo padrão atual: gemini-3.8-flash.
 * Run: node scripts/smoke-assistente-local-key.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Cópia da heurística (espelha src/assistente/geminiLocalKey.ts). */
function pareceChaveApi(texto) {
  const t = texto.trim();
  if (t.length < 24 || /\s/.test(t)) return false;
  if (/^AIza[0-9A-Za-z_-]{20,}$/.test(t)) return true;
  if (/^AQ\.[0-9A-Za-z_-]{20,}$/.test(t)) return true;
  const ok = (t.match(/[0-9A-Za-z._\-]/g) || []).length;
  return ok / t.length >= 0.92;
}

assert.equal(pareceChaveApi('Como funciona a energia?'), false);
assert.equal(pareceChaveApi('AQ.' + 'x'.repeat(40)), true);
assert.equal(pareceChaveApi('AIzaSyDummyKeyForSmokeTestOnly123456'), true);
assert.equal(pareceChaveApi('curta'), false);

const ui = fs.readFileSync(path.join(root, 'src/ui/components/AssistenteAjuda.tsx'), 'utf8');
assert.match(ui, /permitirFallbackLocal/);
assert.match(ui, /import\.meta\.env\.DEV/);
assert.match(ui, /Fallback local \(só desenvolvimento\)/);
assert.match(ui, /Não cole chave de API aqui/);
assert.doesNotMatch(ui, /Sempre visível/);
assert.doesNotMatch(ui, /Chave Gemini \(só neste navegador\)/);

const api = fs.readFileSync(path.join(root, 'src/assistente/assistenteApi.ts'), 'utf8');
assert.match(api, /assistenteEndpoint/);
assert.match(api, /VITE_ASSISTENTE_API_URL/);
assert.match(api, /GEMINI_API_KEY no servidor/);
assert.doesNotMatch(api, /Cole a chave Gemini no campo/);

const browser = fs.readFileSync(path.join(root, 'src/assistente/geminiBrowser.ts'), 'utf8');
assert.match(browser, /gemini-3\.8-flash/);
assert.doesNotMatch(browser, /gemini-2\.0-flash/);

const server = fs.readFileSync(path.join(root, 'server/assistente/geminiAssistente.mjs'), 'utf8');
assert.match(server, /gemini-3\.8-flash/);
assert.doesNotMatch(server, /gemini-2\.0-flash/);
assert.match(server, /Access-Control-Allow-Origin/);

const vercelApi = fs.readFileSync(path.join(root, 'api/assistente.js'), 'utf8');
assert.match(vercelApi, /handleAssistenteRequest/);
assert.match(vercelApi, /GEMINI_API_KEY/);

const workflow = fs.readFileSync(path.join(root, '.github/workflows/deploy.yml'), 'utf8');
assert.match(workflow, /VITE_ASSISTENTE_API_URL/);
assert.match(workflow, /vars\.VITE_ASSISTENTE_API_URL/);

const envExample = fs.readFileSync(path.join(root, 'env.example'), 'utf8');
assert.match(envExample, /gemini-3\.8-flash/);
assert.doesNotMatch(envExample, /gemini-2\.0-flash/);

const localKey = fs.readFileSync(path.join(root, 'src/assistente/geminiLocalKey.ts'), 'utf8');
assert.match(localKey, /gvs_gemini_api_key/);
assert.match(localKey, /pareceChaveApi/);

console.log('smoke-assistente-local-key: OK');
