import React, { useState, useMemo } from 'react';
import {
  Upload, CheckCircle, CreditCard, AlertTriangle,
  RotateCcw, Loader2, Hash, Lock, XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import Card, { CardHeader } from '../ui/Card';
import Button from '../ui/Button';
import { formatCFA } from '../../utils/helpers';
import { PAYMENT_AMOUNT } from '../../data/mockData';

// Convertit un File en data-URL base64 (persistable dans localStorage + affichable partout)
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function PaymentUpload({ request }) {
  const { currentUser }  = useAuth();
  const { state, dispatch } = useApp();

  const [file, setFile]               = useState(null);
  const [preview, setPreview]         = useState(null);
  const [submitted, setSubmitted]     = useState(false);
  const [converting, setConverting]   = useState(false);
  const [transactionId, setTransactionId] = useState('');
  const [submitBlocked, setSubmitBlocked] = useState(false); // tentative de submit avec doublon

  // ── Vérification anti-doublon en temps réel ────────────────────────────────
  // Collecte tous les transactionId déjà présents dans le système (toutes catégories)
  // en excluant l'enregistrement courant pour éviter un faux positif au re-submit.
  const existingTxIds = useMemo(() => {
    const ids = new Set();
    state.housingRequests.forEach(r => {
      if (r.transactionId && r.id !== request.id) ids.add(r.transactionId);
    });
    state.caravaneRegistrations.forEach(r => {
      if (r.transactionId) ids.add(r.transactionId);
    });
    return ids;
  }, [state.housingRequests, state.caravaneRegistrations, request.id]);

  const txIdTrimmed = transactionId.trim();
  const isDuplicate = txIdTrimmed.length > 0 && existingTxIds.has(txIdTrimmed);
  const isValidTxId = txIdTrimmed.length > 0 && !isDuplicate;
  const canSubmit   = !!file && isValidTxId && !converting;

  // ── Sélection fichier ──────────────────────────────────────────────────────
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

  // ── Soumission ─────────────────────────────────────────────────────────────
  async function handleUpload(e) {
    e.preventDefault();

    // Blocage si l'ID est manquant ou en doublon
    if (!txIdTrimmed || isDuplicate) {
      setSubmitBlocked(true);
      return;
    }
    if (!file) return;

    setConverting(true);
    setSubmitBlocked(false);
    try {
      const recuImage = await fileToBase64(file);
      dispatch({
        type: 'UPLOAD_PAYMENT_PROOF',
        payload: { requestId: request.id, proofName: file.name, recuImage, transactionId: txIdTrimmed },
      });
      setSubmitted(true);
    } catch {
      dispatch({
        type: 'UPLOAD_PAYMENT_PROOF',
        payload: { requestId: request.id, proofName: file.name, recuImage: null, transactionId: txIdTrimmed },
      });
      setSubmitted(true);
    } finally {
      setConverting(false);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  ÉTATS TERMINAUX
  // ══════════════════════════════════════════════════════════════════════════

  // Preuve rejetée par l'admin
  if (request.paymentStatus === 'rejected') {
    return (
      <Card>
        <div className="space-y-4">
          <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-300 dark:border-red-700 rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle size={22} className="text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-red-700 dark:text-red-400 text-sm uppercase tracking-wide">
                  ⚠ Preuve de paiement REJETÉE
                </p>
                {request.motifRejet ? (
                  <p className="text-sm text-red-600 dark:text-red-400 mt-1 leading-relaxed">
                    <strong>Motif :</strong> {request.motifRejet}
                  </p>
                ) : (
                  <p className="text-sm text-red-500 dark:text-red-400 mt-1 opacity-70">
                    Aucun motif précisé — contactez le Bureau.
                  </p>
                )}
              </div>
            </div>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Prenez une nouvelle capture du reçu et soumettez un <strong>nouvel identifiant de transaction</strong>.
          </p>
          <button
            onClick={() => dispatch({ type: 'RESUBMIT_PAYMENT', payload: request.id })}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl
                       bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all
                       text-white text-sm font-bold shadow-sm"
          >
            <RotateCcw size={16} /> Soumettre une nouvelle preuve
          </button>
        </div>
      </Card>
    );
  }

  if (request.paymentStatus === 'paid') {
    return (
      <Card>
        <div className="flex items-center gap-3 py-2">
          <CheckCircle className="text-emerald-600" size={24} />
          <div>
            <p className="font-bold text-emerald-800 dark:text-emerald-300">Paiement confirmé par le Bureau</p>
            <p className="text-sm text-emerald-600 dark:text-emerald-400">Votre place est définitivement réservée.</p>
          </div>
        </div>
      </Card>
    );
  }

  if (request.paymentStatus === 'pending' || submitted) {
    return (
      <Card>
        <div className="flex items-center gap-3 py-2">
          <CreditCard className="text-yellow-600" size={24} />
          <div>
            <p className="font-bold text-yellow-800 dark:text-yellow-300">Preuve en cours de vérification</p>
            <p className="text-sm text-yellow-600 dark:text-yellow-400">Le Bureau validera votre paiement sous 24-48h.</p>
          </div>
        </div>
      </Card>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  FORMULAIRE DE SOUMISSION
  // ══════════════════════════════════════════════════════════════════════════
  return (
    <Card>
      <CardHeader title="Paiement des frais de logement" />

      {/* Instructions */}
      <div className="bg-gold-50 border border-gold-200 rounded-xl p-4 mb-5 text-xs text-gold-800">
        <p className="font-semibold mb-1.5">Instructions de paiement :</p>
        <ol className="list-decimal list-inside space-y-1 text-gold-700">
          <li>Effectuez un virement de <strong>{formatCFA(PAYMENT_AMOUNT)}</strong> sur le compte AEECK.</li>
          <li>Référence obligatoire : <strong>{currentUser?.kedCode}</strong> (votre code KED).</li>
          <li>Copiez l'<strong>ID de transaction</strong> depuis votre reçu Wave ou Orange Money.</li>
          <li>Joignez la capture d'écran du reçu ci-dessous.</li>
        </ol>
      </div>

      <form onSubmit={handleUpload} className="space-y-5">

        {/* ── 1. Montant fixe — non modifiable ── */}
        <div>
          <label className="label mb-1.5 flex items-center gap-1.5">
            <Lock size={12} className="text-gray-400" /> Montant dû (fixe)
          </label>
          <div className="flex items-center justify-between px-4 py-3
                          bg-gray-50 dark:bg-gray-700/50
                          border border-gray-200 dark:border-gray-600
                          rounded-xl cursor-not-allowed">
            <span className="text-sm text-gray-400 dark:text-gray-500 select-none">
              Frais de logement AEECK 2026
            </span>
            <span className="font-black text-xl text-gray-900 dark:text-gray-100 select-none">
              {formatCFA(PAYMENT_AMOUNT)}
            </span>
          </div>
          <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1 flex items-center gap-1">
            <Lock size={9} /> Ce montant est défini par le Bureau et ne peut pas être modifié.
          </p>
        </div>

        {/* ── 2. ID de transaction — obligatoire + anti-doublon ── */}
        <div>
          <label className="label mb-1.5 flex items-center gap-1.5">
            <Hash size={12} className="text-gray-400" />
            Référence / ID de transaction
            <span className="text-red-500 ml-0.5">*</span>
          </label>

          {/* Champ texte */}
          <div className="relative">
            <input
              type="text"
              required
              value={transactionId}
              onChange={e => { setTransactionId(e.target.value); setSubmitBlocked(false); }}
              placeholder="Ex : T_AGTI235UI7MH3-JBN"
              className={`input-field font-mono tracking-wide pr-10 transition-colors ${
                isDuplicate
                  ? 'border-red-400 dark:border-red-500 focus:ring-red-400/40 bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-400'
                  : isValidTxId
                    ? 'border-emerald-400 dark:border-emerald-500 focus:ring-emerald-400/40 bg-emerald-50 dark:bg-emerald-900/10 text-emerald-800 dark:text-emerald-300'
                    : ''
              }`}
            />
            {/* Icône statut en temps réel */}
            {isDuplicate  && <XCircle    size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 pointer-events-none" />}
            {isValidTxId  && <CheckCircle size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none" />}
          </div>

          {/* ❌ Alerte doublon */}
          {isDuplicate && (
            <div className="mt-2 flex items-start gap-2.5
                            bg-red-50 dark:bg-red-900/20
                            border border-red-300 dark:border-red-700
                            rounded-xl px-3 py-3">
              <XCircle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 dark:text-red-400 leading-relaxed">
                <strong>❌ Cette référence a déjà été validée ou est en cours d'examen pour un autre compte.</strong>
                <br />
                Vérifiez l'identifiant exact sur votre reçu et saisissez celui de <em>votre</em> transaction.
              </p>
            </div>
          )}

          {/* ✅ Confirmation disponibilité */}
          {isValidTxId && (
            <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
              <CheckCircle size={12} /> Référence disponible — non enregistrée dans le système.
            </p>
          )}

          {/* Aide contextuelle si champ vide */}
          {!txIdTrimmed && (
            <p className="mt-1.5 text-[11px] text-gray-400 dark:text-gray-500">
              Copiez-collez l'identifiant affiché sur votre reçu Wave (ex : <span className="font-mono">T_XXXX</span>) ou Orange Money.
            </p>
          )}
        </div>

        {/* ── 3. Photo du reçu ── */}
        <div>
          <label className="label mb-1.5">
            Photo du reçu (capture Wave, Orange Money…)
          </label>
          <label className={`flex flex-col items-center justify-center w-full border-2 border-dashed rounded-xl cursor-pointer transition-all overflow-hidden ${
            file
              ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
              : 'border-gray-300 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 h-28'
          }`}>
            {preview ? (
              <div className="relative w-full">
                <img
                  src={preview}
                  alt="Aperçu du reçu"
                  className="w-full max-h-64 object-contain bg-white dark:bg-gray-800"
                />
                <div className="absolute bottom-0 left-0 right-0 bg-emerald-600/90 px-3 py-1.5 flex items-center gap-2">
                  <CheckCircle size={14} className="text-white flex-shrink-0" />
                  <p className="text-xs font-semibold text-white truncate">{file.name}</p>
                  <span className="text-emerald-200 text-[10px] ml-auto flex-shrink-0">Cliquer pour changer</span>
                </div>
              </div>
            ) : file ? (
              <div className="flex flex-col items-center py-6 gap-2">
                <CheckCircle className="text-emerald-600" size={24} />
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 px-4 text-center truncate max-w-full">{file.name}</p>
                <p className="text-[10px] text-emerald-500">Cliquez pour changer</p>
              </div>
            ) : (
              <div className="flex flex-col items-center py-6 gap-1.5">
                <Upload className="text-gray-400" size={24} />
                <p className="text-xs text-gray-500 dark:text-gray-400">Cliquez pour sélectionner la photo</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">JPG, PNG ou PDF</p>
              </div>
            )}
            <input
              type="file"
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.heic"
              onChange={handleFileChange}
            />
          </label>
        </div>

        {/* Alerte tentative de submit bloquée */}
        {submitBlocked && (
          <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl px-3 py-2.5">
            <AlertTriangle size={15} className="text-red-500 flex-shrink-0" />
            <p className="text-xs text-red-600 dark:text-red-400">
              {!txIdTrimmed
                ? 'Veuillez renseigner l\'ID de transaction avant de soumettre.'
                : 'Référence en doublon — corrigez l\'ID de transaction avant de continuer.'
              }
            </p>
          </div>
        )}

        {/* ── Bouton soumettre ── */}
        <Button
          type="submit"
          className="w-full"
          disabled={!canSubmit}
          title={
            !txIdTrimmed  ? 'Saisissez l\'ID de transaction'
            : isDuplicate ? 'Cette référence est déjà enregistrée'
            : !file       ? 'Joignez la photo du reçu'
            : undefined
          }
        >
          {converting
            ? <><Loader2 size={16} className="animate-spin" /> Traitement en cours…</>
            : <><Upload size={16} /> Soumettre la preuve de paiement</>
          }
        </Button>

      </form>
    </Card>
  );
}
