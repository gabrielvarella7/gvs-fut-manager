import { useEffect, useId, useRef, useState } from 'react';
import { CircleHelp, SendHorizontal, X } from 'lucide-react';
import {
  checarAssistente,
  perguntarAssistente,
  type AssistenteMsg,
} from '../../assistente/assistenteApi';
import {
  limparGeminiLocalKey,
  pareceChaveApi,
  salvarGeminiLocalKey,
  temGeminiLocalKey,
} from '../../assistente/geminiLocalKey';

const SUGESTOES = [
  'O que faz a Prevenção Muscular?',
  'Como funciona a energia?',
  'O que são os alertas do fisiologista?',
];

const MSG_PROXY_OFF =
  'Assistente indisponível no momento. O admin precisa configurar GEMINI_API_KEY no proxy (Vercel).';

const MSG_NAO_COLE_CHAVE =
  'Não cole chave de API aqui. O Assistente usa o proxy do servidor — jogadores não precisam de chave.';

type Bolha = { id: string; role: 'user' | 'model' | 'sistema'; text: string };

/** Fallback de chave local só para dev/local — escondido quando o proxy está ok. */
function permitirFallbackLocal(): boolean {
  return import.meta.env.DEV === true;
}

export function AssistenteAjuda() {
  const tituloId = useId();
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [bolhas, setBolhas] = useState<Bolha[]>([
    {
      id: 'boas',
      role: 'sistema',
      text: 'Pergunte sobre regras e telas do Mestre Mou (energia, treinos, lesões, base…).',
    },
  ]);
  const [disponivel, setDisponivel] = useState<boolean | null>(null);
  const [fonte, setFonte] = useState<'proxy' | 'local' | null>(null);
  const [avisoConfig, setAvisoConfig] = useState<string | null>(null);
  const [mostrarFallback, setMostrarFallback] = useState(false);
  const [chaveDraft, setChaveDraft] = useState('');
  const [chaveMsg, setChaveMsg] = useState<string | null>(null);
  const listaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const chaveInputRef = useRef<HTMLInputElement>(null);

  const refrescarStatus = async () => {
    const s = await checarAssistente();
    setDisponivel(s.configured);
    setFonte(s.source ?? (s.configured && temGeminiLocalKey() ? 'local' : null));
    if (!s.configured) {
      setAvisoConfig(s.message || MSG_PROXY_OFF);
    } else {
      setAvisoConfig(null);
    }
  };

  useEffect(() => {
    let cancel = false;
    checarAssistente().then((s) => {
      if (cancel) return;
      setDisponivel(s.configured);
      setFonte(s.source ?? null);
      if (!s.configured) {
        setAvisoConfig(s.message || MSG_PROXY_OFF);
      }
    });
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (!aberto) return;
    listaRef.current?.scrollTo({ top: listaRef.current.scrollHeight, behavior: 'smooth' });
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  }, [aberto, bolhas, enviando, disponivel]);

  const historicoParaApi = (): AssistenteMsg[] =>
    bolhas
      .filter((b) => b.role === 'user' || b.role === 'model')
      .map((b) => ({ role: b.role as 'user' | 'model', text: b.text }));

  const guardarChave = async () => {
    if (!salvarGeminiLocalKey(chaveDraft)) {
      setChaveMsg('Chave inválida (só para desenvolvimento local).');
      return;
    }
    setChaveDraft('');
    setChaveMsg('Chave local guardada (só este navegador / dev).');
    await refrescarStatus();
    window.setTimeout(() => setChaveMsg(null), 4000);
  };

  const removerChave = async () => {
    limparGeminiLocalKey();
    setChaveDraft('');
    setChaveMsg('Chave local removida.');
    await refrescarStatus();
    window.setTimeout(() => setChaveMsg(null), 4000);
  };

  const enviar = async (mensagem: string) => {
    const msg = mensagem.trim();
    if (!msg || enviando) return;

    if (pareceChaveApi(msg)) {
      setTexto('');
      setBolhas((prev) => [
        ...prev,
        {
          id: `s-${Date.now()}`,
          role: 'sistema',
          text: MSG_NAO_COLE_CHAVE,
        },
      ]);
      if (permitirFallbackLocal()) {
        setChaveDraft(msg);
        setMostrarFallback(true);
        setChaveMsg('Isso parece uma chave — se for só local/dev, use o fallback abaixo.');
        window.setTimeout(() => chaveInputRef.current?.focus(), 50);
      }
      return;
    }

    if (disponivel === false) {
      setBolhas((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: 'user', text: msg },
        {
          id: `s-${Date.now()}`,
          role: 'sistema',
          text: avisoConfig || MSG_PROXY_OFF,
        },
      ]);
      setTexto('');
      return;
    }

    setEnviando(true);
    setTexto('');
    const idUser = `u-${Date.now()}`;
    setBolhas((prev) => [...prev, { id: idUser, role: 'user', text: msg }]);

    const hist = historicoParaApi();
    const res = await perguntarAssistente(msg, hist);

    if (res.ok) {
      setBolhas((prev) => [
        ...prev,
        { id: `m-${Date.now()}`, role: 'model', text: res.resposta },
      ]);
    } else {
      if (res.code === 'assistente_indisponivel') {
        setDisponivel(false);
        setAvisoConfig(res.error);
      }
      setBolhas((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'sistema',
          text: res.error || MSG_PROXY_OFF,
        },
      ]);
    }
    setEnviando(false);
  };

  const mostrarPainelFallback =
    permitirFallbackLocal() && (mostrarFallback || fonte === 'local' || disponivel === false);

  return (
    <>
      <button
        type="button"
        className="assistente-fab"
        aria-label={aberto ? 'Fechar ajuda' : 'Abrir ajuda do Mestre Mou'}
        aria-expanded={aberto}
        aria-controls={aberto ? 'assistente-painel' : undefined}
        onClick={() => setAberto((v) => !v)}
      >
        {aberto ? <X size={22} strokeWidth={2.25} /> : <CircleHelp size={22} strokeWidth={2.25} />}
      </button>

      {aberto && (
        <section
          id="assistente-painel"
          className="assistente-painel"
          role="dialog"
          aria-modal="false"
          aria-labelledby={tituloId}
        >
          <header className="assistente-painel__cabecalho">
            <div>
              <p className="assistente-painel__eyebrow">Mestre Mou</p>
              <h2 id={tituloId} className="assistente-painel__titulo">
                Assistente de regras
              </h2>
            </div>
            <button
              type="button"
              className="assistente-painel__fechar"
              aria-label="Fechar"
              onClick={() => setAberto(false)}
            >
              <X size={18} />
            </button>
          </header>

          {disponivel === false && (
            <p className="assistente-painel__aviso" role="status">
              {avisoConfig?.trim() || MSG_PROXY_OFF}
            </p>
          )}

          {disponivel && fonte === 'proxy' && (
            <p className="assistente-painel__ok" role="status">
              Pronto — usando o proxy do servidor (sem chave no navegador).
            </p>
          )}

          {disponivel && fonte === 'local' && (
            <p className="assistente-painel__ok" role="status">
              Usando chave local de desenvolvimento (só neste navegador).
            </p>
          )}

          {mostrarPainelFallback && (
            <details
              className="assistente-painel__chave"
              open={fonte === 'local' || disponivel === false}
            >
              <summary className="assistente-painel__chave-label">
                Fallback local (só desenvolvimento)
              </summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void guardarChave();
                }}
              >
                <div className="assistente-painel__chave-row">
                  <input
                    ref={chaveInputRef}
                    id="assistente-gemini-key"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={chaveDraft}
                    placeholder={
                      temGeminiLocalKey() ? '•••••••• (já guardada)' : 'Chave Gemini (dev)'
                    }
                    onChange={(e) => setChaveDraft(e.target.value)}
                    aria-label="Chave Gemini só para desenvolvimento local"
                  />
                  <button type="submit" disabled={!chaveDraft.trim()}>
                    Guardar
                  </button>
                  {temGeminiLocalKey() && (
                    <button
                      type="button"
                      className="assistente-painel__chave-limpar"
                      onClick={() => void removerChave()}
                    >
                      Remover
                    </button>
                  )}
                </div>
                {chaveMsg && (
                  <p className="assistente-painel__chave-msg" role="status">
                    {chaveMsg}
                  </p>
                )}
              </form>
            </details>
          )}

          <div className="assistente-painel__mensagens" ref={listaRef}>
            {bolhas.map((b) => (
              <div
                key={b.id}
                className={
                  b.role === 'user'
                    ? 'assistente-bolha assistente-bolha--user'
                    : b.role === 'model'
                      ? 'assistente-bolha assistente-bolha--model'
                      : 'assistente-bolha assistente-bolha--sistema'
                }
              >
                {b.text}
              </div>
            ))}
            {enviando && (
              <div className="assistente-bolha assistente-bolha--sistema" aria-live="polite">
                Pensando…
              </div>
            )}
          </div>

          {disponivel !== false && bolhas.length <= 2 && (
            <div className="assistente-painel__sugestoes">
              {SUGESTOES.map((s) => (
                <button key={s} type="button" onClick={() => void enviar(s)} disabled={enviando}>
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            className="assistente-painel__form"
            onSubmit={(e) => {
              e.preventDefault();
              void enviar(texto);
            }}
          >
            <textarea
              ref={inputRef}
              rows={2}
              value={texto}
              disabled={enviando}
              placeholder="Ex.: o que é energia no elenco?"
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void enviar(texto);
                }
              }}
            />
            <button type="submit" disabled={enviando || !texto.trim()} aria-label="Enviar">
              <SendHorizontal size={18} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
