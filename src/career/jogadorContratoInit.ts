import { garantirAtributosJogador } from './atributosJogador';
import { garantirGeneticaJogador } from './genetica';
import { PositionRecalculator } from './positionRecalculator';
import type { Jogador } from '../types/schema';
import {
  calcularSuscetibilidadeJogador,
  calcularValorMercado,
  inicializarContratoPadrao,
  adaptarTimeMercado,
  type TimeMercado,
} from './mercadoTransferencias';
import type { Time } from '../types/schema';
import { garantirIdentidadeJogador } from '../utils/playerNameGenerator';

export function enriquecerJogadorComContrato(
  j: Jogador,
  nomesJaEmUso?: Set<string>,
): Jogador {
  const comIdentidade = garantirIdentidadeJogador(j, nomesJaEmUso);
  const comGenetica = garantirGeneticaJogador(garantirAtributosJogador(comIdentidade));
  let base: Jogador;
  if (comGenetica.contrato && comGenetica.suscetibilidade && comGenetica.valor_mercado) {
    base = comGenetica;
  } else {
    const { contrato } = inicializarContratoPadrao(
      comGenetica.overall,
      comGenetica.idade,
      comGenetica.posicao,
      comGenetica.id,
    );
    const salario = contrato.salario_clt_mensal + contrato.direito_imagem_mensal;
    const valor =
      comGenetica.valor_mercado ??
      calcularValorMercado(
        comGenetica.overall,
        comGenetica.idade,
        comGenetica.posicao,
        comGenetica,
      );
    base = {
      ...comGenetica,
      valor_mercado: valor,
      salario_mensal: salario,
      contrato: comGenetica.contrato ?? contrato,
      suscetibilidade: comGenetica.suscetibilidade ?? {
        indice: 45,
        camada: 'ABERTO_A_PROPOSTAS',
        motivo_principal: 'Avalia oportunidades de carreira.',
      },
    };
  }
  // Matriz atributo→posição (Gabriel) no load do elenco.
  return PositionRecalculator.recalcularPosicoesJogador(base);
}

export function enriquecerElenco(jogadores: Jogador[]): Jogador[] {
  const nomes = new Set<string>();
  // enriquecerJogadorComContrato já aplica PositionRecalculator + identidade.
  return jogadores.map((j) => enriquecerJogadorComContrato(j, nomes));
}

export function atualizarSuscetibilidadeElenco(
  jogadores: Jogador[],
  times: Time[],
  posicaoPorTime: (timeId: string) => number,
  financasUsuario: { salarios_atrasados: boolean } | null,
  clubeUsuarioId: string | null,
): Jogador[] {
  const timeMap = new Map(times.map((t) => [t.id, adaptarTimeMercado(t)]));
  return jogadores.map((j) => {
    if (!j.contrato) return enriquecerJogadorComContrato(j);
    const clube = j.time_id ? timeMap.get(j.time_id) ?? null : null;
    const pos = j.time_id ? posicaoPorTime(j.time_id) : 10;
    const atrasos =
      j.time_id === clubeUsuarioId ? (financasUsuario?.salarios_atrasados ?? false) : false;
    const sus = calcularSuscetibilidadeJogador(j, clube as TimeMercado | null, pos, atrasos);
    return { ...j, suscetibilidade: sus };
  });
}