import React, { useState } from 'react';
import { Bell, LogOut, Menu, X, Sun, Moon, Users, Vote } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { initials, displayName, ROLE_LABELS } from '../../utils/helpers';
import LogoAeerk from '../ui/LogoAeerk';

// Zone tactile confortable : min-w-[44px] min-h-[44px] sur tous les boutons icon
const ICON_BTN = `
  min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl
  transition-colors duration-150
`.trim();

export default function Header({ onMenuToggle, sidebarOpen }) {
  const { currentUser, logout } = useAuth();
  const { state } = useApp();
  const { dark, toggle } = useTheme();
  const [showNotif, setShowNotif] = useState(false);

  const unread = state.notifications.length;

  return (
    <header className="sticky top-0 z-30 bg-white dark:bg-gray-900
                       border-b border-gray-100 dark:border-gray-700
                       shadow-sm transition-colors duration-200">
      <div className="flex items-center justify-between px-3 py-1.5 max-w-7xl mx-auto">

        {/* ── Gauche : burger + logo mobile ──────────────────────────────── */}
        <div className="flex items-center gap-1">
          {/* Burger — visible uniquement sur mobile (lg:hidden) */}
          <button
            onClick={onMenuToggle}
            aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            className={`${ICON_BTN} text-gray-500 dark:text-gray-400
                        hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden`}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          {/* Logo + nom AEECK — mobile uniquement */}
          <div className="flex items-center gap-2 lg:hidden">
            <LogoAeerk size={34} border="sm" whiteBg />
            <span className="font-black text-sm tracking-tight text-gray-900 dark:text-gray-100">
              AEECK
            </span>
          </div>
        </div>

        {/* ── Droite : actions globales ───────────────────────────────────── */}
        {currentUser && (
          <div className="flex items-center gap-0.5">

            {/* Toggle dark/light */}
            <button
              onClick={toggle}
              aria-label={dark ? 'Mode clair' : 'Mode sombre'}
              className={`${ICON_BTN} text-gray-500 dark:text-yellow-400
                          hover:bg-gray-100 dark:hover:bg-gray-800`}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            {/* Notifications — admin uniquement */}
            {currentUser.role === 'admin' && (
              <div className="relative">
                <button
                  onClick={() => setShowNotif(v => !v)}
                  aria-label={`${unread} notification${unread > 1 ? 's' : ''}`}
                  className={`${ICON_BTN} text-gray-500 dark:text-gray-400
                              hover:bg-gray-100 dark:hover:bg-gray-800 relative`}
                >
                  <Bell size={19} />
                  {unread > 0 && (
                    <span className="absolute top-2 right-2 w-4 h-4 bg-red-500 text-white
                                     text-[10px] font-bold rounded-full
                                     flex items-center justify-center pointer-events-none">
                      {unread > 9 ? '9+' : unread}
                    </span>
                  )}
                </button>

                {showNotif && (
                  <div className="absolute right-0 top-full mt-1
                                  w-80 max-w-[calc(100vw-1rem)]
                                  bg-white dark:bg-gray-800 rounded-2xl
                                  shadow-xl border border-gray-100 dark:border-gray-700 z-50 overflow-hidden">
                    <div className="p-3 border-b border-gray-50 dark:border-gray-700 flex items-center justify-between">
                      <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">Notifications</p>
                      {unread > 0 && (
                        <span className="text-xs text-gray-400">{unread} non lue{unread > 1 ? 's' : ''}</span>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto overscroll-contain">
                      {state.notifications.length === 0 ? (
                        <p className="p-4 text-sm text-gray-400 text-center">Aucune notification</p>
                      ) : (
                        state.notifications.map(n => (
                          <div key={n.id}
                               className="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700
                                          border-b border-gray-50 dark:border-gray-700 last:border-0">
                            <p className="text-sm text-gray-700 dark:text-gray-300">{n.message}</p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {new Date(n.timestamp).toLocaleString('fr-FR')}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Séparateur + avatar + nom + déconnexion */}
            <div className="flex items-center gap-1.5 pl-1.5 ml-0.5
                            border-l border-gray-100 dark:border-gray-700">
              {/* Avatar coloré par rôle */}
              <div className={`w-8 h-8 rounded-full text-white flex items-center justify-center
                               text-xs font-bold flex-shrink-0 select-none ${
                currentUser.role === 'admin'     ? 'bg-violet-600' :
                currentUser.role === 'electoral' ? 'bg-blue-600'   : 'bg-emerald-600'
              }`}>
                {currentUser.role === 'admin'     ? <Users size={14} /> :
                 currentUser.role === 'electoral' ? <Vote  size={14} /> :
                 initials(currentUser.firstName, currentUser.lastName)}
              </div>

              {/* Nom + rôle — masqué sur très petit écran */}
              <div className="hidden sm:block leading-tight max-w-[120px]">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate leading-tight">
                  {displayName(currentUser)}
                </p>
                <p className="text-xs text-gray-400 leading-tight">
                  {ROLE_LABELS[currentUser.role] ?? currentUser.role}
                </p>
              </div>

              {/* Déconnexion */}
              <button
                onClick={logout}
                aria-label="Déconnexion"
                title="Déconnexion"
                className={`${ICON_BTN} text-gray-400 hover:text-red-500
                            hover:bg-red-50 dark:hover:bg-red-900/30 ml-0.5`}
              >
                <LogOut size={17} />
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
