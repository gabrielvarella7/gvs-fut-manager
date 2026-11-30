/**
 * Garante heurística de “chave colada no chat” e que o painel sempre
 * referencia o campo Guardar (não npm run dev / proxy como caminho único).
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
assert.match(ui, /Chave Gemini \(só neste navegador\)/);
assert.match(ui, /Guardar/);
assert.match(ui, /Sempre visível/);
assert.doesNotMatch(ui, /mostrarPainelChave/);
assert.doesNotMatch(ui, /npm run dev com GEMINI_API_KEY/);
assert.doesNotMatch(ui, /configure um proxy/);

const api = fs.readFileSync(path.join(root, 'src/assistente/assistenteApi.ts'), 'utf8');
assert.match(api, /gvs_gemini_api_key|temGeminiLocalKey|lerGeminiLocalKey/);
assert.match(api, /Nunca cole a chave na pergunta do chat/);
assert.doesNotMatch(api, /No PC use npm run dev/);
assert.doesNotMatch(api, /no site estático configure um proxy/);

const css = fs.readFileSync(path.join(root, 'src/App.css'), 'utf8');
assert.match(css, /\.assistente-painel__chave \{[\s\S]*?flex-shrink:\s*0/);

const localKey = fs.readFileSync(path.join(root, 'src/assistente/geminiLocalKey.ts'), 'utf8');
assert.match(localKey, /gvs_gemini_api_key/);
assert.match(localKey, /pareceChaveApi/);

console.log('smoke-assistente-local-key: OK');
