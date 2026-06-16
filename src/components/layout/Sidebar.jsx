import React from 'react';
import clsx from 'clsx';
import {
  LayoutDashboard, Home, Users, Settings, Vote, Building2,
  ChevronRight, ShieldCheck, Bus, BookOpen, Trophy, X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import LogoAeerk from '../ui/LogoAeerk';

const NAV_ITEMS = {
  student: [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'housing',   label: 'Mon Logement',    icon: Building2 },
    { id: 'vote',      label: 'Élections',        icon: Vote },
    { divider: true, label: 'Communauté' },
    { id: 'caravane',  label: 'Caravane Sociale', icon: Bus },
    { id: 'histoire',  label: 'Notre Histoire',   icon: BookOpen },
    { divider: true, label: 'Compte' },
    { id: 'settings',  label: 'Paramètres',       icon: Settings },
  ],
  admin: [
    { id: 'dashboard',      label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'applications',   label: 'Inscriptions',     icon: Users },
    { id: 'housing-admin',  label: 'Logements',        icon: Home },
    { id: 'payments',       label: 'Paiements',        icon: ShieldCheck },
    { id: 'housing-config', label: 'Configuration',    icon: Settings },
    { divider: true, label: 'Modules' },
    { id: 'caravane-admin', label: 'Caravane',         icon: Bus },
    { id: 'patrimoine',     label: 'Trombinoscope',    icon: Trophy },
    { id: 'histoire',       label: 'Notre Histoire',   icon: BookOpen },
    { divider: true, label: 'Compte' },
    { id: 'settings',       label: 'Paramètres',       icon: Settings },
  ],
  electoral: [
    { id: 'election-admin', label: 'Commission',     icon: Vote },
    { divider: true, label: 'Info' },
    { id: 'histoire',       label: 'Notre Histoire', icon: BookOpen },
    { divider: true, label: 'Compte' },
    { id: 'settings',       label: 'Paramètres',     icon: Settings },
  ],
};

export default function Sidebar({ activePage, onNavigate, open, onClose }) {
  const { currentUser } = useAuth();
  const items = NAV_ITEMS[currentUser?.role] ?? [];

  return (
    <>
      {/* Overlay mobile — plein écran semi-transparent derrière la sidebar */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-label="Fermer le menu"
        />
      )}

      <aside className={clsx(
        'fixed left-0 top-0 z-30 h-screen w-64',
        'flex flex-col',
        'bg-white dark:bg-gray-900',
        'border-r border-gray-100 dark:border-gray-700',
        'transition-transform duration-300 ease-in-out',
        open ? 'translate-x-0' : '-translate-x-full',
        'lg:translate-x-0',
      )}>

        {/* ── Logo + bouton fermeture mobile ───────────────────────────────── */}
        <div className="flex items-center justify-between px-4 py-3
                        border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <LogoAeerk size={40} border="md" shadow whiteBg />
            <div className="leading-tight">
              <p className="text-sm font-black text-gray-900 dark:text-gray-100 tracking-tight">
                AEECK
              </p>
              <p className="text-[10px] text-gray-400 dark:text-gray-500">
                Commune de Kédougou
              </p>
            </div>
          </div>

          {/* Bouton × visible uniquement sur mobile quand le menu est ouvert */}
          <button
            onClick={onClose}
            className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center
                       rounded-xl text-gray-400 hover:text-gray-600
                       hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            aria-label="Fermer le menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* ── Navigation ──────────────────────────────────────────────────── */}
        <nav className="flex-1 flex flex-col px-3 py-3 overflow-y-auto space-y-0.5">
          {items.map((item, idx) => {
            if (item.divider) {
              return (
                <div key={`div-${idx}`} className="pt-4 pb-1 px-2">
                  <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500
                                uppercase tracking-widest">
                    {item.label}
                  </p>
                </div>
              );
            }
            const active = activePage === item.id;
            const Icon   = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={clsx(
                  // min-h-[48px] garantit une zone tactile ≥ 44px (Apple HIG / Material)
                  'w-full min-h-[48px] flex items-center gap-3 px-3 py-3 rounded-xl',
                  'text-sm font-medium transition-all duration-150',
                  active
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-emerald-700 dark:hover:text-emerald-400 active:bg-gray-100 dark:active:bg-gray-700',
                )}
              >
                <Icon
                  size={18}
                  strokeWidth={active ? 2.5 : 2}
                  className={active ? 'text-white flex-shrink-0' : 'text-gray-400 dark:text-gray-500 flex-shrink-0'}
                />
                <span className="flex-1 text-left">{item.label}</span>
                {active && <ChevronRight size={14} className="flex-shrink-0" />}
              </button>
            );
          })}
        </nav>

        {/* ── Pied de page ─────────────────────────────────────────────────── */}
        <div className="px-4 py-4 border-t border-gray-100 dark:border-gray-700">
          <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
            AEECK © {new Date().getFullYear()}
          </p>
        </div>
      </aside>
    </>
  );
}
