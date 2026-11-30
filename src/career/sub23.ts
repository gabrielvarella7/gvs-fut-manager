import { criarRng } from '../engine/matchEngine';
import {
  gerarDataNascimento,
  gerarIdentidadeJogadorFicticio,
} from '../utils/playerNameGenerator';
import type {
  AtletaSub23,
  OfertaDispensa,
  ResultadoDispensa,
} from '../types/aspirantesS23';
import {
  MSG_PLANTEL_CHEIO_SUBIR,
  TAMANHO_ELENCO_SUB23,
  TETO_PLANTEL_PRO_SUB23,
} from '../types/aspirantesS23';
import type { Jogador, Posicao, Time } from '../types/schema';
import type { FinancasClube } from '../types/schema';
import type { FocoCategoriaBase, TierCategoriaBase } from '../types/mundoClube';
import {
  calibrarAtributosParaOverall,
  gerarAtributosNovos,
  overallDeAtributos,
} from './atributosJogador';
import { gerarGeneticaBase, POSICOES_TODAS } from './genetica';
import {
  clampOvrInicialBase,
  criarContratoPrimeiroProfissional,
  plantelProfissionalCount,
  rotuloTierBase,
  sortearOvrInicialBase,
} from './youthAcademy';
import { nivelDiretorBase } from './staffEfeitos';
import type { EstadoMundoClube } from '../types/mundoClube';
import type { NoticiaCarreira } from './types';
import type { EstadoAspirantesS23 } from '../types/aspirantesS23';

/** Faixa etária Sub-23 (aspirantes). */
const IDADE_MIN = 19;
const IDADE_MAX = 23;

/** Tetos de potencial por tier — OVR inicial segue a pirâmide compartilhada da base. */
const TIER_TETO: Record<TierCategoriaBase, { tetoMin: number; tetoMax: number }> = {
  FRACO: { tetoMin: 63, tetoMax: 68 },
  MEDIO: { tetoMin: 70, tetoMax: 76 },
  BOM: { tetoMin: 78, tetoMax: 85 },
  CRAQUE: { tetoMin: 86, tetoMax: 94 },
};

function randInt(rnd: () => number, min: number, max: number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return lo + Math.floor(rnd() * (hi - lo + 1));
}

function pesosTier(qualidade: number, diretor: number): Record<TierCategoriaBase, number> {
  if (qualidade >= 16 && diretor >= 18) {
    return { FRACO: 18, MEDIO: 33, BOM: 34, CRAQUE: 15 };
  }
  return { FRACO: 42, MEDIO: 35, BOM: 18, CRAQUE: 5 };
}

function sortearTier(
  pesos: Record<TierCategoriaBase, number>,
  rnd: () => number,
): TierCategoriaBase {
  const total = pesos.FRACO + pesos.MEDIO + pesos.BOM + pesos.CRAQUE;
  let r = rnd() * total;
  for (const t of ['FRACO', 'MEDIO', 'BOM', 'CRAQUE'] as TierCategoriaBase[]) {
    r -= pesos[t];
    if (r <= 0) return t;
  }
  return 'MEDIO';
}

/** Distribuição tipada de 22: 2 GOL, 4 ZAG, 4 LAT, 3 VOL, 5 MEI, 4 ATA. */
const SLOT_POSICOES: Posicao[] = [
  'GOL',
  'GOL',
  'ZAG',
  'ZAG',
  'ZAG',
  'ZAG',
  'LAT',
  'LAT',
  'LAT',
  'LAT',
  'VOL',
  'VOL',
  'VOL',
  'MEI',
  'MEI',
  'MEI',
  'MEI',
  'MEI',
  'ATA',
  'ATA',
  'ATA',
  'ATA',
];

export function proximoIdGlobal(
  jogadores: Jogador[],
  aspirantes: EstadoAspirantesS23 | null | undefined,
): number {
  let max = jogadores.reduce((m, j) => Math.max(m, j.id), 0);
  if (aspirantes) {
    for (const elenco of Object.values(aspirantes.elencos)) {
      for (const a of elenco) max = Math.max(max, a.id);
    }
  }
  return max + 1;
}

function aplicarBonusAtributosSub23(
  atributos: ReturnType<typeof gerarAtributosNovos>,
  bonus: number,
  rnd: () => number,
): ReturnType<typeof gerarAtributosNovos> {
  if (bonus <= 0) return atributos;
  const clone = {
    tecnicos: { ...atributos.tecnicos },
    mentais: { ...atributos.mentais },
    fisicos: { ...atributos.fisicos },
  };
  const grupos = ['tecnicos', 'mentais', 'fisicos'] as const;
  for (let i = 0; i < bonus; i++) {
    const g = grupos[i % grupos.length]!;
    const reg = clone[g] as unknown as Record<string, number>;
    const keys = Object.keys(reg);
    const k = keys[Math.floor(rnd() * keys.length)]!;
    reg[k] = Math.min(20, (reg[k] ?? 10) + 1);
  }
  return clone;
}

export function gerarAtletaSub23(params: {
  id: number;
  timeId: string;
  nome: string;
  nome_completo?: string;
  data_nascimento?: string;
  posicao: Posicao;
  qualidade: number;
  diretor: number;
  rodada: number;
  seed: number;
  rnd: () => number;
  /** @deprecated OVR inicial usa pirâmide da base; plantel não ancora mais. */
  elencoPro?: ReadonlyArray<{ overall: number }>;
}): AtletaSub23 {
  const { id, timeId, nome, nome_completo, data_nascimento, posicao, qualidade, diretor, rodada, rnd } =
    params;
  void params.elencoPro;
  const tier = sortearTier(pesosTier(qualidade, diretor), rnd);
  const tetoRange = TIER_TETO[tier];
  const idade = randInt(rnd, IDADE_MIN, IDADE_MAX);

  const roll = rnd();
  const precoceEstagnado = roll < 0.18 && (tier === 'BOM' || tier === 'MEDIO' || tier === 'CRAQUE');
  const diamanteBruto =
    !precoceEstagnado && roll >= 0.18 && roll < 0.32 && (tier === 'FRACO' || tier === 'MEDIO');

  // OVR inicial: pirâmide 60/25/10/4/1 — potencial (tier/teto) independente
  const ovrAlvo = sortearOvrInicialBase(rnd);

  let tetoAlvo = randInt(rnd, tetoRange.tetoMin, tetoRange.tetoMax);
  if (precoceEstagnado) {
    tetoAlvo = Math.min(tetoAlvo, ovrAlvo + randInt(rnd, 1, 3));
  }
  if (diamanteBruto) {
    tetoAlvo = Math.min(94, Math.max(tetoAlvo, ovrAlvo + randInt(rnd, 14, 20)));
  }

  const bonus = qualidade >= 16 && diretor >= 18 ? randInt(rnd, 3, 5) : 0;
  let atributos = gerarAtributosNovos(posicao, ovrAlvo, id, idade, rnd);
  atributos = aplicarBonusAtributosSub23(atributos, bonus, rnd);
  const ovrFinal = clampOvrInicialBase(ovrAlvo);
  atributos = calibrarAtributosParaOverall(posicao, atributos, ovrFinal);
  let overall = clampOvrInicialBase(overallDeAtributos(posicao, atributos));
  if (overall !== ovrFinal) {
    atributos = calibrarAtributosParaOverall(posicao, atributos, ovrFinal);
    overall = ovrFinal;
  }

  const potencialOvr = Math.max(overall + 1, tetoAlvo);
  const genetica = gerarGeneticaBase({
    overall,
    potencialOvr,
    idade,
    precoceEstagnado,
    diamanteBruto,
    bonusAttrs: bonus,
    seed: params.seed,
    rnd,
  });

  return {
    id,
    time_id: timeId,
    nome,
    nome_completo,
    idade,
    data_nascimento:
      data_nascimento ?? gerarDataNascimento({ idade, seed: id ^ params.seed }),
    posicao,
    atributos,
    overall,
    potencialOvr: genetica.potencial_maximo,
    tier,
    precoceEstagnado,
    diamanteBruto,
    genetica,
    entradaRodada: rodada,
  };
}

export function gerarElencoSub23Clube(params: {
  time: Time;
  qualidade: number;
  diretor: number;
  seed: number;
  idInicio: number;
  rodada?: number;
  /** @deprecated Ignorado — OVR inicial usa pirâmide da base. */
  elencoPro?: ReadonlyArray<{ overall: number }>;
}): { elenco: AtletaSub23[]; proximoId: number } {
  const rnd = criarRng(params.seed);
  const nomesEmUso = new Set<string>();
  void params.elencoPro;
  const elenco: AtletaSub23[] = [];
  let id = params.idInicio;
  for (let i = 0; i < TAMANHO_ELENCO_SUB23; i++) {
    const pos = SLOT_POSICOES[i] ?? POSICOES_TODAS[i % POSICOES_TODAS.length]!;
    const identidade = gerarIdentidadeJogadorFicticio(nomesEmUso, rnd);
    const atleta = gerarAtletaSub23({
      id,
      timeId: params.time.id,
      nome: identidade.nomeConhecido,
      nome_completo: identidade.nomeCompleto,
      posicao: pos,
      qualidade: params.qualidade,
      diretor: params.diretor,
      rodada: params.rodada ?? 0,
      seed: params.seed + i * 17,
      rnd,
    });
    elenco.push(atleta);
    id += 1;
  }
  return { elenco, proximoId: id };
}

export function forcaElencoSub23(elenco: AtletaSub23[]): number {
  if (elenco.length === 0) return 50;
  const top11 = [...elenco].sort((a, b) => b.overall - a.overall).slice(0, 11);
  return top11.reduce((s, a) => s + a.overall, 0) / top11.length;
}

export function atletaSub23ParaProfissional(
  atleta: AtletaSub23,
  rodada: number,
  rnd: () => number,
  foco: FocoCategoriaBase = 'EQUILIBRADO',
): Jogador {
  const { valor_mercado, contrato, salario_mensal } = criarContratoPrimeiroProfissional(
    atleta.overall,
    atleta.idade,
    atleta.posicao,
    atleta.id,
    rnd,
  );
  return {
    id: atleta.id,
    time_id: atleta.time_id,
    nome: atleta.nome,
    nome_completo: atleta.nome_completo,
    idade: atleta.idade,
    data_nascimento:
      atleta.data_nascimento ??
      gerarDataNascimento({ idade: atleta.idade, seed: atleta.id }),
    posicao: atleta.posicao,
    atributos: atleta.atributos,
    overall: atleta.overall,
    energia: 100,
    status_escalacao: 'NAO_RELACIONADO',
    valor_mercado: Math.round(valor_mercado * 0.98),
    salario_mensal,
    nacionalidade: 'Brasil',
    contrato,
    genetica: atleta.genetica,
    formacaoBase: {
      foco,
      promovidoRodada: rodada,
      potencialOvr: atleta.potencialOvr,
      tier: atleta.tier,
      precoceEstagnado: atleta.precoceEstagnado,
      diamanteBruto: atleta.diamanteBruto,
      minutosProfissional: 0,
      rodadasBancoSeguidas: 0,
      bonsJogosSeguidos: 0,
      pressaoEmpresario: false,
      criaDaCasa: true,
    },
    suscetibilidade: {
      indice: 35,
      camada: 'RELUTANTE',
      motivo_principal: 'Promovido do Sub-23 — Brasileirão Sub23.',
    },
  };
}

export function promoverSub23ParaPro(params: {
  atletaId: number;
  clubeId: string;
  jogadores: Jogador[];
  aspirantes: EstadoAspirantesS23;
  mundo: EstadoMundoClube | null;
  rodada: number;
  seed: number;
}): {
  ok: boolean;
  motivo?: string;
  jogadores: Jogador[];
  aspirantes: EstadoAspirantesS23;
  noticias: NoticiaCarreira[];
  promovido?: Jogador;
} {
  const elenco = [...(params.aspirantes.elencos[params.clubeId] ?? [])];
  const idx = elenco.findIndex((a) => a.id === params.atletaId);
  if (idx < 0) {
    return {
      ok: false,
      motivo: 'Atleta não encontrado no Sub-23.',
      jogadores: params.jogadores,
      aspirantes: params.aspirantes,
      noticias: [],
    };
  }

  const plantel = plantelProfissionalCount(params.jogadores, params.clubeId);
  if (plantel >= TETO_PLANTEL_PRO_SUB23) {
    return {
      ok: false,
      motivo: MSG_PLANTEL_CHEIO_SUBIR,
      jogadores: params.jogadores,
      aspirantes: params.aspirantes,
      noticias: [],
    };
  }

  const rnd = criarRng(params.seed ^ params.atletaId);
  const atleta = elenco[idx]!;
  elenco.splice(idx, 1);

  const foco = params.mundo?.base.foco ?? 'EQUILIBRADO';
  const promovido = atletaSub23ParaProfissional(atleta, params.rodada, rnd, foco);

  // Reposição: novo atleta na mesma posição para manter 22.
  const diretor = nivelDiretorBase(params.mundo);
  const qualidade = params.mundo?.base.qualidade ?? 12;
  const novoId = proximoIdGlobal([...params.jogadores, promovido], {
    ...params.aspirantes,
    elencos: { ...params.aspirantes.elencos, [params.clubeId]: elenco },
  });
  const nomesEmUso = new Set([
    ...params.jogadores.map((j) => j.nome),
    ...elenco.map((j) => j.nome),
    promovido.nome,
  ]);
  const identidade = gerarIdentidadeJogadorFicticio(nomesEmUso, rnd);
  const elencoPro = params.jogadores.filter((j) => j.time_id === params.clubeId);
  const reposicao = gerarAtletaSub23({
    id: novoId,
    timeId: params.clubeId,
    nome: identidade.nomeConhecido,
    nome_completo: identidade.nomeCompleto,
    posicao: atleta.posicao,
    qualidade,
    diretor,
    rodada: params.rodada,
    seed: params.seed + novoId,
    rnd,
    elencoPro,
  });
  elenco.push(reposicao);

  const noticias: NoticiaCarreira[] = [
    {
      id: `sub23_promo_${atleta.id}_${params.rodada}`,
      data: new Date().toISOString(),
      titulo: 'Subida ao profissional',
      texto: `${atleta.nome} (${atleta.posicao}, OVR ${atleta.overall}, ${rotuloTierBase(atleta.tier)}) sobe do Sub-23. 1º contrato assinado. ${reposicao.nome} entra no lugar no Brasileirão Sub23.`,
    },
  ];

  return {
    ok: true,
    jogadores: [...params.jogadores, promovido],
    aspirantes: {
      ...params.aspirantes,
      elencos: { ...params.aspirantes.elencos, [params.clubeId]: elenco },
    },
    noticias,
    promovido,
  };
}

/** Calcula oferta de dispensa (acordo = 50% dos salários restantes). */
export function montarOfertaDispensa(j: Jogador): OfertaDispensa | null {
  if (!j.contrato) return null;
  const meses = Math.max(1, j.contrato.meses_restantes);
  const salario =
    j.contrato.salario_clt_mensal +
    j.contrato.direito_imagem_mensal;
  const valorIntegral = meses * salario;
  const valorAcordo = Math.round(valorIntegral * 0.5);
  return {
    jogadorId: j.id,
    mesesRestantes: meses,
    salarioMensal: salario,
    valorAcordo,
    valorIntegral,
    mensagem: `Acordo: R$ ${valorAcordo.toLocaleString('pt-BR')} (50% até o fim do contrato). Se recusar, a rescisão custa R$ ${valorIntegral.toLocaleString('pt-BR')}.`,
  };
}

/**
 * Tenta dispensa: jogador pode aceitar acordo (50%) ou recusar → clube paga 100%.
 * Chance de recusa sobe com OVR alto, idade baixa e multa residual.
 */
export function tentarDispensaProfissional(params: {
  jogadorId: number;
  jogadores: Jogador[];
  clubeId: string;
  financas: FinancasClube;
  rodada: number;
  mes: number;
  seed: number;
  /** Se true, força pagamento integral (após recusa). */
  forcarIntegral?: boolean;
}): {
  resultado: ResultadoDispensa;
  jogadores: Jogador[];
  financas: FinancasClube;
  noticias: NoticiaCarreira[];
} {
  const j = params.jogadores.find((x) => x.id === params.jogadorId && x.time_id === params.clubeId);
  if (!j) {
    return {
      resultado: { ok: false, motivo: 'Jogador não está no plantel.' },
      jogadores: params.jogadores,
      financas: params.financas,
      noticias: [],
    };
  }
  const oferta = montarOfertaDispensa(j);
  if (!oferta) {
    return {
      resultado: { ok: false, motivo: 'Jogador sem contrato válido.' },
      jogadores: params.jogadores,
      financas: params.financas,
      noticias: [],
    };
  }

  const rnd = criarRng(params.seed ^ j.id);
  let modo: 'ACORDO' | 'INTEGRAL' = 'ACORDO';
  if (!params.forcarIntegral) {
    // Chance de recusar o acordo (30–70%).
    const chanceRecusa =
      0.28 +
      Math.min(0.35, (j.overall - 60) / 80) +
      (j.idade <= 24 ? 0.12 : 0) +
      ((j.suscetibilidade?.camada === 'INTRANSFERIVEL' ||
        j.suscetibilidade?.camada === 'RELUTANTE') ?
        0.1
      : 0);
    if (rnd() < chanceRecusa) {
      return {
        resultado: {
          ok: false,
          motivo: `${j.nome} recusou o acordo de 50%. Para encerrar o contrato, pague o valor integral dos salários restantes.`,
          oferta,
        },
        jogadores: params.jogadores,
        financas: params.financas,
        noticias: [
          {
            id: `dispensa_recusa_${j.id}_${params.rodada}`,
            data: new Date().toISOString(),
            titulo: 'Dispensa recusada',
            texto: `${j.nome} não aceitou o acordo amigável. Rescisão integral: R$ ${oferta.valorIntegral.toLocaleString('pt-BR')}.`,
          },
        ],
      };
    }
  } else {
    modo = 'INTEGRAL';
  }

  const custo = modo === 'ACORDO' ? oferta.valorAcordo : oferta.valorIntegral;
  if (params.financas.saldo_caixa < custo) {
    return {
      resultado: {
        ok: false,
        motivo: `Caixa insuficiente (precisa R$ ${custo.toLocaleString('pt-BR')}).`,
        oferta,
      },
      jogadores: params.jogadores,
      financas: params.financas,
      noticias: [],
    };
  }

  const jogadores = params.jogadores.filter((x) => x.id !== j.id);
  const lancamento: FinancasClube['lancamentos'][number] = {
    time_id: params.clubeId,
    rodada: params.rodada,
    mes: params.mes,
    tipo: 'DESPESA',
    categoria: 'RESCISAO_CONTRATUAL',
    descricao:
      modo === 'ACORDO' ?
        `Dispensa acordo 50% — ${j.nome}`
      : `Dispensa rescisão integral — ${j.nome}`,
    valor: custo,
  };
  const financas: FinancasClube = {
    ...params.financas,
    saldo_caixa: params.financas.saldo_caixa - custo,
    lancamentos: [lancamento, ...params.financas.lancamentos].slice(0, 120),
  };

  const mensagem =
    modo === 'ACORDO' ?
      `${j.nome} aceitou o acordo e deixou o clube. Custo: R$ ${custo.toLocaleString('pt-BR')}.`
    : `${j.nome} foi dispensado com pagamento integral. Custo: R$ ${custo.toLocaleString('pt-BR')}.`;

  return {
    resultado: { ok: true, modo, custo, mensagem },
    jogadores,
    financas,
    noticias: [
      {
        id: `dispensa_ok_${j.id}_${params.rodada}`,
        data: new Date().toISOString(),
        titulo: 'Dispensa concluída',
        texto: mensagem,
      },
    ],
  };
}

/** Alinha constante do youth academy com o teto Sub-23 (30). */
export { TETO_PLANTEL_PRO_SUB23 as TETO_PLANTEL_PROFISSIONAL_EFETIVO };
