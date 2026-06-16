import React, { useState, useMemo } from 'react';
import {
  CheckCircle, CreditCard, Bus, Home, XCircle, Clock,
  FileCheck, Smartphone, Zap, AlertTriangle, Shield,
  CalendarDays, Banknote, X as XIcon, ChevronLeft,
  Hash, AlertOctagon, Square, SquareCheck,
} from 'lucide-react';
import KedCodeChip from '../ui/KedCodeChip';
import Modal from '../ui/Modal';
import { useApp } from '../../context/AppContext';
import Card from '../ui/Card';
import Button from '../ui/Button';
import { formatDate, formatCFA } from '../../utils/helpers';
import { HOUSING_FEE, CARAVANE_FEE } from '../../data/mockData';

// ─── Check-list de sécurité obligatoire ──────────────────────────────────────
const SECURITY_CHECKS = [
  'Le montant sur le reçu correspond à la déclaration de l\'étudiant.',
  'Le nom / numéro de l\'acheteur est cohérent avec le profil étudiant.',
  'La somme est bien présente sur le relevé de caisse de l\'AEECK.',
];

// ─── Motifs de rejet prédéfinis ───────────────────────────────────────────────
const REJECT_PRESETS = [
  'ID de transaction déjà utilisé',
  "Capture d'écran falsifiée",
  'Montant insuffisant',
  'Bénéficiaire incorrect',
  'Date de transfert incorrecte',
];

// Les données de démonstration sont désormais dans AppContext (initialState)
// → source unique de vérité partagée entre Admin et Étudiant.

// ─── Config statuts ───────────────────────────────────────────────────────────
const STATUS_CFG = {
  paid:     { label: 'Confirmé',             bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-700 dark:text-emerald-400', Icon: CheckCircle },
  pending:  { label: 'En attente de preuve', bg: 'bg-orange-100 dark:bg-orange-900/30',  text: 'text-orange-700 dark:text-orange-400',  Icon: Clock       },
  unpaid:   { label: 'Non payé',             bg: 'bg-red-100 dark:bg-red-900/30',         text: 'text-red-700 dark:text-red-400',         Icon: XCircle     },
  rejected: { label: 'Preuve rejetée',       bg: 'bg-red-500/10',                         text: 'text-red-500 dark:text-red-400',         Icon: XIcon       },
};
const TABS = [
  { id: 'housing',  label: 'Cotisations & Logement', Icon: Home },
  { id: 'caravane', label: 'Caravane / Voyages',     Icon: Bus  },
];

// ─── Petits sous-composants ───────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status] ?? STATUS_CFG.unpaid;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
      status === 'rejected'
        ? 'bg-red-500/10 text-red-500 dark:text-red-400 border-red-500/20'
        : `${cfg.bg} ${cfg.text} border-transparent`
    }`}>
      <cfg.Icon size={10} /> {cfg.label}
    </span>
  );
}
function TypeBadge({ type }) {
  return type === 'housing' ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400">
      <Home size={9} /> Logement
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
      <Bus size={9} /> Caravane
    </span>
  );
}
function MethodeBadge({ methode }) {
  const isWave = methode === 'Wave';
  const isOM   = methode === 'Orange Money';
  if (!methode) return (
    <span className="inline-flex items-center px-2 py-1 rounded-lg bg-gray-100 dark:bg-gray-700 text-[11px] text-gray-400 font-medium">—</span>
  );
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 text-[11px] font-semibold text-gray-700 dark:text-gray-300">
      {isWave && <Zap       size={11} className="text-blue-500"   />}
      {isOM   && <Smartphone size={11} className="text-orange-500" />}
      {methode}
    </span>
  );
}
function DuplicateBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-[10px] font-black tracking-wide animate-pulse">
      <AlertOctagon size={11} className="flex-shrink-0" /> ID DOUBLON — RISQUE DE FRAUDE
    </span>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  JUSTIFICATIF — vraie image soumise par l'étudiant (base64 data-URL)
// ══════════════════════════════════════════════════════════════════════════════
function ProofViewer({ transaction }) {
  if (transaction.recuImage) {
    return (
      <div className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800">
        {/* Barre de titre */}
        <div className="px-4 py-2.5 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck size={14} className="text-indigo-500" />
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">
              Justificatif soumis par l'étudiant
            </span>
          </div>
          {transaction.paymentProof && (
            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-mono truncate max-w-[120px]">
              {transaction.paymentProof}
            </span>
          )}
        </div>
        {/* Image réelle */}
        <img
          src={transaction.recuImage}
          alt="Justificatif soumis par l'étudiant"
          className="w-full max-h-[420px] object-contain bg-white dark:bg-gray-900"
        />
      </div>
    );
  }

  // Aucune image — données de démo ou reçu non-image (PDF)
  return (
    <div className="flex flex-col items-center justify-center py-10 gap-3
                    bg-gray-50 dark:bg-gray-800 rounded-2xl
                    border-2 border-dashed border-gray-200 dark:border-gray-600">
      <FileCheck size={36} className="text-gray-200 dark:text-gray-600" />
      <div className="text-center">
        <p className="text-sm font-semibold text-gray-400 dark:text-gray-500">Aucune image soumise</p>
        {transaction.paymentProof ? (
          <p className="text-xs text-gray-300 dark:text-gray-600 mt-1">
            Fichier joint : <span className="font-mono">{transaction.paymentProof}</span>
            <br />(format non prévisualisable — PDF ou données de démo)
          </p>
        ) : (
          <p className="text-xs text-gray-300 dark:text-gray-600 mt-1 max-w-[200px] mx-auto">
            L'étudiant n'a pas encore soumis de justificatif via l'application.
          </p>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  MODAL DE VALIDATION (2 étapes : aperçu → motif de rejet)
// ══════════════════════════════════════════════════════════════════════════════
function ReceiptModal({
  transaction, isDuplicate,
  step, motif, onMotifChange,
  checks, onCheckChange,
  onClose, onStartReject, onConfirmReject, onCancelReject, onConfirm,
}) {
  if (!transaction) return null;
  const fullName    = `${transaction.user?.firstName ?? ''} ${transaction.user?.lastName ?? ''}`.trim();
  const allChecked  = checks.every(Boolean);

  return (
    <Modal
      open={!!transaction}
      onClose={step === 'reject-motif' ? onCancelReject : onClose}
      title={step === 'reject-motif' ? 'Motif du rejet' : `Vérification du reçu — ${fullName}`}
      size="sm"
    >

      {/* ══ ÉTAPE 1 : Aperçu + checklist ══════════════════════════════════════ */}
      {step === 'preview' && (
        <div className="space-y-5">

          {/* Récapitulatif rapide */}
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: 'Montant déclaré', value: formatCFA(transaction.montant) },
              { label: 'Méthode',         value: transaction.paymentMethod ?? transaction.methode ?? '—' },
              { label: 'Date',            value: new Date(transaction.date).toLocaleDateString('fr-FR') },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3">
                <p className="text-[10px] text-gray-400 dark:text-gray-500 mb-1">{label}</p>
                <p className="text-xs font-bold text-gray-900 dark:text-gray-100 leading-tight">{value}</p>
              </div>
            ))}
          </div>

          {/* ── Alerte doublon — AVANT le reçu pour être immédiatement visible ── */}
          {isDuplicate && (
            <div className="flex items-start gap-3 bg-red-50 dark:bg-red-900/20 border-2 border-red-400 dark:border-red-600 rounded-xl px-4 py-3 animate-pulse">
              <AlertOctagon size={20} className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-black text-red-700 dark:text-red-400 uppercase tracking-wide">
                  ⚠ ATTENTION : ID/Référence déjà validé !
                </p>
                <p className="text-xs text-red-600 dark:text-red-400 mt-1 leading-relaxed">
                  La référence{' '}
                  <strong className="font-mono bg-red-100 dark:bg-red-900/40 px-1 rounded">
                    {transaction.transactionId}
                  </strong>{' '}
                  est déjà associée à un paiement confirmé dans le système. Risque de fraude élevé — ne pas valider.
                </p>
              </div>
            </div>
          )}

          {/* ── Vrai justificatif soumis par l'étudiant ── */}
          <ProofViewer transaction={transaction} />

          {/* ID de transaction — info fraude sous l'image */}
          {transaction.transactionId && (
            <div className="flex items-start gap-3 px-4 py-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-700">
              <Hash size={14} className="text-gray-400 flex-shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-0.5">ID de transaction déclaré</p>
                <p className="font-mono font-black text-sm text-gray-900 dark:text-gray-100 break-all leading-snug">
                  {transaction.transactionId}
                </p>
              </div>
            </div>
          )}

          {/* ── Check-list de sécurité obligatoire ── */}
          <div className="rounded-2xl border border-gray-200 dark:border-gray-600 overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-600">
              <p className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-2">
                <Shield size={13} className="text-emerald-600 dark:text-emerald-400" />
                Contrôle obligatoire avant validation
              </p>
              <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-0.5">
                Vérifiez sur le téléphone officiel de l'AEECK. Les 3 cases sont requises.
              </p>
            </div>
            <div className="px-4 py-3 space-y-3 bg-white dark:bg-gray-800">
              {SECURITY_CHECKS.map((label, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onCheckChange(i, !checks[i])}
                  className={`w-full flex items-start gap-3 text-left rounded-xl px-3 py-2.5 border-2 transition-all duration-150 ${
                    checks[i]
                      ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
                      : 'border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600'
                  }`}
                >
                  {checks[i]
                    ? <SquareCheck size={18} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                    : <Square      size={18} className="text-gray-300 dark:text-gray-600 flex-shrink-0 mt-0.5" />
                  }
                  <span className={`text-xs leading-relaxed ${
                    checks[i]
                      ? 'text-emerald-800 dark:text-emerald-300 font-semibold'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}>
                    {label}
                  </span>
                </button>
              ))}
            </div>
            {/* Compteur de cases cochées */}
            <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-700/50 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <span className="text-[11px] text-gray-400 dark:text-gray-500">
                {checks.filter(Boolean).length} / {SECURITY_CHECKS.length} vérifications effectuées
              </span>
              {allChecked && (
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle size={11} /> Prêt à valider
                </span>
              )}
            </div>
          </div>

          {/* ── Boutons d'action ── */}
          <div className="flex gap-3">
            {/* Rejeter — toujours actif */}
            <button
              onClick={onStartReject}
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl
                         bg-red-500/10 text-red-500 dark:text-red-400 border border-red-500/20
                         text-sm font-semibold hover:bg-red-500/20 active:scale-95 transition-all"
            >
              <XCircle size={16} /> Rejeter
            </button>

            {/* Confirmer — désactivé tant que checklist incomplète */}
            <button
              onClick={allChecked ? onConfirm : undefined}
              disabled={!allChecked}
              title={!allChecked ? 'Cochez les 3 cases de sécurité pour activer la validation.' : undefined}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl
                          text-sm font-bold transition-all duration-200 ${
                allChecked
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm active:scale-95 cursor-pointer'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed select-none'
              }`}
            >
              <CheckCircle size={16} />
              {allChecked ? 'Confirmer le paiement' : `Confirmer (${checks.filter(Boolean).length}/3)`}
            </button>
          </div>
        </div>
      )}

      {/* ══ ÉTAPE 2 : Motif de rejet ═══════════════════════════════════════════ */}
      {step === 'reject-motif' && (
        <div className="space-y-5">

          <button
            onClick={onCancelReject}
            className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <ChevronLeft size={14} /> Revenir à l'aperçu du reçu
          </button>

          {/* Contexte */}
          <div className="flex items-center gap-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl px-4 py-3">
            <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center flex-shrink-0">
              <XCircle size={18} className="text-red-500" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{fullName}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {formatCFA(transaction.montant)} · {transaction.paymentMethod ?? transaction.methode ?? '—'}
                {transaction.transactionId && (
                  <span className="font-mono ml-1 text-[10px]">· {transaction.transactionId}</span>
                )}
              </p>
            </div>
          </div>

          {/* Motifs prédéfinis */}
          <div>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
              Choisissez ou tapez un motif *
            </p>
            <div className="flex flex-wrap gap-2 mb-3">
              {REJECT_PRESETS.map(preset => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onMotifChange(preset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all ${
                    motif === preset
                      ? 'bg-red-500/10 border-red-400 text-red-600 dark:text-red-400'
                      : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 text-gray-500 hover:border-red-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              placeholder="Ou décrivez le problème en détail…"
              value={motif}
              onChange={e => onMotifChange(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-gray-600
                         bg-white dark:bg-gray-700 text-sm text-gray-800 dark:text-gray-200
                         placeholder:text-gray-400 px-4 py-3 resize-none
                         focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-red-400 transition-all"
            />
            {!motif.trim() && (
              <p className="text-[11px] text-red-400 mt-1">Un motif est requis pour confirmer le rejet.</p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={onCancelReject}
              className="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 text-sm font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 active:scale-95 transition-all"
            >
              Annuler
            </button>
            <button
              onClick={onConfirmReject}
              disabled={!motif.trim()}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all ${
                motif.trim()
                  ? 'bg-red-600 hover:bg-red-700 text-white shadow-sm active:scale-95'
                  : 'bg-red-100 dark:bg-red-900/20 text-red-300 dark:text-red-700 cursor-not-allowed'
              }`}
            >
              <XCircle size={15} /> Confirmer le rejet
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  COMPOSANT PRINCIPAL
// ══════════════════════════════════════════════════════════════════════════════
export default function PaymentsPanel() {
  const { state, dispatch } = useApp();

  const [activeTab,       setActiveTab]       = useState('housing');
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [modalStep,       setModalStep]       = useState('preview');
  const [rejectionMotif,  setRejectionMotif]  = useState('');
  const [checks,          setChecks]          = useState([false, false, false]);

  // ── Lignes depuis le state global ────────────────────────────────────────────
  // ── Source unique : le state global AppContext ────────────────────────────────
  // paymentMethod et transactionId sont stockés dans chaque enregistrement
  // (renseignés dès la création des données de démo ou lors d'un upload futur).

  const housingRows = state.housingRequests.map(r => {
    const user = state.users.find(u => u.id === r.userId);
    return {
      id: r.id, type: 'housing', user,
      paymentMethod:  r.paymentMethod ?? null,
      transactionId:  r.transactionId ?? null,
      methode:        r.paymentMethod ?? null,
      kedCode:        r.kedCode ?? user?.kedCode ?? null,
      montant:        HOUSING_FEE,
      paymentStatus:  r.paymentStatus,
      rejectionMotif: r.motifRejet ?? null,
      paymentProof:   r.paymentProof ?? null,
      recuImage:      r.recuImage ?? null,         // ← vraie image base64 de l'étudiant
      date:           r.requestedAt,
      meta: [r.allocation?.buildingName, r.allocation?.roomName, r.allocation?.bedLabel]
              .filter(Boolean).join(' · ') || '—',
      confirmAction: 'CONFIRM_PAYMENT',
    };
  });

  const caravaneRows = state.caravaneRegistrations.map(r => {
    const user = state.users.find(u => u.id === r.userId);
    const trip = state.caravaneTrips.find(t => t.id === r.tripId);
    return {
      id: r.id, type: 'caravane', user,
      paymentMethod:  r.paymentMethod ?? null,
      transactionId:  r.transactionId ?? null,
      methode:        r.paymentMethod ?? null,
      tripLabel:      trip?.feteLabel ?? 'Voyage',
      kedCode:        r.kedCode ?? user?.kedCode ?? null,
      montant:        trip?.price ?? CARAVANE_FEE,
      paymentStatus:  r.paymentStatus,
      rejectionMotif: r.motifRejet ?? null,
      paymentProof:   r.paymentProof ?? null,
      recuImage:      r.recuImage ?? null,         // ← vraie image base64 de l'étudiant
      date:           r.registeredAt,
      meta: [r.busLabel, r.seatNumber != null ? `Siège n°${r.seatNumber}` : null, r.pickupPoint]
              .filter(Boolean).join(' · ') || '—',
      confirmAction: 'CONFIRM_CARAVANE_PAYMENT',
    };
  });

  const allRows = [...housingRows, ...caravaneRows];

  // ── Détection doublons par transactionId ──────────────────────────────────────
  const confirmedTxIds = useMemo(() => {
    const s = new Set();
    allRows.forEach(r => { if (r.paymentStatus === 'paid' && r.transactionId) s.add(r.transactionId); });
    return s;
  }, [allRows]);

  function isDuplicate(row) {
    return !!(row.transactionId && row.paymentStatus !== 'paid' && row.paymentStatus !== 'rejected' && confirmedTxIds.has(row.transactionId));
  }

  // ── Stats ─────────────────────────────────────────────────────────────────────
  const stats = {
    total:   allRows.length,
    paid:    allRows.filter(r => r.paymentStatus === 'paid').length,
    pending: allRows.filter(r => r.paymentStatus === 'pending').length,
    revenue: allRows.filter(r => r.paymentStatus === 'paid').reduce((s, r) => s + r.montant, 0),
  };
  const rows = activeTab === 'housing' ? housingRows : caravaneRows;

  // ── Handlers ──────────────────────────────────────────────────────────────────
  function openReceipt(row) {
    setSelectedReceipt(row);
    setModalStep('preview');
    setRejectionMotif('');
    setChecks([false, false, false]);
  }

  // Tous les dispatch vont directement dans AppContext → état partagé Admin + Étudiant
  function handleConfirmFromModal() {
    if (!selectedReceipt) return;
    dispatch({ type: selectedReceipt.confirmAction, payload: selectedReceipt.id });
    dispatch({ type: 'ADD_NOTIFICATION', payload: { message: 'Paiement confirmé avec succès ✓', type: 'success' } });
    setSelectedReceipt(null);
  }

  function handleConfirmReject() {
    if (!selectedReceipt || !rejectionMotif.trim()) return;
    const motif = rejectionMotif.trim();
    if (selectedReceipt.type === 'housing') {
      dispatch({ type: 'REJECT_PAYMENT', payload: { requestId: selectedReceipt.id, motif } });
    } else {
      dispatch({ type: 'REJECT_CARAVANE_PAYMENT', payload: { regId: selectedReceipt.id, motif } });
    }
    dispatch({ type: 'ADD_NOTIFICATION', payload: { message: `Preuve rejetée — ${motif}`, type: 'error' } });
    setSelectedReceipt(null);
    setModalStep('preview');
    setRejectionMotif('');
  }

  function handleDirectConfirm(row) {
    dispatch({ type: row.confirmAction, payload: row.id });
    dispatch({ type: 'ADD_NOTIFICATION', payload: { message: 'Paiement validé', type: 'success' } });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5 animate-fade-in">

      {/* En-tête */}
      <div>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Gestion des Paiements</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
          Suivi centralisé des cotisations logement et caravane.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-4 text-center">
          <p className="text-3xl font-black text-blue-800 dark:text-blue-300">{stats.total}</p>
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mt-0.5">Total transactions</p>
        </div>
        <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl p-4 text-center">
          <p className="text-3xl font-black text-emerald-800 dark:text-emerald-300">{stats.paid}</p>
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-0.5">Confirmés</p>
        </div>
        <div className="bg-orange-50 dark:bg-orange-900/20 rounded-2xl p-4 text-center">
          <p className="text-3xl font-black text-orange-700 dark:text-orange-400">{stats.pending}</p>
          <p className="text-xs font-medium text-orange-600 dark:text-orange-400 mt-0.5">En attente de preuve</p>
        </div>
        <div className="bg-purple-50 dark:bg-purple-900/20 rounded-2xl p-4 text-center">
          <p className={`font-black text-purple-800 dark:text-purple-300 leading-tight transition-all ${stats.revenue >= 100000 ? 'text-xl' : 'text-2xl'}`}>
            {stats.revenue > 0 ? formatCFA(stats.revenue) : '—'}
          </p>
          <p className="text-xs font-medium text-purple-600 dark:text-purple-400 mt-0.5">Revenus confirmés</p>
        </div>
      </div>

      {/* Liste */}
      <Card padding={false}>
        <div className="px-5 pt-4 pb-3 border-b border-gray-100 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <p className="font-bold text-gray-900 dark:text-gray-100 text-sm">Historique des transactions</p>
            <span className="text-xs text-gray-400 dark:text-gray-500">{allRows.length} enregistrement{allRows.length > 1 ? 's' : ''}</span>
          </div>
        </div>

        {/* Onglets */}
        <div className="px-5 pt-3 pb-2 flex gap-2 flex-wrap">
          {TABS.map(({ id, label, Icon }) => {
            const count  = id === 'housing' ? housingRows.length : caravaneRows.length;
            const active = activeTab === id;
            return (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  active ? 'bg-emerald-600 text-white shadow-sm' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                <Icon size={12} /> {label}
                <span className={`ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-black flex items-center justify-center ${
                  active ? 'bg-white/30 text-white' : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
                }`}>{count}</span>
              </button>
            );
          })}
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center py-12 gap-3 text-center px-6">
            <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
              <CreditCard size={26} className="text-gray-300 dark:text-gray-500" />
            </div>
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Aucune transaction enregistrée</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 px-5 py-2.5 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider border-b border-gray-100 dark:border-gray-700">
              <span>Étudiant</span><span className="text-right">Montant</span>
              <span className="text-center">Méthode</span><span className="text-right">Statut / Action</span>
            </div>
            <div className="divide-y divide-gray-50 dark:divide-gray-700/60">
              {rows.map(row => (
                <TransactionRow
                  key={row.id} row={row} isDuplicate={isDuplicate(row)}
                  onViewReceipt={() => openReceipt(row)}
                  onDirectConfirm={() => handleDirectConfirm(row)}
                />
              ))}
            </div>
          </>
        )}
      </Card>

      {/* Modal reçu */}
      <ReceiptModal
        transaction={selectedReceipt}
        isDuplicate={selectedReceipt ? isDuplicate(selectedReceipt) : false}
        step={modalStep}
        motif={rejectionMotif}
        onMotifChange={setRejectionMotif}
        checks={checks}
        onCheckChange={(i, val) => setChecks(prev => prev.map((c, idx) => idx === i ? val : c))}
        onClose={() => setSelectedReceipt(null)}
        onStartReject={() => { setModalStep('reject-motif'); setRejectionMotif(''); }}
        onCancelReject={() => setModalStep('preview')}
        onConfirmReject={handleConfirmReject}
        onConfirm={handleConfirmFromModal}
      />
    </div>
  );
}

// ─── Ligne de transaction ─────────────────────────────────────────────────────
function TransactionRow({ row, isDuplicate: dup, onViewReceipt, onDirectConfirm }) {
  const avatarGradient = row.type === 'housing' ? 'from-blue-400 to-blue-600' : 'from-emerald-400 to-emerald-600';
  const initials       = `${row.user?.firstName?.[0] ?? '?'}${row.user?.lastName?.[0] ?? ''}`;
  const isRejected     = row.paymentStatus === 'rejected';

  return (
    <div className={`px-5 py-4 ${isRejected ? 'opacity-70' : ''} ${dup ? 'bg-red-50/40 dark:bg-red-900/10' : ''}`}>
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="flex items-start gap-3 min-w-0">
          <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${avatarGradient} text-white text-xs font-black flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5`}>
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{row.user?.firstName} {row.user?.lastName}</p>
              {row.kedCode && <KedCodeChip code={row.kedCode} variant="inline" />}
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <TypeBadge type={row.type} />
              {row.type === 'caravane' && row.tripLabel && (
                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-medium">{row.tripLabel}</span>
              )}
              {row.transactionId && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-gray-400 dark:text-gray-500">
                  <Hash size={9} />{row.transactionId}
                </span>
              )}
            </div>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-0.5 truncate">{row.meta}</p>
          </div>
        </div>
        <StatusBadge status={row.paymentStatus} />
      </div>

      {dup && <div className="mb-2.5 pl-12"><DuplicateBadge /></div>}

      {isRejected && row.rejectionMotif && (
        <div className="mb-2.5 pl-12 flex items-start gap-1.5">
          <AlertTriangle size={11} className="text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-[11px] text-red-500 dark:text-red-400 leading-snug">
            <span className="font-semibold">Motif : </span>{row.rejectionMotif}
          </p>
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap pl-12">
        <div className="flex-1 min-w-0">
          <span className="text-sm font-black text-gray-900 dark:text-gray-100">{formatCFA(row.montant)}</span>
          <span className="text-[11px] text-gray-400 dark:text-gray-500 ml-2">{formatDate(row.date)}</span>
        </div>
        <MethodeBadge methode={row.methode} />
        {row.paymentProof && !isRejected ? (
          <button onClick={onViewReceipt}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 text-[11px] font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/40 active:scale-95 transition-all">
            <FileCheck size={12} /> Voir le reçu
          </button>
        ) : !isRejected ? (
          <span className="text-[11px] text-gray-300 dark:text-gray-600 px-1">sans reçu</span>
        ) : null}
        {row.paymentStatus === 'pending' && !row.paymentProof && (
          <Button size="sm" onClick={onDirectConfirm}><CheckCircle size={13} /> Valider</Button>
        )}
        {row.paymentStatus === 'paid' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle size={12} /> OK
          </span>
        )}
        {isRejected && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-400 dark:text-red-500">
            <XIcon size={12} /> Rejeté
          </span>
        )}
      </div>
    </div>
  );
}
