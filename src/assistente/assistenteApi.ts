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
 * URL do proxy. Em `npm run dev` / Vercel (mesmo host): `/api/assistente`.
 * No GitHub Pages: defina `VITE_ASSISTENTE_API_URL` (URL absoluta do proxy Vercel/Worker).
 */
export function assistenteEndpoint(): string {
  const fromEnv = (import.meta.env.VITE_ASSISTENTE_API_URL as string | undefined)?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const base = String(import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  return `${base}api/assistente`;
}

const MSG_PROXY_OFF =
  'Assistente indisponível: o proxy ainda não tem GEMINI_API_KEY no servidor. Peça ao admin para configurar o segredo na Vercel (nunca cole chave no chat).';

async function checarProxy(): Promise<AssistenteStatus | null> {
  try {
    const res = await fetch(assistenteEndpoint(), { method: 'GET' });
    if (res.status === 404 || res.status === 405) return null;
    const ctype = res.headers.get('content-type') || '';
    if (!ctype.includes('application/json')) return null;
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
      message: data.message || MSG_PROXY_OFF,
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
      message: 'Assistente pronto (chave local de desenvolvimento).',
    };
  }

  if (proxy && !proxy.configured) {
    return {
      ok: true,
      configured: false,
      message: proxy.message || MSG_PROXY_OFF,
    };
  }

  return {
    ok: false,
    configured: false,
    message: MSG_PROXY_OFF,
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
        const localKey = lerGeminiLocalKey();
        if (localKey && data.code === 'assistente_indisponivel') {
          return perguntarGeminiBrowser(mensagem, historico, localKey);
        }
        return {
          ok: false,
          code: 'code' in data ? data.code : undefined,
          error:
            ('error' in data && data.error) ||
            (res.status === 404 ? MSG_PROXY_OFF : 'Não foi possível obter resposta.'),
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
    error: MSG_PROXY_OFF,
  };
}
