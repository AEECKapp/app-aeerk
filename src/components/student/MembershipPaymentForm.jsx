import React, { useState, useMemo } from 'react';
import {
  Upload, CheckCircle, Hash, XCircle, AlertTriangle,
  Loader2, RotateCcw, CreditCard, Smartphone,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import Card, { CardHeader } from '../ui/Card';
import { PAYMENT_AMOUNT } from '../../data/mockData';
import { formatCFA } from '../../utils/helpers';

// ── Conversion File → base64 (persistable en localStorage) ───────────────────
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ── Méthodes de paiement disponibles ─────────────────────────────────────────
const METHODS = [
  { id: 'wave',   label: 'Wave',         color: 'bg-blue-500',   ring: 'ring-blue-400',   text: 'text-blue-700',   bg: 'bg-blue-50',   border: 'border-blue-300'   },
  { id: 'orange', label: 'Orange Money', color: 'bg-orange-500', ring: 'ring-orange-400', text: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-300' },
];

export default function MembershipPaymentForm() {
  const { currentUser } = useAuth();
  const { state, dispatch } = useApp();

  // États locaux du formulaire
  const [method,        setMethod]        = useState('wave');
  const [transactionId, setTransactionId] = useState('');
  const [file,          setFile]          = useState(null);
  const [preview,       setPreview]       = useState(null);
  const [converting,    setConverting]    = useState(false);
  const [submitBlocked, setSubmitBlocked] = useState(false);

  // ── Statut actuel du paiement d'adhésion ─────────────────────────────────
  const liveUser      = state.users.find(u => u.id === currentUser?.id) ?? currentUser;
  const payStatus     = liveUser?.membershipPaymentStatus ?? null; // null | 'pending' | 'paid' | 'rejected'
  const motifRejet    = liveUser?.membershipMotifRejet ?? null;

  // ── Anti-doublon : collecte tous les membershipTransactionId existants ────
  const existingTxIds = useMemo(() => {
    const ids = new Set();
    state.users.forEach(u => {
      if (u.membershipTransactionId && u.id !== currentUser?.id) {
        ids.add(u.membershipTransactionId);
      }
    });
    // Inclure aussi les IDs de housing et caravane pour anti-fraude cross-module
    state.housingRequests.forEach(r => { if (r.transactionId) ids.add(r.transactionId); });
    state.caravaneRegistrations.forEach(r => { if (r.transactionId) ids.add(r.transactionId); });
    return ids;
  }, [state.users, state.housingRequests, state.caravaneRegistrations, currentUser?.id]);

  const txIdTrimmed = transactionId.trim();
  const isDuplicate = txIdTrimmed.length > 0 && existingTxIds.has(txIdTrimmed);
  const isValidTxId = txIdTrimmed.length > 0 && !isDuplicate;
  const canSubmit   = !!file && isValidTxId && !converting;

  // ── Sélection du fichier ──────────────────────────────────────────────────
  function handleFileChange(e) {
    const selected = e.target.files[0] || null;
    setFile(selected);
    setSubmitBlocked(false);
    if (selected?.type.startsWith('image/')) {
      setPreview(URL.createObjectURL(selected));
    } else {
      setPreview(null);
    }
  }

  // ── Soumission ────────────────────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    if (!txIdTrimmed || isDuplicate) { setSubmitBlocked(true); return; }
    if (!file) return;

    setConverting(true);
    setSubmitBlocked(false);
    try {
      const recuImage = await fileToBase64(file);
      dispatch({
        type: 'SUBMIT_MEMBERSHIP_PAYMENT',
        payload: {
          userId:        currentUser.id,
          paymentMethod: METHODS.find(m => m.id === method)?.label ?? method,
          transactionId: txIdTrimmed,
          proofName:     file.name,
          recuImage,
        },
      });
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: { message: '🟡 Preuve de paiement envoyée — en attente de validation.', type: 'success' },
      });
    } catch {
      // En cas d'échec FileReader, on soumet sans l'image
      dispatch({
        type: 'SUBMIT_MEMBERSHIP_PAYMENT',
        payload: {
          userId:        currentUser.id,
          paymentMethod: METHODS.find(m => m.id === method)?.label ?? method,
          transactionId: txIdTrimmed,
          proofName:     file.name,
          recuImage:     null,
        },
      });
    } finally {
      setConverting(false);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  ÉTAT : PAIEMENT CONFIRMÉ
  // ══════════════════════════════════════════════════════════════════════════
  if (payStatus === 'paid') return null; // plus rien à afficher

  // ══════════════════════════════════════════════════════════════════════════
  //  ÉTAT : EN ATTENTE DE VALIDATION
  // ══════════════════════════════════════════════════════════════════════════
  if (payStatus === 'pending') {
    return (
      <Card>
        <div className="flex items-start gap-3 py-1">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
            <Loader2 size={20} className="text-amber-500 animate-spin" />
          </div>
          <div>
            <p className="font-bold text-amber-800 dark:text-amber-300 text-sm">
              🟡 Preuve envoyée — en attente de validation
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5 leading-relaxed">
              Votre paiement est en cours d'examen par le Bureau.
              Vous recevrez une confirmation sous <strong>24–48h</strong>.
            </p>
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
              Méthode : <strong>{liveUser?.membershipPaymentMethod}</strong> ·
              Réf. : <span className="font-mono">{liveUser?.membershipTransactionId}</span>
            </p>
          </div>
        </div>
      </Card>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  ÉTAT : REJETÉ — réaffiche le formulaire avec le motif
  // ══════════════════════════════════════════════════════════════════════════
  const showRejectionBanner = payStatus === 'rejected';

  // ══════════════════════════════════════════════════════════════════════════
  //  FORMULAIRE PRINCIPAL
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <Card>
      <CardHeader
        title="💳 Finaliser mon adhésion"
        subtitle="Cotisation & Logement AEECK 2026"
      />

      {/* Bannière rejet */}
      {showRejectionBanner && (
        <div className="mb-4 bg-red-50 dark:bg-red-900/20 border-2 border-red-300 dark:border-red-700 rounded-2xl p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-black text-red-700 dark:text-red-400 text-sm uppercase tracking-wide">
                ⚠ Preuve de paiement rejetée
              </p>
              {motifRejet ? (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1 leading-relaxed">
                  <strong>Motif :</strong> {motifRejet}
                </p>
              ) : (
                <p className="text-xs text-red-500 opacity-70 mt-1">Aucun motif précisé — contactez le Bureau.</p>
              )}
            </div>
          </div>
          <button
            onClick={() => dispatch({ type: 'RESUBMIT_MEMBERSHIP_PAYMENT', payload: currentUser.id })}
            className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
                       bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all
                       text-white text-sm font-bold"
          >
            <RotateCcw size={15} /> Soumettre une nouvelle preuve
          </button>
        </div>
      )}

      {!showRejectionBanner && (
        <>
          {/* Instructions */}
          <div className="bg-gold-50 border border-gold-200 rounded-xl p-3.5 mb-4 text-xs text-gold-800">
            <p className="font-semibold mb-1.5">Instructions de paiement :</p>
            <ol className="list-decimal list-inside space-y-1 text-gold-700 leading-relaxed">
              <li>Effectuez un virement de <strong>{formatCFA(PAYMENT_AMOUNT)}</strong> sur le compte AEECK.</li>
              <li>Référence obligatoire dans le libellé : <strong className="font-mono">{currentUser?.phone ?? 'votre numéro'}</strong>.</li>
              <li>Copiez l'<strong>ID de transaction</strong> depuis votre reçu.</li>
              <li>Joignez la capture d'écran du reçu ci-dessous.</li>
            </ol>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* ── 1. Méthode de paiement ────────────────────────────────── */}
            <div>
              <label className="label mb-2">Méthode de paiement</label>
              <div className="grid grid-cols-2 gap-2">
                {METHODS.map(m => {
                  const active = method === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMethod(m.id)}
                      className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 font-semibold text-sm transition-all ${
                        active
                          ? `${m.bg} ${m.border} ${m.text} shadow-sm`
                          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      <Smartphone size={16} className={active ? m.text : 'text-gray-400'} />
                      {m.label}
                      {active && <CheckCircle size={14} className={m.text} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── 2. Référence / ID de transaction ─────────────────────── */}
            <div>
              <label className="label mb-1.5 flex items-center gap-1.5">
                <Hash size={12} className="text-gray-400" />
                Référence / ID de transaction
                <span className="text-red-500 ml-0.5">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={transactionId}
                  onChange={e => { setTransactionId(e.target.value); setSubmitBlocked(false); }}
                  placeholder={method === 'wave' ? 'Ex : T_AGTI235UI7MH3-JBN' : 'Ex : MP250604.1234.ABCDE'}
                  className={`input-field font-mono tracking-wide pr-10 transition-colors ${
                    isDuplicate
                      ? 'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-900/10 text-red-700 focus:ring-red-400/40'
                      : isValidTxId
                        ? 'border-emerald-400 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-900/10 text-emerald-800 focus:ring-emerald-400/40'
                        : ''
                  }`}
                />
                {isDuplicate  && <XCircle    size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 pointer-events-none" />}
                {isValidTxId  && <CheckCircle size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none" />}
              </div>

              {/* Alerte doublon */}
              {isDuplicate && (
                <div className="mt-2 flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-300 dark:border-red-700 rounded-xl px-3 py-2.5">
                  <XCircle size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-700 dark:text-red-400 leading-relaxed">
                    <strong>❌ Cette référence est déjà enregistrée dans le système.</strong>
                    <br />Vérifiez l'ID exact sur votre reçu {method === 'wave' ? 'Wave' : 'Orange Money'}.
                  </p>
                </div>
              )}
              {isValidTxId && (
                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle size={11} /> Référence disponible — non enregistrée dans le système.
                </p>
              )}
              {!txIdTrimmed && (
                <p className="mt-1 text-[11px] text-gray-400 dark:text-gray-500">
                  Copiez-collez l'identifiant affiché sur votre reçu (ex. <span className="font-mono">T_XXXX</span>).
                </p>
              )}
            </div>

            {/* ── 3. Capture d'écran du reçu ───────────────────────────── */}
            <div>
              <label className="label mb-1.5">
                Capture d'écran du reçu
                <span className="text-red-500 ml-0.5">*</span>
              </label>
              <label className={`flex flex-col items-center justify-center w-full border-2 border-dashed rounded-xl cursor-pointer transition-all overflow-hidden ${
                file
                  ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
                  : 'border-gray-300 dark:border-gray-600 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 h-28'
              }`}>
                {preview ? (
                  <div className="relative w-full">
                    <img
                      src={preview}
                      alt="Aperçu du reçu"
                      className="w-full max-h-56 object-contain bg-white dark:bg-gray-800"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-emerald-600/90 px-3 py-1.5 flex items-center gap-2">
                      <CheckCircle size={13} className="text-white flex-shrink-0" />
                      <p className="text-xs font-semibold text-white truncate">{file.name}</p>
                      <span className="text-emerald-200 text-[10px] ml-auto flex-shrink-0">Cliquer pour changer</span>
                    </div>
                  </div>
                ) : file ? (
                  <div className="flex flex-col items-center py-5 gap-2">
                    <CheckCircle className="text-emerald-600" size={22} />
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 px-4 text-center truncate max-w-full">{file.name}</p>
                    <p className="text-[10px] text-emerald-500">Cliquez pour changer</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center py-6 gap-1.5">
                    <Upload className="text-gray-400" size={22} />
                    <p className="text-xs text-gray-500 dark:text-gray-400">Cliquez pour sélectionner la photo</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">JPG, PNG ou PDF</p>
                  </div>
                )}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                />
              </label>
            </div>

            {/* Alerte soumission bloquée */}
            {submitBlocked && (
              <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl px-3 py-2.5">
                <AlertTriangle size={14} className="text-red-500 flex-shrink-0" />
                <p className="text-xs text-red-600 dark:text-red-400">
                  {!txIdTrimmed
                    ? "Veuillez renseigner l'ID de transaction avant de soumettre."
                    : "Référence en doublon — corrigez l'ID de transaction avant de continuer."}
                </p>
              </div>
            )}

            {/* Bouton soumettre */}
            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700
                         active:scale-[0.98] transition-all text-white font-bold text-sm
                         flex items-center justify-center gap-2 shadow-md
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
              title={
                !txIdTrimmed ? "Saisissez l'ID de transaction"
                : isDuplicate ? 'Cette référence est déjà enregistrée'
                : !file       ? 'Joignez la photo du reçu'
                : undefined
              }
            >
              {converting
                ? <><Loader2 size={16} className="animate-spin" /> Traitement en cours…</>
                : <><Upload size={16} /> Envoyer ma preuve de paiement</>
              }
            </button>

          </form>
        </>
      )}
    </Card>
  );
}
