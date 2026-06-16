import React, { useState, useEffect, useCallback } from 'react';
import { getFile } from '../../utils/db';
import {
  CheckCircle, XCircle, Eye, Search, Home,
  GraduationCap, Building2, BedDouble,
  AlertTriangle, ExternalLink, CreditCard, FileText, Lock,
  ShieldCheck, ShieldX, ShieldAlert, PenLine,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Modal from '../ui/Modal';
import KedCodeChip from '../ui/KedCodeChip';
import { formatDate, formatCFA } from '../../utils/helpers';
import { PAYMENT_AMOUNT } from '../../data/mockData';

// ── Pièces justificatives requises ────────────────────────────────────────────
const DOC_FIELDS = [
  { key: 'bac',         emoji: '🎓', label: 'BAC / Relevé de notes' },
  { key: 'naissEtud',   emoji: '📄', label: "Extrait de naissance (étudiant)" },
  { key: 'naissParent', emoji: '👪', label: "Extrait de naissance (parent)" },
  { key: 'carteEtud',   emoji: '🪪', label: "Carte d'étudiant / Attestation" },
  { key: 'cni',         emoji: '🆔', label: "CNI" },
];

// Motifs de rejet
const REJECT_PRESETS = [
  'Dossier incomplet',
  'Informations incorrectes',
  'Pièce justificative illisible',
  'Établissement non éligible',
  'Reçu de paiement invalide',
  'Places épuisées',
];

// Les immeubles/chambres/lits viennent directement de state.buildings (données réelles)

// ── Helpers de statut ─────────────────────────────────────────────────────────
function getPayStatus(app)  { return app.paymentStatus ?? 'pending'; }
function getDocsStatus(app) { return app.docsStatus    ?? 'pending'; }
function canAssignRoom(app) {
  return getPayStatus(app) === 'confirmed' && getDocsStatus(app) === 'valid';
}
function lockTooltip(app) {
  const payOk  = getPayStatus(app)  === 'confirmed';
  const docsOk = getDocsStatus(app) === 'valid';
  if (!payOk && !docsOk) return '🔒 Paiement non confirmé et dossier incomplet.';
  if (!payOk)  return '🔒 En attente de validation du reçu Wave / Orange Money.';
  return '🔒 Le dossier administratif est incomplet ou non vérifié.';
}
function countDocs(app) {
  return DOC_FIELDS.filter(d => !!app.docs?.[d.key]).length;
}

// ── Badge paiement (liste) ────────────────────────────────────────────────────
function PayBadge({ status }) {
  if (status === 'confirmed') return (
    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
      ✅ Payé
    </span>
  );
  if (status === 'rejected') return (
    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400">
      ❌ Rejeté
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-100 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400">
      ⏳ À valider
    </span>
  );
}

// ── Badge documents (liste) ───────────────────────────────────────────────────
function DocsBadge({ status, count }) {
  if (status === 'valid') return (
    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
      ✅ Dossier complet
    </span>
  );
  if (status === 'incomplete') return (
    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-orange-100 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400">
      ⚠️ Pièces manquantes
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
      📋 {count}/{DOC_FIELDS.length} docs
    </span>
  );
}

// ── Bouton "Attribuer" avec verrou + tooltip ──────────────────────────────────
function AssignButton({ app, onClick }) {
  const ok      = canAssignRoom(app);
  const tooltip = lockTooltip(app);

  return (
    <div className="relative group w-full">
      <button
        disabled={!ok}
        onClick={ok ? onClick : undefined}
        className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition-all ${
          ok
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm active:scale-95'
            : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
        }`}
      >
        {ok
          ? <><CheckCircle size={15} /> Approuver & Attribuer une chambre</>
          : <><Lock size={14} /> Attribuer une chambre</>
        }
      </button>

      {/* Tooltip au survol si verrouillé */}
      {!ok && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 w-64 z-50
                        opacity-0 group-hover:opacity-100 pointer-events-none transition-all
                        duration-200 scale-95 group-hover:scale-100">
          <div className="bg-gray-900 dark:bg-gray-700 text-white text-xs rounded-2xl px-4 py-3
                          text-center leading-relaxed shadow-xl">
            {tooltip}
          </div>
          {/* Flèche */}
          <div className="flex justify-center">
            <div className="border-8 border-transparent border-t-gray-900 dark:border-t-gray-700 -mt-px" />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Hook : charge une URL de fichier depuis IndexedDB (lazy, au montage) ─────
// Accepte soit une clé IndexedDB (fileKey) soit un base64 direct (data) pour
// la compatibilité avec les anciens dossiers soumis avant la migration.
function useFileUrl(fileKey, fallbackData) {
  const [url, setUrl] = useState(fallbackData ?? null);
  useEffect(() => {
    if (fallbackData) { setUrl(fallbackData); return; }
    if (!fileKey)     { setUrl(null); return; }
    let cancelled = false;
    getFile(fileKey).then(data => { if (!cancelled) setUrl(data ?? null); });
    return () => { cancelled = true; };
  }, [fileKey, fallbackData]);
  return url;
}

// ── Lien vers un document base64 ─────────────────────────────────────────────
function DocLink({ emoji, label, docObj }) {
  if (!docObj?.name) return (
    <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-700/50">
      <XCircle size={14} className="text-red-400 flex-shrink-0" />
      <span className="text-xs text-gray-400">{emoji} {label}</span>
      <span className="text-[10px] text-red-400 ml-auto">Non soumis</span>
    </div>
  );
  return (
    <a
      href={docObj.data ?? '#'}
      target="_blank"
      rel="noopener noreferrer"
      onClick={e => { if (!docObj.data) e.preventDefault(); }}
      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-colors ${
        docObj.data
          ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-900/30 cursor-pointer'
          : 'bg-gray-50 dark:bg-gray-700 border-gray-100 dark:border-gray-600 opacity-60 cursor-not-allowed'
      }`}
    >
      <CheckCircle size={14} className="text-emerald-500 flex-shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{emoji} {label}</p>
        <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{docObj.name}</p>
      </div>
      {docObj.data && <ExternalLink size={12} className="text-emerald-400 flex-shrink-0" />}
    </a>
  );
}

// ── Aperçu d'un document (image ou PDF) chargé depuis IndexedDB ──────────────
// Composant séparé pour respecter les règles des Hooks (useFileUrl en top-level).
function DocPreviewPane({ doc }) {
  const url = useFileUrl(doc?.fileKey ?? null, doc?.url ?? null);

  if (!doc) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 min-h-[200px]
                      bg-gray-50 dark:bg-gray-800 rounded-xl
                      border border-dashed border-gray-200 dark:border-gray-700">
        <Eye size={28} className="text-gray-300 dark:text-gray-600 mb-2" />
        <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
          Cliquez sur un document<br />pour l'afficher ici
        </p>
      </div>
    );
  }

  const { name, emoji, label } = doc;
  const isPdf = name?.toLowerCase().endsWith('.pdf') || url?.startsWith('data:application/pdf');
  const isImg = !!url && !isPdf;
  const loading = doc.fileKey && !url;

  return (
    <div className="flex flex-col gap-2">
      {/* En-tête + barre d'outils */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 truncate min-w-0">
          {emoji} {label}
        </p>
        {url && (
          <div className="flex-shrink-0 flex items-center gap-1.5">
            <a href={url} target="_blank" rel="noopener noreferrer"
               className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg
                          bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600
                          text-xs font-medium text-gray-700 dark:text-gray-300 transition-colors">
              <ExternalLink size={11} /> Ouvrir
            </a>
            <a href={url} download={name ?? 'document'}
               className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg
                          bg-blue-600 hover:bg-blue-700 text-xs font-medium text-white transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24"
                   fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Télécharger
            </a>
          </div>
        )}
      </div>

      {/* Indicateur de chargement IndexedDB */}
      {loading && (
        <div className="flex items-center justify-center min-h-[200px] bg-gray-50 dark:bg-gray-800 rounded-xl
                        border border-dashed border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-400 animate-pulse">Chargement du fichier…</p>
        </div>
      )}

      {/* Image */}
      {isImg && (
        <img src={url} alt={label}
             className="w-full max-h-[450px] object-contain rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-950 shadow-inner"
             onError={e => { e.currentTarget.style.display = 'none'; }} />
      )}

      {/* PDF */}
      {isPdf && url && (
        <iframe src={url} title={name ?? 'Aperçu PDF'}
                className="w-full h-[450px] rounded-xl border border-zinc-200 dark:border-zinc-700" />
      )}

      {/* Pas d'URL disponible */}
      {!url && !loading && (
        <div className="flex flex-col items-center justify-center flex-1 min-h-[200px]
                        bg-gray-50 dark:bg-gray-800 rounded-xl
                        border border-dashed border-gray-200 dark:border-gray-700">
          <FileText size={28} className="text-gray-300 dark:text-gray-600 mb-2" />
          <p className="text-xs text-gray-400 dark:text-gray-500">Aperçu non disponible</p>
          <p className="text-[10px] text-gray-400 mt-0.5 max-w-[160px] truncate">{name}</p>
        </div>
      )}
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function HousingApplicationsPanel() {
  const { state, dispatch } = useApp();

  const [search,      setSearch]      = useState('');
  const [filter,      setFilter]      = useState('pending');
  const [viewAppId,   setViewAppId]   = useState(null);   // id de la modale détail
  const [docTab,      setDocTab]      = useState('docs');  // 'info' | 'docs'
  const [selectedDoc, setSelectedDoc] = useState(null);   // { emoji, label, url, name }
  const [assignModal, setAssignModal] = useState(null);
  // Saisie libre textuelle — 3 champs
  const [assign, setAssign] = useState({ appartement: '', chambre: '', lit: '' });
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectMotif, setRejectMotif] = useState('');

  const anneeActive = state.config.anneeActive;

  // ── Données filtrées par année active + enrichies + tri FIFO ─────────────
  const enriched = state.housingApplications
    .filter(a => a.anneeAcademique === anneeActive)
    .map(a => ({ ...a, user: state.users.find(u => u.id === a.userId) }))
    .sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt));

  // Dossier actuellement ouvert (live — se met à jour après chaque dispatch)
  const liveViewApp = viewAppId ? enriched.find(a => a.id === viewAppId) ?? null : null;

  const filtered = enriched.filter(a => {
    const matchFilter = filter === 'all' || a.status === filter;
    const q = search.toLowerCase();
    const matchSearch = !q
      || `${a.user?.firstName} ${a.user?.lastName} ${a.kedCode ?? ''} ${a.etablissement ?? ''}`.toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  // Rang FIFO parmi les pending
  const pendingQueue = enriched.filter(a => a.status === 'pending');
  function getPendingRank(id) {
    const idx = pendingQueue.findIndex(a => a.id === id);
    return idx >= 0 ? idx + 1 : null;
  }

  const counts = {
    all:      enriched.length,
    pending:  enriched.filter(a => a.status === 'pending').length,
    approved: enriched.filter(a => a.status === 'approved').length,
    rejected: enriched.filter(a => a.status === 'rejected').length,
  };

  // ── Actions admin ────────────────────────────────────────────────────────
  function openAssign(appId) {
    setAssign({ appartement: '', chambre: '', lit: '' });
    setAssignModal(appId);
    setViewAppId(null);
  }
  function confirmApprove() {
    const { appartement, chambre, lit } = assign;
    if (!appartement.trim() || !chambre.trim() || !lit.trim()) return;

    dispatch({
      type: 'APPROVE_HOUSING_APPLICATION',
      payload: {
        id: assignModal,
        appartement: appartement.trim(),
        chambre:     chambre.trim(),
        lit:         lit.trim(),
      },
    });
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: {
        message: `✅ Logement attribué — ${appartement.trim()}, ${chambre.trim()}, ${lit.trim()}`,
        type: 'success',
      },
    });
    setAssignModal(null);
  }
  function openRejectModal(appId) {
    setRejectModal(appId);
    setRejectMotif('');
    setViewAppId(null);
  }
  function confirmReject() {
    if (!rejectModal || !rejectMotif.trim()) return;
    dispatch({ type: 'REJECT_HOUSING_APPLICATION', payload: { id: rejectModal, motif: rejectMotif.trim() } });
    dispatch({ type: 'ADD_NOTIFICATION', payload: { message: '❌ Dossier de logement rejeté', type: 'error' } });
    setRejectModal(null);
  }
  function togglePayment(app) {
    const next = getPayStatus(app) === 'confirmed' ? 'REJECT_APPLICATION_PAYMENT' : 'CONFIRM_APPLICATION_PAYMENT';
    dispatch({ type: next, payload: app.id });
  }
  function toggleDocs(app) {
    const next = getDocsStatus(app) === 'valid' ? 'INVALIDATE_APPLICATION_DOCS' : 'VALIDATE_APPLICATION_DOCS';
    dispatch({ type: next, payload: app.id });
  }

  // ════════════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Demandes de Logement</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
          Traitement FIFO · Attribution bloquée jusqu'à validation du paiement <strong>ET</strong> des documents.
        </p>
      </div>

      {/* ── Légende des verrous ────────────────────────────────────────────── */}
      <div className="flex flex-wrap gap-3 text-xs">
        <div className="flex items-center gap-1.5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl px-3 py-2">
          <CheckCircle size={12} className="text-emerald-500" />
          <span className="text-gray-600 dark:text-gray-300 font-medium">Paiement confirmé</span>
        </div>
        <div className="flex items-center gap-1.5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl px-3 py-2">
          <ShieldCheck size={12} className="text-emerald-500" />
          <span className="text-gray-600 dark:text-gray-300 font-medium">Dossier complet & validé</span>
        </div>
        <div className="flex items-center gap-1.5 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl px-3 py-2">
          <Lock size={12} className="text-gray-400" />
          <span className="text-gray-500 dark:text-gray-400">Attribution bloquée si l'un manque</span>
        </div>
      </div>

      {/* ── Stats ─────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'En attente', val: counts.pending,  color: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-300' },
          { label: 'Approuvées', val: counts.approved, color: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300' },
          { label: 'Rejetées',   val: counts.rejected, color: 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300' },
        ].map(({ label, val, color }) => (
          <div key={label} className={`rounded-2xl p-4 text-center ${color}`}>
            <p className="text-2xl font-black">{val}</p>
            <p className="text-xs font-medium mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* ── Filtres ───────────────────────────────────────────────────────── */}
      <div className="flex gap-2 flex-wrap">
        {[['all','Toutes'], ['pending','En attente'], ['approved','Approuvées'], ['rejected','Rejetées']].map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              filter === v
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-emerald-300'
            }`}>
            {l} ({counts[v]})
          </button>
        ))}
      </div>

      {/* ── Recherche ─────────────────────────────────────────────────────── */}
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input-field pl-9"
          placeholder="Rechercher par nom, code KED…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* ── Liste triée FIFO ──────────────────────────────────────────────── */}
      <Card padding={false}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-12 gap-3 text-gray-400">
            <Home size={36} className="opacity-30" />
            <p className="text-sm">Aucune demande trouvée</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50 dark:divide-gray-700/60">
            {filtered.map(app => {
              const rank    = getPendingRank(app.id);
              const payS    = getPayStatus(app);
              const docsS   = getDocsStatus(app);
              const ok      = canAssignRoom(app);

              return (
                <div key={app.id}
                  className="px-4 py-3.5 flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors">

                  {/* Rang FIFO */}
                  <div className="flex-shrink-0 w-7 h-7 mt-0.5">
                    {app.status === 'pending' && rank && (
                      <div className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                        <span className="text-[10px] font-black text-amber-700 dark:text-amber-400">#{rank}</span>
                      </div>
                    )}
                  </div>

                  {/* Avatar */}
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5 ${
                    app.status === 'pending'  ? 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400' :
                    app.status === 'approved' ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400' :
                    'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400'
                  }`}>
                    {app.user?.firstName?.[0]}{app.user?.lastName?.[0]}
                  </div>

                  {/* Infos + badges */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
                      {app.user?.firstName} {app.user?.lastName}
                    </p>
                    <p className="text-[10px] text-gray-400 mb-1.5">{formatDate(app.submittedAt)}</p>

                    {/* Badges paiement + documents */}
                    {app.status === 'pending' && (
                      <div className="flex flex-wrap gap-1.5">
                        <PayBadge  status={payS} />
                        <DocsBadge status={docsS} count={countDocs(app)} />
                        {ok && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500 text-white">
                            ✓ Prêt à attribuer
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 flex-shrink-0 mt-0.5">
                    <Badge variant={
                      app.status === 'pending'  ? 'yellow' :
                      app.status === 'approved' ? 'emerald' : 'red'
                    }>
                      {app.status === 'pending' ? 'En attente' : app.status === 'approved' ? 'Approuvé' : 'Rejeté'}
                    </Badge>
                    <Button variant="ghost" size="sm" onClick={() => { setViewAppId(app.id); setDocTab('docs'); setSelectedDoc(null); }}>
                      <Eye size={15} />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* ══════════════════════════════════════════════════════════════════════
          Modal : détail du dossier
      ══════════════════════════════════════════════════════════════════════ */}
      <Modal open={!!liveViewApp} onClose={() => { setViewAppId(null); setSelectedDoc(null); }} title="Dossier de codification" size="lg">
        {liveViewApp && (() => {
          const app    = liveViewApp;
          const payS   = getPayStatus(app);
          const docsS  = getDocsStatus(app);
          const ok     = canAssignRoom(app);
          const rank   = getPendingRank(app.id);

          return (
            <div className="space-y-4">

              {/* En-tête étudiant */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center text-xl font-black flex-shrink-0">
                  {app.user?.firstName?.[0]}{app.user?.lastName?.[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-bold text-gray-900 dark:text-gray-100 truncate">
                    {app.user?.firstName} {app.user?.lastName}
                  </p>
                  <p className="text-xs text-gray-400">{app.user?.phone} · Dépôt {formatDate(app.submittedAt)}</p>
                </div>
                {app.status === 'pending' && rank && (
                  <div className="text-center flex-shrink-0">
                    <p className="text-2xl font-black text-amber-600 dark:text-amber-400">#{rank}</p>
                    <p className="text-[9px] text-gray-400 uppercase tracking-wide">file</p>
                  </div>
                )}
              </div>

              <KedCodeChip code={app.kedCode} variant="light" />

              {/* ── Tableau de bord des verrous ──────────────────────────────── */}
              {app.status === 'pending' && (
                <div className="grid grid-cols-2 gap-2">

                  {/* Verrou Paiement */}
                  <div className={`rounded-2xl border-2 p-3 space-y-2 ${
                    payS === 'confirmed'
                      ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-700'
                      : payS === 'rejected'
                        ? 'bg-red-50 dark:bg-red-900/20 border-red-300 dark:border-red-700'
                        : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700'
                  }`}>
                    <div className="flex items-center gap-1.5">
                      {payS === 'confirmed'
                        ? <ShieldCheck size={14} className="text-emerald-500" />
                        : <ShieldX     size={14} className={payS === 'rejected' ? 'text-red-500' : 'text-amber-500'} />
                      }
                      <p className="text-xs font-bold text-gray-700 dark:text-gray-300">Paiement</p>
                    </div>
                    <PayBadge status={payS} />
                    <button
                      onClick={() => togglePayment(app)}
                      className={`w-full py-1.5 rounded-xl text-[10px] font-bold transition-all ${
                        payS === 'confirmed'
                          ? 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200'
                          : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200'
                      }`}
                    >
                      {payS === 'confirmed' ? '↩ Annuler confirmation' : '✅ Confirmer le paiement'}
                    </button>
                  </div>

                  {/* Verrou Documents */}
                  <div className={`rounded-2xl border-2 p-3 space-y-2 ${
                    docsS === 'valid'
                      ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-700'
                      : docsS === 'incomplete'
                        ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-300 dark:border-orange-700'
                        : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700'
                  }`}>
                    <div className="flex items-center gap-1.5">
                      {docsS === 'valid'
                        ? <ShieldCheck size={14} className="text-emerald-500" />
                        : <ShieldAlert  size={14} className={docsS === 'incomplete' ? 'text-orange-500' : 'text-amber-500'} />
                      }
                      <p className="text-xs font-bold text-gray-700 dark:text-gray-300">Documents</p>
                    </div>
                    <DocsBadge status={docsS} count={countDocs(app)} />
                    <button
                      onClick={() => toggleDocs(app)}
                      className={`w-full py-1.5 rounded-xl text-[10px] font-bold transition-all ${
                        docsS === 'valid'
                          ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 hover:bg-orange-200'
                          : 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-200'
                      }`}
                    >
                      {docsS === 'valid' ? '⚠️ Marquer incomplet' : '✅ Valider les documents'}
                    </button>
                  </div>
                </div>
              )}

              {/* ── Onglets ────────────────────────────────────────────────── */}
              <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-700 rounded-xl">
                {[['info','📋 Infos'], ['docs','📁 Documents & Pièces']].map(([tab, label]) => (
                  <button
                    key={tab}
                    onClick={() => setDocTab(tab)}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                      docTab === tab
                        ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* ── Onglet Informations ──────────────────────────────────── */}
              {docTab === 'info' && (
                <div className="space-y-3">
                  {(app.etablissement || app.niveau) && (
                    <div className="grid grid-cols-2 gap-2">
                      {app.etablissement && (
                        <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3">
                          <p className="text-xs text-gray-400 mb-1 flex items-center gap-1"><Building2 size={11} /> Établissement</p>
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{app.etablissement}</p>
                        </div>
                      )}
                      {app.niveau && (
                        <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-3">
                          <p className="text-xs text-gray-400 mb-1 flex items-center gap-1"><GraduationCap size={11} /> Niveau</p>
                          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{app.niveau}</p>
                        </div>
                      )}
                    </div>
                  )}
                  {app.status === 'approved' && (
                    <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-xl p-4 space-y-1">
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 mb-2">
                        <CheckCircle size={13} /> Logement attribué
                      </p>
                      <p className="text-sm font-black text-emerald-800 dark:text-emerald-300">
                        {app.appartement}
                      </p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          {app.chambre}
                        </span>
                        <span className="text-emerald-400">·</span>
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                          {app.lit}
                        </span>
                      </div>
                      <p className="text-[10px] text-emerald-500 dark:text-emerald-500 pt-1">
                        Attribué le {formatDate(app.approvedAt)}
                      </p>
                    </div>
                  )}
                  {app.status === 'rejected' && app.motifRejet && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl px-4 py-3">
                      <p className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-1.5 mb-1"><AlertTriangle size={13} /> Motif du rejet</p>
                      <p className="text-sm text-red-700 dark:text-red-300">{app.motifRejet}</p>
                    </div>
                  )}
                </div>
              )}

              {/* ── Onglet Documents & Pièces ────────────────────────────── */}
              {docTab === 'docs' && (() => {

                // ── Calcul du document à prévisualiser ────────────────────
                // Si rien n'est sélectionné, on prend le premier doc disponible.
                // Compatibilité rétroactive :
                //   Anciens dossiers → url = app.paymentRecuImage (base64 direct)
                //   Nouveaux dossiers → url chargée depuis IndexedDB via fileKey
                const allViewDocs = [
                  (app.paymentRecuKey || app.paymentRecuImage)
                    ? { emoji: '💳', label: 'Reçu de paiement',
                        fileKey: app.paymentRecuKey  ?? null,
                        url:     app.paymentRecuImage ?? null,   // fallback legacy
                        name:    app.paymentProofName }
                    : null,
                  ...DOC_FIELDS.map(d =>
                    app.docs?.[d.key]?.name
                      ? { emoji: d.emoji, label: d.label,
                          fileKey: app.docs[d.key].fileKey ?? null,
                          url:     app.docs[d.key].data    ?? null, // fallback legacy
                          name:    app.docs[d.key].name }
                      : null
                  ),
                ].filter(Boolean);
                const previewDoc = selectedDoc ?? allViewDocs[0] ?? null;

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    {/* ── Colonne gauche : liste cliquable ─────────────────── */}
                    <div className="space-y-3">

                      {/* Section paiement */}
                      <div>
                        <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <CreditCard size={11} /> Paiement ({formatCFA(PAYMENT_AMOUNT)})
                        </p>

                        {/* Opérateur / Référence */}
                        <div className="bg-gray-50 dark:bg-gray-700 rounded-xl px-3 py-2 mb-1.5 flex items-center gap-4 text-xs">
                          <span className="text-gray-500">Opérateur : <strong className="text-gray-800 dark:text-gray-200">{app.paymentMethod ?? '—'}</strong></span>
                          <span className="text-gray-500">Réf. : <strong className="font-mono text-gray-800 dark:text-gray-200">{app.transactionId ?? '—'}</strong></span>
                        </div>

                        {/* Reçu — ligne cliquable */}
                        {app.paymentRecuImage ? (
                          <button
                            type="button"
                            onClick={() => setSelectedDoc({ emoji: '💳', label: 'Reçu de paiement', url: app.paymentRecuImage, name: app.paymentProofName })}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border-2 transition-all text-left ${
                              previewDoc?.label === 'Reçu de paiement'
                                ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                                : 'border-transparent bg-blue-50/50 dark:bg-blue-900/10 hover:border-blue-200 dark:hover:border-blue-700'
                            }`}
                          >
                            <CheckCircle size={14} className="text-blue-500 flex-shrink-0" />
                            <div className="min-w-0 flex-1 text-left">
                              <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">💳 Reçu de paiement</p>
                              <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{app.paymentProofName}</p>
                            </div>
                            <Eye size={12} className={previewDoc?.label === 'Reçu de paiement' ? 'text-blue-500' : 'text-gray-300'} />
                          </button>
                        ) : (
                          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-800">
                            <XCircle size={14} className="text-red-400" />
                            <span className="text-xs text-red-500">Reçu non soumis</span>
                          </div>
                        )}
                      </div>

                      {/* Section pièces justificatives */}
                      <div>
                        <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <FileText size={11} /> Pièces justificatives ({countDocs(app)}/{DOC_FIELDS.length})
                        </p>
                        <div className="space-y-1.5">
                          {DOC_FIELDS.map(({ key, emoji, label }) => {
                            const docObj   = app.docs?.[key];
                            const hasDoc   = !!docObj?.name;
                            const isActive = previewDoc?.label === label;
                            const entry    = hasDoc
                              ? { emoji, label, url: docObj.data ?? null, name: docObj.name }
                              : null;

                            return hasDoc ? (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setSelectedDoc(entry)}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border-2 transition-all text-left ${
                                  isActive
                                    ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                                    : 'border-transparent bg-emerald-50 dark:bg-emerald-900/20 hover:border-emerald-200 dark:hover:border-emerald-700'
                                }`}
                              >
                                <CheckCircle size={14} className="text-emerald-500 flex-shrink-0" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-gray-800 dark:text-gray-200">{emoji} {label}</p>
                                  <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{docObj.name}</p>
                                </div>
                                <Eye size={12} className={isActive ? 'text-blue-500' : 'text-gray-300'} />
                              </button>
                            ) : (
                              <div key={key} className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-700/50">
                                <XCircle size={14} className="text-red-400 flex-shrink-0" />
                                <span className="text-xs text-gray-400">{emoji} {label}</span>
                                <span className="text-[10px] text-red-400 ml-auto">Non soumis</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Alerte dossier incomplet */}
                      {countDocs(app) < DOC_FIELDS.length && app.status === 'pending' && (
                        <div className="flex items-start gap-2 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-700 rounded-xl px-3 py-2.5">
                          <AlertTriangle size={14} className="text-orange-500 flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-orange-700 dark:text-orange-400 leading-relaxed">
                            <strong>{DOC_FIELDS.length - countDocs(app)} document(s) manquant(s).</strong>{' '}
                            Marquez le dossier comme "Incomplet" et rejetez avec motif.
                          </p>
                        </div>
                      )}
                    </div>

                    {/* ── Colonne droite : zone d'aperçu ───────────────────── */}
                    <DocPreviewPane doc={previewDoc} />

                  </div>
                );
              })()}

              {/* ── Actions si en attente ────────────────────────────────── */}
              {app.status === 'pending' && (
                <div className="space-y-2 border-t border-gray-100 dark:border-gray-700 pt-3">

                  {/* Bouton attribuer (avec verrou + tooltip) */}
                  <AssignButton app={app} onClick={() => openAssign(app.id)} />

                  {/* Bouton rejeter */}
                  <Button variant="danger" className="w-full" onClick={() => openRejectModal(app.id)}>
                    <XCircle size={15} /> Rejeter le dossier
                  </Button>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* ── Modal motif de rejet ─────────────────────────────────────────────── */}
      <Modal open={!!rejectModal} onClose={() => setRejectModal(null)} title="Motif du rejet" size="sm">
        <div className="space-y-5">
          <div className="flex items-center gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl px-4 py-3">
            <div className="w-9 h-9 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center flex-shrink-0">
              <XCircle size={18} className="text-red-500" />
            </div>
            <p className="text-sm text-red-700 dark:text-red-400 font-semibold">
              Rejet du dossier de logement.
              <br /><span className="font-normal text-xs opacity-80">Le motif sera communiqué à l'étudiant.</span>
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">Motif prédéfini</p>
            <div className="flex flex-wrap gap-2 mb-3">
              {REJECT_PRESETS.map(preset => (
                <button key={preset} type="button" onClick={() => setRejectMotif(preset)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border-2 transition-all ${
                    rejectMotif === preset
                      ? 'bg-red-500/10 border-red-400 text-red-600 dark:text-red-400'
                      : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 text-gray-500 hover:border-red-300'
                  }`}>
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              placeholder="Ou précisez le motif en détail…"
              value={rejectMotif}
              onChange={e => setRejectMotif(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-gray-600
                         bg-white dark:bg-gray-700 text-sm text-gray-800 dark:text-gray-200
                         placeholder:text-gray-400 px-4 py-3 resize-none
                         focus:outline-none focus:ring-2 focus:ring-red-400/50 focus:border-red-400 transition-all"
            />
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setRejectModal(null)}>Annuler</Button>
            <button onClick={confirmReject} disabled={!rejectMotif.trim()}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-bold transition-all ${
                rejectMotif.trim()
                  ? 'bg-red-600 hover:bg-red-700 text-white shadow-sm active:scale-95'
                  : 'bg-red-100 dark:bg-red-900/20 text-red-300 cursor-not-allowed'
              }`}>
              <XCircle size={15} /> Confirmer le rejet
            </button>
          </div>
        </div>
      </Modal>

      {/* ══════════════════════════════════════════════════════════════════════
          Modal : Affectation manuelle du logement (saisie libre textuelle)
      ══════════════════════════════════════════════════════════════════════ */}
      {(() => {
        const app        = enriched.find(a => a.id === assignModal);
        const studentName = app ? `${app.user?.firstName ?? ''} ${app.user?.lastName ?? ''}`.trim() : '';
        const canConfirm  = assign.appartement.trim() && assign.chambre.trim() && assign.lit.trim();

        return (
          <Modal
            open={!!assignModal}
            onClose={() => setAssignModal(null)}
            title={`Affectation manuelle : ${studentName}`}
            size="sm"
          >
            {app && (
              <div className="space-y-5">

                {/* ── En-tête étudiant ──────────────────────────────────────── */}
                <div className="bg-[#121214] border border-[#2A52BE]/40 rounded-2xl p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#2A52BE]/20 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-black text-[#2A52BE]">
                        {app.user?.firstName?.[0]}{app.user?.lastName?.[0]}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{studentName}</p>
                      <p className="text-[10px] text-gray-400">{app.user?.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-900/60 text-emerald-300">
                      ✅ Paiement confirmé
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-900/60 text-emerald-300">
                      ✅ Documents validés
                    </span>
                  </div>
                </div>

                {/* ── Instruction ───────────────────────────────────────────── */}
                <div className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl px-4 py-3">
                  <PenLine size={15} className="text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                    Saisissez librement les informations du logement attribué.
                    Ces données seront visibles immédiatement sur le tableau de bord de l'étudiant.
                  </p>
                </div>

                {/* ── Champ 1 : Appartement / Immeuble ─────────────────────── */}
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#2A52BE] text-white text-[10px] font-black flex items-center justify-center flex-shrink-0">1</span>
                    <Building2 size={12} className="inline" />
                    Nom / Adresse de l'Appartement ou Immeuble
                    <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <input
                    type="text"
                    value={assign.appartement}
                    onChange={e => setAssign(a => ({ ...a, appartement: e.target.value }))}
                    placeholder="Immeuble 39, Appartement A…"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600
                               bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100
                               placeholder:text-gray-400 dark:placeholder:text-gray-500
                               focus:outline-none focus:ring-2 focus:ring-[#2A52BE]/40
                               focus:border-[#2A52BE] transition-all"
                  />
                </div>

                {/* ── Champ 2 : Numéro de la Chambre ───────────────────────── */}
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#2A52BE] text-white text-[10px] font-black flex items-center justify-center flex-shrink-0">2</span>
                    <Home size={12} className="inline" />
                    Numéro de la Chambre
                    <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <input
                    type="text"
                    value={assign.chambre}
                    onChange={e => setAssign(a => ({ ...a, chambre: e.target.value }))}
                    placeholder="Chambre 3, Ch 102…"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600
                               bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100
                               placeholder:text-gray-400 dark:placeholder:text-gray-500
                               focus:outline-none focus:ring-2 focus:ring-[#2A52BE]/40
                               focus:border-[#2A52BE] transition-all"
                  />
                </div>

                {/* ── Champ 3 : Désignation du Lit ─────────────────────────── */}
                <div>
                  <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 mb-1.5 flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#2A52BE] text-white text-[10px] font-black flex items-center justify-center flex-shrink-0">3</span>
                    <BedDouble size={12} className="inline" />
                    Désignation du Lit
                    <span className="text-red-500 ml-0.5">*</span>
                  </label>
                  <input
                    type="text"
                    value={assign.lit}
                    onChange={e => setAssign(a => ({ ...a, lit: e.target.value }))}
                    placeholder="Lit A, Place 2…"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600
                               bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100
                               placeholder:text-gray-400 dark:placeholder:text-gray-500
                               focus:outline-none focus:ring-2 focus:ring-[#2A52BE]/40
                               focus:border-[#2A52BE] transition-all"
                  />
                </div>

                {/* ── Récapitulatif live ────────────────────────────────────── */}
                {canConfirm && (
                  <div className="bg-[#121214] border border-[#F4E24A]/40 rounded-2xl p-4 animate-fade-in">
                    <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold mb-2.5">
                      ✦ Attribution confirmée
                    </p>
                    <p className="text-base font-black text-[#F4E24A] truncate">
                      {assign.appartement.trim()}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="text-sm font-semibold text-gray-300">
                        {assign.chambre.trim()}
                      </span>
                      <span className="text-gray-600">·</span>
                      <span className="text-sm font-bold text-emerald-400">
                        {assign.lit.trim()}
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-2">
                      Ces informations seront visibles immédiatement sur le tableau de bord étudiant.
                    </p>
                  </div>
                )}

                {/* ── Boutons ───────────────────────────────────────────────── */}
                <div className="flex gap-3 pt-1">
                  <Button variant="outline" className="flex-1" onClick={() => setAssignModal(null)}>
                    Annuler
                  </Button>
                  <button
                    onClick={confirmApprove}
                    disabled={!canConfirm}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl
                                text-sm font-bold transition-all ${
                      canConfirm
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm active:scale-95'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    <CheckCircle size={15} />
                    Confirmer l'affectation
                  </button>
                </div>
              </div>
            )}
          </Modal>
        );
      })()}
    </div>
  );
}
