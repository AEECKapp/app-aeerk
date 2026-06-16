import React, { useState } from 'react';
import { CheckCircle, XCircle, Eye, Search, Clock, Hash, Lock, CreditCard, FileText, ZoomIn, X, ExternalLink } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import Card, { CardHeader } from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Modal from '../ui/Modal';
import KedCodeChip from '../ui/KedCodeChip';
import { formatDate, STATUS_MAP } from '../../utils/helpers';

export default function ApplicationsPanel() {
  const { state, dispatch } = useApp();
  const { refreshCurrentUser } = useAuth();

  const [search, setSearch]     = useState('');
  const [viewUser, setViewUser]   = useState(null);
  const [filter, setFilter]     = useState('pending');
  const [searchMode, setSearchMode] = useState('name'); // 'name' | 'ked'
  const [showLightbox, setShowLightbox] = useState(false);

  const anneeActive = state.config.anneeActive ?? '2026-2027';
  const annees      = state.config.annees ?? [anneeActive];

  const students = state.users.filter(u =>
    u.role === 'student' && u.anneeAcademique === anneeActive
  );

  const filtered = students.filter(u => {
    const matchFilter = filter === 'all' || u.status === filter;
    if (!search.trim()) return matchFilter;

    const q = search.trim().toLowerCase();
    const matchSearch = searchMode === 'ked'
      ? (u.kedCode ?? '').toLowerCase().includes(q)
      : `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q);

    return matchFilter && matchSearch;
  });

  function approve(userId) {
    dispatch({ type: 'APPROVE_USER', payload: userId });
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: `Dossier de ${state.users.find(u => u.id === userId)?.firstName ?? 'l\'étudiant'} approuvé par le Bureau AEECK.`, type: 'success' },
    });
    refreshCurrentUser();
    // Rafraîchir le modal avec les nouvelles données
    const updated = state.users.find(u => u.id === userId);
    if (updated) setViewUser({ ...updated, status: 'approved' });
  }

  function reject(userId) {
    dispatch({ type: 'REJECT_USER', payload: userId });
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: `Dossier de ${state.users.find(u => u.id === userId)?.firstName ?? 'l\'étudiant'} rejeté par le Bureau AEECK.`, type: 'error' },
    });
    setViewUser(null);
  }

  const counts = {
    all:      students.length,
    pending:  students.filter(u => u.status === 'pending').length,
    approved: students.filter(u => u.status === 'approved').length,
    rejected: students.filter(u => u.status === 'rejected').length,
  };

  const statusBadge = (s) => {
    const map = { pending: 'yellow', approved: 'emerald', rejected: 'red' };
    return <Badge variant={map[s] ?? 'gray'}>{STATUS_MAP[s]?.label ?? s}</Badge>;
  };

  // Trouver la demande de logement associée
  function getHousingRequest(userId) {
    return state.housingRequests.find(r => r.userId === userId) ?? null;
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Gestion des Inscriptions</h1>
        <p className="text-gray-500 text-sm mt-1">Vérifiez les pièces justificatives et validez les dossiers.</p>
      </div>

      {/* Filtres rapides */}
      <div className="flex gap-2 flex-wrap">
        {[['all','Tous'], ['pending','En attente'], ['approved','Approuvés'], ['rejected','Rejetés']].map(([val, label]) => (
          <button
            key={val}
            onClick={() => setFilter(val)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              filter === val
                ? 'bg-emerald-600 text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-emerald-300'
            }`}
          >
            {label} ({counts[val]})
          </button>
        ))}
      </div>

      {/* Barre de recherche avec toggle Nom / Code KED */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          {searchMode === 'ked'
            ? <Hash size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-500" />
            : <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          }
          <input
            className={`w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 ${
              searchMode === 'ked'
                ? 'border-emerald-300 focus:ring-emerald-400 bg-emerald-50 placeholder-emerald-400'
                : 'border-gray-200 focus:ring-emerald-400'
            }`}
            placeholder={searchMode === 'ked' ? 'Ex : KED-26-001' : 'Rechercher par nom, email…'}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        {/* Toggle mode de recherche */}
        <button
          onClick={() => { setSearchMode(m => m === 'name' ? 'ked' : 'name'); setSearch(''); }}
          title={searchMode === 'ked' ? 'Passer en recherche par nom' : 'Passer en recherche par code KED'}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all flex-shrink-0 ${
            searchMode === 'ked'
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
          }`}
        >
          <Hash size={14} />
          {searchMode === 'ked' ? 'Code KED' : 'Par KED'}
        </button>
      </div>

      {/* Liste */}
      <Card padding={false}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-gray-400 gap-2">
            <Clock size={32} className="opacity-40" />
            <p className="text-sm">Aucun dossier trouvé</p>
            {search && searchMode === 'ked' && (
              <p className="text-xs text-gray-400">Vérifiez le format : KED-26-001</p>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {filtered.map(user => (
              <div key={user.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-sm font-bold flex-shrink-0">
                    {user.firstName?.[0]}{user.lastName?.[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-gray-900 truncate">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="text-xs text-gray-400 truncate">{user.email} · {user.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  {statusBadge(user.status)}
                  {/* Badge paiement logement */}
                  {(() => {
                    const req = getHousingRequest(user.id);
                    if (!req) return null;
                    if (req.paymentStatus === 'paid') return null;
                    if (req.paymentStatus === 'pending') return (
                      <span className="hidden sm:inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
                        <Clock size={9} /> Paiement en attente
                      </span>
                    );
                    return (
                      <span className="hidden sm:inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400">
                        <CreditCard size={9} /> Non payé
                      </span>
                    );
                  })()}
                  {/* Code KED cliquable */}
                  {user.kedCode && !['ADMIN','ELEC'].includes(user.kedCode) && (
                    <KedCodeChip code={user.kedCode} variant="inline" />
                  )}
                  <Button variant="ghost" size="sm" onClick={() => setViewUser(user)}>
                    <Eye size={15} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Lightbox plein écran */}
      {showLightbox && viewUser?.justificatifUrl && (
        <div
          className="fixed inset-0 z-[100] bg-black/85 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowLightbox(false)}
        >
          <div className="relative max-w-4xl w-full" onClick={e => e.stopPropagation()}>
            {/* Barre de contrôle */}
            <div className="flex items-center justify-between mb-3 px-1">
              <span className="text-white/70 text-xs truncate max-w-xs">
                {viewUser.justificatifName}
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => window.open(viewUser.justificatifUrl, '_blank')}
                  className="flex items-center gap-1.5 text-white/80 hover:text-white text-xs transition-colors"
                >
                  <ExternalLink size={13} /> Télécharger
                </button>
                <button
                  onClick={() => setShowLightbox(false)}
                  className="flex items-center gap-1 text-white/80 hover:text-white text-xs transition-colors"
                >
                  <X size={16} /> Fermer
                </button>
              </div>
            </div>
            <img
              src={viewUser.justificatifUrl}
              alt="Pièce justificative — plein écran"
              className="max-w-full max-h-[82vh] w-auto mx-auto object-contain rounded-xl shadow-2xl"
            />
          </div>
        </div>
      )}

      {/* Modal détail dossier */}
      <Modal open={!!viewUser} onClose={() => { setViewUser(null); setShowLightbox(false); }} title="Détail du dossier" size="md">
        {viewUser && (() => {
          const liveUser   = state.users.find(u => u.id === viewUser.id) ?? viewUser;
          const housingReq = getHousingRequest(liveUser.id);
          return (
            <div className="space-y-5">
              {/* Identité */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl font-black flex-shrink-0">
                  {liveUser.firstName?.[0]}{liveUser.lastName?.[0]}
                </div>
                <div>
                  <p className="text-xl font-bold text-gray-900">{liveUser.firstName} {liveUser.lastName}</p>
                  <p className="text-sm text-gray-500">{liveUser.email}</p>
                  <p className="text-sm text-gray-500">{liveUser.phone}</p>
                </div>
              </div>

              {/* Code KED en avant */}
              {liveUser.kedCode && !['ADMIN','ELEC'].includes(liveUser.kedCode) && (
                <KedCodeChip code={liveUser.kedCode} variant="light" />
              )}

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-gray-500 text-xs mb-1">Statut dossier</p>
                  {statusBadge(liveUser.status)}
                </div>
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-gray-500 text-xs mb-1">Date d'inscription</p>
                  <p className="font-medium text-gray-800 text-xs">{formatDate(liveUser.createdAt)}</p>
                </div>
              </div>

              {/* Logement lié */}
              {housingReq && (
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                  <p className="text-xs text-blue-600 font-semibold mb-2">Demande de logement liée à {liveUser.kedCode}</p>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    {[
                      { l: 'Immeuble',    v: housingReq.allocation?.buildingName },
                      { l: 'Chambre',     v: housingReq.allocation?.roomName },
                      { l: 'Paiement',    v: housingReq.paymentStatus === 'paid' ? 'Payé' : housingReq.paymentStatus === 'pending' ? 'En vérif.' : 'Non payé' },
                    ].map(({ l, v }) => (
                      <div key={l} className="bg-white rounded-lg py-2 px-1">
                        <p className="text-gray-400">{l}</p>
                        <p className="font-bold text-gray-800 mt-0.5">{v ?? '—'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pièce justificative */}
              {(() => {
                const url   = liveUser.justificatifUrl ?? null;
                const name  = liveUser.justificatifName ?? 'Non fourni';
                const isPdf = name.toLowerCase().endsWith('.pdf') ||
                              (url?.startsWith('data:application/pdf'));
                const isImg = !!url && !isPdf;

                return (
                  <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                    <p className="text-xs text-gray-500">Pièce justificative soumise</p>

                    {/* Ligne nom + bouton ouvrir */}
                    <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
                      {isPdf
                        ? <FileText size={14} className="text-red-400 flex-shrink-0" />
                        : <Eye size={14} className="text-gray-400 flex-shrink-0" />
                      }
                      <p className="text-sm text-gray-700 font-medium truncate flex-1">{name}</p>
                      {url && (
                        <button
                          type="button"
                          onClick={() => window.open(url, '_blank')}
                          title="Ouvrir dans un nouvel onglet"
                          className="flex-shrink-0 flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 transition-colors"
                        >
                          <ExternalLink size={12} /> Ouvrir
                        </button>
                      )}
                    </div>

                    {/* Miniature image cliquable */}
                    {isImg && (
                      <div className="relative group cursor-pointer" onClick={() => setShowLightbox(true)}>
                        <img
                          src={url}
                          alt="Pièce justificative"
                          className="w-full max-h-48 object-cover rounded-lg border border-zinc-200
                                     hover:opacity-90 transition-all shadow-sm"
                          onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }}
                        />
                        {/* Overlay "Voir en grand" */}
                        <div className="absolute inset-0 flex items-center justify-center
                                        bg-black/0 group-hover:bg-black/30 transition-all rounded-lg">
                          <span className="opacity-0 group-hover:opacity-100 transition-opacity
                                           flex items-center gap-1.5 bg-white/90 text-gray-800
                                           text-xs font-semibold px-3 py-1.5 rounded-full shadow">
                            <ZoomIn size={13} /> Voir en grand
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Bloc PDF cliquable */}
                    {isPdf && url && (
                      <button
                        type="button"
                        onClick={() => window.open(url, '_blank')}
                        className="w-full flex flex-col items-center justify-center gap-1.5 py-6
                                   bg-red-50 border border-red-200 rounded-lg
                                   text-red-600 hover:bg-red-100 transition-colors group"
                      >
                        <FileText size={28} className="group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-medium">Cliquez pour ouvrir le PDF</span>
                      </button>
                    )}

                    {/* Pas d'aperçu disponible */}
                    {!url && (
                      <p className="text-xs text-gray-400 text-center py-3">
                        Aperçu non disponible — fichier non enregistré lors de cette inscription
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* Actions */}
              {liveUser.status === 'pending' && (() => {
                // Calcul du verrou paiement : bloqué si demande logement non encore payée
                const payBlocked = !!housingReq && housingReq.paymentStatus !== 'paid';
                const payPending = housingReq?.paymentStatus === 'pending';
                return (
                  <div className="space-y-3">
                    {/* Avertissement si paiement pas encore validé */}
                    {payBlocked && (
                      <div className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl px-3 py-3">
                        <Lock size={14} className="text-amber-500 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                          {payPending
                            ? <>La preuve de paiement est <strong>en cours de vérification</strong>. Confirmez-la dans l'onglet <strong>« Paiements »</strong> avant d'approuver le dossier.</>
                            : <>Aucun paiement de logement confirmé. Validez d'abord le paiement dans l'onglet <strong>« Paiements »</strong>.</>}
                        </p>
                      </div>
                    )}
                    <div className="flex gap-3">
                      <Button variant="danger" className="flex-1" onClick={() => reject(liveUser.id)}>
                        <XCircle size={16} /> Rejeter
                      </Button>
                      <Button
                        variant="primary"
                        className="flex-1"
                        disabled={payBlocked}
                        title={payBlocked ? 'Confirmez le paiement dans l\'onglet Paiements' : undefined}
                        onClick={() => !payBlocked && approve(liveUser.id)}
                      >
                        {payBlocked
                          ? <><Lock size={16} /> Paiement requis</>
                          : <><CheckCircle size={16} /> Approuver & Générer KED</>}
                      </Button>
                    </div>
                  </div>
                );
              })()}
              {liveUser.status === 'approved' && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm text-emerald-800 font-medium flex items-center gap-2">
                  <CheckCircle size={16} /> Dossier validé — Code KED généré
                </div>
              )}
              {liveUser.status === 'rejected' && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-800 flex items-center gap-2">
                  <XCircle size={16} /> Dossier rejeté
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
