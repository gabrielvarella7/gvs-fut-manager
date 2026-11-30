import { sortearNomesAmadores } from '../data/clubesAmadores';
import { LISTA_ESQUEMAS } from '../data/esquemasTaticos';
import { gerarAtributosNovos, overallDeAtributos } from './atributosJogador';
import { gerarGeneticaAtleta } from './genetica';
import { SLOTS_PLANTEL_30, statusEscalacaoPorSlot } from './plantelEstrutura';
import type { Jogador } from '../types/schema';
import type { TimeFicticio, JogoTorneio, DesempenhoTorneio } from './types';
import { criarRng } from '../engine/matchEngine';
import {
  gerarDataNascimento,
  gerarIdentidadeJogadorFicticio,
} from '../utils/playerNameGenerator';

/** IDs do torneio amador (evitam colisão com partidas do Brasileirão, que começam em 1). */
export const ID_TORNEIO_AMADOR_BASE = 9000;

export function idPartidaTorneio(rodada: 1 | 2 | 3): number {
  return ID_TORNEIO_AMADOR_BASE + rodada;
}

/** Saves antigos usavam id 1–3; migra sem perder placares. */
export function migrarIdsTorneioAmador(jogos: JogoTorneio[]): JogoTorneio[] {
  if (jogos.length === 0) return jogos;
  const maxId = Math.max(...jogos.map((j) => j.id));
  if (maxId >= ID_TORNEIO_AMADOR_BASE) return jogos;
  return jogos.map((j) => ({ ...j, id: idPartidaTorneio(j.rodada) }));
}

export function proximoJogoTorneioAmador(jogos: JogoTorneio[]): JogoTorneio | null {
  return (
    [...jogos]
      .filter((j) => j.ehDoUsuario && !j.finalizado)
      .sort((a, b) => a.rodada - b.rodada)[0] ?? null
  );
}

/** 11 titulares + 11 reservas + 8 fora da lista (= 30). */
const SQUAD = SLOTS_PLANTEL_30;

export function gerarTimesFicticios(seed: number, qtd = 8): TimeFicticio[] {
  const rnd = criarRng(seed);
  const nomes = sortearNomesAmadores(seed, qtd);
  const nomesEmUso = new Set<string>();
  const times: TimeFicticio[] = [];

  for (let i = 0; i < qtd; i++) {
    const nome = nomes[i] ?? `Clube Amador ${i + 1}`;
    const forca = 58 + Math.floor(rnd() * 14);
    const id = `FIC_${String(i + 1).padStart(2, '0')}`;
    const jogadores: Jogador[] = [];
    let pid = 5000 + i * 100;

    SQUAD.forEach((pos, idx) => {
      pid += 1;
      const base = forca + (rnd() - 0.5) * 16;
      const idade = 20 + Math.floor(rnd() * 12);
      const atributos = gerarAtributosNovos(pos, base, pid, idade, rnd);
      const overall = overallDeAtributos(pos, atributos);
      const identidade = gerarIdentidadeJogadorFicticio(nomesEmUso, rnd);
      jogadores.push({
        id: pid,
        time_id: id,
        nome: identidade.nomeConhecido,
        nome_completo: identidade.nomeCompleto,
        idade,
        data_nascimento: gerarDataNascimento({ idade, seed: pid }),
        posicao: pos,
        atributos,
        overall,
        energia: 100,
        status_escalacao: statusEscalacaoPorSlot(idx),
        valor_mercado: overall * overall * 800,
        salario_mensal: Math.round(overall * 450 + rnd() * 2000),
        nacionalidade: 'Brasil',
        genetica: gerarGeneticaAtleta({ id: pid, idade, overall, rnd }),
      });
    });

    times.push({
      id,
      nome,
      forca,
      esquema: LISTA_ESQUEMAS[Math.floor(rnd() * LISTA_ESQUEMAS.length)],
      jogadores,
    });
  }

  return times;
}

export function montarCalendarioUsuario(
  timeUsuarioId: string,
  adversarios: string[],
  seed?: number,
): JogoTorneio[] {
  const lista = adversarios.filter((id) => id !== timeUsuarioId);
  const rnd = criarRng(seed ?? Date.now());
  const embaralhados = [...lista];
  for (let i = embaralhados.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [embaralhados[i], embaralhados[j]] = [embaralhados[j], embaralhados[i]];
  }
  const oponentes = embaralhados.slice(0, 3);
  return oponentes.map((visitanteId, i) => ({
    id: idPartidaTorneio((i + 1) as 1 | 2 | 3),
    rodada: (i + 1) as 1 | 2 | 3,
    mandanteId: timeUsuarioId,
    visitanteId,
    finalizado: false,
    ehDoUsuario: true,
  }));
}

export function calcularDesempenho(jogos: JogoTorneio[], timeUsuarioId: string): DesempenhoTorneio {
  let pontos = 0;
  let vitorias = 0;
  let empates = 0;
  let derrotas = 0;
  let golsPro = 0;
  let golsContra = 0;

  for (const j of jogos.filter((x) => x.finalizado && x.ehDoUsuario)) {
    const casa = j.mandanteId === timeUsuarioId;
    const gp = casa ? (j.golsMandante ?? 0) : (j.golsVisitante ?? 0);
    const gc = casa ? (j.golsVisitante ?? 0) : (j.golsMandante ?? 0);
    golsPro += gp;
    golsContra += gc;
    if (gp > gc) {
      vitorias += 1;
      pontos += 3;
    } else if (gp === gc) {
      empates += 1;
      pontos += 1;
    } else {
      derrotas += 1;
    }
  }

  const nota =
    pontos * 2 + vitorias * 1.5 + (golsPro - golsContra) * 0.4 + (empates > 0 ? 0.5 : 0);

  return { pontos, vitorias, empates, derrotas, golsPro, golsContra, nota };
}

const FRASES_PITCH_TORNEIO = [
  (nome: string) =>
    `Diretoria do ${nome} impressionada com seu torneio. Proposta de contrato.`,
  (nome: string) =>
    `O ${nome} vê potencial e oferece chance no elenco.`,
  (nome: string) =>
    `O ${nome} busca técnico para projeto de médio prazo.`,
  (nome: string) =>
    `No ${nome} acreditam que o seu torneio amador mostra fome de trabalho — querem você no banco.`,
  (nome: string) =>
    `A diretoria do ${nome} precisa de um técnico jovem para reorganizar o vestiário. Você entrou na mira.`,
];

/** Frases de pitch para propostas ao pular o torneio (sempre renovadas). */
export const FRASES_PITCH_PULAR = [
  (nome: string) =>
    `Temos pouco dinheiro e achamos que você fará um bom trabalho no ${nome}.`,
  (nome: string) =>
    `Acreditamos que você alcançará nosso objetivo de se salvar da Série B no ${nome}.`,
  (nome: string) =>
    `Temos um elenco jovem e precisamos de um treinador jovem no ${nome}.`,
  (nome: string) =>
    `O ${nome} é um dos clubes mais modestos da Série A e oferece chance a um técnico iniciante sem passar pelo torneio amador.`,
  (nome: string) =>
    `No ${nome} a verba é curta, mas a diretoria confia que um técnico sem vitórias fáceis pode mudar o clima.`,
  (nome: string) =>
    `O projeto do ${nome} é sobreviver primeiro: buscamos alguém com fome, não com currículo milionário.`,
  (nome: string) =>
    `A base do ${nome} produz, o profissional ainda não. Queremos um técnico que confie nos jovens.`,
  (nome: string) =>
    `Poucos querem o banco do ${nome} agora. Nós queremos alguém que aceite o desafio de baixo para cima.`,
  (nome: string) =>
    `No ${nome} não há estrelas — há camisas. Acreditamos que você encaixa nesse perfil.`,
  (nome: string) =>
    `A meta do ${nome} é clara: pontos, suor e evitar o Z4. A proposta é honesta.`,
];

function escolherFrasePitch(
  frases: ((nome: string) => string)[],
  nome: string,
  rnd: () => number,
  usadas: Set<number>,
): string {
  const livres = frases.map((_, i) => i).filter((i) => !usadas.has(i));
  const pool = livres.length > 0 ? livres : frases.map((_, i) => i);
  const idx = pool[Math.floor(rnd() * pool.length)]!;
  usadas.add(idx);
  return frases[idx]!(nome);
}

function embaralhar<T>(arr: T[], rnd: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

export function gerarPropostas(
  desempenho: DesempenhoTorneio,
  timesReais: { id: string; nome: string; forca_geral: number }[],
  rnd: () => number = Math.random,
): import('./types').PropostaClube[] {
  const ordenados = [...timesReais].sort((a, b) => b.forca_geral - a.forca_geral);
  const maxNota = 12;
  const ratio = Math.min(1, desempenho.nota / maxNota);

  let inicio = Math.floor((1 - ratio) * (ordenados.length - 4));
  inicio = Math.max(0, Math.min(inicio, ordenados.length - 3));
  const faixa = ordenados.slice(inicio, inicio + 4);
  const usadas = new Set<number>();

  return faixa.map((t) => ({
    timeId: t.id,
    timeNome: t.nome,
    forca: t.forca_geral,
    mensagem: escolherFrasePitch(FRASES_PITCH_TORNEIO, t.nome, rnd, usadas),
  }));
}

/**
 * Propostas só dos clubes mais fracos — carreira sem torneio inicial.
 * Quantidade e quais clubes (sempre no pool dos piores) variam a cada pulo;
 * frases de pitch também são aleatórias.
 */
export function gerarPropostasPioresTimes(
  timesReais: { id: string; nome: string; forca_geral: number }[],
  quantidadeMax = 4,
  rnd: () => number = Math.random,
): import('./types').PropostaClube[] {
  if (timesReais.length === 0) return [];
  const ordenados = [...timesReais].sort((a, b) => a.forca_geral - b.forca_geral);
  const tamanhoPool = Math.min(Math.max(quantidadeMax + 4, 6), ordenados.length);
  const pool = ordenados.slice(0, tamanhoPool);
  const qMin = Math.min(2, pool.length);
  const qMax = Math.min(quantidadeMax, pool.length);
  const quantidade =
    qMin >= qMax ? qMax : qMin + Math.floor(rnd() * (qMax - qMin + 1));
  const escolhidos = embaralhar(pool, rnd).slice(0, quantidade);
  const usadas = new Set<number>();
  return escolhidos.map((t) => ({
    timeId: t.id,
    timeNome: t.nome,
    forca: t.forca_geral,
    mensagem: escolherFrasePitch(FRASES_PITCH_PULAR, t.nome, rnd, usadas),
  }));
}

export function getTimeFicticio(
  times: TimeFicticio[],
  id: string,
): TimeFicticio | undefined {
  return times.find((t) => t.id === id);
}
