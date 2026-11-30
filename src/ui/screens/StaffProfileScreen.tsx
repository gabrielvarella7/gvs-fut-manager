import {
  multChanceLesaoFisiologista,
  multDuracaoFisioterapeuta,
  multFadigaPreparadorFisico,
} from '../../career/staffEfeitos';
import { obterAuxiliarTecnico, rotuloCargoStaff } from '../../career/mundoParalelo';
import { useGameStore } from '../../store/useGameStore';
import { CmCareerShell } from '../cm/CmCareerShell';
import { CmBtn, CmPanel } from '../cm/CmShell';

function descricaoCargo(cargo: string, nivel: number): string {
  switch (cargo) {
    case 'MEDICO':
      return nivel >= 17
        ? 'Alta próxima do nível pré-lesão'
        : nivel <= 8
          ? 'Risco de perder atributos na volta'
          : 'Recuperação com pequenas perdas possíveis';
    case 'FISIOTERAPEUTA':
      return `Tempo fora ×${multDuracaoFisioterapeuta(nivel).toFixed(2)}`;
    case 'PREPARADOR_FISICO':
      return `Fadiga em jogo ×${multFadigaPreparadorFisico(nivel).toFixed(2)}`;
    case 'FISIOLOGISTA':
      return `Chance lesão ×${multChanceLesaoFisiologista(nivel).toFixed(2)}`;
    case 'OLHEIRO':
      return 'Indica reforços e estima potencial oculto — relatórios na aba Notícias';
    case 'DIRETOR_BASE':
      return `Safras Sub-20 e promoções (nível ${nivel}) · foco vender, titulares ou equilibrado`;
    case 'ASSISTENTE_TECNICO':
      return nivel >= 14
        ? 'Dicas de mercado e escalação nas notícias · comanda o Sub-23 no Brasileirão Sub23'
        : 'Pode errar indicações de compra · comanda o Sub-23 no Brasileirão Sub23';
    default:
      return 'Apoio ao técnico principal';
  }
}

export function StaffProfileScreen() {
  const staffId = useGameStore((s) => s.staffPerfilId);
  const mundo = useGameStore((s) => s.mundoClube);
  const voltar = useGameStore((s) => s.fecharPerfilStaff);
  const profissional = mundo?.staff.find((p) => p.id === staffId) ?? null;
  const auxiliar = obterAuxiliarTecnico(mundo);
  const eAuxiliar = profissional?.cargo === 'ASSISTENTE_TECNICO';

  if (!profissional) {
    return (
      <CmCareerShell
        titulo="Staff"
        acoesExtras={
          <CmBtn variant="ghost" onClick={voltar}>
            Voltar
          </CmBtn>
        }
      >
        <CmPanel className="text-sm text-zinc-400">Profissional não encontrado.</CmPanel>
      </CmCareerShell>
    );
  }

  return (
    <CmCareerShell
      titulo={rotuloCargoStaff(profissional.cargo)}
      subtitulo="Atributos do staff do clube"
      acoesExtras={
        <CmBtn variant="ghost" onClick={voltar}>
          Voltar ao Staff
        </CmBtn>
      }
    >
      <CmPanel className="mb-4">
        <p className="text-xs text-zinc-500">Nome</p>
        <p className="text-2xl font-semibold text-zinc-100">{profissional.nome}</p>
        <p className="mt-1 text-sm text-emerald-300">
          {rotuloCargoStaff(profissional.cargo)}
          {eAuxiliar ? ' · Auxiliar' : ''}
        </p>
        <p className="mt-3 text-lg text-zinc-200">Nível {profissional.nivel}/20</p>
        <p className="mt-2 text-sm text-zinc-400">
          {descricaoCargo(profissional.cargo, profissional.nivel)}
        </p>
      </CmPanel>

      {profissional.cargo === 'OLHEIRO' && profissional.atributosOlheiro && (
        <CmPanel className="mb-4">
          <p className="mb-2 text-sm font-semibold text-emerald-400">Perícia do olheiro</p>
          <ul className="grid grid-cols-2 gap-2 text-sm text-zinc-300">
            <li>Técnicos: {profissional.atributosOlheiro.tecnicos}</li>
            <li>Físicos: {profissional.atributosOlheiro.fisicos}</li>
            <li>Mentais: {profissional.atributosOlheiro.mentais}</li>
            <li>Potencial: {profissional.atributosOlheiro.potencial}</li>
          </ul>
        </CmPanel>
      )}

      {eAuxiliar && (
        <CmPanel className="border-sky-900/50 bg-sky-950/20">
          <p className="text-sm text-sky-100">
            O Sub-23 é controlado pelo auxiliar técnico {auxiliar?.nome ?? profissional.nome}.
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Você é o técnico do profissional; o Auxiliar comanda as partidas do Brasileirão Sub23.
            Única ação sua no Sub-23: promover atletas em Elenco.
          </p>
        </CmPanel>
      )}
    </CmCareerShell>
  );
}
