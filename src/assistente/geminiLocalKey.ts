/** Chave Gemini do usuário — só localStorage deste navegador. Nunca logar o valor. */

const STORAGE_KEY = 'gvs_gemini_api_key';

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
