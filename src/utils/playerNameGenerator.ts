import { APELIDOS_FUTEBOL } from '../data/apelidosFutebol';

const NOMES_BRASIL = [
  'Gabriel', 'Lucas', 'Matheus', 'Pedro', 'Guilherme', 'Gustavo', 'Rafael', 'Felipe',
  'Bruno', 'Eduardo', 'Rodrigo', 'Thiago', 'Leonardo', 'Daniel', 'Vinícius', 'Caio',
  'Henrique', 'Arthur', 'Bernardo', 'Heitor', 'Davi', 'Lorenzo', 'Théo', 'Samuel',
  'João', 'Enzo', 'Murilo', 'Lucca', 'Nicolas', 'Joaquim', 'Benício', 'Isaac',
  'Antônio', 'Miguel', 'Noah', 'Gael', 'Vitor', 'Igor', 'Diego', 'André',
  'Marcelo', 'Renato', 'Fábio', 'Leandro', 'Alexandre', 'Fernando', 'Ricardo', 'Paulo',
  'Carlos', 'Jorge', 'Luiz', 'Marcos', 'Sérgio', 'Márcio', 'Rogério', 'Adriano',
  'Anderson', 'Emerson', 'Robson', 'Wellington', 'Everton', 'Douglas', 'Jeferson', 'William',
  'Wesley', 'Jean', 'Jhonatan', 'Kauan', 'Kauã', 'Ryan', 'Ruan', 'Breno',
  'Otávio', 'Augusto', 'César', 'Raul', 'Hugo', 'Yuri', 'Ian', 'Nathan',
  'Érick', 'Danilo', 'Denílson', 'Edson', 'Gilberto', 'Humberto', 'Luciano', 'Maurício',
  'Natan', 'Patrick', 'Renan', 'Rômulo', 'Sandro', 'Tiago', 'Valdir', 'Wagner',
  'Wallace', 'Yago', 'Cássio', 'Ronaldo', 'Neymar', 'Kaká', 'Rivaldo', 'Bebeto',
  'Romário', 'Taffarel', 'Cafu', 'Roberto', 'Djalma', 'Gerson', 'Tostão', 'Pelé',
  'Zico', 'Sócrates', 'Falcão', 'Júnior', 'Careca', 'Müller', 'Bebeto', 'Dunga',
  'Aldair', 'Mazinho', 'Branco', 'Jorginho', 'Biro-Biro', 'Casagrande', 'Raí', 'Ceni',
];

const SOBRENOMES_BRASIL = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira',
  'Lima', 'Gomes', 'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Almeida', 'Lopes',
  'Soares', 'Fernandes', 'Vieira', 'Barbosa', 'Rocha', 'Dias', 'Nascimento', 'Andrade',
  'Moreira', 'Nunes', 'Marques', 'Machado', 'Mendes', 'Freitas', 'Cardoso', 'Ramos',
  'Gonçalves', 'Santana', 'Teixeira', 'Moura', 'Cavalcanti', 'Pinto', 'Correia', 'Araújo',
  'Melo', 'Castro', 'Campos', 'Bezerra', 'Duarte', 'Monteiro', 'Borges', 'Coelho',
  'Tavares', 'Viana', 'Nogueira', 'Aguiar', 'Farias', 'Cunha', 'Pires', 'Azevedo',
  'Siqueira', 'Batista', 'Fonseca', 'Guimarães', 'Miranda', 'Barros', 'Pinheiro', 'Reis',
  'Sales', 'Cruz', 'Macedo', 'Franco', 'Medeiros', 'Neves', 'Camargo', 'Vargas',
  'Brito', 'Leite', 'Rangel', 'Dantas', 'Guedes', 'Amaral', 'Pacheco', 'Lacerda',
  'Chaves', 'Peixoto', 'Coutinho', 'Paiva', 'Queiroz', 'Sampaio', 'Magalhães', 'Toledo',
  'Assis', 'Valente', 'Moraes', 'Couto', 'Galvão', 'Vasconcelos', 'Bueno', 'Xavier',
  'Brandão', 'Rezende', 'Varella', 'Silveira', 'Figueiredo', 'Cordeiro', 'Quaresma', 'Bento',
];

const PADRAO_PLACEHOLDER = /^(atleta|jogador|player|regen|aspirante|promessa|indicação)\b/i;

function sortear<T>(lista: readonly T[], rnd: () => number = Math.random): T {
  return lista[Math.floor(rnd() * lista.length)]!;
}

function hashSeed(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function criarRnd(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function quantidadeSobrenomes(rnd: () => number): number {
  if (rnd() < 0.9) return 2;
  return sortear([1, 3, 4, 5] as const, rnd);
}

function sortearSobrenomes(qtd: number, rnd: () => number): string[] {
  const out: string[] = [];
  let tentativas = 0;
  while (out.length < qtd && tentativas < 40) {
    tentativas += 1;
    const s = sortear(SOBRENOMES_BRASIL, rnd);
    if (!out.includes(s)) out.push(s);
  }
  while (out.length < qtd) out.push(sortear(SOBRENOMES_BRASIL, rnd));
  return out;
}

function resolverApelido(primeiroNome: string, rnd: () => number): string {
  const bruto = sortear(APELIDOS_FUTEBOL, rnd);
  if (bruto.includes('[Seu Nome]')) {
    return bruto.replace('[Seu Nome]', primeiroNome);
  }
  return bruto;
}

export interface IdentidadeJogadorGerada {
  /** Nome completo oficial (1 primeiro + N sobrenomes). */
  nomeCompleto: string;
  /** Vulgo exibido em listas / elenco / partida. */
  nomeConhecido: string;
  /** Apelido folclórico, quando usado no vulgo. */
  apelido: string | null;
  primeiroNome: string;
  sobrenomes: string[];
}

/**
 * Algoritmo Mestre Mou v1:
 * - 1 primeiro nome + 2 sobrenomes (90%) ou 1/3/4/5 sobrenomes (10%)
 * - Vulgo: 70% primeiro+1 sobrenome; 30% só primeiro / só apelido / nome+apelido / só 1 sobrenome
 * - Nunca gera "Atleta MEI 26"
 */
export function gerarIdentidadeJogadorFicticio(
  nomesJaEmUso?: Set<string>,
  rnd: () => number = Math.random,
): IdentidadeJogadorGerada {
  for (let tentativa = 0; tentativa < 40; tentativa++) {
    const primeiroNome = sortear(NOMES_BRASIL, rnd);
    const sobrenomes = sortearSobrenomes(quantidadeSobrenomes(rnd), rnd);
    const apelidoBase = resolverApelido(primeiroNome, rnd);
    const nomeCompleto = `${primeiroNome} ${sobrenomes.join(' ')}`;

    let nomeConhecido: string;
    let apelido: string | null = null;

    if (rnd() < 0.7) {
      nomeConhecido = `${primeiroNome} ${sobrenomes[0]}`;
    } else {
      const modo = sortear(
        ['SO_PRIMEIRO', 'SO_APELIDO', 'PRIMEIRO_E_APELIDO', 'SO_SOBRENOME'] as const,
        rnd,
      );
      if (modo === 'SO_APELIDO') {
        apelido = apelidoBase;
        nomeConhecido = apelido;
      } else if (modo === 'PRIMEIRO_E_APELIDO') {
        apelido = apelidoBase;
        nomeConhecido = `${primeiroNome} ${apelido}`;
      } else if (modo === 'SO_SOBRENOME') {
        nomeConhecido = sobrenomes[0]!;
      } else {
        nomeConhecido = primeiroNome;
      }
    }

    if (!nomesJaEmUso || !nomesJaEmUso.has(nomeConhecido)) {
      nomesJaEmUso?.add(nomeConhecido);
      return { nomeCompleto, nomeConhecido, apelido, primeiroNome, sobrenomes };
    }
  }

  const primeiroNome = sortear(NOMES_BRASIL, rnd);
  const sobrenomes = sortearSobrenomes(2, rnd);
  const nomeCompleto = `${primeiroNome} ${sobrenomes.join(' ')}`;
  const nomeConhecido = `${primeiroNome} ${sobrenomes[0]}`;
  nomesJaEmUso?.add(nomeConhecido);
  return { nomeCompleto, nomeConhecido, apelido: null, primeiroNome, sobrenomes };
}

/** Gera data de nascimento ISO a partir da idade e data de referência do calendário. */
export function gerarDataNascimento(params: {
  idade: number;
  dataRefISO?: string;
  seed?: number | string;
}): string {
  const ref = params.dataRefISO && /^\d{4}-\d{2}-\d{2}$/.test(params.dataRefISO)
    ? params.dataRefISO
    : '2026-04-12';
  const [anoRef, mesRef, diaRef] = ref.split('-').map(Number);
  const rnd = criarRnd(
    typeof params.seed === 'number'
      ? params.seed
      : hashSeed(String(params.seed ?? `${params.idade}|${ref}`)),
  );
  const mes = 1 + Math.floor(rnd() * 12);
  const diasNoMes = new Date(Date.UTC(2000, mes, 0)).getUTCDate();
  const dia = 1 + Math.floor(rnd() * diasNoMes);
  let ano = anoRef - params.idade;
  // Se o aniversário ainda não chegou no ano de referência, nasceu um ano antes.
  if (mes > mesRef || (mes === mesRef && dia > diaRef)) {
    ano -= 1;
  }
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

export function idadeEmData(dataNascimentoISO: string, dataRefISO: string): number {
  const [anoN, mesN, diaN] = dataNascimentoISO.split('-').map(Number);
  const [anoR, mesR, diaR] = dataRefISO.split('-').map(Number);
  let idade = anoR - anoN;
  if (mesR < mesN || (mesR === mesN && diaR < diaN)) idade -= 1;
  return Math.max(15, Math.min(50, idade));
}

export function ehAniversarioHoje(dataNascimentoISO: string, dataRefISO: string): boolean {
  const mdNasc = dataNascimentoISO.slice(5, 10);
  const mdRef = dataRefISO.slice(5, 10);
  if (mdNasc === mdRef) return true;
  // 29/02 em ano sem 29: celebra em 28/02
  if (mdNasc === '02-29' && mdRef === '02-28') {
    const ano = Number(dataRefISO.slice(0, 4));
    const bissexto = (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
    return !bissexto;
  }
  return false;
}

export function formatarDataNascimentoBr(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  if (!ano || !mes || !dia) return iso;
  return `${dia}/${mes}/${ano}`;
}

export type CamposIdentidade = {
  nome: string;
  nome_completo?: string;
  data_nascimento?: string;
  idade?: number;
  id?: number;
};

/**
 * Substitui placeholders ("Atleta MEI 26") e preenche nome_completo / data_nascimento.
 * Mantém vulgo existente quando o nome já é realista.
 */
export function garantirIdentidadeJogador<T extends CamposIdentidade>(
  jogador: T,
  nomesJaEmUso?: Set<string>,
  opts?: { dataRefISO?: string; rnd?: () => number },
): T {
  const rnd =
    opts?.rnd ??
    criarRnd(hashSeed(`${jogador.id ?? 0}|${jogador.nome}|${jogador.idade ?? 0}`));
  const dataRefISO = opts?.dataRefISO ?? '2026-04-12';
  const nomeTrim = (jogador.nome ?? '').trim();
  const precisaNovoNome = !nomeTrim || PADRAO_PLACEHOLDER.test(nomeTrim);

  let nome = jogador.nome;
  let nome_completo = jogador.nome_completo;

  if (precisaNovoNome) {
    const id = gerarIdentidadeJogadorFicticio(nomesJaEmUso, rnd);
    nome = id.nomeConhecido;
    nome_completo = id.nomeCompleto;
  } else if (!nome_completo || !nome_completo.trim()) {
    // Vulgo real (ex.: JSON) → inventa sobrenomes estáveis para o perfil.
    const partes = nomeTrim.split(/\s+/);
    const primeiro = partes[0]!;
    const sobExistentes = partes.slice(1).filter((p) => !/^\(.*\)$/.test(p));
    const sobrenomes =
      sobExistentes.length >= 1
        ? sobExistentes.length === 1
          ? [...sobExistentes, ...sortearSobrenomes(1, rnd)]
          : sobExistentes
        : sortearSobrenomes(quantidadeSobrenomes(rnd), rnd);
    nome_completo = `${primeiro} ${sobrenomes.join(' ')}`;
    nomesJaEmUso?.add(nomeTrim);
  } else {
    nomesJaEmUso?.add(nomeTrim);
  }

  const data_nascimento =
    jogador.data_nascimento && /^\d{4}-\d{2}-\d{2}$/.test(jogador.data_nascimento)
      ? jogador.data_nascimento
      : gerarDataNascimento({
          idade: jogador.idade ?? idadeEmData(
            gerarDataNascimento({ idade: 25, dataRefISO, seed: jogador.id }),
            dataRefISO,
          ),
          dataRefISO,
          seed: jogador.id ?? nome,
        });

  if (
    nome === jogador.nome &&
    nome_completo === jogador.nome_completo &&
    data_nascimento === jogador.data_nascimento
  ) {
    return jogador;
  }

  return { ...jogador, nome, nome_completo, data_nascimento };
}

/** @deprecated use garantirIdentidadeJogador */
export function garantirNomeRealJogador<T extends { nome: string; nome_completo?: string }>(
  jogador: T,
  nomesJaEmUso?: Set<string>,
): T {
  return garantirIdentidadeJogador(jogador, nomesJaEmUso);
}

/** Aplica +1 idade em quem faz aniversário na data. */
export function aplicarAniversariosDoDia<T extends {
  idade: number;
  data_nascimento?: string;
  id?: number;
  nome?: string;
}>(
  lista: T[],
  dataISO: string,
): { lista: T[]; aniversariantes: T[] } {
  const aniversariantes: T[] = [];
  const next = lista.map((j) => {
    const nasc =
      j.data_nascimento && /^\d{4}-\d{2}-\d{2}$/.test(j.data_nascimento)
        ? j.data_nascimento
        : gerarDataNascimento({
            idade: j.idade,
            dataRefISO: dataISO,
            seed: j.id ?? j.nome ?? j.idade,
          });
    const base = j.data_nascimento === nasc ? j : { ...j, data_nascimento: nasc };
    if (!ehAniversarioHoje(nasc, dataISO)) return base;
    const aged = { ...base, idade: j.idade + 1 };
    aniversariantes.push(aged);
    return aged;
  });
  return { lista: next, aniversariantes };
}
