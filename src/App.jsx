import React, { useState, useEffect } from 'react';
import { AppProvider } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { canAccess } from './utils/security';
import { ShieldCheck, Copy, CheckCheck } from 'lucide-react';

// Pages & Layout
import AuthPage from './pages/AuthPage';
import Layout from './components/layout/Layout';

// Admin
import AdminDashboard          from './components/admin/AdminDashboard';
import ApplicationsPanel       from './components/admin/ApplicationsPanel';
import HousingApplicationsPanel from './components/admin/HousingApplicationsPanel';
import PaymentsPanel           from './components/admin/PaymentsPanel';
import TrombinoscopeAdmin      from './components/admin/TrombinoscopeAdmin';

// Étudiant
import StudentDashboard  from './components/student/StudentDashboard';

// Logement
import HousingModule     from './components/housing/HousingModule';

// Élections
import VotingInterface   from './components/elections/VotingInterface';
import ElectionAdmin     from './components/elections/ElectionAdmin';

// Caravane
import CaravaneModule    from './components/caravane/CaravaneModule';
import CaravaneAdmin     from './components/caravane/CaravaneAdmin';

// Histoire
import HistoirePage      from './components/histoire/HistoirePage';

// Paramètres
import SettingsPage      from './pages/SettingsPage';

// ─── Modal bienvenue — première connexion ─────────────────────────────────────
// Affiché une seule fois lorsque l'étudiant se connecte pour la première fois
// avec son mot de passe personnel. Le système a déjà remplacé ce mot de passe
// par le Code KED officiel en arrière-plan.
function FirstLoginModal({ kedCode, onClose }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(kedCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-fade-in">
      {/* Fond semi-transparent */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Carte */}
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">

        {/* Bande de couleurs AEECK */}
        <div className="flex h-1.5">
          <div className="flex-1 bg-[#F4E24A]" />
          <div className="flex-1 bg-[#2A52BE]" />
          <div className="flex-1 bg-[#38A344]" />
        </div>

        {/* En-tête vert AEECK */}
        <div className="bg-gradient-to-br from-emerald-700 to-emerald-600 px-6 pt-6 pb-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="text-white" size={34} />
          </div>
          <h2 className="text-white text-2xl font-black tracking-tight">
            Bienvenue dans votre<br />espace AEECK !
          </h2>
          <p className="text-emerald-100 text-sm mt-2">
            Votre dossier a été validé par le Bureau.
          </p>
        </div>

        {/* Corps */}
        <div className="px-6 py-6 space-y-5">

          {/* Message principal */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-4 text-sm text-amber-900 leading-relaxed">
            <p className="font-bold mb-1">⚠️ Information importante</p>
            <p>
              Votre mot de passe personnel a été <strong>supprimé et remplacé définitivement</strong> par
              votre <strong>Code Unique officiel</strong> ci-dessous. Notez-le soigneusement.
            </p>
          </div>

          {/* Code KED mis en avant */}
          <div>
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider mb-2 text-center">
              Votre nouveau mot de passe permanent
            </p>
            <div className="flex items-center gap-3 bg-gray-900 rounded-2xl px-5 py-4">
              <code className="flex-1 text-center text-[#F4E24A] text-2xl font-black tracking-widest">
                {kedCode}
              </code>
              <button
                onClick={handleCopy}
                title="Copier le code"
                className="flex-shrink-0 w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20
                           flex items-center justify-center transition-all text-white"
              >
                {copied
                  ? <CheckCheck size={16} className="text-emerald-400" />
                  : <Copy size={15} />
                }
              </button>
            </div>
            {copied && (
              <p className="text-xs text-emerald-600 text-center mt-1.5 font-medium">
                Code copié dans le presse-papier ✓
              </p>
            )}
          </div>

          {/* Rappel connexions futures */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3 text-xs text-blue-800 leading-relaxed">
            <p>
              <strong>Pour vos prochaines connexions</strong>, utilisez uniquement votre
              adresse email et ce Code KED comme mot de passe. Votre mot de passe
              précédent ne fonctionnera plus.
            </p>
          </div>

          {/* Bouton de confirmation */}
          <button
            onClick={onClose}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98]
                       text-white font-bold rounded-xl transition-all text-sm"
          >
            J'ai bien noté mon Code KED — Accéder à mon espace
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Routeur interne ──────────────────────────────────────────────────────────
function AppRouter() {
  const { currentUser, firstLoginKed, clearFirstLogin } = useAuth();

  const defaultPage = (role) => {
    if (role === 'admin')     return 'dashboard';
    if (role === 'electoral') return 'election-admin';
    return 'dashboard';
  };

  const [activePage, setActivePage] = useState('dashboard');

  useEffect(() => {
    if (currentUser) setActivePage(defaultPage(currentUser.role));
  }, [currentUser?.id]);

  if (!currentUser) return <AuthPage />;

  function renderPage() {
    const role = currentUser.role;

    // ── Guard RBAC : page non autorisée → redirection silencieuse ─────────
    if (!canAccess(role, activePage)) {
      return role === 'admin'     ? <AdminDashboard onNavigate={setActivePage} /> :
             role === 'electoral' ? <ElectionAdmin /> :
                                    <StudentDashboard onNavigate={setActivePage} />;
    }

    // ── Administrateur ────────────────────────────────────────────────────
    if (role === 'admin') {
      switch (activePage) {
        case 'applications':   return <ApplicationsPanel />;
        case 'housing-admin':  return <HousingApplicationsPanel />;
        case 'payments':       return <PaymentsPanel />;
        case 'caravane-admin': return <CaravaneAdmin />;
        case 'patrimoine':     return <TrombinoscopeAdmin />;
        case 'histoire':       return <HistoirePage />;
        case 'settings':       return <SettingsPage />;
        default:               return <AdminDashboard onNavigate={setActivePage} />;
      }
    }

    // ── Commission Électorale ─────────────────────────────────────────────
    if (role === 'electoral') {
      if (activePage === 'histoire') return <HistoirePage />;
      if (activePage === 'settings') return <SettingsPage />;
      return <ElectionAdmin />;
    }

    // ── Étudiant ──────────────────────────────────────────────────────────
    switch (activePage) {
      case 'housing':  return <HousingModule />;
      case 'vote':     return <VotingInterface />;
      case 'caravane': return <CaravaneModule />;
      case 'histoire': return <HistoirePage />;
      case 'settings': return <SettingsPage />;
      default:         return <StudentDashboard onNavigate={setActivePage} />;
    }
  }

  return (
    <>
      <Layout activePage={activePage} onNavigate={setActivePage}>
        {renderPage()}
      </Layout>

      {/* Modal première connexion — monté par-dessus tout le layout */}
      {firstLoginKed && (
        <FirstLoginModal kedCode={firstLoginKed} onClose={clearFirstLogin} />
      )}
    </>
  );
}

// ─── Entrée avec providers ────────────────────────────────────────────────────
export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </AppProvider>
  );
}
