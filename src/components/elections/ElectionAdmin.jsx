import React, { useState } from 'react';
import {
  Plus, Calendar, CheckCircle, XCircle, AlertTriangle,
  Zap, ZapOff, Users, BarChart3, ShieldCheck, User, FileText,
  Trophy, Clock, Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Card, { CardHeader } from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import CoalitionCard from './CoalitionCard';
import { isElectionActive, formatDate, uid } from '../../utils/helpers';
import { sanitize } from '../../utils/security';

// ─── Validation de cohérence des dates ───────────────────────────────────────
/**
 * Retourne un objet { ok, warning, mode }
 *   mode: 'scheduled'  → dates renseignées et cohérentes
 *         'force'      → dates renseignées mais incohérentes (end <= start, ou déjà expirées)
 *         'immediate'  → aucune date renseignée, lancement immédiat sans limite
 */
function validateSchedule(startDate, startTime, endDate, endTime) {
  const hasDates = startDate && startTime && endDate && endTime;

  if (!hasDates) {
    return {
      ok:   true,
      mode: 'immediate',
      warning: null,
    };
  }

  const start = new Date(`${startDate}T${startTime}`);
  const end   = new Date(`${endDate}T${endTime}`);
  const now   = new Date();

  if (end <= start) {
    return {
      ok:   false,
      mode: 'force',
      warning: "La date de fin est antérieure ou égale à la date de début. Vérifiez la planification.",
    };
  }

  if (end < now) {
    return {
      ok:   false,
      mode: 'force',
      warning: "La période planifiée est entièrement dans le passé. Le scrutin s'ouvrira malgré tout.",
    };
  }

  return {
    ok:   true,
    mode: 'scheduled',
    warning: null,
  };
}

// ─── Sous-composant : bannière de statut ──────────────────────────────────────
/**
 * isScrutinEnCours : état local synchronisé avec le contexte global.
 * Le point "live" utilise la structure animate-ping recommandée par Tailwind
 * pour un rendu identique sur tous les navigateurs.
 */
function ScrutinStatusBanner({ isScrutinEnCours, totalVotes, approvedCoals, config, onLaunch, onStop, onReset, isLocked }) {
  return (
    <div className={`rounded-2xl px-5 py-4 flex items-center border-2 transition-all duration-500 ${
      isScrutinEnCours
        ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-400 dark:border-emerald-600'
        : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
    }`}>

      {/* ── Point de statut ──────────────────────────────────────────────── */}
      {isScrutinEnCours ? (
        /* Point vert clignotant — effet "live" double couche */
        <span className="relative flex h-3 w-3 mr-3 flex-shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
        </span>
      ) : (
        /* Point gris fixe */
        <span className="inline-flex h-3 w-3 mr-3 rounded-full bg-gray-300 dark:bg-gray-600 flex-shrink-0" />
      )}

      {/* ── Texte ────────────────────────────────────────────────────────── */}
      <div className="flex-1 min-w-0">
        <p className={`font-black text-base leading-tight ${
          isScrutinEnCours
            ? 'text-emerald-800 dark:text-emerald-300'
            : 'text-gray-600 dark:text-gray-400'
        }`}>
          Scrutin {isScrutinEnCours ? 'EN COURS' : 'INACTIF'}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
          {totalVotes} vote(s) · {approvedCoals.length} coalition(s) validée(s)
        </p>
        {/* Dates planifiées */}
        {config.electionStartDate && config.electionEndDate && (
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 flex items-center gap-1">
            <Clock size={10} />
            {formatDate(config.electionStartDate)} → {formatDate(config.electionEndDate)}
          </p>
        )}
      </div>

      {/* ── Boutons d'action ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2 items-end">
        {isScrutinEnCours ? (
          <button
            onClick={onStop}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold
                       bg-red-500/10 text-red-500 border border-red-500/20
                       hover:bg-red-500/20 active:scale-95 transition-all duration-150
                       dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20 dark:hover:bg-red-500/20"
          >
            <ZapOff size={13} /> Clôturer le scrutin
          </button>
        ) : (
          <Button size="sm" onClick={onLaunch}>
            <Zap size={14} /> Lancer le scrutin
          </Button>
        )}
        {/* Supprimer toutes les données du scrutin */}
        <button
          onClick={!isLocked ? onReset : undefined}
          disabled={isLocked}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold
                     border transition-all duration-150
                     ${isLocked
                       ? 'opacity-40 cursor-not-allowed pointer-events-none bg-gray-100 dark:bg-gray-800 text-gray-400 border-gray-200 dark:border-gray-700'
                       : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-500 border-gray-200 dark:border-gray-700 active:scale-95'
                     }`}
        >
          <Trash2 size={12} /> Supprimer le scrutin
        </button>
      </div>
    </div>
  );
}

// ─── Sous-composant : formulaire de planification ─────────────────────────────
function PlanificationForm({ form, setForm, onSave, saved }) {
  return (
    <Card>
      <CardHeader
        title="Planifier le scrutin"
        subtitle="Définissez la plage horaire officielle du vote (optionnel)."
      />
      <form onSubmit={onSave} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Début — Date</label>
            <input
              type="date"
              className="input-field"
              value={form.startDate}
              onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Début — Heure</label>
            <input
              type="time"
              className="input-field"
              value={form.startTime}
              onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Fin — Date</label>
            <input
              type="date"
              className="input-field"
              value={form.endDate}
              onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">Fin — Heure</label>
            <input
              type="time"
              className="input-field"
              value={form.endTime}
              onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))}
            />
          </div>
        </div>

        <Button type="submit" variant="outline" className="w-full">
          {saved
            ? <><CheckCircle size={15} className="text-emerald-600" /> Planification enregistrée !</>
            : <><Calendar size={15} /> Enregistrer la planification</>}
        </Button>
      </form>
    </Card>
  );
}

// ─── Sous-composant : résultats ───────────────────────────────────────────────
// Les scores et barres sont masqués pendant le scrutin (confidentialité).
// Ils s'affichent uniquement après clôture officielle.
function ResultsSection({ results, totalVotes, isScrutinEnCours }) {
  return (
    <Card>
      <CardHeader
        title="Résultats"
        subtitle={
          isScrutinEnCours
            ? 'Masqués pendant le scrutin'
            : totalVotes > 0
              ? `${totalVotes} suffrage(s) exprimé(s) — résultats anonymisés`
              : 'Aucun vote enregistré'
        }
      />

      {/* ── Scrutin en cours : résultats verrouillés ── */}
      {isScrutinEnCours ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-center">
          <p className="text-zinc-400 text-sm leading-relaxed">
            🗳️ Scrutin en cours… Les résultats seront visibles dès la fermeture des votes.
          </p>
        </div>
      ) : totalVotes === 0 ? (

        /* ── Scrutin terminé mais aucun vote ── */
        <div className="flex flex-col items-center py-8 gap-3 text-gray-400 dark:text-gray-600">
          <BarChart3 size={36} className="opacity-30" />
          <p className="text-sm">Aucun suffrage enregistré pour ce scrutin.</p>
        </div>
      ) : (

        /* ── Scrutin terminé avec votes : affichage complet ── */
        <div className="space-y-4 animate-fade-in">

          {/* Bannière vainqueur */}
          {(() => {
            const winner = results[0];
            const isTie  = results.length > 1 && results[0].count === results[1].count;
            return winner?.count > 0 ? (
              <div className="bg-amber-500/10 border border-amber-500/30 p-6 rounded-2xl text-center shadow-lg">
                <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mx-auto mb-3">
                  <Trophy size={24} className="text-amber-500" />
                </div>
                {isTie ? (
                  <p className="font-black text-gray-900 dark:text-gray-100">
                    🤝 Égalité parfaite — la Commission tranche
                  </p>
                ) : (
                  <>
                    <p className="font-black text-gray-900 dark:text-gray-100 text-base mb-1">
                      🎉 Victoire officielle !
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      La coalition <strong className="text-amber-600 dark:text-amber-400">{winner.name}</strong> remporte les élections de l'AEECK.
                    </p>
                  </>
                )}
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-zinc-900/90 text-zinc-300 border border-zinc-800 rounded-full text-sm font-medium mt-3 shadow-inner mx-auto">
                  📊 Suffrages exprimés : <strong>{totalVotes}</strong> votant{totalVotes > 1 ? 's' : ''}
                </div>
              </div>
            ) : null;
          })()}

          {/* Scores côte à côte */}
          <div className={`grid gap-3 ${results.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {results.map((c, i) => {
              const pctCard = totalVotes > 0
                ? parseFloat(((c.count / totalVotes) * 100).toFixed(1))
                : 0;
              const isLeader = i === 0 && c.count > 0 && (results.length < 2 || results[0].count !== results[1].count);
              return (
                <div
                  key={`score-${c.id}`}
                  className={`rounded-2xl p-4 text-center border ${
                    isLeader
                      ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700'
                      : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 truncate mb-1">
                    {c.name}
                  </p>
                  <p className={`text-3xl font-black leading-none ${
                    isLeader ? 'text-amber-600 dark:text-amber-400' : 'text-gray-800 dark:text-gray-200'
                  }`}>
                    {c.count}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                    voix · {pctCard}%
                  </p>
                </div>
              );
            })}
          </div>

          {/* Barres détaillées */}
          <div className="space-y-3">
            {results.map((c, i) => {
              const pct = totalVotes > 0
                ? parseFloat(((c.count / totalVotes) * 100).toFixed(1))
                : 0;
              const isLeader = i === 0 && c.count > 0 && (results.length < 2 || results[0].count !== results[1].count);
              return (
                <div key={c.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      {isLeader
                        ? <Trophy size={14} className="text-amber-500 flex-shrink-0" />
                        : <span className="w-5 h-5 rounded-full bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300 text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</span>
                      }
                      <p className="font-bold text-sm text-gray-800 dark:text-gray-200 truncate">{c.name}</p>
                    </div>
                    <span className="text-sm font-black text-gray-700 dark:text-gray-300 flex-shrink-0 ml-2">
                      {c.count} voix ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-3 rounded-full bg-gradient-to-r from-blue-600 to-yellow-500 transition-all duration-700 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1.5 pt-1">
              <ShieldCheck size={12} />
              Identités des électeurs non divulguées — vote anonyme garanti
            </p>
          </div>

        </div>
      )}
    </Card>
  );
}

// ─── Sous-composant : modal de confirmation de lancement ──────────────────────
function ModalLancement({ open, onClose, onConfirm, scheduleStatus, approvedCount }) {
  const { mode, warning } = scheduleStatus;

  return (
    <Modal open={open} onClose={onClose} title="Lancer le scrutin ?" size="sm">
      <div className="space-y-4">

        {/* Icône centrale */}
        <div className="flex flex-col items-center pt-2 pb-1 gap-3 text-center">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
            warning
              ? 'bg-yellow-100 dark:bg-yellow-900/40'
              : 'bg-emerald-100 dark:bg-emerald-900/40'
          }`}>
            {warning
              ? <AlertTriangle className="text-yellow-600 dark:text-yellow-400" size={32} />
              : <Zap className="text-emerald-600 dark:text-emerald-400" size={32} />
            }
          </div>
          <p className="font-black text-gray-900 dark:text-gray-100 text-base">
            {warning ? 'Attention — Incohérence détectée' : 'Confirmation de lancement'}
          </p>
        </div>

        {/* Message principal */}
        <p className="text-sm text-gray-600 dark:text-gray-400 text-center leading-relaxed">
          Voulez-vous vraiment lancer le scrutin ?<br />
          Cette action ouvrira le bureau de vote pour <strong>tous les étudiants</strong> possédant un code KED.
        </p>

        {/* Avertissement date (si incohérence) */}
        {warning && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-xl px-4 py-3 flex items-start gap-2 text-xs text-yellow-800 dark:text-yellow-300">
            <AlertTriangle size={13} className="flex-shrink-0 mt-0.5" />
            <span>{warning}</span>
          </div>
        )}

        {/* Mode lancement */}
        <div className={`rounded-xl px-4 py-3 text-xs ${
          mode === 'immediate'
            ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 text-blue-800 dark:text-blue-300'
            : mode === 'force'
            ? 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 text-yellow-800 dark:text-yellow-300'
            : 'bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
        }`}>
          {mode === 'immediate' && (
            <span>⚡ Lancement immédiat sans limite de temps — aucune date planifiée.</span>
          )}
          {mode === 'scheduled' && (
            <span>📅 Dates planifiées enregistrées. Le scrutin se clôturera automatiquement selon la planification.</span>
          )}
          {mode === 'force' && (
            <span>⚠️ Lancement forcé malgré l'incohérence de la planification.</span>
          )}
        </div>

        {/* Coalitions */}
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl px-4 py-3 text-xs text-gray-600 dark:text-gray-400 flex items-center gap-2">
          <Users size={13} />
          <span><strong>{approvedCount}</strong> coalition(s) validée(s) seront soumises au vote.</span>
        </div>

        {/* Boutons */}
        <div className="flex gap-3 pt-1">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Annuler
          </Button>
          <Button
            className="flex-1"
            variant={warning ? 'danger' : 'primary'}
            onClick={onConfirm}
          >
            <Zap size={15} />
            {warning ? 'Forcer le lancement' : 'Lancer officiellement'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Sous-composant : modal de clôture ───────────────────────────────────────
function ModalCloture({ open, onClose, onConfirm, totalVotes }) {
  return (
    <Modal open={open} onClose={onClose} title="Clôturer le scrutin ?" size="sm">
      <div className="space-y-4">
        <div className="flex flex-col items-center pt-2 gap-3 text-center">
          <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
            <ZapOff className="text-red-600 dark:text-red-400" size={32} />
          </div>
          <p className="font-black text-gray-900 dark:text-gray-100">Clôturer le scrutin ?</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed">
            Le bureau de vote sera fermé immédiatement.
            Les <strong>{totalVotes} suffrage(s)</strong> déjà enregistrés seront conservés.
          </p>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl px-4 py-3 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertTriangle size={13} />
          Cette action est définitive — aucun nouveau vote ne sera accepté.
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Annuler
          </Button>
          <Button variant="danger" className="flex-1" onClick={onConfirm}>
            <ZapOff size={15} /> Clôturer définitivement
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function ElectionAdmin() {
  const { state, dispatch } = useApp();
  const { config, coalitions, votes } = state;

  const anneeActive      = config.anneeActive;
  const resultsPublished = config.resultsPublished ?? false;

  // Filtrer coalitions et votes sur l'année académique active uniquement
  const yearCoalitions = coalitions.filter(c => c.anneeAcademique === anneeActive);
  const yearVotes      = votes.filter(v => v.anneeAcademique === anneeActive);

  // ── État local : statut du scrutin ──────────────────────────────────────────
  // Initialisé depuis le contexte global (reprise après rechargement)
  const [isScrutinEnCours, setIsScrutinEnCours] = useState(() => isElectionActive(config));

  // Verrou de sécurité : actif si le scrutin tourne OU clôturé mais pas encore publié (votes présents)
  const isLocked = isScrutinEnCours || (!resultsPublished && yearVotes.length > 0);

  // ── État local : formulaire de planification ──
  const [scheduleForm, setScheduleForm] = useState({
    startDate: config.electionStartDate?.split('T')[0] ?? '',
    startTime: config.electionStartDate?.split('T')[1]?.slice(0, 5) ?? '',
    endDate:   config.electionEndDate?.split('T')[0] ?? '',
    endTime:   config.electionEndDate?.split('T')[1]?.slice(0, 5) ?? '',
  });
  const [scheduleSaved, setScheduleSaved]   = useState(false);

  // ── État local : modals ──
  const [confirmLaunch, setConfirmLaunch]       = useState(false);
  const [confirmStop, setConfirmStop]           = useState(false);
  const [confirmReset, setConfirmReset]         = useState(false);
  const [confirmResetVotes, setConfirmResetVotes] = useState(false);

  // ── État local : formulaire coalition ──
  const [coalModal, setCoalModal]           = useState(false);
  const [coalForm, setCoalForm]             = useState({ name: '', headName: '', slogan: '', members: '' });

  // ── Dérivés ──
  const totalVotes    = yearVotes.length;
  const approvedCoals = yearCoalitions.filter(c => c.status === 'approved');
  const results       = approvedCoals
    .map(c => ({ ...c, count: yearVotes.filter(v => v.coalitionId === c.id).length }))
    .sort((a, b) => b.count - a.count);

  // Validation des dates au moment du clic sur "Lancer"
  const scheduleStatus = validateSchedule(
    scheduleForm.startDate, scheduleForm.startTime,
    scheduleForm.endDate,   scheduleForm.endTime,
  );

  // ── Handlers ──────────────────────────────────────────────────────────────

  function handleSaveSchedule(e) {
    e.preventDefault();
    const { startDate, startTime, endDate, endTime } = scheduleForm;
    // Enregistre dans le contexte global uniquement si les 4 champs sont renseignés
    if (startDate && startTime && endDate && endTime) {
      dispatch({
        type: 'UPDATE_CONFIG',
        payload: {
          electionStartDate: `${startDate}T${startTime}`,
          electionEndDate:   `${endDate}T${endTime}`,
        },
      });
    }
    setScheduleSaved(true);
    setTimeout(() => setScheduleSaved(false), 2500);
  }

  function handleLaunchClick() {
    // Ouvre la modal — le contenu s'adapte selon scheduleStatus
    setConfirmLaunch(true);
  }

  function confirmLaunchElection() {
    // 1. Sauvegarder les dates dans le contexte si elles sont cohérentes
    if (scheduleStatus.mode === 'scheduled') {
      dispatch({
        type: 'UPDATE_CONFIG',
        payload: {
          electionStartDate: `${scheduleForm.startDate}T${scheduleForm.startTime}`,
          electionEndDate:   `${scheduleForm.endDate}T${scheduleForm.endTime}`,
        },
      });
    }
    // 2. Mettre à jour le contexte global (VotingInterface réagit ici)
    dispatch({ type: 'LAUNCH_ELECTION' });
    // 3. Mettre à jour l'état local (bannière réagit instantanément)
    setIsScrutinEnCours(true);
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: 'Scrutin officiellement lancé ! Le vote est ouvert.', type: 'success' },
    });
    setConfirmLaunch(false);
  }

  function confirmStopElection() {
    dispatch({ type: 'STOP_ELECTION' });
    setIsScrutinEnCours(false);
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: 'Scrutin clôturé. Aucun nouveau vote ne sera accepté.', type: 'error' },
    });
    setConfirmStop(false);
  }

  function confirmResetElection() {
    if (isLocked) return;
    dispatch({ type: 'RESET_ELECTION' });
    setIsScrutinEnCours(false);
    setScheduleForm({ startDate: '', startTime: '', endDate: '', endTime: '' });
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: 'Scrutin supprimé — coalitions, votes et dates réinitialisés.', type: 'error' },
    });
    setConfirmReset(false);
  }

  function handlePublishResults() {
    if (!window.confirm('Publier les résultats officiellement ? Les étudiants pourront les consulter immédiatement.')) return;
    dispatch({ type: 'PUBLISH_RESULTS' });
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: '📢 Résultats publiés — visibles par tous les membres.', type: 'success' },
    });
  }

  function confirmResetVotesOnly() {
    if (isLocked) return;
    dispatch({ type: 'RESET_VOTES' });
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: '🔄 Votes réinitialisés — tous les électeurs peuvent voter à nouveau.', type: 'success' },
    });
    setConfirmResetVotes(false);
  }

  function handleAddCoalition(e) {
    e.preventDefault();
    if (!coalForm.name.trim()) return;
    const members = coalForm.members.split(',').map(m => sanitize(m)).filter(Boolean);
    dispatch({
      type: 'ADD_COALITION',
      payload: {
        id:       uid(),
        name:     sanitize(coalForm.name),
        headName: sanitize(coalForm.headName),
        slogan:   sanitize(coalForm.slogan),
        logo:     null,
        members,
        status:   'pending',
      },
    });
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: `Coalition "${coalForm.name}" enregistrée.`, type: 'success' },
    });
    setCoalForm({ name: '', headName: '', slogan: '', members: '' });
    setCoalModal(false);
  }

  function updateCoalStatus(id, status) {
    dispatch({ type: 'UPDATE_COALITION_STATUS', payload: { id, status } });
  }

  function deleteCoalition(id) {
    if (isLocked) return;
    dispatch({ type: 'DELETE_COALITION', payload: id });
  }

  // ── Rendu ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 animate-fade-in">

      {/* En-tête page */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Commission Électorale</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Gérez le scrutin, validez les coalitions et suivez les résultats en direct.
          </p>
        </div>
        <button
          onClick={() => !isLocked && setConfirmResetVotes(true)}
          disabled={isLocked}
          className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-all text-sm font-semibold shadow-sm
            ${isLocked
              ? 'opacity-40 cursor-not-allowed pointer-events-none bg-gray-100 dark:bg-gray-800 text-gray-400 border-gray-200 dark:border-gray-700'
              : 'bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white border-red-500/20'
            }`}
        >
          🔄 Réinitialiser les votes (Zone Test)
        </button>
      </div>

      {/* Bannière de statut */}
      <ScrutinStatusBanner
        isScrutinEnCours={isScrutinEnCours}
        totalVotes={totalVotes}
        approvedCoals={approvedCoals}
        config={config}
        onLaunch={handleLaunchClick}
        onStop={() => setConfirmStop(true)}
        onReset={() => setConfirmReset(true)}
        isLocked={isLocked}
      />

      {/* Badge de sécurité — visible quand les actions destructrices sont verrouillées */}
      {isLocked && (
        <div className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-4 py-2.5 rounded-xl flex items-center gap-2">
          <span className="text-base">🔒</span>
          <span>
            <strong>Actions verrouillées</strong> — Le scrutin est actif ou en cours de validation.
            Aucune suppression ni réinitialisation n'est autorisée avant la publication officielle des résultats.
          </span>
        </div>
      )}

      {/* Bouton Publier — visible uniquement après clôture, avant publication */}
      {!isScrutinEnCours && !resultsPublished && totalVotes > 0 && (
        <button
          onClick={handlePublishResults}
          className="flex items-center gap-2 w-full justify-center px-5 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl shadow-md transition-all text-sm animate-pulse"
        >
          📢 Publier les résultats officiels
        </button>
      )}

      {/* Badge résultats déjà publiés */}
      {!isScrutinEnCours && resultsPublished && (
        <div className="flex items-center justify-center gap-2 px-5 py-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-xl text-green-700 dark:text-green-400 text-sm font-semibold">
          <CheckCircle size={16} /> Résultats publiés — visibles par tous les membres
        </div>
      )}

      {/* Planification */}
      <PlanificationForm
        form={scheduleForm}
        setForm={setScheduleForm}
        onSave={handleSaveSchedule}
        saved={scheduleSaved}
      />

      {/* Coalitions */}
      <Card>
        <CardHeader
          title="Coalitions candidates"
          subtitle={`${yearCoalitions.length} enregistrée(s) · ${approvedCoals.length} validée(s)`}
          action={
            <Button size="sm" onClick={() => setCoalModal(true)}>
              <Plus size={14} /> Ajouter
            </Button>
          }
        />
        {yearCoalitions.length === 0 ? (
          <div className="flex flex-col items-center py-8 gap-3 text-gray-400 dark:text-gray-600">
            <Users size={36} className="opacity-30" />
            <p className="text-sm">Aucune coalition enregistrée.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {yearCoalitions.map(c => (
              <div key={c.id}>
                <CoalitionCard coalition={c} disabled />
                <div className="flex gap-2 mt-2">
                  {c.status === 'pending' && (
                    <>
                      <Button variant="danger" size="sm" className="flex-1"
                        onClick={() => updateCoalStatus(c.id, 'rejected')}>
                        <XCircle size={14} /> Rejeter
                      </Button>
                      <Button size="sm" className="flex-1"
                        onClick={() => updateCoalStatus(c.id, 'approved')}>
                        <CheckCircle size={14} /> Valider
                      </Button>
                    </>
                  )}
                  {c.status === 'approved' && (
                    <p className="flex-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle size={12} /> Validée — en lice pour le scrutin
                    </p>
                  )}
                  {c.status === 'rejected' && (
                    <p className="flex-1 text-xs text-red-500 flex items-center gap-1">
                      <XCircle size={12} /> Rejetée
                    </p>
                  )}
                  {/* Supprimer la coalition */}
                  <button
                    onClick={() => deleteCoalition(c.id)}
                    disabled={isLocked}
                    title={isLocked ? 'Suppression verrouillée pendant le scrutin' : 'Supprimer cette coalition'}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all
                      ${isLocked
                        ? 'opacity-40 cursor-not-allowed pointer-events-none text-gray-300 dark:text-gray-600 border-gray-200 dark:border-gray-700'
                        : 'text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 border-gray-200 dark:border-gray-700'
                      }`}
                  >
                    <Trash2 size={12} /> Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Résultats */}
      <ResultsSection results={results} totalVotes={totalVotes} isScrutinEnCours={isScrutinEnCours} />

      {/* ── Modals ─────────────────────────────────────────────────────────── */}

      {/* Modal : ajout coalition */}
      <Modal open={coalModal} onClose={() => setCoalModal(false)} title="Enregistrer une coalition" size="md">
        <form onSubmit={handleAddCoalition} className="space-y-4">
          <Input
            label="Nom de la coalition *"
            placeholder="Coalition du Renouveau"
            value={coalForm.name}
            onChange={e => setCoalForm(f => ({ ...f, name: e.target.value }))}
            required
          />
          <div>
            <label className="label">
              <User size={13} className="inline mr-1" />Tête de liste
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="Prénom Nom du candidat principal"
              value={coalForm.headName}
              onChange={e => setCoalForm(f => ({ ...f, headName: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">
              <FileText size={13} className="inline mr-1" />Programme / Slogan
              <span className="text-gray-400 font-normal ml-1">(optionnel)</span>
            </label>
            <textarea
              className="input-field resize-none h-20"
              placeholder="Résumé du programme ou slogan de la coalition…"
              value={coalForm.slogan}
              onChange={e => setCoalForm(f => ({ ...f, slogan: e.target.value }))}
            />
          </div>
          <div>
            <label className="label">
              <Users size={13} className="inline mr-1" />Membres
              <span className="text-gray-400 font-normal ml-1">(séparés par des virgules)</span>
            </label>
            <textarea
              className="input-field resize-none h-16"
              placeholder="Alpha Diallo, Fatou Bah, Ibrahima Traoré…"
              value={coalForm.members}
              onChange={e => setCoalForm(f => ({ ...f, members: e.target.value }))}
            />
          </div>
          <div className="flex gap-3 pt-1">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => setCoalModal(false)}>
              Annuler
            </Button>
            <Button type="submit" className="flex-1">
              <Plus size={15} /> Enregistrer
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal : confirmation lancement */}
      <ModalLancement
        open={confirmLaunch}
        onClose={() => setConfirmLaunch(false)}
        onConfirm={confirmLaunchElection}
        scheduleStatus={scheduleStatus}
        approvedCount={approvedCoals.length}
      />

      {/* Modal : confirmation clôture */}
      <ModalCloture
        open={confirmStop}
        onClose={() => setConfirmStop(false)}
        onConfirm={confirmStopElection}
        totalVotes={totalVotes}
      />

      {/* Modal : réinitialisation des votes uniquement (Zone Test) */}
      <Modal open={confirmResetVotes} onClose={() => setConfirmResetVotes(false)} title="Réinitialiser les votes ?" size="sm">
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3 text-center pt-2">
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center text-3xl">
              🔄
            </div>
            <p className="font-black text-gray-900 dark:text-gray-100">Zone Test — Réinitialisation des votes</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed">
              Tous les votes seront effacés et chaque étudiant pourra voter à nouveau.
              <br />Les coalitions et le scrutin resteront actifs.
            </p>
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl px-4 py-3 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
            <AlertTriangle size={13} className="flex-shrink-0" />
            Êtes-vous sûr de vouloir annuler tous les votes et remettre les compteurs à zéro ? Cette action est irréversible.
          </div>
          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmResetVotes(false)}>
              Annuler
            </Button>
            <Button variant="danger" className="flex-1" onClick={confirmResetVotesOnly}>
              🔄 Confirmer la réinitialisation
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal : confirmation suppression totale */}
      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Supprimer le scrutin ?" size="sm">
        <div className="space-y-4">
          <div className="flex flex-col items-center gap-3 text-center pt-2">
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center">
              <Trash2 className="text-red-600 dark:text-red-400" size={32} />
            </div>
            <p className="font-black text-gray-900 dark:text-gray-100">Suppression totale du scrutin</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed">
              Cette action supprime <strong>toutes les coalitions</strong>, <strong>tous les votes</strong> et remet les dates à zéro.
              Les étudiants pourront voter à nouveau lors d'un prochain scrutin.
              <br /><span className="text-red-500 font-semibold">Cette action est irréversible.</span>
            </p>
          </div>
          <div className="flex gap-3 pt-1">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmReset(false)}>
              Annuler
            </Button>
            <Button variant="danger" className="flex-1" onClick={confirmResetElection}>
              <Trash2 size={15} /> Supprimer définitivement
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
