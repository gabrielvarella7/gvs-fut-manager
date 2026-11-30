/**
 * Smoke: marcadores de notícia não aninham / não vazam na UI.
 * Run: npx --yes tsx scripts/smoke-noticias-markup.mjs
 */
import assert from 'node:assert/strict';
import {
  formatarNomeNoticia,
  linkificarNomesConhecidos,
  marcarClube,
  marcarJogador,
  textoSemMarcadores,
  tokenizarNoticia,
} from '../src/career/noticiasMarkup.ts';

assert.equal(formatarNomeNoticia('eds'), 'Eds');
assert.equal(formatarNomeNoticia('  jORGE  silva '), 'Jorge Silva');

const entidadesClube = [
  { tipo: 'clube', id: 'REM', nome: 'Clube do Remo' },
  { tipo: 'clube', id: 'REM', nome: 'REM' },
];

const contratPlain =
  'Eds é o novo técnico do Clube do Remo. Torcida e diretoria esperam evolução.';
const linkificado = linkificarNomesConhecidos(contratPlain, entidadesClube);
assert.equal(
  linkificado,
  `Eds é o novo técnico do ${marcarClube('REM', 'Clube do Remo')}. Torcida e diretoria esperam evolução.`,
  `sigla REM não deve aninhar dentro do marcador: ${linkificado}`,
);
assert.ok(!/⟦c:⟦c:/.test(linkificado), 'sem marcador aninhado');

const toksContrat = tokenizarNoticia(contratPlain, entidadesClube);
assert.deepEqual(
  toksContrat.filter((t) => t.tipo !== 'texto'),
  [{ tipo: 'clube', id: 'REM', nome: 'Clube do Remo' }],
);
assert.ok(
  toksContrat.every((t) => t.tipo !== 'texto' || !/[⟦⟧]|c:REM\|/.test(t.valor)),
  'nenhum vazamento de markup no texto',
);

const entidadesJog = [
  { tipo: 'jogador', id: 189, nome: 'Jorginho Barros' },
  { tipo: 'jogador', id: 999, nome: 'Barros' },
  { tipo: 'jogador', id: 192, nome: 'Gerson Couto' },
  { tipo: 'jogador', id: 998, nome: 'Gerson' },
];
const safraPlain =
  'O diretor apresentou: Jorginho Barros (ZAG); Gerson Couto (LAT).';
const safraLink = linkificarNomesConhecidos(safraPlain, entidadesJog);
assert.equal(
  safraLink,
  `O diretor apresentou: ${marcarJogador(189, 'Jorginho Barros')} (ZAG); ${marcarJogador(192, 'Gerson Couto')} (LAT).`,
);
const toksSafra = tokenizarNoticia(safraPlain, entidadesJog);
assert.equal(toksSafra.filter((t) => t.tipo === 'jogador').length, 2);
assert.ok(
  toksSafra.every((t) => t.tipo !== 'texto' || !/⟦|⟧|j:\d+\|/.test(t.valor)),
  'safra sem vazamento',
);

const safraJaMarcada = `Safra: ${marcarJogador(189, 'Jorginho Barros')}; ${marcarJogador(192, 'Gerson Couto')}.`;
const toksMarcada = tokenizarNoticia(safraJaMarcada, entidadesJog);
assert.equal(toksMarcada.filter((t) => t.tipo === 'jogador').length, 2);
assert.ok(
  toksMarcada.every((t) => t.tipo !== 'texto' || !/⟦|⟧/.test(t.valor)),
);

const contratGerada = `${formatarNomeNoticia('eds')} é o novo técnico do ${marcarClube('REM', 'Clube do Remo')}.`;
assert.equal(textoSemMarcadores(contratGerada), 'Eds é o novo técnico do Clube do Remo.');
const toksGerada = tokenizarNoticia(contratGerada, entidadesClube);
assert.deepEqual(
  toksGerada.filter((t) => t.tipo === 'clube'),
  [{ tipo: 'clube', id: 'REM', nome: 'Clube do Remo' }],
);

console.log('smoke-noticias-markup: ok');
