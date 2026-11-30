/**
 * Smoke: identidade Mestre Mou v1 — nunca "Atleta MEI 26",
 * 90% 2 sobrenomes, vulgo 70/30, apelidos bank, aniversário.
 */
import assert from 'node:assert/strict';
import {
  aplicarAniversariosDoDia,
  ehAniversarioHoje,
  gerarDataNascimento,
  gerarIdentidadeJogadorFicticio,
  garantirIdentidadeJogador,
} from '../src/utils/playerNameGenerator.ts';
import { APELIDOS_FUTEBOL } from '../src/data/apelidosFutebol.ts';
import { completarElencoEstrutura30 } from '../src/career/plantelEstrutura.ts';

assert.equal(APELIDOS_FUTEBOL.length, 300, 'banco de apelidos deve ter ~300');

const usados = new Set();
let doisSob = 0;
let outrosSob = 0;
let vulgoPadrao = 0;
const amostras = [];

for (let i = 0; i < 500; i++) {
  const id = gerarIdentidadeJogadorFicticio(usados);
  amostras.push(id);
  assert.doesNotMatch(id.nomeConhecido, /atleta\s+(gol|zag|lat|vol|mei|ata)\s+\d+/i);
  assert.doesNotMatch(id.nomeCompleto, /atleta\s+/i);
  const partes = id.nomeCompleto.split(/\s+/);
  const nSob = partes.length - 1;
  if (nSob === 2) doisSob += 1;
  else {
    assert.ok([1, 3, 4, 5].includes(nSob), `sobrenomes inválidos: ${id.nomeCompleto}`);
    outrosSob += 1;
  }
  const primeiro = id.primeiroNome;
  const sob1 = id.sobrenomes[0];
  if (id.nomeConhecido === `${primeiro} ${sob1}`) vulgoPadrao += 1;
}

const pctDois = doisSob / 500;
assert.ok(pctDois > 0.82 && pctDois < 0.96, `90% 2 sobrenomes: got ${pctDois}`);
const pctVulgo = vulgoPadrao / 500;
assert.ok(pctVulgo > 0.58 && pctVulgo < 0.82, `70% vulgo padrão: got ${pctVulgo}`);

const placeholder = garantirIdentidadeJogador({
  id: 99901,
  nome: 'Atleta MEI 26',
  idade: 22,
});
assert.doesNotMatch(placeholder.nome, /^Atleta\b/i);
assert.ok(placeholder.nome_completo && placeholder.nome_completo.split(/\s+/).length >= 2);
assert.ok(placeholder.data_nascimento);

const nasc = gerarDataNascimento({ idade: 24, dataRefISO: '2026-06-15', seed: 42 });
assert.match(nasc, /^\d{4}-\d{2}-\d{2}$/);
assert.equal(ehAniversarioHoje(nasc, `2026-${nasc.slice(5)}`), true);

const aged = aplicarAniversariosDoDia(
  [{ id: 1, nome: 'Teste', idade: 20, data_nascimento: '2006-04-12' }],
  '2026-04-12',
);
assert.equal(aged.lista[0].idade, 21);
assert.equal(aged.aniversariantes.length, 1);

const elenco = completarElencoEstrutura30(
  [
    {
      id: 1,
      time_id: 't1',
      nome: 'Só Um',
      idade: 25,
      posicao: 'MEI',
      atributos: {
        tecnicos: {
          dominio: 10,
          passe: 10,
          chute: 10,
          cabeceio: 10,
          drible: 10,
          lancamentos: 10,
          bola_parada: 10,
        },
        mentais: {
          leitura_jogo: 10,
          cobertura: 10,
          criatividade: 10,
          agressividade: 10,
          lideranca: 10,
          pressao: 10,
        },
        fisicos: { fora_por_lesao: 10, velocidade: 10, forca: 10 },
      },
      overall: 65,
      energia: 100,
      status_escalacao: 'TITULAR',
    },
  ],
  [{ id: 't1', forca_geral: 70 }],
);
assert.ok(elenco.length >= 30);
for (const j of elenco) {
  assert.doesNotMatch(j.nome, /^Atleta\b/i);
}

console.log('smoke-player-names OK', {
  apelidos: APELIDOS_FUTEBOL.length,
  pctDoisSobrenomes: Number(pctDois.toFixed(3)),
  pctVulgoPadrao: Number(pctVulgo.toFixed(3)),
  amostra: amostras[0],
});
