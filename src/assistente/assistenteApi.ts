import { perguntarGeminiBrowser } from './geminiBrowser';
import { lerGeminiLocalKey, temGeminiLocalKey } from './geminiLocalKey';

export type AssistenteMsg = { role: 'user' | 'model'; text: string };

export type AssistenteStatus = {
  ok: boolean;
  configured: boolean;
  /** proxy = servidor com GEMINI_API_KEY; local = chave no localStorage deste navegador */
  source?: 'proxy' | 'local';
  message?: string;
};

export type AssistenteResposta =
  | { ok: true; resposta: string; modelo?: string }
  | { ok: false; error: string; code?: string };

/**
 * URL do proxy. Em dev/Vercel: `/api/assistente`.
 * No GitHub Pages: defina `VITE_ASSISTENTE_API_URL` apontando ao Worker/Vercel,
 * ou cole a chave Gemini no painel do assistente (localStorage).
 */
export function assistenteEndpoint(): string {
  const fromEnv = (import.meta.env.VITE_ASSISTENTE_API_URL as string | undefined)?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const base = String(import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  return `${base}api/assistente`;
}

async function checarProxy(): Promise<AssistenteStatus | null> {
  try {
    const res = await fetch(assistenteEndpoint(), { method: 'GET' });
    if (res.status === 404) return null;
    const data = (await res.json()) as AssistenteStatus;
    if (!res.ok) return null;
    if (data.configured) {
      return {
        ok: true,
        configured: true,
        source: 'proxy',
        message: data.message || 'Assistente pronto (servidor).',
      };
    }
    return {
      ok: true,
      configured: false,
      source: 'proxy',
      message: data.message,
    };
  } catch {
    return null;
  }
}

export async function checarAssistente(): Promise<AssistenteStatus> {
  const proxy = await checarProxy();
  if (proxy?.configured) return proxy;

  if (temGeminiLocalKey()) {
    return {
      ok: true,
      configured: true,
      source: 'local',
      message: 'Assistente pronto (chave neste navegador).',
    };
  }

  if (proxy && !proxy.configured) {
    return {
      ok: true,
      configured: false,
      message:
        proxy.message ||
        'Assistente indisponível: defina GEMINI_API_KEY no servidor ou cole sua chave no painel (só neste navegador).',
    };
  }

  return {
    ok: false,
    configured: false,
    message:
      'Assistente indisponível neste host. Cole sua chave Gemini no painel (só neste navegador) ou configure o proxy — veja docs/ASSISTENTE-GEMINI.md.',
  };
}

export async function perguntarAssistente(
  mensagem: string,
  historico: AssistenteMsg[],
): Promise<AssistenteResposta> {
  const proxy = await checarProxy();
  if (proxy?.configured) {
    try {
      const res = await fetch(assistenteEndpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensagem, historico }),
      });
      const data = (await res.json()) as AssistenteResposta & { error?: string; code?: string };
      if (!res.ok || !data.ok) {
        // Proxy configurado mas falhou: tenta chave local se existir
        const localKey = lerGeminiLocalKey();
        if (localKey && data.code === 'assistente_indisponivel') {
          return perguntarGeminiBrowser(mensagem, historico, localKey);
        }
        return {
          ok: false,
          code: 'code' in data ? data.code : undefined,
          error:
            ('error' in data && data.error) ||
            (res.status === 404
              ? 'Assistente indisponível neste host (sem proxy /api). Cole a chave no painel ou configure VITE_ASSISTENTE_API_URL.'
              : 'Não foi possível obter resposta.'),
        };
      }
      return data;
    } catch {
      const localKey = lerGeminiLocalKey();
      if (localKey) return perguntarGeminiBrowser(mensagem, historico, localKey);
      return { ok: false, error: 'Falha de rede ao contactar o assistente.' };
    }
  }

  const localKey = lerGeminiLocalKey();
  if (localKey) {
    return perguntarGeminiBrowser(mensagem, historico, localKey);
  }

  return {
    ok: false,
    code: 'assistente_indisponivel',
    error:
      'Assistente indisponível. Cole sua chave Gemini no painel (só neste navegador) ou defina GEMINI_API_KEY no servidor — nunca no chat.',
  };
}
