# Assistente de regras (Gemini) — Mestre Mou

Chat in-game (botão **?** flutuante após o splash) para perguntas sobre regras e UI: energia, Prevenção Muscular, alertas médicos, base, etc.

A chave **nunca** vai em `VITE_*`, no bundle de build, no chat do jogo, nem em issues/PRs.

## 1. Obter a chave Gemini

1. Abra [Google AI Studio](https://aistudio.google.com/).
2. Entre com a conta Google.
3. Clique em **Get API key** / **Obter chave de API**.
4. Crie ou escolha um projeto e copie a chave.

## 2. Onde colar a chave

### A) No jogo (mais simples — GitHub Pages / celular)

1. Abra o assistente (**?**).
2. O painel **sempre** mostra o campo **Chave Gemini (só neste navegador)** — cole a chave e clique **Guardar**.
3. A chave fica em `localStorage` (`gvs_gemini_api_key`) deste aparelho/navegador — não sobe para o repositório.
4. **Nunca** cole a chave na caixa de pergunta do chat (o jogo trata isso como mensagem, não como configuração).

Use **Remover** se quiser apagar a chave local.

### B) Desenvolvimento local (proxy Vite)

Copie `env.example` para `.env` na raiz (`.env` já está no `.gitignore`):

```
GEMINI_API_KEY=sua-chave-aqui
```

Depois `npm run dev`. O plugin Vite carrega `GEMINI_API_KEY` do `.env` para o middleware `GET/POST /api/assistente` (Vite sozinho **não** coloca vars sem prefixo `VITE_` em `process.env`).

Alternativa só na sessão do PowerShell:

```powershell
$env:GEMINI_API_KEY = "sua-chave-aqui"
npm run dev
```

### C) Vercel (jogo + API no mesmo deploy)

O projeto já tem `vercel.json` e `api/assistente.js`.

1. [vercel.com](https://vercel.com) → projeto → **Settings** → **Environment Variables**.
2. Nome: `GEMINI_API_KEY` · Valor: a chave · Environments: Production (e Preview se quiser).
3. Redeploy.

O cliente chama `/api/assistente` no mesmo domínio (sem precisar colar chave no browser).

### D) GitHub Pages + proxy (opcional)

Pages **não** guarda segredos de servidor. Sem chave local (A), use um proxy:

**Cloudflare Worker** — pasta `workers/assistente/`:

```bash
cd workers/assistente
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

No build do Pages (GitHub Actions), defina:

```yaml
VITE_ASSISTENTE_API_URL: https://mestre-mou-assistente.<sua-conta>.workers.dev
```

(ou o URL que o `wrangler deploy` mostrar.)

**Ou** use o deploy Vercel como URL principal do jogo (ver `DEPLOY-CELULAR.md`) com `GEMINI_API_KEY` lá.

### Cursor Cloud Agents / publish-app

Se publicar um proxy com Cursor, declare o segredo `GEMINI_API_KEY` (não use prefixo `VITE_`). Cole o valor em **Dashboard → Secrets**, nunca no chat.

## 3. Prioridade

1. Proxy com `GEMINI_API_KEY` no servidor (`npm run dev` / Vercel / Worker) — se `GET /api/assistente` reportar `configured: true`.
2. Senão, chave guardada no painel (`localStorage`).
3. Senão, “Assistente indisponível” com texto pedindo para colar a chave no campo **Guardar** (nunca no chat). O campo de chave permanece sempre visível no painel.

## 4. O que o assistente responde

Só regras/mecânicas/UI do Mestre Mou, em português (BR). Recusa assuntos fora do jogo. A base está em `server/assistente/conhecimento.mjs` (energia, médico, Prevenção Muscular, base, performance, labels).

## 5. Onde está a UI

- Componente: `src/ui/components/AssistenteAjuda.tsx`
- Montado em `src/ui/screens/GameRouter.tsx` (após o splash de boas-vindas)
- Cliente API: `src/assistente/assistenteApi.ts`
- Chave local: `src/assistente/geminiLocalKey.ts` (storage key `gvs_gemini_api_key`)
