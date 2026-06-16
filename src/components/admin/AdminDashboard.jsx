import React, { useState, useRef } from 'react';
import { purgeDatabase } from '../../utils/db';
import {
  Users, CheckCircle, Clock, Home, CreditCard, Vote,
  FileText, ArrowRight, Phone, Mail, Eye, Calendar, Shield, Trash2,
  ChevronRight, BookOpen,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import StatCard from '../ui/StatCard';
import Card, { CardHeader } from '../ui/Card';
import Badge from '../ui/Badge';
import Modal from '../ui/Modal';
import KedCodeChip from '../ui/KedCodeChip';
import { formatDate } from '../../utils/helpers';

// ─── Helpers locaux ────────────────────────────────────────────────────────────
const STATUS_VARIANT = { pending: 'yellow', approved: 'emerald', rejected: 'red' };
const STATUS_LABEL   = { pending: 'En attente', approved: 'Approuvé', rejected: 'Rejeté' };

// StatCard enveloppée dans un bouton quand onClick est fourni
function ClickableStat({ onClick, ...props }) {
  if (!onClick) return <StatCard {...props} />;
  return (
    <button
      onClick={onClick}
      className="w-full text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-2xl"
      title={`Aller vers ${props.label}`}
    >
      <div className="group-hover:ring-2 group-hover:ring-emerald-400/40 group-hover:shadow-md rounded-2xl transition-all duration-200">
        <StatCard {...props} />
      </div>
    </button>
  );
}

// ─── Composant principal ───────────────────────────────────────────────────────
export default function AdminDashboard({ onNavigate }) {
  const { state, dispatch } = useApp();
  const [profileUser, setProfileUser]   = useState(null);
  const [confirmAnnee, setConfirmAnnee] = useState(false);
  const [nouvelleAnneeInput, setNouvelleAnneeInput] = useState('');

  // ── Verrou de sécurité du bouton Purger ──────────────────────────────────────
  // Activé uniquement via 5 clics rapides sur le bandeau "Année académique active"
  const [purgeEnabled, setPurgeEnabled] = useState(false);
  const [clickCount,   setClickCount]   = useState(0);
  const clickTimerRef = useRef(null);

  function handleSecretTap() {
    const next = clickCount + 1;
    setClickCount(next);
    clearTimeout(clickTimerRef.current);
    if (next >= 30) {
      setPurgeEnabled(v => {
        const newVal = !v;
        // Message discret dans la console — invisible pour l'utilisateur final
        console.log(newVal ? '🔓 Purge déverrouillée' : '🔒 Purge verrouillée');
        return newVal;
      });
      setClickCount(0);
    } else {
      // Réinitialise le compteur si les clics s'arrêtent plus de 2 s
      clickTimerRef.current = setTimeout(() => setClickCount(0), 2000);
    }
  }

  const anneeActive = state.config.anneeActive ?? '2026-2027';
  const annees      = state.config.annees ?? [anneeActive];

  async function handlePurge() {
    if (!window.confirm('Voulez-vous vraiment supprimer tous les étudiants et remettre tous les compteurs à zéro ?')) return;
    dispatch({ type: 'PURGE_ALL' });
    await purgeDatabase(); // Supprime aussi tous les fichiers dans IndexedDB
    setPurgeEnabled(false);
  }

  function handleNouvelleAnnee() {
    const annee = nouvelleAnneeInput.trim();
    if (!annee || !/^\d{4}-\d{4}$/.test(annee)) {
      alert('Format invalide. Utilisez le format AAAA-AAAA (ex : 2027-2028).');
      return;
    }
    if (!window.confirm(`Passer à l'année académique ${annee} ?\n\nLes données actuelles (étudiants, élections, logements) seront archivées et consultables via le sélecteur d'année. Une nouvelle page blanche s'ouvrira pour ${annee}.`)) return;
    dispatch({ type: 'NOUVELLE_ANNEE', payload: annee });
    setConfirmAnnee(false);
    setNouvelleAnneeInput('');
  }

  function handleChangeAnnee(annee) {
    dispatch({ type: 'UPDATE_CONFIG', payload: { anneeActive: annee } });
  }

  // ── Données filtrées par année active (filtre strict) ───────────────────────
  const students = state.users.filter(u =>
    u.role === 'student' && u.anneeAcademique === anneeActive
  );

  const stats = {
    total:           students.length,
    pendingAccounts: students.filter(u => u.status === 'pending').length,
    approved:        students.filter(u => u.status === 'approved').length,
    pendingHousing:  state.housingApplications.filter(a => a.status === 'pending' && a.anneeAcademique === anneeActive).length,
    paidHousing:     state.housingRequests.filter(r => r.paymentStatus === 'paid' && r.anneeAcademique === anneeActive).length,
    votes:           state.votes.filter(v => v.anneeAcademique === anneeActive).length,
  };

  // 5 dernières inscriptions étudiantes (tri anti-chronologique)
  const recentApps = [...students]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  // 3 dernières demandes de logement de l'année active
  const recentHousing = [...state.housingApplications]
    .filter(a => a.anneeAcademique === anneeActive)
    .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt))
    .slice(0, 3)
    .map(a => ({ ...a, user: state.users.find(u => u.id === a.userId) }));

  return (
    <div className="space-y-6 animate-fade-in">

      {/* En-tête ─────────────────────────────────────────────────────────────── */}
      {/* Mobile : pile verticale. Desktop (sm+) : ligne horizontale */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Tableau de bord</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
            Vue d'ensemble de l'activité AEECK.
          </p>
        </div>

        {/* Actions — pleine largeur sur mobile, alignées à droite sur desktop */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Sélecteur d'année académique — min-h-[44px] pour confort tactile */}
          <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800
                          border border-gray-200 dark:border-gray-700
                          rounded-xl px-3 min-h-[44px] flex-1 sm:flex-none">
            <BookOpen size={14} className="text-gray-500 dark:text-gray-400 flex-shrink-0" />
            <select
              value={anneeActive}
              onChange={e => handleChangeAnnee(e.target.value)}
              className="text-sm font-semibold text-gray-800 dark:text-gray-200
                         bg-transparent border-none outline-none cursor-pointer flex-1"
            >
              {annees.map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            {annees.length > 1 && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                {anneeActive === annees[annees.length - 1] ? '● Actif' : '📁 Archive'}
              </span>
            )}
          </div>

          {/* Nouvelle année — min-h-[44px] */}
          <button
            onClick={() => setConfirmAnnee(true)}
            className="flex items-center gap-2 px-4 min-h-[44px]
                       bg-emerald-600 hover:bg-emerald-700 active:scale-95
                       text-white font-semibold rounded-xl shadow-sm
                       transition-all duration-150 text-sm whitespace-nowrap"
          >
            <ChevronRight size={14} /> Nouvelle année
          </button>

          {/* Purge — visible uniquement si déverrouillé */}
          {purgeEnabled && (
            <button
              onClick={handlePurge}
              className="flex items-center gap-2 px-4 min-h-[44px]
                         bg-red-600 hover:bg-red-700 active:scale-95
                         text-white font-semibold rounded-xl shadow-sm
                         transition-all text-sm ring-2 ring-red-400 ring-offset-1
                         animate-pulse whitespace-nowrap"
            >
              <Trash2 size={14} /> Purger
            </button>
          )}
        </div>
      </div>

      {/* Bandeau année active — 5 clics rapides déverrouillent le bouton Purger */}
      <div
        onClick={handleSecretTap}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm cursor-default select-none
                   transition-colors duration-300
                   bg-emerald-50 dark:bg-emerald-900/20 border
                   border-emerald-200 dark:border-emerald-700"
      >
        <span className={`w-2 h-2 rounded-full flex-shrink-0 transition-colors duration-300 ${
          purgeEnabled ? 'bg-red-500' : 'bg-emerald-500'
        }`} />
        <span className={`font-semibold transition-colors duration-300 ${
          purgeEnabled
            ? 'text-red-700 dark:text-red-400'
            : 'text-emerald-800 dark:text-emerald-300'
        }`}>
          Année académique active : {anneeActive}
          {purgeEnabled && <span className="ml-2 text-xs font-normal opacity-70">— mode maintenance</span>}
        </span>
        {annees.length > 1 && anneeActive !== annees[annees.length - 1] && !purgeEnabled && (
          <span className="ml-2 text-amber-600 dark:text-amber-400 text-xs font-semibold">
            📁 Mode consultation archives
          </span>
        )}
      </div>

      {/* ── Statistiques — connectées au state global ─────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">

        {/* Inscrits → Gestion des inscriptions */}
        <ClickableStat
          label="Inscrits"
          value={stats.total}
          icon={Users}
          color="emerald"
          sub={`${stats.approved} approuvé${stats.approved > 1 ? 's' : ''}`}
          onClick={() => onNavigate('applications')}
        />

        {/* Comptes en attente → Gestion des inscriptions (si > 0) */}
        <ClickableStat
          label="Comptes en attente"
          value={stats.pendingAccounts}
          icon={Clock}
          color="gold"
          sub="Dossiers à valider"
          onClick={stats.pendingAccounts > 0 ? () => onNavigate('applications') : undefined}
        />

        {/* Approuvés — non cliquable (info pure) */}
        <StatCard
          label="Approuvés"
          value={stats.approved}
          icon={CheckCircle}
          color="blue"
        />

        {/* Demandes logement (housingApplications en pending) → housing-admin */}
        <ClickableStat
          label="Demandes logement"
          value={stats.pendingHousing}
          icon={FileText}
          color="red"
          sub="En attente de traitement"
          onClick={stats.pendingHousing > 0 ? () => onNavigate('housing-admin') : undefined}
        />

        {/* Paiements confirmés → payments */}
        <ClickableStat
          label="Paiements confirmés"
          value={stats.paidHousing}
          icon={CreditCard}
          color="purple"
          onClick={() => onNavigate('payments')}
        />

        {/* Votes — état.votes (Commission Électorale d'Aïssatou) */}
        <StatCard
          label="Votes enregistrés"
          value={stats.votes}
          icon={Vote}
          color="emerald"
          sub={stats.votes > 0 ? 'Scrutin en cours ou passé' : 'Aucun vote encore'}
        />
      </div>

      {/* ── Demandes de logement récentes ─────────────────────────────────── */}
      {recentHousing.length > 0 && (
        <Card>
          <CardHeader
            title="Demandes de logement récentes"
            action={
              <button
                onClick={() => onNavigate('housing-admin')}
                className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1"
              >
                Voir tout <ArrowRight size={11} />
              </button>
            }
          />
          <div className="space-y-3">
            {recentHousing.map(app => (
              <div key={app.id} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {app.user?.firstName?.[0]}{app.user?.lastName?.[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                      {app.user?.firstName} {app.user?.lastName}
                    </p>
                    <p className="text-xs text-gray-400 truncate">
                      {app.etablissement} · {app.niveau}
                    </p>
                  </div>
                </div>
                <Badge variant={STATUS_VARIANT[app.status] ?? 'yellow'}>
                  {STATUS_LABEL[app.status] ?? app.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ── Dernières inscriptions — bouton "Voir fiche" au survol ────────── */}
      <Card>
        <CardHeader
          title="Dernières inscriptions"
          action={
            <button
              onClick={() => onNavigate('applications')}
              className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-1"
            >
              Voir tout <ArrowRight size={11} />
            </button>
          }
        />

        {recentApps.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">Aucune inscription.</p>
        ) : (
          <div className="space-y-1">
            {recentApps.map(user => (
              <div
                key={user.id}
                className="flex items-center justify-between gap-2 rounded-xl px-2 py-2 -mx-2 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors group"
              >
                {/* Avatar + Nom + Date */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-white text-xs font-black flex items-center justify-center flex-shrink-0 shadow-sm">
                    {user.firstName?.[0]}{user.lastName?.[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate leading-tight">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 leading-tight">
                      {formatDate(user.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Droite : badge statut + bouton "Voir fiche" (apparaît au survol) */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Pastille statut */}
                  <Badge variant={STATUS_VARIANT[user.status] ?? 'yellow'}>
                    {STATUS_LABEL[user.status] ?? user.status}
                  </Badge>

                  {/* Bouton œil — visible uniquement au hover de la ligne */}
                  <button
                    onClick={() => setProfileUser(user)}
                    title="Voir la fiche"
                    className="w-7 h-7 rounded-lg flex items-center justify-center
                               text-gray-300 dark:text-gray-600
                               hover:text-emerald-600 dark:hover:text-emerald-400
                               hover:bg-emerald-50 dark:hover:bg-emerald-900/30
                               opacity-0 group-hover:opacity-100
                               transition-all duration-150 focus:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <Eye size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── Boutons d'Action Rapide — navigation câblée via onNavigate ───── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: 'Gérer les inscriptions',
            icon:  Users,
            page:  'applications',
            color: 'from-emerald-500 to-emerald-700',
            desc:  'Valider et gérer les comptes',
          },
          {
            label: 'Demandes Logement',
            icon:  Home,
            page:  'housing-admin',
            color: 'from-amber-400 to-amber-600',
            desc:  'Traiter les dossiers',
            badge: stats.pendingHousing > 0 ? stats.pendingHousing : null,
          },
          {
            label: 'Paiements',
            icon:  CreditCard,
            page:  'payments',
            color: 'from-blue-500 to-blue-700',
            desc:  'Confirmer les virements',
          },
        ].map(({ label, icon: Icon, page, color, desc, badge }) => (
          <button
            key={page}
            onClick={() => onNavigate(page)}
            className={`bg-gradient-to-br ${color} text-white rounded-2xl p-5 text-left
                        hover:scale-[1.02] active:scale-[0.98] transition-all duration-200
                        shadow-sm relative overflow-hidden group focus:outline-none
                        focus-visible:ring-2 focus-visible:ring-white/60`}
          >
            {/* Halo décoratif en fond */}
            <div className="absolute right-0 top-0 w-24 h-24 rounded-full bg-white/10
                            -translate-y-6 translate-x-6 group-hover:scale-125
                            transition-transform duration-500 pointer-events-none" />

            {/* Badge compteur (logement en attente) */}
            {badge && (
              <span className="absolute top-3 right-3 min-w-[22px] h-[22px] px-1
                               bg-white/30 text-white text-xs font-black rounded-full
                               flex items-center justify-center">
                {badge}
              </span>
            )}

            <Icon size={24} className="mb-3 opacity-90 relative z-10" />
            <p className="font-bold text-sm relative z-10">{label}</p>
            <p className="text-xs text-white/70 mt-0.5 relative z-10">{desc}</p>

            {/* Flèche qui glisse à droite au hover */}
            <ArrowRight
              size={14}
              className="absolute bottom-4 right-4 opacity-40
                         group-hover:opacity-90 group-hover:translate-x-1
                         transition-all duration-200 z-10"
            />
          </button>
        ))}
      </div>

      {/* ── Modal : transition nouvelle année ────────────────────────────── */}
      <Modal
        open={confirmAnnee}
        onClose={() => { setConfirmAnnee(false); setNouvelleAnneeInput(''); }}
        title="Nouvelle année académique"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3 pt-2 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center text-2xl">
              📅
            </div>
            <p className="font-black text-gray-900 dark:text-gray-100">Passer à une nouvelle année</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed max-w-xs">
              Les données de <strong>{anneeActive}</strong> seront archivées et consultables.
              Une nouvelle page blanche s'ouvrira pour la prochaine année.
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
              Nouvelle année (format AAAA-AAAA)
            </label>
            <input
              type="text"
              placeholder="2027-2028"
              value={nouvelleAnneeInput}
              onChange={e => setNouvelleAnneeInput(e.target.value)}
              className="input-field w-full"
            />
          </div>
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
            ⚠️ Compteurs KED, élections et attributions de logements remis à zéro pour la nouvelle année. Les archives restent consultables.
          </div>
          <div className="flex gap-3 pt-1">
            <button
              onClick={() => { setConfirmAnnee(false); setNouvelleAnneeInput(''); }}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
            >
              Annuler
            </button>
            <button
              onClick={handleNouvelleAnnee}
              className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-all shadow-sm"
            >
              Confirmer la transition
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Modal : fiche rapide étudiant ─────────────────────────────────── */}
      <Modal
        open={!!profileUser}
        onClose={() => setProfileUser(null)}
        title="Fiche étudiant"
        size="sm"
      >
        {profileUser && (
          <div className="space-y-5">

            {/* Identité + KED */}
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700
                              text-white text-xl font-black flex items-center justify-center flex-shrink-0 shadow-md">
                {profileUser.firstName?.[0]}{profileUser.lastName?.[0]}
              </div>
              <div className="min-w-0">
                <p className="font-black text-gray-900 dark:text-gray-100 text-lg leading-tight truncate">
                  {profileUser.firstName} {profileUser.lastName}
                </p>
                {profileUser.kedCode && (
                  <div className="mt-1">
                    <KedCodeChip code={profileUser.kedCode} variant="inline" />
                  </div>
                )}
              </div>
            </div>

            {/* Bloc statut coloré */}
            <div className={`rounded-xl px-4 py-3 flex items-center justify-between gap-2 border ${
              profileUser.status === 'approved'
                ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-700'
                : profileUser.status === 'rejected'
                  ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700'
                  : 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-700'
            }`}>
              <div className="flex items-center gap-2">
                <Shield size={15} className={
                  profileUser.status === 'approved' ? 'text-emerald-600 dark:text-emerald-400' :
                  profileUser.status === 'rejected' ? 'text-red-500 dark:text-red-400' :
                  'text-yellow-600 dark:text-yellow-400'
                } />
                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  Statut du compte
                </span>
              </div>
              <Badge variant={STATUS_VARIANT[profileUser.status] ?? 'yellow'}>
                {STATUS_LABEL[profileUser.status] ?? profileUser.status}
              </Badge>
            </div>

            {/* Coordonnées */}
            <div className="space-y-2.5">
              {profileUser.email && (
                <div className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
                  <Mail size={15} className="text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  <span className="truncate">{profileUser.email}</span>
                </div>
              )}
              {profileUser.phone && (
                <div className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
                  <Phone size={15} className="text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  <span>{profileUser.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
                <Calendar size={15} className="text-gray-400 dark:text-gray-500 flex-shrink-0" />
                <span>Inscrit le {formatDate(profileUser.createdAt)}</span>
              </div>
              {profileUser.approvedAt && (
                <div className="flex items-center gap-3 text-sm text-emerald-600 dark:text-emerald-400">
                  <CheckCircle size={15} className="flex-shrink-0" />
                  <span>Approuvé le {formatDate(profileUser.approvedAt)}</span>
                </div>
              )}
            </div>

            {/* CTA — naviguer vers la gestion complète */}
            <button
              onClick={() => { setProfileUser(null); onNavigate('applications'); }}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl
                         bg-emerald-600 hover:bg-emerald-700 active:scale-95
                         text-white text-sm font-semibold transition-all duration-150 shadow-sm"
            >
              <span>Voir dans les inscriptions</span>
              <ArrowRight size={15} />
            </button>
          </div>
        )}
      </Modal>

    </div>
  );
}
