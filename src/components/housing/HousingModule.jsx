import React, { useState, useMemo } from 'react';
import { saveFile, makeFileKey } from '../../utils/db';
import {
  Home, AlertTriangle, CheckCircle, XCircle, Clock,
  Upload, Hash, Smartphone, ArrowRight, FileText,
  Loader2, CreditCard,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import Card, { CardHeader } from '../ui/Card';
import PaymentUpload from './PaymentUpload';
import { formatDate, formatCFA } from '../../utils/helpers';
import { PAYMENT_AMOUNT } from '../../data/mockData';

// ── Méthodes de paiement ──────────────────────────────────────────────────────
const METHODS = [
  { id: 'wave',   label: 'Wave',         bg: 'bg-blue-50 dark:bg-blue-900/30',     border: 'border-blue-400',   text: 'text-blue-700 dark:text-blue-300'   },
  { id: 'orange', label: 'Orange Money', bg: 'bg-orange-50 dark:bg-orange-900/30', border: 'border-orange-400', text: 'text-orange-700 dark:text-orange-300' },
];

// ── Pièces justificatives requises ────────────────────────────────────────────
export const DOC_FIELDS = [
  { key: 'bac',         emoji: '🎓', label: 'Photocopie du BAC ou Relevé de notes' },
  { key: 'naissEtud',   emoji: '📄', label: "Extrait de naissance de l'étudiant" },
  { key: 'naissParent', emoji: '👪', label: "Extrait de naissance d'un des parents" },
  { key: 'carteEtud',   emoji: '🪪', label: "Carte d'étudiant ou Attestation d'inscription" },
  { key: 'cni',         emoji: '🆔', label: 'Photocopie de la CNI' },
];

// ── Statuts de l'application ──────────────────────────────────────────────────
const APP_STATUS = {
  pending:  { label: 'Dossier en cours d\'examen', bg: 'bg-yellow-50 dark:bg-yellow-900/20',  border: 'border-yellow-200 dark:border-yellow-700',  text: 'text-yellow-800 dark:text-yellow-300',  Icon: Clock },
  approved: { label: 'Dossier approuvé',            bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-700', text: 'text-emerald-800 dark:text-emerald-300', Icon: CheckCircle },
};

// ── Conversion File → base64 (persistable + affichable côté admin) ────────────
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ── Composant upload de pièce justificative ───────────────────────────────────
function DocUpload({ emoji, label, file, onChange }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5 flex items-start gap-1.5">
        <span className="flex-shrink-0 mt-px">{emoji}</span>
        <span>{label} <span className="text-red-500">*</span></span>
      </p>
      <label className={`flex items-center gap-3 w-full border-2 border-dashed rounded-xl cursor-pointer px-3 py-2.5 transition-all ${
        file
          ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
          : 'border-gray-200 dark:border-gray-600 hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10'
      }`}>
        {file ? (
          <>
            <CheckCircle size={16} className="text-emerald-500 flex-shrink-0" />
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium truncate flex-1">{file.name}</span>
            <span className="text-[10px] text-emerald-400 flex-shrink-0">Changer</span>
          </>
        ) : (
          <>
            <Upload size={16} className="text-gray-400 flex-shrink-0" />
            <span className="text-xs text-gray-500 dark:text-gray-400 flex-1">Sélectionner le fichier…</span>
            <span className="text-[10px] text-gray-400 dark:text-gray-500 flex-shrink-0">JPG · PDF</span>
          </>
        )}
        <input type="file" className="hidden" accept="image/*,.pdf" onChange={onChange} />
      </label>
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function HousingModule() {
  const { currentUser } = useAuth();
  const { state, dispatch } = useApp();

  const anneeActive = state.config.anneeActive;

  // ── Données de l'étudiant — uniquement pour l'année académique active ────
  // Si l'étudiant n'a aucun dossier pour l'année courante, il voit le formulaire vierge.
  const myApplication = state.housingApplications.find(
    a => a.userId === currentUser?.id && a.anneeAcademique === anneeActive
  );
  const myRequest = state.housingRequests.find(
    r => r.userId === currentUser?.id && r.anneeAcademique === anneeActive
  );

  // ── State du formulaire ──────────────────────────────────────────────────
  const [payMethod,  setPayMethod]  = useState('wave');
  const [txId,       setTxId]       = useState('');
  const [payFile,    setPayFile]    = useState(null);
  const [payPreview, setPayPreview] = useState(null);
  const [docs, setDocs] = useState({
    bac: null, naissEtud: null, naissParent: null, carteEtud: null, cni: null,
  });
  const [converting, setConverting] = useState(false);

  // ── Anti-doublon cross-module ────────────────────────────────────────────
  const existingTxIds = useMemo(() => {
    const ids = new Set();
    state.housingRequests.forEach(r  => { if (r.transactionId)          ids.add(r.transactionId); });
    state.housingApplications.forEach(a => { if (a.transactionId)       ids.add(a.transactionId); });
    state.caravaneRegistrations.forEach(r => { if (r.transactionId)     ids.add(r.transactionId); });
    state.users.forEach(u => { if (u.membershipTransactionId) ids.add(u.membershipTransactionId); });
    return ids;
  }, [state]);

  const txIdTrimmed = txId.trim();
  const isDuplicate = txIdTrimmed.length > 0 && existingTxIds.has(txIdTrimmed);
  const isValidTxId = txIdTrimmed.length > 0 && !isDuplicate;
  const docsCount   = DOC_FIELDS.filter(d => !!docs[d.key]).length;
  const allDocs     = docsCount === DOC_FIELDS.length;
  const canSubmit   = isValidTxId && !!payFile && allDocs && !converting;

  function setDoc(key, file) {
    setDocs(prev => ({ ...prev, [key]: file || null }));
  }

  // ── Soumission du dossier complet ────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setConverting(true);
    try {
      const uid = currentUser.id;

      // Reçu de paiement → IndexedDB (ne transite plus par localStorage)
      const recuKey  = makeFileKey(uid, 'paymentRecu');
      const recuB64  = await fileToBase64(payFile);
      await saveFile(recuKey, recuB64);

      // Pièces justificatives → IndexedDB
      const docsData = {};
      for (const { key } of DOC_FIELDS) {
        if (docs[key]) {
          const fileKey = makeFileKey(uid, key);
          const b64     = await fileToBase64(docs[key]);
          await saveFile(fileKey, b64);
          // Dans le state on ne stocke que le nom et la clé IndexedDB — zéro base64
          docsData[key] = { name: docs[key].name, fileKey };
        }
      }

      dispatch({
        type: 'SUBMIT_HOUSING_APPLICATION',
        payload: {
          userId:           uid,
          paymentMethod:    METHODS.find(m => m.id === payMethod)?.label ?? payMethod,
          transactionId:    txIdTrimmed,
          paymentProofName: payFile.name,
          paymentRecuKey:   recuKey,   // clé IndexedDB — remplace paymentRecuImage
          paymentRecuImage: null,      // plus de base64 dans le state
          docs:             docsData,
        },
      });
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: { message: '✅ Dossier de codification soumis — en attente de validation par le Bureau.', type: 'success' },
      });
    } catch {
      // Fallback sans fichiers si IndexedDB ou FileReader échoue
      dispatch({
        type: 'SUBMIT_HOUSING_APPLICATION',
        payload: {
          userId:           currentUser.id,
          paymentMethod:    METHODS.find(m => m.id === payMethod)?.label ?? payMethod,
          transactionId:    txIdTrimmed,
          paymentProofName: payFile?.name ?? null,
          paymentRecuKey:   null,
          paymentRecuImage: null,
          docs:             Object.fromEntries(
            DOC_FIELDS.map(d => [d.key, docs[d.key] ? { name: docs[d.key].name, fileKey: null } : null])
          ),
        },
      });
    } finally {
      setConverting(false);
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  CAS 1 : Lit déjà attribué → récapitulatif chambre + paiement du lit
  // ══════════════════════════════════════════════════════════════════════════
  if (myRequest) {
    return (
      <div className="space-y-5 animate-fade-in">
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Mon Logement</h1>
        <div className="bg-gradient-to-br from-emerald-700 to-emerald-900 rounded-3xl p-5 text-white">
          <p className="text-emerald-200 text-xs mb-1">Place attribuée</p>
          <p className="text-2xl font-black">{myRequest.allocation.buildingName}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              { label: 'Appartement', val: myRequest.allocation.apartmentName },
              { label: 'Chambre',     val: myRequest.allocation.roomName      },
              { label: 'Lit',         val: myRequest.allocation.bedLabel      },
            ].map(({ label, val }) => (
              <div key={label} className="bg-white/10 rounded-xl py-2 px-1">
                <p className="text-xs text-emerald-200">{label}</p>
                <p className="font-bold text-sm">{val}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-emerald-300 mt-3">
            Demande soumise le {formatDate(myRequest.requestedAt)}
          </p>
        </div>
        <PaymentUpload request={myRequest} />
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  CAS 2 : Dossier déposé et en attente / approuvé
  // ══════════════════════════════════════════════════════════════════════════
  if (myApplication && myApplication.status !== 'rejected') {
    const st      = APP_STATUS[myApplication.status] ?? APP_STATUS.pending;
    const { Icon } = st;

    return (
      <div className="space-y-5 animate-fade-in">
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Logement</h1>

        {/* Badge statut */}
        <div className={`rounded-2xl px-5 py-4 border-2 flex items-start gap-3 ${st.bg} ${st.border}`}>
          <Icon size={22} className={`${st.text} flex-shrink-0 mt-0.5`} />
          <div>
            <p className={`font-bold text-sm ${st.text}`}>{st.label}</p>
            {myApplication.status === 'pending' && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Traitement par ordre de dépôt. Vous serez notifié par le Bureau.
              </p>
            )}
            {myApplication.status === 'approved' && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Logement attribué :{' '}
                <strong>
                  {myApplication.assignedBuilding}
                  {myApplication.assignedRoom ? ` — ${myApplication.assignedRoom}` : ''}
                  {myApplication.assignedBed  ? ` — ${myApplication.assignedBed}`  : ''}
                </strong>
              </p>
            )}
          </div>
        </div>

        {/* Récapitulatif du dossier soumis */}
        <Card>
          <CardHeader
            title="📁 Dossier soumis"
            subtitle={`Déposé le ${formatDate(myApplication.submittedAt)}`}
          />
          <div className="space-y-2">
            {/* Paiement */}
            <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-700 rounded-xl px-3 py-2.5">
              <div className="flex items-center gap-2">
                <CreditCard size={14} className="text-gray-400 flex-shrink-0" />
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">Paiement</span>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-semibold text-gray-600 dark:text-gray-300">{myApplication.paymentMethod}</p>
                <p className="text-[10px] font-mono text-gray-400">{myApplication.transactionId}</p>
              </div>
            </div>
            {/* Pièces */}
            {DOC_FIELDS.map(({ key, emoji, label }) => (
              <div key={key} className={`flex items-center justify-between rounded-xl px-3 py-2.5 ${
                myApplication.docs?.[key]
                  ? 'bg-emerald-50 dark:bg-emerald-900/20'
                  : 'bg-red-50 dark:bg-red-900/10'
              }`}>
                <span className="text-xs text-gray-600 dark:text-gray-300">{emoji} {label}</span>
                {myApplication.docs?.[key]
                  ? <CheckCircle size={14} className="text-emerald-500 flex-shrink-0" />
                  : <XCircle    size={14} className="text-red-400    flex-shrink-0" />
                }
              </div>
            ))}
          </div>
        </Card>

        {/* ── Logement attribué (si approuvé) ── */}
        {myApplication.status === 'approved' && (
          <div className="bg-gradient-to-br from-emerald-700 to-emerald-900 rounded-3xl p-5 text-white shadow-aeeck animate-fade-in">
            {/* Titre félicitations */}
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle size={20} className="text-[#F4E24A] flex-shrink-0" />
              <p className="font-black text-[#F4E24A] text-base">
                Félicitations ! Votre logement est disponible.
              </p>
            </div>

            {/* Immeuble */}
            <p className="text-emerald-200 text-xs mb-0.5">Immeuble</p>
            <p className="text-2xl font-black leading-tight">
              {myApplication.assignedBuilding}
            </p>

            {/* Chambre + Lit */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="bg-white/10 rounded-2xl py-3 px-4">
                <p className="text-xs text-emerald-300 mb-0.5">Chambre</p>
                <p className="font-black text-lg leading-tight">
                  {myApplication.assignedRoom}
                </p>
              </div>
              <div className="bg-[#F4E24A]/20 border border-[#F4E24A]/40 rounded-2xl py-3 px-4">
                <p className="text-xs text-[#F4E24A]/80 mb-0.5">Lit attribué</p>
                <p className="font-black text-lg text-[#F4E24A] leading-tight">
                  {myApplication.assignedBed ?? '—'}
                </p>
              </div>
            </div>

            <p className="text-xs text-emerald-400 mt-4">
              Attribué le {formatDate(myApplication.approvedAt)}
            </p>
          </div>
        )}
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  CAS 3 : Nouveau compte OU dossier rejeté → afficher le formulaire
  // ══════════════════════════════════════════════════════════════════════════
  const showRejectionBanner = myApplication?.status === 'rejected';

  return (
    <div className="space-y-5 animate-fade-in">
      <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Dossier de Codification</h1>

      {/* ── Bannière rejet ───────────────────────────────────────────────── */}
      {showRejectionBanner && (
        <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-300 dark:border-red-700 rounded-2xl px-4 py-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-black text-red-700 dark:text-red-400 text-sm uppercase tracking-wide">
                ⚠ Dossier rejeté par le Bureau
              </p>
              {myApplication.motifRejet ? (
                <p className="text-xs text-red-600 dark:text-red-400 mt-1 leading-relaxed">
                  <strong>Motif :</strong> {myApplication.motifRejet}
                </p>
              ) : (
                <p className="text-xs text-red-500 opacity-70 mt-1">
                  Aucun motif précisé — contactez le Bureau.
                </p>
              )}
            </div>
          </div>
          <button
            onClick={() => dispatch({ type: 'RESUBMIT_HOUSING_APPLICATION', payload: myApplication.id })}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
                       bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all
                       text-white text-sm font-bold"
          >
            <ArrowRight size={14} /> Corriger et soumettre un nouveau dossier
          </button>
        </div>
      )}

      {/* ── Formulaire principal ─────────────────────────────────────────── */}
      {!showRejectionBanner && (
        <>
          {/* Avertissement officiel */}
          <div className="bg-amber-50 dark:bg-amber-900/20 border-2 border-amber-300 dark:border-amber-600 rounded-2xl px-4 py-3.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-800 dark:text-amber-300 text-sm">
                  ⚠️ Dossier de codification AEECK
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-1 leading-relaxed">
                  Tout document incomplet fera l'objet d'un complément obligatoire.{' '}
                  <strong>Les dossiers sont traités strictement par ordre de dépôt.</strong>
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* ══ Section 1 : Paiement obligatoire ══════════════════════════ */}
            <Card>
              <CardHeader
                title="💳 Paiement obligatoire"
                subtitle={`Cotisation & Logement AEECK — ${formatCFA(PAYMENT_AMOUNT)}`}
              />

              {/* Instructions paiement */}
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-3.5 mb-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-200 dark:bg-amber-700 flex items-center justify-center">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3 text-amber-700 dark:text-amber-200">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z" clipRule="evenodd" />
                    </svg>
                  </span>
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wide">
                    Instructions de paiement
                  </p>
                </div>
                <ol className="space-y-2">
                  {[
                    <>Effectuez un transfert de{' '}
                      <strong className="text-amber-900 dark:text-amber-100">{formatCFA(PAYMENT_AMOUNT)}</strong>{' '}
                      sur le numéro <strong className="text-amber-900 dark:text-amber-100">Wave ou Orange Money</strong>{' '}
                      officiel fourni par le Bureau.</>,
                    <>Copiez l'<strong className="text-amber-900 dark:text-amber-100">ID de transaction</strong>{' '}
                      (ou la référence) depuis votre reçu.</>,
                    <>Joignez la <strong className="text-amber-900 dark:text-amber-100">capture d'écran du reçu</strong>{' '}
                      ci-dessous.</>,
                  ].map((text, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-200 dark:bg-amber-700 text-amber-800 dark:text-amber-100 text-[10px] font-black flex items-center justify-center mt-0.5">
                        {i + 1}
                      </span>
                      <span className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">{text}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-4">
                {/* Sélecteur opérateur */}
                <div>
                  <label className="label mb-2">Opérateur de paiement</label>
                  <div className="grid grid-cols-2 gap-2">
                    {METHODS.map(m => {
                      const active = payMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPayMethod(m.id)}
                          className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl border-2 font-semibold text-sm transition-all ${
                            active
                              ? `${m.bg} ${m.border} ${m.text} shadow-sm`
                              : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-500 hover:border-gray-300'
                          }`}
                        >
                          <Smartphone size={15} className={active ? m.text : 'text-gray-400'} />
                          {m.label}
                          {active && <CheckCircle size={13} className={m.text} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Référence / ID de transaction */}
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
                      value={txId}
                      onChange={e => setTxId(e.target.value)}
                      placeholder={payMethod === 'wave' ? 'Ex : T_AGTI235UI7MH3-JBN' : 'Ex : MP250604.1234.ABCDE'}
                      className={`input-field font-mono tracking-wide pr-10 transition-colors ${
                        isDuplicate
                          ? 'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-900/10 text-red-700 focus:ring-red-400/40'
                          : isValidTxId
                            ? 'border-emerald-400 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-900/10 text-emerald-800 focus:ring-emerald-400/40'
                            : ''
                      }`}
                    />
                    {isDuplicate  && <XCircle     size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500    pointer-events-none" />}
                    {isValidTxId  && <CheckCircle size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none" />}
                  </div>
                  {isDuplicate && (
                    <div className="mt-2 flex items-start gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl px-3 py-2">
                      <XCircle size={13} className="text-red-500 flex-shrink-0 mt-0.5" />
                      <p className="text-[11px] text-red-600 dark:text-red-400 leading-relaxed">
                        <strong>Cette référence est déjà enregistrée.</strong> Vérifiez l'ID exact sur votre reçu.
                      </p>
                    </div>
                  )}
                  {isValidTxId && (
                    <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle size={11} /> Référence disponible.
                    </p>
                  )}
                </div>

                {/* Upload reçu de paiement */}
                <div>
                  <label className="label mb-1.5">
                    Capture d'écran du reçu
                    <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <label className={`flex flex-col items-center justify-center w-full border-2 border-dashed rounded-xl cursor-pointer transition-all overflow-hidden ${
                    payFile
                      ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
                      : 'border-gray-300 dark:border-gray-600 hover:border-emerald-300 hover:bg-emerald-50/50 h-24'
                  }`}>
                    {payPreview ? (
                      <div className="relative w-full">
                        <img src={payPreview} alt="Aperçu" className="w-full max-h-52 object-contain bg-white dark:bg-gray-800" />
                        <div className="absolute bottom-0 left-0 right-0 bg-emerald-600/90 px-3 py-1.5 flex items-center gap-2">
                          <CheckCircle size={12} className="text-white flex-shrink-0" />
                          <p className="text-xs font-semibold text-white truncate">{payFile.name}</p>
                          <span className="text-emerald-200 text-[10px] ml-auto flex-shrink-0">Changer</span>
                        </div>
                      </div>
                    ) : payFile ? (
                      <div className="py-4 flex items-center gap-2 text-emerald-700 dark:text-emerald-400 px-3">
                        <CheckCircle size={15} className="flex-shrink-0" />
                        <span className="text-xs truncate">{payFile.name}</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5">
                        <Upload size={20} className="text-gray-400" />
                        <p className="text-xs text-gray-500 dark:text-gray-400">Cliquez pour sélectionner</p>
                        <p className="text-[10px] text-gray-400">JPG, PNG ou PDF</p>
                      </div>
                    )}
                    <input
                      type="file"
                      className="hidden"
                      accept="image/*,.pdf"
                      onChange={e => {
                        const f = e.target.files[0] || null;
                        setPayFile(f);
                        setPayPreview(f?.type.startsWith('image/') ? URL.createObjectURL(f) : null);
                      }}
                    />
                  </label>
                </div>
              </div>
            </Card>

            {/* ══ Section 2 : Pièces justificatives ═════════════════════════ */}
            <Card>
              <CardHeader
                title="📁 Pièces justificatives"
                subtitle="Tous les documents sont obligatoires pour valider le dossier."
              />

              <div className="space-y-3">
                {DOC_FIELDS.map(({ key, emoji, label }) => (
                  <DocUpload
                    key={key}
                    emoji={emoji}
                    label={label}
                    file={docs[key]}
                    onChange={e => setDoc(key, e.target.files[0])}
                  />
                ))}
              </div>

              {/* Barre de progression */}
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                  <span>Pièces téléversées</span>
                  <span className={`font-bold ${allDocs ? 'text-emerald-600' : 'text-gray-500'}`}>
                    {docsCount}/{DOC_FIELDS.length}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${allDocs ? 'bg-emerald-500' : 'bg-gold-400'}`}
                    style={{ width: `${(docsCount / DOC_FIELDS.length) * 100}%` }}
                  />
                </div>
              </div>
            </Card>

            {/* ══ État du formulaire — aide contextuelle ═════════════════════ */}
            {!canSubmit && (txIdTrimmed || payFile || docsCount > 0) && (
              <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 space-y-1">
                {!isValidTxId && txIdTrimmed.length === 0 && (
                  <p className="text-[11px] text-gray-400">⚠ Saisissez la référence de paiement</p>
                )}
                {!isValidTxId && isDuplicate && (
                  <p className="text-[11px] text-red-500">⚠ Référence en doublon — corrigez l'ID</p>
                )}
                {!payFile && (
                  <p className="text-[11px] text-gray-400">⚠ Joignez la capture d'écran du reçu</p>
                )}
                {!allDocs && (
                  <p className="text-[11px] text-gray-400">
                    ⚠ {DOC_FIELDS.length - docsCount} pièce{DOC_FIELDS.length - docsCount > 1 ? 's' : ''} justificative{DOC_FIELDS.length - docsCount > 1 ? 's' : ''} manquante{DOC_FIELDS.length - docsCount > 1 ? 's' : ''}
                  </p>
                )}
              </div>
            )}

            {/* ══ Bouton de soumission ═══════════════════════════════════════ */}
            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700
                         active:scale-[0.98] transition-all text-white font-bold text-sm
                         flex items-center justify-center gap-2 shadow-md
                         disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              {converting
                ? <><Loader2 size={16} className="animate-spin" /> Envoi du dossier en cours…</>
                : <><FileText size={16} /> Soumettre mon dossier de codification</>
              }
            </button>

          </form>
        </>
      )}
    </div>
  );
}
