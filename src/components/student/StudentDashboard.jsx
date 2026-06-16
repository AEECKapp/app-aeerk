import React from 'react';
import {
  Vote, Home, Bus, Award,
  CheckCircle, Clock, AlertTriangle, CreditCard, XCircle,
  Building2, BedDouble, DoorOpen,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import ProfileCard from './ProfileCard';
import { isElectionActive } from '../../utils/helpers';

// ── Carte de statut cliquable ────────────────────────────────────────────────
function StatusCard({ icon: Icon, iconColor, title, badge, badgeColor, onClick, subtitle }) {
  const colors = {
    emerald: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    yellow:  'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300',
    red:     'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300',
    gray:    'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400',
    blue:    'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
  };
  return (
    <button
      onClick={onClick}
      className="w-full bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700
                 rounded-2xl p-4 text-left hover:border-emerald-200 dark:hover:border-emerald-700
                 hover:shadow-sm transition-all active:scale-[0.98]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${iconColor}`}>
            <Icon size={18} />
          </div>
          <div>
            <p className="font-semibold text-sm text-gray-900 dark:text-gray-100">{title}</p>
            {subtitle && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
        </div>
        {badge && (
          <span className={`text-[10px] font-bold px-2 py-1 rounded-full flex-shrink-0 ${colors[badgeColor] ?? colors.gray}`}>
            {badge}
          </span>
        )}
      </div>
    </button>
  );
}

export default function StudentDashboard({ onNavigate }) {
  const { currentUser } = useAuth();
  const { state } = useApp();
  const electionLive = isElectionActive(state.config);
  const alreadyVoted = currentUser?.hasVoted;

  // ── Calcul des statuts pour les cartes résumé ────────────────────────────
  const myHousingReq = state.housingRequests.find(r => r.userId === currentUser?.id);
  const myHousingApp = state.housingApplications?.find(a => a.userId === currentUser?.id);
  const myRegs       = state.caravaneRegistrations.filter(r => r.kedCode === currentUser?.kedCode);

  // Statut logement
  const housingBadge = (() => {
    if (myHousingReq?.paymentStatus === 'paid')    return { label: 'Payé ✓',          color: 'emerald' };
    if (myHousingReq?.paymentStatus === 'pending')  return { label: 'En vérification', color: 'yellow'  };
    if (myHousingReq?.paymentStatus === 'rejected') return { label: 'Reçu rejeté',     color: 'red'     };
    if (myHousingReq)                               return { label: 'Non payé',        color: 'red'     };
    if (myHousingApp?.status === 'pending')         return { label: 'Dossier soumis',  color: 'yellow'  };
    if (myHousingApp?.status === 'approved')        return { label: 'Logement attribué ✓', color: 'emerald' };
    if (myHousingApp?.status === 'rejected')        return { label: 'Rejeté',          color: 'red'     };
    return { label: 'Aucune demande', color: 'gray' };
  })();

  // Logement attribué manuellement par l'admin
  const assignedHousing = myHousingApp?.status === 'approved' && myHousingApp?.appartement
    ? myHousingApp
    : null;

  // Statut caravane
  const caravaneBadge = (() => {
    if (myRegs.length === 0) return { label: 'Non inscrit', color: 'gray' };
    const hasPaid    = myRegs.some(r => r.paymentStatus === 'paid');
    const hasPending = myRegs.some(r => r.paymentStatus === 'pending');
    if (hasPaid)    return { label: `${myRegs.length} voyage${myRegs.length > 1 ? 's' : ''} · Payé ✓`, color: 'emerald' };
    if (hasPending) return { label: 'Paiement en attente', color: 'yellow' };
    return { label: `${myRegs.length} inscrit · Non payé`, color: 'red' };
  })();

  return (
    <div className="space-y-5 animate-fade-in">

      {/* ── Titre ─────────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">
          Bonjour, {currentUser?.firstName} 👋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
          Bienvenue sur votre espace AEECK.
        </p>
      </div>

      {/* ── Profil & Code KED ─────────────────────────────────────────────── */}
      <ProfileCard />

      {/* ── Bannière : Logement attribué ──────────────────────────────────── */}
      {assignedHousing && (
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-2xl p-5 shadow-md">

          {/* Titre */}
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
              <Home size={18} className="text-white" />
            </div>
            <div>
              <p className="font-black text-white text-sm">Votre logement a été attribué</p>
              <p className="text-emerald-200 text-[10px]">Confirmé par l'administration AEECK</p>
            </div>
            <span className="ml-auto text-white text-lg">🏠</span>
          </div>

          {/* Détails */}
          <div className="space-y-2">
            {/* Appartement / Immeuble */}
            <div className="flex items-center gap-3 bg-white/15 rounded-xl px-4 py-2.5">
              <Building2 size={15} className="text-emerald-200 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] text-emerald-300 font-semibold uppercase tracking-wide">
                  Appartement / Immeuble
                </p>
                <p className="text-white font-bold text-sm truncate">
                  {assignedHousing.appartement}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {/* Chambre */}
              <div className="flex items-center gap-2.5 bg-white/15 rounded-xl px-3 py-2.5">
                <DoorOpen size={14} className="text-emerald-200 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-emerald-300 font-semibold uppercase tracking-wide">
                    Chambre
                  </p>
                  <p className="text-white font-bold text-sm truncate">
                    {assignedHousing.chambre}
                  </p>
                </div>
              </div>

              {/* Lit */}
              <div className="flex items-center gap-2.5 bg-white/15 rounded-xl px-3 py-2.5">
                <BedDouble size={14} className="text-emerald-200 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-emerald-300 font-semibold uppercase tracking-wide">
                    Lit
                  </p>
                  <p className="text-white font-bold text-sm truncate">
                    {assignedHousing.lit}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Récapitulatif ligne */}
          <div className="mt-3 pt-3 border-t border-white/20">
            <p className="text-emerald-100 text-xs leading-relaxed">
              <CheckCircle size={11} className="inline mr-1 text-emerald-300" />
              <strong>{assignedHousing.appartement}</strong>
              {' — '}
              <strong>{assignedHousing.chambre}</strong>
              {' — '}
              <strong>{assignedHousing.lit}</strong>
            </p>
          </div>
        </div>
      )}

      {/* ── Alerte scrutin ────────────────────────────────────────────────── */}
      {electionLive && !alreadyVoted && (
        <button
          onClick={() => onNavigate('vote')}
          className="w-full bg-gradient-to-r from-gold-500 to-gold-600 text-white rounded-2xl
                     px-5 py-4 flex items-center gap-4 shadow-md
                     hover:scale-[1.01] active:scale-[0.99] transition-transform"
        >
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Vote size={22} />
          </div>
          <div className="text-left">
            <p className="font-bold">Scrutin en cours !</p>
            <p className="text-xs text-gold-100 mt-0.5">Exercez votre droit de vote maintenant.</p>
          </div>
          <span className="ml-auto text-xl">→</span>
        </button>
      )}

      {electionLive && alreadyVoted && (
        <div className="w-full bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700
                        rounded-2xl px-5 py-4 flex items-center gap-3">
          <Award className="text-blue-600 dark:text-blue-400 flex-shrink-0" size={22} />
          <div>
            <p className="font-bold text-blue-800 dark:text-blue-300 text-sm">Vote enregistré</p>
            <p className="text-xs text-blue-600 dark:text-blue-400">
              Vous avez déjà voté lors de ce scrutin. Merci !
            </p>
          </div>
        </div>
      )}

      {/* ── Mes statuts — résumé cliquable ────────────────────────────────── */}
      <div>
        <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
          Mes services
        </p>
        <div className="space-y-2">
          <StatusCard
            icon={Home}
            iconColor="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400"
            title="Mon Logement"
            subtitle="Paiement des frais · Attribution chambre"
            badge={housingBadge.label}
            badgeColor={housingBadge.color}
            onClick={() => onNavigate('housing')}
          />
          <StatusCard
            icon={Bus}
            iconColor="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
            title="Caravane Sociale"
            subtitle="Voyages Dakar → Kédougou"
            badge={caravaneBadge.label}
            badgeColor={caravaneBadge.color}
            onClick={() => onNavigate('caravane')}
          />
          <StatusCard
            icon={Vote}
            iconColor="bg-gold-100 dark:bg-yellow-900/30 text-gold-600 dark:text-yellow-400"
            title="Élections"
            subtitle={electionLive ? 'Scrutin en cours — votez maintenant' : 'Aucun scrutin actif'}
            badge={electionLive ? (alreadyVoted ? 'Voté ✓' : '🔴 En cours') : null}
            badgeColor={alreadyVoted ? 'emerald' : 'red'}
            onClick={() => onNavigate('vote')}
          />
        </div>
      </div>
    </div>
  );
}
