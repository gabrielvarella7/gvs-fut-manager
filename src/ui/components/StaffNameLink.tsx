import type { ReactNode, MouseEvent } from 'react';
import { useGameStore } from '../../store/useGameStore';

type Props = {
  staffId: string;
  children: ReactNode;
  className?: string;
  title?: string;
  /** Se true, impede o clique de borbulhar (ex.: dentro de outro botão). */
  stopPropagation?: boolean;
};

/** Nome de profissional do Staff clicável → abre atributos. */
export function StaffNameLink({
  staffId,
  children,
  className,
  title,
  stopPropagation,
}: Props) {
  const abrir = useGameStore((s) => s.abrirPerfilStaff);
  const onClick = (e: MouseEvent) => {
    if (stopPropagation) e.stopPropagation();
    abrir(staffId);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? 'Ver atributos do staff'}
      className={
        className ??
        'font-medium text-emerald-100 underline-offset-2 hover:text-emerald-50 hover:underline'
      }
    >
      {children}
    </button>
  );
}
