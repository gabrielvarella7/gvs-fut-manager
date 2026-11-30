/** Chave Gemini do usuário — só localStorage deste navegador. Nunca logar o valor. */

const STORAGE_KEY = 'gvs_gemini_api_key';

/**
 * Heurística: token longo sem espaços — tipicamente chave/API colada por engano no chat.
 * Não logar o valor.
 */
export function pareceChaveApi(texto: string): boolean {
  const t = texto.trim();
  if (t.length < 24 || /\s/.test(t)) return false;
  if (/^AIza[0-9A-Za-z_-]{20,}$/.test(t)) return true;
  if (/^AQ\.[0-9A-Za-z_-]{20,}$/.test(t)) return true;
  const ok = (t.match(/[0-9A-Za-z._\-]/g) || []).length;
  return ok / t.length >= 0.92;
}

export function lerGeminiLocalKey(): string | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)?.trim();
    return raw || null;
  } catch {
    return null;
  }
}

export function temGeminiLocalKey(): boolean {
  return Boolean(lerGeminiLocalKey());
}

export function salvarGeminiLocalKey(chave: string): boolean {
  const v = chave.trim();
  if (!v) return false;
  try {
    localStorage.setItem(STORAGE_KEY, v);
    return true;
  } catch {
    return false;
  }
}

export function limparGeminiLocalKey(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
