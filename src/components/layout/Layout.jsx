import React, { useState } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';

export default function Layout({ activePage, onNavigate, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function closeMenu()  { setSidebarOpen(false); }
  function toggleMenu() { setSidebarOpen(v => !v); }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors duration-200">

      {/* Sidebar — fixe à gauche, visible en permanence sur desktop (lg:translate-x-0) */}
      <Sidebar
        activePage={activePage}
        onNavigate={(page) => { onNavigate(page); closeMenu(); }}
        open={sidebarOpen}
        onClose={closeMenu}
      />

      {/* Colonne droite : Header + contenu */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <Header
          onMenuToggle={toggleMenu}
          sidebarOpen={sidebarOpen}
        />

        <main className={[
          'flex-1 overflow-y-auto',
          'p-4 md:p-6',
          'max-w-5xl mx-auto w-full',
          // Mobile : laisse de la place pour la barre de navigation basse (56px + safe-area)
          // Desktop (lg+) : pas de padding bas supplémentaire — la sidebar gère la nav
          'pb-24 lg:pb-6',
        ].join(' ')}>
          {children}
        </main>
      </div>

      {/* Barre de navigation bas d'écran — mobile uniquement (lg:hidden dans le composant) */}
      <BottomNav
        activePage={activePage}
        onNavigate={(page) => { onNavigate(page); closeMenu(); }}
        onMenuToggle={toggleMenu}
      />
    </div>
  );
}
