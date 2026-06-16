import React, { useState, useMemo } from 'react';
import { Bus, MapPin, Clock, Calendar, CheckCircle, Upload, AlertCircle, AlertTriangle, RotateCcw, Loader2, Hash, XCircle } from 'lucide-react';

// Couleur du badge selon le point de ramassage
const PICKUP_COLORS = {
  'Immeuble Zone A': 'bg-blue-100 text-blue-700',
  'Immeuble 39':     'bg-purple-100 text-purple-700',
  'Immeuble 43':     'bg-orange-100 text-orange-700',
};
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatCFA } from '../../utils/helpers';
import { CARAVANE_FEE } from '../../data/mockData';
import KedCodeChip from '../ui/KedCodeChip';

const PAYMENT_COLORS = {
  unpaid:   { bg: 'bg-red-50',     border: 'border-red-200',    text: 'text-red-700',     label: 'Non payé' },
  pending:  { bg: 'bg-yellow-50',  border: 'border-yellow-200', text: 'text-yellow-700',  label: 'En vérification' },
  paid:     { bg: 'bg-emerald-50', border: 'border-emerald-200',text: 'text-emerald-700', label: 'Confirmé ✓' },
  rejected: { bg: 'bg-red-50',     border: 'border-red-300',    text: 'text-red-700',     label: 'Reçu rejeté' },
};

// Convertit un File en data-URL base64 (persistable + affichable côté admin)
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function TicketCard({ registration, trip }) {
  const { state, dispatch } = useApp();
  const { currentUser }     = useAuth();
  const [file, setFile]               = useState(null);
  const [preview, setPreview]         = useState(null);
  const [uploaded, setUploaded]       = useState(false);
  const [converting, setConverting]   = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [submitBlocked, setSubmitBlocked] = useState(false);

  const pStyle = PAYMENT_COLORS[registration.paymentStatus] ?? PAYMENT_COLORS.unpaid;

  // ── Anti-doublon temps réel ────────────────────────────────────────────────
  const existingTxIds = useMemo(() => {
    const ids = new Set();
    state.housingRequests.forEach(r => { if (r.transactionId) ids.add(r.transactionId); });
    state.caravaneRegistrations.forEach(r => {
      if (r.transactionId && r.id !== registration.id) ids.add(r.transactionId);
    });
    return ids;
  }, [state.housingRequests, state.caravaneRegistrations, registration.id]);

  const txIdTrimmed = transactionId.trim();
  const isDuplicate = txIdTrimmed.length > 0 && existingTxIds.has(txIdTrimmed);
  const isValidTxId = txIdTrimmed.length > 0 && !isDuplicate;
  const canSubmit   = !!file && isValidTxId && !converting;

  function handleFileChange(e) {
    const selected = e.target.files[0] || null;
    setFile(selected);
    setSubmitBlocked(false);
    if (selected && selected.type.startsWith('image/')) {
      setPreview(URL.createObjectURL(selected));
    } else {
      setPreview(null);
    }
  }

  async function handleUpload(e) {
    e.preventDefault();
    if (!txIdTrimmed || isDuplicate) { setSubmitBlocked(true); return; }
    if (!file) return;
    setConverting(true);
    setSubmitBlocked(false);
    try {
      const recuImage = await fileToBase64(file);
      dispatch({ type: 'UPLOAD_CARAVANE_PAYMENT', payload: { regId: registration.id, proofName: file.name, recuImage, transactionId: txIdTrimmed } });
    } catch {
      dispatch({ type: 'UPLOAD_CARAVANE_PAYMENT', payload: { regId: registration.id, proofName: file.name, recuImage: null, transactionId: txIdTrimmed } });
    } finally {
      setConverting(false);
      setUploaded(true);
    }
  }

  return (
    <div className="overflow-hidden rounded-3xl shadow-lg border border-gray-100">
      {/* En-tête ticket — fond émeraude */}
      <div className="bg-gradient-to-br from-emerald-700 to-emerald-900 p-5 text-white">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Bus size={18} className="text-gold-300" />
              <span className="text-gold-300 text-xs font-semibold tracking-wide uppercase">Caravane AEECK</span>
            </div>
            <p className="text-2xl font-black">{trip?.feteLabel ?? 'Voyage'}</p>
          </div>
          {/* Statut */}
          <div className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
            registration.paymentStatus === 'paid'
              ? 'bg-emerald-500/30 text-emerald-100 border border-emerald-400/40'
              : registration.paymentStatus === 'rejected'
                ? 'bg-red-500/30 text-red-100 border border-red-400/40'
                : 'bg-yellow-400/20 text-yellow-200 border border-yellow-400/30'
          }`}>
            {pStyle.label}
          </div>
        </div>

        {/* Infos voyage — grille 2×2 */}
        <div className="mt-4 grid grid-cols-2 gap-2 text-center">
          <div className="bg-white/10 rounded-xl py-2 px-1">
            <p className="text-[10px] text-emerald-300 mb-0.5">🛫 Départ Aller</p>
            <p className="font-bold text-xs leading-tight">
              {trip?.date ? new Date(trip.date).toLocaleDateString('fr-FR') : '—'}
            </p>
            <p className="text-[10px] text-emerald-300 mt-0.5">{trip?.time ?? ''}</p>
          </div>
          <div className="bg-white/10 rounded-xl py-2 px-1">
            <p className="text-[10px] text-emerald-300 mb-0.5">🛬 Départ Retour</p>
            <p className="font-bold text-xs leading-tight">
              {trip?.dateRetour ? new Date(trip.dateRetour).toLocaleDateString('fr-FR') : '—'}
            </p>
            <p className="text-[10px] text-emerald-300 mt-0.5">{trip?.timeRetour ?? ''}</p>
          </div>
          <div className="bg-white/10 rounded-xl py-2 px-1 col-span-1">
            <Bus size={12} className="mx-auto mb-0.5 text-emerald-300" />
            <p className="text-[10px] text-emerald-300">Bus / Siège</p>
            <p className="font-bold text-xs">{registration.busLabel} / N°{registration.seatNumber}</p>
          </div>
          <div className="bg-white/10 rounded-xl py-2 px-1 col-span-1">
            <MapPin size={12} className="mx-auto mb-0.5 text-emerald-300" />
            <p className="text-[10px] text-emerald-300">Tarif</p>
            <p className="font-bold text-xs">{formatCFA(trip?.price ?? CARAVANE_FEE)}</p>
          </div>
        </div>

        {/* 🛫 Embarquement Aller + 🛬 Retour — mis en avant */}
        <div className="mt-3 space-y-2">
          {/* Aller */}
          {registration.pickupPoint && (
            <div className="flex items-center gap-2 bg-white/15 border border-white/20 rounded-xl px-3 py-2.5">
              <span className="text-base flex-shrink-0">🛫</span>
              <div>
                <p className="text-[10px] text-emerald-300 font-semibold">Embarquement Aller — Dakar</p>
                <p className="text-sm font-black text-white">{registration.pickupPoint}</p>
              </div>
            </div>
          )}
          {/* Retour */}
          <div className="flex items-center gap-2 bg-white/15 border border-white/20 rounded-xl px-3 py-2.5">
            <span className="text-base flex-shrink-0">🛬</span>
            <div>
              <p className="text-[10px] text-emerald-300 font-semibold">Embarquement Retour — Kédougou</p>
              <p className="text-sm font-black text-white">
                {trip?.lieuRetour || <span className="opacity-60 italic font-normal text-xs">À préciser par le Bureau</span>}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bas du ticket — tirets séparateurs */}
      <div className="relative bg-white px-5 py-1">
        <div className="absolute left-0 right-0 top-0 flex justify-between px-3">
          <div className="w-5 h-5 rounded-full bg-gray-50 border border-gray-100 -mt-2.5" />
          <div className="flex-1 border-t-2 border-dashed border-gray-200 self-center mx-1" />
          <div className="w-5 h-5 rounded-full bg-gray-50 border border-gray-100 -mt-2.5" />
        </div>
      </div>

      {/* Détails du ticket */}
      <div className="bg-white px-5 pt-3 pb-5 space-y-4">
        {/* Code KED */}
        <KedCodeChip code={registration.kedCode} variant="light" />

        {/* 🛫 Embarquement Aller (bas du ticket) */}
        {registration.pickupPoint && (
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold ${
            PICKUP_COLORS[registration.pickupPoint] ?? 'bg-gray-100 text-gray-700'
          }`}>
            <span className="text-base flex-shrink-0">🛫</span>
            <div>
              <p className="text-[10px] opacity-70 font-medium">Embarquement Aller — Dakar</p>
              <p className="font-bold leading-tight">{registration.pickupPoint}</p>
            </div>
          </div>
        )}

        {/* 🛬 Embarquement Retour (bas du ticket) */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold bg-blue-50 text-blue-700">
          <span className="text-base flex-shrink-0">🛬</span>
          <div>
            <p className="text-[10px] opacity-70 font-medium">Embarquement Retour — Kédougou</p>
            <p className="font-bold leading-tight">
              {trip?.lieuRetour || <span className="font-normal italic opacity-60 text-xs">À préciser par le Bureau</span>}
            </p>
          </div>
        </div>

        {/* Montant */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">Frais de transport</span>
          <span className="font-black text-emerald-700 text-lg">{formatCFA(trip?.price ?? CARAVANE_FEE)}</span>
        </div>

        {/* Upload preuve si non payé */}
        {registration.paymentStatus === 'unpaid' && !uploaded && (
          <form onSubmit={handleUpload} className="space-y-3">

            {/* Instructions */}
            <div className="bg-gold-50 border border-gold-200 rounded-xl p-3 text-xs text-gold-800">
              <p className="font-semibold mb-1">Instructions :</p>
              <ol className="list-decimal list-inside space-y-0.5 text-gold-700">
                <li>Virement de <strong>{formatCFA(trip?.price ?? CARAVANE_FEE)}</strong> — référence : <strong>{registration.kedCode}</strong>.</li>
                <li>Copiez l'<strong>ID de transaction</strong> depuis votre reçu.</li>
                <li>Joignez la photo du reçu ci-dessous.</li>
              </ol>
            </div>

            {/* ── ID de transaction obligatoire ── */}
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                <Hash size={11} className="text-gray-400" />
                Référence / ID de transaction <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={transactionId}
                  onChange={e => { setTransactionId(e.target.value); setSubmitBlocked(false); }}
                  placeholder="Ex : T_AGTI235UI7MH3-JBN"
                  className={`w-full rounded-xl border px-3 py-2.5 text-sm font-mono tracking-wide pr-8
                              focus:outline-none focus:ring-2 transition-all
                              ${isDuplicate
                                ? 'border-red-400 bg-red-50 text-red-700 focus:ring-red-400/40'
                                : isValidTxId
                                  ? 'border-emerald-400 bg-emerald-50 text-emerald-800 focus:ring-emerald-400/40'
                                  : 'border-gray-200 bg-white text-gray-800 focus:ring-emerald-400/40 focus:border-emerald-400'
                              }`}
                />
                {isDuplicate && <XCircle     size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-red-500 pointer-events-none" />}
                {isValidTxId && <CheckCircle size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none" />}
              </div>

              {/* Alerte doublon */}
              {isDuplicate && (
                <div className="mt-1.5 flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  <XCircle size={13} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] text-red-600 leading-relaxed">
                    <strong>❌ Cette référence a déjà été validée ou est en cours d'examen pour un autre compte.</strong>
                    {' '}Vérifiez l'ID exact sur votre reçu.
                  </p>
                </div>
              )}
              {isValidTxId && (
                <p className="mt-1 text-[11px] text-emerald-600 flex items-center gap-1">
                  <CheckCircle size={11} /> Référence disponible.
                </p>
              )}
            </div>

            {/* ── Zone de sélection photo ── */}
            <label className={`flex flex-col items-center justify-center w-full border-2 border-dashed rounded-xl cursor-pointer transition-all overflow-hidden ${
              file ? 'border-emerald-400' : 'border-gray-200 hover:border-emerald-300'
            }`}>
              {preview ? (
                <div className="relative w-full">
                  <img src={preview} alt="Aperçu" className="w-full max-h-48 object-contain bg-white" />
                  <div className="absolute bottom-0 left-0 right-0 bg-emerald-600/90 px-3 py-1.5 flex items-center gap-2">
                    <CheckCircle size={13} className="text-white flex-shrink-0" />
                    <p className="text-xs font-semibold text-white truncate">{file.name}</p>
                  </div>
                </div>
              ) : file ? (
                <div className="py-4 flex items-center gap-2 text-sm text-emerald-700 px-3">
                  <CheckCircle size={15} className="flex-shrink-0" />
                  <span className="truncate">{file.name}</span>
                </div>
              ) : (
                <div className="py-4 flex items-center gap-2 text-sm text-gray-400 px-3">
                  <Upload size={15} className="flex-shrink-0" />
                  <span>Joindre la photo du reçu (JPG, PNG, PDF)</span>
                </div>
              )}
              <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png,.webp,.heic" onChange={handleFileChange} />
            </label>

            {/* Alerte soumission bloquée */}
            {submitBlocked && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                <AlertTriangle size={13} className="text-red-500 flex-shrink-0" />
                <p className="text-[11px] text-red-600">
                  {!txIdTrimmed ? 'Saisissez l\'ID de transaction avant d\'envoyer.' : 'Référence en doublon — corrigez l\'ID.'}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold
                         disabled:opacity-40 disabled:cursor-not-allowed
                         hover:bg-emerald-700 active:scale-95 transition-all
                         flex items-center justify-center gap-2"
            >
              {converting
                ? <><Loader2 size={15} className="animate-spin" /> Traitement…</>
                : <><Upload size={15} /> Envoyer la preuve</>
              }
            </button>
          </form>
        )}

        {/* En attente de vérification */}
        {(registration.paymentStatus === 'pending' || uploaded) && registration.paymentStatus !== 'paid' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 flex items-center gap-2 text-sm text-yellow-800">
            <AlertCircle size={16} className="flex-shrink-0" />
            Reçu soumis — en attente de validation par le Bureau.
          </div>
        )}

        {/* Confirmé */}
        {registration.paymentStatus === 'paid' && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
            <CheckCircle className="text-emerald-600 flex-shrink-0" size={24} />
            <div>
              <p className="font-bold text-emerald-800 text-sm">Place confirmée !</p>
              <p className="text-xs text-emerald-600">Présentez ce ticket le jour du départ.</p>
            </div>
          </div>
        )}

        {/* Reçu rejeté */}
        {registration.paymentStatus === 'rejected' && (
          <div className="space-y-3">
            <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
              <div className="flex items-start gap-2 mb-2">
                <AlertTriangle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-black text-red-700 text-sm uppercase tracking-wide">
                    ⚠ Preuve de paiement REJETÉE
                  </p>
                  {registration.motifRejet ? (
                    <p className="text-xs text-red-600 mt-1 leading-relaxed">
                      <strong>Motif :</strong> {registration.motifRejet}
                    </p>
                  ) : (
                    <p className="text-xs text-red-500 mt-1 opacity-70">
                      Aucun motif précisé — contactez le Bureau.
                    </p>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={() => dispatch({ type: 'RESUBMIT_CARAVANE_PAYMENT', payload: registration.id })}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl
                         bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all
                         text-white text-sm font-bold shadow-sm"
            >
              <RotateCcw size={16} /> Soumettre une nouvelle preuve
            </button>
          </div>
        )}

        <p className="text-center text-xs text-gray-300">
          Inscrit le {formatDate(registration.registeredAt)}
        </p>
      </div>
    </div>
  );
}
