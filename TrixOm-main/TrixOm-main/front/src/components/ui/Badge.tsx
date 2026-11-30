'use client';

import React from 'react';

interface BadgeProps {
  status: string;
}

export const StatusBadge: React.FC<BadgeProps> = ({ status }) => {
  const normalized = status.toLowerCase().replace(/_/g, ' ');

  let styles = 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700/80 shadow-sm';

  if (['pago', 'recebido', 'disponivel', 'ativo'].includes(status.toLowerCase())) {
    styles = 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]';
  } else if (['em_uso', 'alocado', 'emprestado'].includes(status.toLowerCase())) {
    styles = 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30 shadow-[0_0_12px_rgba(59,130,246,0.15)]';
  } else if (['pendente'].includes(status.toLowerCase())) {
    styles = 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]';
  } else if (['manutencao', 'em_manutencao'].includes(status.toLowerCase())) {
    styles = 'bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.15)]';
  } else if (['atrasado', 'vendido', 'indisponivel', 'devedor', 'baixado'].includes(status.toLowerCase())) {
    styles = 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.15)]';
  }

  const formatText = (txt: string) => {
    if (txt === 'em_uso') return 'Em Uso';
    if (txt === 'manutencao') return 'Manutenção';
    return txt.replace(/_/g, ' ');
  };

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border capitalize tracking-wide ${styles}`}>
      {formatText(status)}
    </span>
  );
};
