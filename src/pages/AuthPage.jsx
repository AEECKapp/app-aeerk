import React, { useState } from 'react';
import LoginForm    from '../components/auth/LoginForm';
import RegisterForm from '../components/auth/RegisterForm';
import LogoAeerk   from '../components/ui/LogoAeerk';
// 👉 Quand votre fichier image est prêt, décommentez :
// import logoAeerk from '../assets/logo-aeerk.png';

export default function AuthPage() {
  const [view, setView] = useState('login'); // 'login' | 'register'

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-700 flex items-center justify-center p-4 relative overflow-hidden">

      {/* ── Halos décoratifs ───────────────────────────────────── */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-[#F4E24A]/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">

        {/* ── En-tête ──────────────────────────────────────────── */}
        <div className="text-center mb-8">

          {/* ── Logo centré ─────────────────────────────────────────
               SVG natif par défaut.
               Avec image réelle : décommentez logoAeerk en haut
               et passez : src={logoAeerk} whiteBg
          ────────────────────────────────────────────────────── */}
          <div className="flex justify-center mb-5">
            <LogoAeerk
              size={108}
              border="lg"
              shadow
              whiteBg
              className="shadow-[0_0_50px_rgba(244,226,74,0.50)]"
              /* src={logoAeerk} */
            />
          </div>

          {/* Titre */}
          <h1 className="text-4xl font-black tracking-tight">
            <span className="text-[#F4E24A]">AE</span><span className="text-white">ECK</span>
          </h1>

          {/* Sous-titre */}
          <p className="text-gray-400 text-sm mt-2 leading-relaxed">
            Association des Élèves et Étudiants<br />de la Commune de Kédougou
          </p>

          {/* Bandeau "Portail Officiel" */}
          <div className="inline-flex items-center gap-2 mt-4
                          bg-[#2A52BE]/20 border border-[#2A52BE]/40
                          rounded-full px-4 py-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F4E24A] animate-pulse" />
            <span className="text-[#F4E24A] text-xs font-semibold tracking-wide uppercase">
              Portail Officiel
            </span>
          </div>
        </div>

        {/* ── Carte formulaire ─────────────────────────────────── */}
        <div className="bg-white rounded-3xl shadow-2xl p-6 md:p-8
                        border border-gray-100">

          {/* Barre colorée AEECK en haut de la carte */}
          <div className="flex h-1 rounded-full overflow-hidden mb-6">
            <div className="flex-1 bg-[#F4E24A]" />
            <div className="flex-1 bg-[#2A52BE]" />
            <div className="flex-1 bg-[#38A344]" />
          </div>

          <h2 className="text-xl font-bold text-gray-900 mb-1">
            {view === 'login' ? 'Connexion' : 'Créer un compte'}
          </h2>
          <p className="text-sm text-gray-500 mb-6">
            {view === 'login'
              ? 'Bienvenue ! Connectez-vous à votre espace.'
              : 'Remplissez le formulaire. Le Bureau validera votre dossier.'}
          </p>

          {view === 'login'
            ? <LoginForm onRegister={() => setView('register')} />
            : <RegisterForm onBack={() => setView('login')} />
          }
        </div>

        {/* ── Pied de page ─────────────────────────────────────── */}
        <p className="text-center text-gray-600 text-xs mt-6">
          AEECK © {new Date().getFullYear()} — Kédougou, Sénégal
        </p>
      </div>
    </div>
  );
}
