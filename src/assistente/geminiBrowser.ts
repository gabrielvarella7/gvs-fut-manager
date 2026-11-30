/**
 * Chamada Gemini no navegador com chave local (GitHub Pages / sem proxy).
 * A chave fica só em localStorage; nunca no bundle de build.
 */
import { montarSystemInstruction } from '../../server/assistente/conhecimento.mjs';

type AssistenteMsg = { role: 'user' | 'model'; text: string };
type AssistenteResposta =
  | { ok: true; resposta: string; modelo?: string }
  | { ok: false; error: string; code?: string };

const DEFAULT_MODEL = 'gemini-2.0-flash';
const MAX_MESSAGE_CHARS = 1200;
const MAX_HISTORY = 8;

export async function perguntarGeminiBrowser(
  mensagem: string,
  historico: AssistenteMsg[],
  apiKey: string,
): Promise<AssistenteResposta> {
  const key = apiKey.trim();
  if (!key) {
    return {
      ok: false,
      code: 'assistente_indisponivel',
      error:
        'Cole a chave Gemini no campo “Chave Gemini (só neste navegador)” e clique Guardar. Nunca cole a chave na pergunta do chat.',
    };
  }

  const msg = mensagem.trim().slice(0, MAX_MESSAGE_CHARS);
  if (!msg) {
    return { ok: false, error: 'Envie uma pergunta.' };
  }

  const hist = historico.slice(-MAX_HISTORY).map((h) => ({
    role: h.role === 'model' ? 'model' : 'user',
    parts: [{ text: h.text.trim().slice(0, MAX_MESSAGE_CHARS) }],
  }));

  const model = DEFAULT_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: montarSystemInstruction() }] },
        contents: [...hist, { role: 'user', parts: [{ text: msg }] }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 768,
        },
      }),
    });
  } catch {
    return {
      ok: false,
      code: 'rede',
      error: 'Não foi possível contactar o Gemini. Verifique a rede e tente de novo.',
    };
  }

  const data = (await res.json().catch(() => null)) as {
    error?: { message?: string };
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  } | null;

  if (!res.ok) {
    const detail =
      data?.error?.message && typeof data.error.message === 'string'
        ? data.error.message
        : `HTTP ${res.status}`;
    return {
      ok: false,
      code: 'gemini_erro',
      error: `Gemini recusou a chamada: ${detail}`,
    };
  }

  const texto =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => (typeof p?.text === 'string' ? p.text : ''))
      .join('')
      .trim() || '';

  if (!texto) {
    return {
      ok: false,
      code: 'resposta_vazia',
      error: 'O Gemini não devolveu texto. Tente reformular a pergunta.',
    };
  }

  return { ok: true, resposta: texto, modelo: model };
}
