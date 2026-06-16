import React from 'react';
import clsx from 'clsx';
import {
  LayoutDashboard, Home, Users, Settings, Vote,
  Building2, Bus, BookOpen, CreditCard, MoreHorizontal,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

// ── Items primaires par rôle (max 5 pour la barre du bas) ─────────────────────
// Admin : le 5e item "Plus" ouvre la sidebar complète pour les modules secondaires
const BOTTOM_NAV = {
  student: [
    { id: 'dashboard', label: 'Accueil',   icon: Home },
    { id: 'housing',   label: 'Logement',  icon: Building2 },
    { id: 'vote',      label: 'Élections', icon: Vote },
    { id: 'caravane',  label: 'Caravane',  icon: Bus },
    { id: 'settings',  label: 'Profil',    icon: Settings },
  ],
  admin: [
    { id: 'dashboard',     label: 'Accueil',   icon: LayoutDashboard },
    { id: 'applications',  label: 'Inscrits',  icon: Users },
    { id: 'housing-admin', label: 'Logement',  icon: Home },
    { id: 'payments',      label: 'Paiements', icon: CreditCard },
    { id: '__menu__',      label: 'Plus',      icon: MoreHorizontal },
  ],
  electoral: [
    { id: 'election-admin', label: 'Commission', icon: Vote },
    { id: 'histoire',       label: 'Histoire',   icon: BookOpen },
    { id: 'settings',       label: 'Profil',     icon: Settings },
  ],
};

// ─────────────────────────────────────────────────────────────────────────────
export default function BottomNav({ activePage, onNavigate, onMenuToggle }) {
  const { currentUser } = useAuth();
  const items = BOTTOM_NAV[currentUser?.role] ?? [];

  return (
    // lg:hidden → invisible sur desktop, sidebar classique prend le relais
    // pb-[env(...)] → safe-area iPhone (encoche bas d'écran)
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden
                 bg-white dark:bg-gray-900
                 border-t border-gray-100 dark:border-gray-800
                 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className={clsx(
        'flex items-stretch',
        // Distribue équitablement les items
        items.length <= 3 ? 'justify-center gap-2' : 'justify-around',
      )}>
        {items.map(({ id, label, icon: Icon }) => {
          const isMenu   = id === '__menu__';
          const isActive = !isMenu && activePage === id;

          return (
            <button
              key={id}
              onClick={() => isMenu ? onMenuToggle() : onNavigate(id)}
              // min-h-[56px] → zone tactile confortable (>44px recommandé par Apple/Google)
              className={clsx(
                'flex flex-col items-center justify-center gap-0.5 flex-1',
                'min-h-[56px] px-1 py-2',
                'text-[10px] font-semibold tracking-wide transition-colors duration-150',
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-gray-400 dark:text-gray-500 active:text-emerald-500',
              )}
              aria-label={label}
            >
              <div className="relative">
                <Icon
                  size={22}
                  strokeWidth={isActive ? 2.5 : 1.8}
                  className="transition-all duration-150"
                />
                {/* Point actif sous l'icône */}
                {isActive && (
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2
                                   w-1 h-1 rounded-full bg-emerald-500" />
                )}
              </div>
              <span className="leading-none mt-1.5">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
