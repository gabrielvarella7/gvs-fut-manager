import { useMemo, useState } from 'react';
import {
  corClasseEnergia,
  faixaRecuperacaoLabel,
  overallEfetivoPorEnergia,
} from '../../career/energia';
import {
  listagemPosicoesAfinidade,
  nomeCompletoJogador,
  particularidadesJogador,
  resumoFinanceiro,
  rotuloPosicao,
  rotuloStatus,
  stringPosicoesNativas,
  visaoGeralAtributos,
  visaoGeralReferencia,
} from '../../career/perfilJogador';
import { resolverJogadorPorId } from '../../career/vistaJogador';
import { AtributosDetalhe } from '../components/AtributosDetalhe';
import { AtributosRadar } from '../components/AtributosRadar';
import { ModalVisaoAtributos } from '../components/ModalVisaoAtributos';
import { ClubNameLink } from '../components/ClubNameLink';
import { pretensaoClubeVendedor } from '../../career/transfers';
import { formatarDataBr } from '../../career/brasileirao';
import {
  formatarDataNascimentoBr,
  gerarDataNascimento,
} from '../../utils/playerNameGenerator';
import { useGameStore } from '../../store/useGameStore';
import { CmCareerShell } from '../cm/CmCareerShell';
import { CmBtn, CmPanel } from '../cm/CmShell';

export function PlayerProfileScreen() {
  const jogadorId = useGameStore((s) => s.jogadorPerfilId);
  const jogadoresReais = useGameStore((s) => s.jogadoresReais);
  const timesFicticios = useGameStore((s) => s.timesFicticios);
  const timesReais = useGameStore((s) => s.timesReais);
  const aspirantes = useGameStore((s) => s.aspirantesS23);
  const mundo = useGameStore((s) => s.mundoClube);
  const clubeRealId = useGameStore((s) => s.clubeRealId);
  const modoSub23 = useGameStore((s) => s.modoSub23);
  const dataAtualISO = useGameStore((s) => s.brasileirao?.dataAtualISO ?? '2026-04-12');
  const voltarPerfil = useGameStore((s) => s.fecharPerfilJogador);
  const perfilRetornoTela = useGameStore((s) => s.perfilRetornoTela);
  const iniciarCompra = useGameStore((s) => s.iniciarNegociacaoCompra);
  const iniciarVenda = useGameStore((s) => s.iniciarNegociacaoVenda);
  const irPara = useGameStore((s) => s.irPara);
  const abrirElenco = useGameStore((s) => s.abrirElencoClube);
  const atualizarVulgo = useGameStore((s) => s.atualizarVulgoJogador);

  const resolvido = useMemo(
    () =>
      jogadorId == null
        ? null
        : resolverJogadorPorId({
            id: jogadorId,
            jogadoresReais,
            timesFicticios,
            aspirantes,
            mundo,
            clubeRealId,
          }),
    [jogadorId, jogadoresReais, timesFicticios, aspirantes, mundo, clubeRealId],
  );

  const [modalVisao, setModalVisao] = useState(false);
  const [editandoVulgo, setEditandoVulgo] = useState(false);
  const [vulgoDraft, setVulgoDraft] = useState('');
  const jogador = resolvido?.jogador ?? null;
  const origem = resolvido?.origem;
  const vistaJovem = origem === 'sub23' || origem === 'sub20';

  const rotuloVoltar =
    perfilRetornoTela === 'transferencias'
      ? 'Voltar às transferências'
      : perfilRetornoTela === 'elenco_clube'
        ? 'Voltar ao elenco do clube'
        : perfilRetornoTela === 'elenco'
          ? 'Voltar ao elenco'
          : 'Voltar';

  if (!jogador) {
    return (
      <CmCareerShell
        titulo="Jogador"
        acoesExtras={
          <CmBtn variant="ghost" onClick={voltarPerfil}>
            {rotuloVoltar}
          </CmBtn>
        }
      >
        <p className="text-sm text-zinc-500">Jogador não encontrado.</p>
      </CmCareerShell>
    );
  }

  const fin = resumoFinanceiro(jogador);
  const partes = particularidadesJogador(jogador);
  const posicoesAf = listagemPosicoesAfinidade(jogador);
  const profissional = !!clubeRealId && origem === 'pro';
  const podeProposta =
    profissional && !!clubeRealId && jogador.time_id !== clubeRealId && !modoSub23;
  const podeVender =
    profissional && !!clubeRealId && jogador.time_id === clubeRealId && !modoSub23;
  const visao = visaoGeralAtributos(jogador);
  const refVisao = visaoGeralReferencia(jogador);
  const clubeJogador = timesReais.find((t) => t.id === jogador.time_id);
  const nomeCivil = nomeCompletoJogador(jogador);
  const nativasStr = stringPosicoesNativas(jogador);
  const dataNasc =
    jogador.data_nascimento && /^\d{4}-\d{2}-\d{2}$/.test(jogador.data_nascimento)
      ? jogador.data_nascimento
      : gerarDataNascimento({
          idade: jogador.idade,
          dataRefISO: dataAtualISO,
          seed: jogador.id,
        });

  const abrirEditarVulgo = () => {
    setVulgoDraft(jogador.nome);
    setEditandoVulgo(true);
  };

  const salvarVulgo = () => {
    if (atualizarVulgo(jogador.id, vulgoDraft)) {
      setEditandoVulgo(false);
    }
  };

  return (
    <CmCareerShell
      titulo={jogador.nome}
      subtitulo={`${rotuloPosicao(jogador.posicao)} · ${jogador.idade} anos · OVR ${jogador.overall}${
        vistaJovem ? '' : ` · Energia ${Math.round(jogador.energia)}%`
      }${origem === 'sub23' ? ' · Sub23' : origem === 'sub20' ? ' · Sub-20' : ''}`}
      acoesExtras={
        <>
          {podeProposta && (
            <CmBtn
              variant="primary"
              onClick={() => {
                iniciarCompra(jogador.id);
                irPara('transferencias');
              }}
            >
              Fazer proposta
            </CmBtn>
          )}
          {podeVender && (
            <CmBtn
              variant="ghost"
              onClick={() => {
                iniciarVenda(jogador.id, pretensaoClubeVendedor(jogador));
                irPara('transferencias');
              }}
            >
              Colocar à venda
            </CmBtn>
          )}
          <CmBtn variant="ghost" onClick={voltarPerfil}>
            {rotuloVoltar}
          </CmBtn>
        </>
      }
    >
      <CmPanel className="mb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-500">Nome completo</p>
            <p className="mt-1 text-base font-medium text-zinc-100">{nomeCivil}</p>
            <p className="mt-2 text-sm text-zinc-400">
              Idade: <strong className="text-zinc-200">{jogador.idade} anos</strong>
              <span className="text-zinc-600"> · </span>
              Aniversário:{' '}
              <strong className="text-zinc-200">{formatarDataNascimentoBr(dataNasc)}</strong>
              <span className="mt-0.5 block text-xs text-zinc-500">
                Envelhece no aniversário (hoje no calendário: {formatarDataBr(dataAtualISO)})
              </span>
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              Posições nativas:{' '}
              <strong className="text-emerald-300">{nativasStr}</strong>
              <span className="mt-0.5 block text-xs text-zinc-500">
                Sem perda de OVR nestas posições
              </span>
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              Vulgo (listas/elenco): <strong className="text-zinc-200">{jogador.nome}</strong>
            </p>
          </div>
          <CmBtn variant="ghost" onClick={abrirEditarVulgo}>
            Editar vulgo
          </CmBtn>
        </div>
        {editandoVulgo && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-3">
            <input
              type="text"
              value={vulgoDraft}
              onChange={(e) => setVulgoDraft(e.target.value)}
              maxLength={48}
              className="min-w-[12rem] flex-1 rounded border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              aria-label="Vulgo"
              autoFocus
            />
            <CmBtn variant="primary" onClick={salvarVulgo}>
              Salvar
            </CmBtn>
            <CmBtn variant="ghost" onClick={() => setEditandoVulgo(false)}>
              Cancelar
            </CmBtn>
          </div>
        )}
      </CmPanel>

      {clubeJogador && (
        <CmPanel className="mb-4">
          <p className="text-xs text-zinc-500">Clube</p>
          <p className="mt-1 text-sm">
            <ClubNameLink clubeId={clubeJogador.id}>{clubeJogador.nome_completo}</ClubNameLink>
            {jogador.time_id === clubeRealId ? ' · seu clube' : ''}
          </p>
          {jogador.time_id !== clubeRealId && !modoSub23 && origem === 'pro' && (
            <div className="mt-2">
              <CmBtn variant="ghost" onClick={() => abrirElenco(clubeJogador.id)}>
                Ver elenco do clube
              </CmBtn>
            </div>
          )}
        </CmPanel>
      )}

      <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_auto]">
        <CmPanel>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-emerald-400">Visão geral dos atributos</h2>
            <button
              type="button"
              className="text-xs text-sky-400 hover:text-sky-300"
              onClick={() => setModalVisao(true)}
            >
              O que significa?
            </button>
          </div>
          <AtributosRadar jogador={visao} referencia={refVisao} />
          <p className="mt-2 text-center text-[10px] text-zinc-500">
            Contorno âmbar = referência pela posição · Área verde = jogador
          </p>
        </CmPanel>
        <CmPanel>
          <p className="mb-2 text-xs text-zinc-500">Escala 1–20 em técnicos, mentais e físicos.</p>
          <AtributosDetalhe atributos={jogador.atributos} compacto />
          <div className="mt-3">
            <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-zinc-500">
              Posições
            </p>
            {posicoesAf.length === 0 ? (
              <p className="text-sm text-zinc-400">{rotuloPosicao(jogador.posicao)}</p>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {posicoesAf.map((p) => (
                  <li key={p.posicao}>
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${
                        p.faixa === 'nativa'
                          ? 'border-green-500/40 bg-green-950/40 text-green-300'
                          : 'border-pink-500/40 bg-pink-950/35 text-pink-300'
                      }`}
                      title={
                        p.faixa === 'nativa'
                          ? 'Posição nativa — 100% OVR'
                          : 'Adaptada — perda leve de OVR'
                      }
                    >
                      {p.rotulo}
                      <span className="tabular-nums opacity-90">{p.overall}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-1 text-[10px] text-zinc-600">
              Verde = OVR cheio · Rosa = adaptada (perda leve) · Improviso severo oculto
            </p>
          </div>
          {!vistaJovem && (
            <>
              <p className="mt-3 text-sm text-zinc-400">
                Status:{' '}
                <strong className="text-zinc-200">{rotuloStatus(jogador.status_escalacao)}</strong>
              </p>
              <p className="mt-2 text-sm text-zinc-400">
                Energia:{' '}
                <strong className={corClasseEnergia(jogador.energia)}>
                  {Math.round(jogador.energia)}%
                </strong>
                {jogador.energia < 92 && (
                  <>
                    {' '}
                    · OVR em campo ~{overallEfetivoPorEnergia(jogador.overall, jogador.energia)}
                  </>
                )}
                <span className="mt-0.5 block text-xs text-zinc-500">
                  {faixaRecuperacaoLabel(jogador.idade)}
                </span>
              </p>
            </>
          )}
          {jogador.lesao && jogador.lesao.diasRestantes > 0 && (
            <p className="mt-2 text-sm text-rose-300">
              Lesionado ({jogador.lesao.gravidade.toLowerCase()}): {jogador.lesao.descricao} ·{' '}
              {jogador.lesao.diasRestantes} dia(s) restantes
              {jogador.lesao.overallReferencia != null && (
                <> · OVR pré-lesão {jogador.lesao.overallReferencia}</>
              )}
              {jogador.energia < 60 && (
                <span className="mt-1 block font-medium text-rose-200">
                  Energia {Math.round(jogador.energia)}% — não pode jogar (lesão + energia &lt;60%).
                  Substitua ou deixe fora da escalação.
                </span>
              )}
            </p>
          )}
          {profissional && (
            <p className="mt-1 text-sm text-zinc-400">
              Valor: {fin.valor} · Salário: {fin.salario}/mês · {fin.nacionalidade}
            </p>
          )}
          {jogador.formacaoBase && (
            <p className="mt-2 text-xs text-zinc-500">
              {origem === 'sub23'
                ? 'Sub-23'
                : origem === 'sub20'
                  ? 'Sub-20 / base'
                  : 'Cria da base'}
              {jogador.formacaoBase.tier ? ` · ${jogador.formacaoBase.tier.toLowerCase()}` : ''}
              {jogador.formacaoBase.potencialOvr != null &&
                ` · potencial ~${jogador.formacaoBase.potencialOvr} OVR`}
              {jogador.formacaoBase.precoceEstagnado ? ' · precoce estagnado' : ''}
              {jogador.formacaoBase.diamanteBruto ? ' · diamante bruto' : ''}
              {(jogador.formacaoBase.rodadasBancoSeguidas ?? 0) >= 10 &&
                ` · ${jogador.formacaoBase.rodadasBancoSeguidas} rodadas fora da lista`}
            </p>
          )}
          {jogador.genetica && (
            <p className="mt-1 text-xs text-zinc-500">
              Genética · teto {jogador.genetica.potencial_maximo} · absorção{' '}
              {jogador.genetica.fator_absorcao.toFixed(2)}× · lesão ×
              {jogador.genetica.propensao_lesao.toFixed(2)}
              <span className="mt-0.5 block">{jogador.genetica.perfil_scout}</span>
            </p>
          )}
          {jogador.genetica && profissional && (
            <div className="mt-3 space-y-1 border-t border-zinc-800 pt-3 text-xs text-zinc-400">
              <p className="font-medium text-zinc-300">Departamento médico / genética</p>
              <p>
                Absorção de treino:{' '}
                <strong className="text-zinc-200">
                  {jogador.genetica.fator_absorcao.toFixed(2)}×
                </strong>
              </p>
              <p>
                Propensão a lesão:{' '}
                <strong className="text-zinc-200">
                  {jogador.genetica.propensao_lesao.toFixed(2)}×
                </strong>
                {jogador.genetica.propensao_lesao >= 1.55
                  ? ' · de vidro'
                  : jogador.genetica.propensao_lesao <= 0.78
                    ? ' · inquebrável'
                    : ''}
              </p>
              {jogador.genetica.perfil_scout && (
                <p className="text-zinc-500">{jogador.genetica.perfil_scout}</p>
              )}
              <p className="text-[10px] text-zinc-600">
                Teto de potencial (PA) é oculto — o olheiro estima conforme o atributo Pot.
              </p>
            </div>
          )}
        </CmPanel>
      </div>

      {modalVisao && <ModalVisaoAtributos onFechar={() => setModalVisao(false)} />}

      <h2 className="mb-2 text-sm font-medium text-emerald-400">Relatório do jogador</h2>
      <ul className="space-y-2">
        {partes.map((p) => (
          <li key={p.rotulo}>
            <CmPanel>
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{p.rotulo}</p>
              <p className="mt-1 text-sm text-zinc-300">{p.detalhe}</p>
            </CmPanel>
          </li>
        ))}
      </ul>
    </CmCareerShell>
  );
}
