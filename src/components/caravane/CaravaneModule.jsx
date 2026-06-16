import React, { useState, useMemo } from 'react';
import {
  Bus, MapPin, Clock, Calendar, CheckCircle,
  AlertTriangle, Users, ArrowRight,
  Hash, XCircle, Loader2, Upload, Smartphone,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import Card, { CardHeader } from '../ui/Card';
import Button from '../ui/Button';
import TicketCard from './TicketCard';
import { formatCFA } from '../../utils/helpers';
import { CARAVANE_FEE, PICKUP_POINTS } from '../../data/mockData';

// Couleurs badge par point de ramassage
const PICKUP_COLORS = {
  'Immeuble Zone A': { pill: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',   ring: 'border-blue-400'   },
  'Immeuble 39':     { pill: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300', ring: 'border-purple-400' },
  'Immeuble 43':     { pill: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300', ring: 'border-orange-400' },
};

// Méthodes de paiement
const METHODS = [
  { id: 'wave',   label: 'Wave',         bg: 'bg-blue-50 dark:bg-blue-900/30',   border: 'border-blue-400',   text: 'text-blue-700 dark:text-blue-300'   },
  { id: 'orange', label: 'Orange Money', bg: 'bg-orange-50 dark:bg-orange-900/30', border: 'border-orange-400', text: 'text-orange-700 dark:text-orange-300' },
];

// File → base64 (persistable en localStorage + visible côté admin)
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ─── Sous-composant : sélecteur de point d'embarquement ──────────────────────
function PickupSelector({ points, selected, onSelect }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-1">
        <MapPin size={12} /> Choisissez votre point d'embarquement *
      </p>
      <div className="space-y-2">
        {points.map(point => {
          const colors = PICKUP_COLORS[point] ?? { pill: 'bg-gray-100 text-gray-700', ring: 'border-gray-400' };
          const isSelected = selected === point;
          return (
            <button
              key={point}
              type="button"
              onClick={() => onSelect(point)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all ${
                isSelected
                  ? `${colors.ring} ${colors.pill} shadow-sm`
                  : 'border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300'
              }`}
            >
              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                isSelected ? `${colors.ring} bg-white` : 'border-gray-300'
              }`}>
                {isSelected && <div className="w-2 h-2 rounded-full bg-current" />}
              </div>
              <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{point}</span>
              {isSelected && <CheckCircle size={15} className="ml-auto text-current" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function CaravaneModule() {
  const { currentUser } = useAuth();
  const { state, dispatch } = useApp();
  const { caravaneTrips, caravaneRegistrations } = state;

  // ── Sélection voyage & embarquement ──────────────────────────────────────
  const [selectedTrip,   setSelectedTrip]   = useState(null);
  const [selectedPickup, setSelectedPickup] = useState(null);

  // ── Paiement inline ───────────────────────────────────────────────────────
  const [payMethod,  setPayMethod]  = useState('wave');
  const [txId,       setTxId]       = useState('');
  const [payFile,    setPayFile]    = useState(null);
  const [payPreview, setPayPreview] = useState(null);
  const [converting, setConverting] = useState(false);

  // Anti-doublon cross-module
  const existingTxIds = useMemo(() => {
    const ids = new Set();
    state.housingRequests.forEach(r => { if (r.transactionId) ids.add(r.transactionId); });
    state.caravaneRegistrations.forEach(r => { if (r.transactionId) ids.add(r.transactionId); });
    state.users.forEach(u => { if (u.membershipTransactionId) ids.add(u.membershipTransactionId); });
    return ids;
  }, [state.housingRequests, state.caravaneRegistrations, state.users]);

  const txIdTrimmed = txId.trim();
  const isDuplicate = txIdTrimmed.length > 0 && existingTxIds.has(txIdTrimmed);
  const isValidTxId = txIdTrimmed.length > 0 && !isDuplicate;
  const canConfirm  = !!(selectedTrip && selectedPickup && isValidTxId && payFile && !converting);

  // Inscriptions de l'étudiant connecté
  const myRegistrations = caravaneRegistrations.filter(r => r.kedCode === currentUser?.kedCode);
  const openTrips       = caravaneTrips.filter(t => t.status === 'open');

  function isAlreadyRegistered(tripId) {
    return myRegistrations.some(r => r.tripId === tripId);
  }

  function getAvailableSeats(trip) {
    const occupied = caravaneRegistrations.filter(r => r.tripId === trip.id).length;
    const total    = trip.buses.reduce((s, b) => s + b.capacity, 0);
    return { available: total - occupied, total };
  }

  function resetPayment() {
    setTxId(''); setPayFile(null); setPayPreview(null);
  }

  function handleSelectTrip(tripId) {
    if (tripId === selectedTrip) {
      setSelectedTrip(null); setSelectedPickup(null); resetPayment();
    } else {
      setSelectedTrip(tripId); setSelectedPickup(null); resetPayment();
    }
  }

  async function handleRegister() {
    if (!canConfirm || !currentUser?.kedCode) return;
    setConverting(true);
    const basePayload = {
      userId:        currentUser.id,
      kedCode:       currentUser.kedCode,
      tripId:        selectedTrip,
      pickupPoint:   selectedPickup,
      paymentMethod: METHODS.find(m => m.id === payMethod)?.label ?? payMethod,
      transactionId: txIdTrimmed,
      proofName:     payFile.name,
    };
    try {
      const recuImage = await fileToBase64(payFile);
      dispatch({ type: 'REGISTER_CARAVANE', payload: { ...basePayload, recuImage } });
      dispatch({ type: 'ADD_NOTIFICATION', payload: { message: '🟡 Inscription soumise — preuve de paiement en attente de validation.', type: 'success' } });
    } catch {
      dispatch({ type: 'REGISTER_CARAVANE', payload: { ...basePayload, recuImage: null } });
    } finally {
      setConverting(false);
      setSelectedTrip(null);
      setSelectedPickup(null);
      resetPayment();
    }
  }

  // ── Compte non approuvé ───────────────────────────────────────────────────
  if (currentUser?.status !== 'approved' || !currentUser?.kedCode) {
    return (
      <div className="space-y-4 animate-fade-in">
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Caravane Sociale</h1>
        <Card>
          <div className="flex flex-col items-center py-10 gap-3 text-center">
            <AlertTriangle className="text-yellow-500" size={40} />
            <p className="font-bold text-gray-800 dark:text-gray-200">Accès restreint</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
              Vous devez posséder un code KED validé pour vous inscrire à la caravane.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const currentTrip     = caravaneTrips.find(t => t.id === selectedTrip);
  const availablePoints = currentTrip?.pickupPoints ?? PICKUP_POINTS.map(p => p.label);

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-emerald-700 to-emerald-900 rounded-3xl p-5 text-white relative overflow-hidden">
        <div className="absolute right-0 top-0 w-32 h-32 rounded-full bg-yellow-400/10 blur-2xl pointer-events-none" />
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <Bus size={22} className="text-yellow-300" />
          </div>
          <div>
            <h1 className="text-xl font-black">Caravane Sociale</h1>
            <p className="text-emerald-200 text-xs flex items-center flex-wrap gap-1.5">
              Dakar → Kédougou
              <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Aller - Retour
              </span>
            </p>
          </div>
        </div>
        <p className="text-sm text-emerald-100 leading-relaxed">
          Transport groupé pour les étudiants lors des fêtes religieuses et vacances. Inscrivez-vous tôt — les places sont limitées !
        </p>

        {/* Points de ramassage disponibles */}
        <div className="mt-4 space-y-1">
          <p className="text-xs text-emerald-300 font-semibold flex items-center gap-1">
            <MapPin size={11} /> Points de ramassage officiels
          </p>
          <div className="flex gap-2 flex-wrap">
            {PICKUP_POINTS.map(p => (
              <span key={p.id} className="text-xs bg-white/15 text-white px-2 py-1 rounded-lg font-medium">
                {p.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Mes tickets ──────────────────────────────────────────────────── */}
      {myRegistrations.length > 0 && (
        <div className="space-y-4">
          <p className="text-sm font-bold text-gray-700 dark:text-gray-300">
            Mes inscriptions ({myRegistrations.length})
          </p>
          {myRegistrations.map(reg => {
            const trip = caravaneTrips.find(t => t.id === reg.tripId);
            return <TicketCard key={reg.id} registration={reg} trip={trip} />;
          })}
        </div>
      )}

      {/* ── Voyages disponibles ───────────────────────────────────────────── */}
      {openTrips.length > 0 && (
        <Card>
          <CardHeader
            title="Voyages disponibles"
            subtitle="Sélectionnez un voyage, choisissez votre embarquement et réglez le transport."
          />
          <div className="space-y-3">
            {openTrips.map(trip => {
              const { available, total } = getAvailableSeats(trip);
              const registered = isAlreadyRegistered(trip.id);
              const full       = available === 0;
              const isSelected = selectedTrip === trip.id;

              return (
                <div key={trip.id}>
                  {/* ── Carte voyage ─── */}
                  <div
                    onClick={() => { if (!registered && !full) handleSelectTrip(trip.id); }}
                    className={[
                      'rounded-2xl border-2 p-4 transition-all',
                      registered          ? 'border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-900/20 cursor-default' : '',
                      full && !registered ? 'border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 opacity-60 cursor-not-allowed' : '',
                      isSelected          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 shadow-md cursor-pointer' : '',
                      !registered && !full && !isSelected ? 'border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-emerald-300 cursor-pointer' : '',
                    ].join(' ')}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-bold text-gray-900 dark:text-gray-100">{trip.feteLabel}</p>
                          {registered && (
                            <span className="text-xs bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                              <CheckCircle size={10} /> Inscrit
                            </span>
                          )}
                          {full && !registered && (
                            <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-semibold">Complet</span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                            <Calendar size={11} />
                            <span>
                              {new Date(trip.date).toLocaleDateString('fr-FR', {
                                weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                            <Clock size={11} />
                            <span>Départ à {trip.time}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                            <Users size={11} />
                            <span>{trip.buses.length} bus · {available}/{total} places disponibles</span>
                          </div>

                          {/* 🛫 Points de ramassage Aller */}
                          {trip.pickupPoints?.length > 0 && (
                            <div className="flex items-center gap-1 flex-wrap pt-0.5">
                              <span className="text-[11px]">🛫</span>
                              <span className="text-[10px] text-gray-400 font-semibold mr-0.5">Aller :</span>
                              {trip.pickupPoints.map(p => (
                                <span
                                  key={p}
                                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                                    PICKUP_COLORS[p]?.pill ?? 'bg-gray-100 text-gray-600'
                                  }`}
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* 🛬 Retour : date + lieu */}
                          <div className="flex items-start gap-1.5 pt-0.5">
                            <span className="text-[11px] flex-shrink-0">🛬</span>
                            <span className="text-[10px] text-gray-400 font-semibold flex-shrink-0">Retour :</span>
                            <span className="text-[10px] text-gray-600 dark:text-gray-300 font-medium">
                              {trip.dateRetour
                                ? `${new Date(trip.dateRetour).toLocaleDateString('fr-FR')} à ${trip.timeRetour}`
                                : '—'}
                              {trip.lieuRetour ? ` · ${trip.lieuRetour}` : ''}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isSelected && (
                        <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center flex-shrink-0">
                          <CheckCircle size={14} className="text-white" />
                        </div>
                      )}
                    </div>

                    {/* Barre de remplissage */}
                    <div className="mt-3 flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full transition-all ${
                            available < total * 0.2 ? 'bg-red-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${((total - available) / total) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-400">{available} restantes</span>
                    </div>
                  </div>

                  {/* ── Panel étendu : embarquement + paiement ─── */}
                  {isSelected && (
                    <div className="mt-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 space-y-5">

                      {/* 1. Sélecteur de point d'embarquement */}
                      <PickupSelector
                        points={availablePoints}
                        selected={selectedPickup}
                        onSelect={setSelectedPickup}
                      />

                      {/* 2. Récapitulatif du voyage */}
                      {selectedPickup && (
                        <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-xl px-4 py-3 text-xs space-y-1.5 text-emerald-800 dark:text-emerald-300">
                          <p className="font-semibold mb-2">Récapitulatif de votre inscription :</p>
                          <p>🎉 Voyage : <strong>{trip.feteLabel}</strong></p>
                          <p>🪪 Code KED : <strong className="font-mono">{currentUser.kedCode}</strong></p>
                          <div className="flex items-start gap-1.5 mt-1">
                            <span>🛫</span>
                            <p><strong>Embarquement Aller :</strong> {selectedPickup}</p>
                          </div>
                          <div className="flex items-start gap-1.5">
                            <span>🛬</span>
                            <p>
                              <strong>Retour :</strong>{' '}
                              {trip.dateRetour
                                ? `${new Date(trip.dateRetour).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${trip.timeRetour}`
                                : <span className="italic opacity-70">Date à préciser</span>}
                              {trip.lieuRetour && <span className="block pl-0 mt-0.5">📍 {trip.lieuRetour}</span>}
                            </p>
                          </div>
                          <p className="pt-1 border-t border-emerald-200 dark:border-emerald-700 mt-1">
                            💰 Montant à régler : <strong>{formatCFA(trip.price ?? CARAVANE_FEE)}</strong>
                          </p>
                        </div>
                      )}

                      {/* 3. Section paiement — affichée après choix d'embarquement */}
                      {selectedPickup && (
                        <div className="space-y-4 border-t border-gray-200 dark:border-gray-600 pt-4">
                          <p className="text-sm font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
                            💳 Paiement du transport (Wave / Orange Money)
                          </p>

                          {/* Instructions */}
                          <div className="bg-gold-50 dark:bg-yellow-900/20 border border-gold-200 dark:border-yellow-700 rounded-xl p-3 text-xs text-gold-800 dark:text-yellow-300">
                            <p className="font-semibold mb-1">Instructions :</p>
                            <ol className="list-decimal list-inside space-y-0.5 text-gold-700 dark:text-yellow-400">
                              <li>Virement de <strong>{formatCFA(trip.price ?? CARAVANE_FEE)}</strong> — référence : <strong className="font-mono">{currentUser.kedCode}</strong>.</li>
                              <li>Copiez l'<strong>ID de transaction</strong> depuis votre reçu.</li>
                              <li>Joignez la capture d'écran du reçu.</li>
                            </ol>
                          </div>

                          {/* Sélecteur Wave / Orange Money */}
                          <div className="grid grid-cols-2 gap-2">
                            {METHODS.map(m => {
                              const active = payMethod === m.id;
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => setPayMethod(m.id)}
                                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border-2 font-semibold text-sm transition-all ${
                                    active
                                      ? `${m.bg} ${m.border} ${m.text} shadow-sm`
                                      : 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-gray-300'
                                  }`}
                                >
                                  <Smartphone size={15} className={active ? m.text : 'text-gray-400'} />
                                  {m.label}
                                  {active && <CheckCircle size={13} className={m.text} />}
                                </button>
                              );
                            })}
                          </div>

                          {/* Référence / ID de transaction */}
                          <div>
                            <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                              <Hash size={11} className="text-gray-400" />
                              Référence / ID de transaction
                              <span className="text-red-500 ml-0.5">*</span>
                            </label>
                            <div className="relative">
                              <input
                                type="text"
                                value={txId}
                                onChange={e => setTxId(e.target.value)}
                                placeholder={payMethod === 'wave' ? 'Ex : T_AGTI235UI7MH3-JBN' : 'Ex : MP250604.1234.ABCDE'}
                                className={`w-full rounded-xl border px-3 py-2.5 text-sm font-mono tracking-wide pr-8
                                            focus:outline-none focus:ring-2 transition-all
                                            ${isDuplicate
                                              ? 'border-red-400 bg-red-50 dark:bg-red-900/10 text-red-700 focus:ring-red-400/40'
                                              : isValidTxId
                                                ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/10 text-emerald-800 dark:text-emerald-300 focus:ring-emerald-400/40'
                                                : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:ring-emerald-400/40 focus:border-emerald-400'
                                            }`}
                              />
                              {isDuplicate  && <XCircle     size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-red-500 pointer-events-none" />}
                              {isValidTxId  && <CheckCircle size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-500 pointer-events-none" />}
                            </div>
                            {isDuplicate && (
                              <div className="mt-1.5 flex items-start gap-1.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl px-3 py-2">
                                <XCircle size={12} className="text-red-500 flex-shrink-0 mt-0.5" />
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

                          {/* Upload capture d'écran */}
                          <div>
                            <label className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1.5 block">
                              Capture d'écran du reçu
                              <span className="text-red-500 ml-0.5">*</span>
                            </label>
                            <label className={`flex flex-col items-center justify-center w-full border-2 border-dashed rounded-xl cursor-pointer transition-all overflow-hidden ${
                              payFile
                                ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
                                : 'border-gray-200 dark:border-gray-600 hover:border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/10'
                            }`}>
                              {payPreview ? (
                                <div className="relative w-full">
                                  <img src={payPreview} alt="Aperçu" className="w-full max-h-40 object-contain bg-white dark:bg-gray-800" />
                                  <div className="absolute bottom-0 left-0 right-0 bg-emerald-600/90 px-3 py-1.5 flex items-center gap-2">
                                    <CheckCircle size={12} className="text-white flex-shrink-0" />
                                    <p className="text-xs font-semibold text-white truncate">{payFile.name}</p>
                                    <span className="text-emerald-200 text-[10px] ml-auto flex-shrink-0">Cliquer pour changer</span>
                                  </div>
                                </div>
                              ) : payFile ? (
                                <div className="py-3 flex items-center gap-2 text-emerald-700 dark:text-emerald-400 px-3">
                                  <CheckCircle size={14} className="flex-shrink-0" />
                                  <span className="text-xs truncate">{payFile.name}</span>
                                </div>
                              ) : (
                                <div className="py-4 flex flex-col items-center gap-1 text-gray-400 px-3">
                                  <Upload size={18} />
                                  <p className="text-xs">Cliquez pour sélectionner la photo</p>
                                  <p className="text-[10px]">JPG, PNG ou PDF</p>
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

                          {/* Indicateur d'état du formulaire */}
                          {!canConfirm && (
                            <p className="text-[11px] text-gray-400 dark:text-gray-500 text-center">
                              {!isValidTxId && !payFile && '⚠ Référence de transaction et reçu requis'}
                              {!isValidTxId && payFile  && '⚠ Saisissez une référence de transaction valide'}
                              {isValidTxId  && !payFile && '⚠ Joignez la capture d\'écran du reçu'}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Boutons */}
                      <div className="flex gap-2 pt-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="flex-1"
                          onClick={() => { setSelectedTrip(null); setSelectedPickup(null); resetPayment(); }}
                        >
                          Annuler
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1"
                          disabled={!canConfirm}
                          onClick={handleRegister}
                        >
                          {converting
                            ? <><Loader2 size={14} className="animate-spin" /> Enregistrement…</>
                            : <><CheckCircle size={14} /> Confirmer l'inscription</>
                          }
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Message guide si voyage sélectionné mais pas de point */}
          {selectedTrip && !selectedPickup && (
            <div className="mt-4 flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <ArrowRight size={16} className="text-emerald-500" />
              Sélectionnez votre point d'embarquement ci-dessus pour continuer.
            </div>
          )}
        </Card>
      )}

      {/* Aucun voyage */}
      {openTrips.length === 0 && myRegistrations.length === 0 && (
        <Card>
          <div className="flex flex-col items-center py-10 gap-3 text-center">
            <Bus size={40} className="text-gray-300 dark:text-gray-600" />
            <p className="font-bold text-gray-700 dark:text-gray-300">Aucun voyage programmé</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 max-w-xs">
              La prochaine caravane n'est pas encore ouverte. Revenez bientôt !
            </p>
          </div>
        </Card>
      )}
    </div>
  );
}
