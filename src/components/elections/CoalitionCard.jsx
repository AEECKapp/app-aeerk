import React from 'react';
import { Users, User, CheckCircle, FileText } from 'lucide-react';
import clsx from 'clsx';
import Badge from '../ui/Badge';

export default function CoalitionCard({ coalition, selected, onSelect, disabled, showVotes, voteCount }) {
  const approved = coalition.status === 'approved';

  return (
    <div
      onClick={() => { if (!disabled && approved) onSelect?.(coalition.id); }}
      className={clsx(
        'rounded-2xl border-2 p-5 transition-all',
        approved && !disabled ? 'cursor-pointer' : 'cursor-default',
        selected
          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 shadow-md'
          : approved && !disabled
            ? 'border-gray-200 dark:border-gray-700 hover:border-emerald-400 bg-white dark:bg-gray-800'
            : 'border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 opacity-75',
      )}
    >
      <div className="flex items-start gap-4">
        {/* Logo / sigle */}
        <div className={clsx(
          'w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-black flex-shrink-0',
          selected
            ? 'bg-emerald-600 text-white'
            : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
        )}>
          {coalition.logo
            ? <img src={coalition.logo} alt={coalition.name} className="w-full h-full object-cover rounded-2xl" />
            : coalition.name.slice(0, 2).toUpperCase()
          }
        </div>

        <div className="flex-1 min-w-0">
          {/* Nom + badge statut */}
          <div className="flex items-center gap-2 flex-wrap">
            <p className={`font-black text-gray-900 dark:text-gray-100 ${selected ? 'text-emerald-900 dark:text-emerald-200' : ''}`}>
              {coalition.name}
            </p>
            {coalition.status === 'approved' && <Badge variant="emerald">Validée</Badge>}
            {coalition.status === 'pending'  && <Badge variant="yellow">En attente</Badge>}
            {coalition.status === 'rejected' && <Badge variant="red">Rejetée</Badge>}
          </div>

          {/* Tête de liste */}
          {coalition.headName && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
              <User size={11} />
              <span className="font-medium">{coalition.headName}</span>
            </div>
          )}

          {/* Slogan */}
          {coalition.slogan && (
            <div className="mt-1 flex items-start gap-1 text-xs text-gray-500 dark:text-gray-400 italic">
              <FileText size={11} className="flex-shrink-0 mt-0.5" />
              <span className="leading-relaxed">{coalition.slogan}</span>
            </div>
          )}

          {/* Membres */}
          {coalition.members?.length > 0 && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
              <Users size={11} />
              <span>{coalition.members.join(', ')}</span>
            </div>
          )}

          {/* Barre de votes (résultats) */}
          {showVotes && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-1.5">
                <div
                  className="h-1.5 rounded-full bg-emerald-500 transition-all duration-700"
                  style={{ width: `${voteCount?.pct ?? 0}%` }}
                />
              </div>
              <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                {voteCount?.count ?? 0} vote{(voteCount?.count ?? 0) > 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>

        {/* Indicateur sélection */}
        {selected && (
          <CheckCircle className="text-emerald-500 flex-shrink-0 mt-0.5" size={22} />
        )}
      </div>
    </div>
  );
}
