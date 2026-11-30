# Assistente de regras (Gemini) — Mestre Mou

Chat in-game (botão **?** flutuante após o splash) para perguntas sobre regras e UI: energia, Prevenção Muscular, alertas médicos, base, etc.

**Jogadores nunca colam chave.** O Assistente fala com um proxy serverless que guarda `GEMINI_API_KEY` só no servidor (nunca `VITE_*`, nunca no bundle, nunca no chat).

Modelo padrão: `gemini-3.8-flash` (substituível via `GEMINI_MODEL`).

## 1. Configuração única (Gabriel / admin)

Faça isto **uma vez**. Não cole a chave no chat do Cursor, em issues nem no jogo.

### A) Obter a chave Gemini

1. Abra [Google AI Studio](https://aistudio.google.com/).
2. Entre com a conta Google.
3. **Get API key** → crie/escolha um projeto → copie a chave.

### B) Vercel — segredo do proxy (obrigatório)

O repo já tem `api/assistente.js` + `vercel.json`.

1. [vercel.com](https://vercel.com) → **Add New** → **Project** → importe `gvs-fut-manager` (ou abra o projeto já ligado).
2. **Settings** → **Environment Variables**.
3. Adicione:
   - **Name:** `GEMINI_API_KEY`
   - **Value:** a chave (cole só no dashboard da Vercel)
   - **Environments:** Production (e Preview se quiser)
4. Opcional: `GEMINI_MODEL` = `gemini-3.8-flash` (já é o padrão no código).
5. **Deployments** → **Redeploy** o último deploy (ou faça um push em `main`).

No host Vercel o cliente chama `/api/assistente` no mesmo domínio — sem chave no browser.

### C) GitHub Pages → apontar para o proxy Vercel

Pages é estático e **não** guarda segredos. O build precisa da URL pública do proxy:

1. Depois do deploy Vercel, copie a URL do API, ex.:  
   `https://SEU-PROJETO.vercel.app/api/assistente`
2. No GitHub: repo → **Settings** → **Secrets and variables** → **Actions** → aba **Variables** → **New repository variable**
   - **Name:** `VITE_ASSISTENTE_API_URL`
   - **Value:** `https://SEU-PROJETO.vercel.app/api/assistente`
3. Rode de novo o workflow **Deploy site** (push em `main` ou **Actions** → **Run workflow**).

O workflow injeta `VITE_ASSISTENTE_API_URL` no `npm run build`. O site em Pages continua a UI; as perguntas vão ao proxy.

### Alternativa: Cloudflare Worker

```bash
cd workers/assistente
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

Use a URL do Worker em `VITE_ASSISTENTE_API_URL` (mesmo variable do Pages).

## 2. Desenvolvimento local

Copie `env.example` → `.env` na raiz:

```
GEMINI_API_KEY=sua-chave-aqui
# opcional:
# GEMINI_MODEL=gemini-3.8-flash
```

`npm run dev` — o plugin Vite expõe `GET/POST /api/assistente` com a chave só no servidor.

Fallback opcional **só em `import.meta.env.DEV`**: campo colapsado “Fallback local” no painel (localStorage). Em produção/Pages esse campo **não aparece**.

## 3. Prioridade

1. Proxy com `GEMINI_API_KEY` (`npm run dev` / Vercel / Worker) — `GET /api/assistente` → `configured: true`.
2. Só em dev: chave local no painel (se existir).
3. Senão: “Assistente indisponível” pedindo ao admin para configurar o segredo na Vercel.

## 4. O que o assistente responde

Só regras/mecânicas/UI do Mestre Mou, em português (BR). Base em `server/assistente/conhecimento.mjs`.

## 5. Arquivos

- UI: `src/ui/components/AssistenteAjuda.tsx`
- Cliente: `src/assistente/assistenteApi.ts`
- Proxy compartilhado: `server/assistente/geminiAssistente.mjs`
- Vercel: `api/assistente.js`
- Worker: `workers/assistente/`
- Dev middleware: `src/vite-plugin-assistente.ts`
