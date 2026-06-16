import React, { useState, useEffect, useRef } from 'react';
import {
  Bus, Plus, Users, CheckCircle, Calendar, Clock,
  MapPin, ToggleLeft, ToggleRight, Eye, Filter,
  MoreVertical, Archive, Trash2, RotateCcw, AlertTriangle, Lock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Card, { CardHeader } from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import KedCodeChip from '../ui/KedCodeChip';
import { formatCFA, formatDate, uid } from '../../utils/helpers';
import { CARAVANE_FEE, FETES, PICKUP_POINTS } from '../../data/mockData';

// ─── Constantes ───────────────────────────────────────────────────────────────
const PAYMENT_LABELS = { unpaid: 'Non payé', pending: 'En vérif.', paid: 'Payé ✓' };
const PAYMENT_COLORS = {
  unpaid:  'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
  pending: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
  paid:    'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400',
};

// Couleurs distinctes par point de ramassage
const PICKUP_COLORS = {
  'Immeuble Zone A': 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
  'Immeuble 39':     'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300',
  'Immeuble 43':     'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
};

// ─── Sous-composant : badges des points de ramassage d'un voyage ──────────────
function PickupBadges({ pickupPoints }) {
  if (!pickupPoints?.length) return null;
  return (
    <div className="flex items-center gap-1 flex-wrap mt-1">
      <MapPin size={11} className="text-gray-400 flex-shrink-0" />
      {pickupPoints.map(p => (
        <span
          key={p}
          className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${PICKUP_COLORS[p] ?? 'bg-gray-100 text-gray-600'}`}
        >
          {p}
        </span>
      ))}
    </div>
  );
}

// ─── Sous-composant : distribution par point dans la modal inscrits ───────────
function PickupDistribution({ regs, pickupPoints }) {
  const counts = (pickupPoints ?? PICKUP_POINTS.map(p => p.label)).reduce((acc, p) => {
    acc[p] = regs.filter(r => r.pickupPoint === p).length;
    return acc;
  }, {});

  return (
    <div className="grid grid-cols-3 gap-2 mb-4">
      {Object.entries(counts).map(([point, count]) => (
        <div
          key={point}
          className={`rounded-xl p-3 text-center ${PICKUP_COLORS[point] ?? 'bg-gray-50 text-gray-700'}`}
        >
          <p className="text-lg font-black">{count}</p>
          <p className="text-[10px] font-semibold leading-tight mt-0.5">{point}</p>
        </div>
      ))}
    </div>
  );
}

// ─── Composant principal ──────────────────────────────────────────────────────
export default function CaravaneAdmin() {
  const { state, dispatch } = useApp();
  const { caravaneTrips, caravaneRegistrations } = state;

  // Valeur par défaut réutilisable pour réinitialiser le formulaire
  const FORM_DEFAULT = {
    feteId:          'tabaski',
    customOccasion:  '',           // ← texte libre si feteId === 'autre'
    // ── Aller ──────────────────────────────────────────────────────────────
    date:            '',
    time:            '05:30',
    pickupPoints:    PICKUP_POINTS.map(p => p.label),
    // ── Retour ─────────────────────────────────────────────────────────────
    dateRetour:      '',
    timeRetour:      '05:30',
    lieuRetour:      '',           // ← lieu d'embarquement retour (Kédougou)
    // ── Logistique ─────────────────────────────────────────────────────────
    nbBuses:         2,
    capacityPerBus:  55,
    tarif:           CARAVANE_FEE,
  };

  // ── État : modal création voyage ──
  const [tripModal, setTripModal] = useState(false);
  const [form, setForm] = useState(FORM_DEFAULT);

  // Ferme la modal et remet le formulaire à zéro
  function closeTripModal() {
    setTripModal(false);
    setForm(FORM_DEFAULT);
  }

  // ── État : modal inscrits ──
  const [detailTrip, setDetailTrip]   = useState(null);
  const [pickupFilter, setPickupFilter] = useState('all');

  // ── État : menu d'options par carte ──
  const [openMenuId, setOpenMenuId]   = useState(null); // id du trip dont le menu est ouvert
  const menuRef                       = useRef(null);

  // ── État : modal suppression ──
  const [deleteModal, setDeleteModal] = useState({ tripId: null, tripLabel: '' });
  const [deleteInput, setDeleteInput] = useState('');

  // Ferme le menu si clic en dehors
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  function set(k) {
    return e => setForm(f => ({ ...f, [k]: e.target.value }));
  }

  // Toggle d'un point de ramassage dans le formulaire
  function togglePickupPoint(label) {
    setForm(f => ({
      ...f,
      pickupPoints: f.pickupPoints.includes(label)
        ? f.pickupPoints.filter(p => p !== label)
        : [...f.pickupPoints, label],
    }));
  }

  function createTrip(e) {
    e.preventDefault();
    if (form.pickupPoints.length === 0) return;
    if (form.feteId === 'autre' && !form.customOccasion.trim()) return;

    const isAutre        = form.feteId === 'autre';
    const fete           = FETES.find(f => f.id === form.feteId);
    // Si "Autre", utiliser le texte personnalisé ; sinon le label standard
    const occasionBase   = isAutre ? form.customOccasion.trim() : (fete?.label ?? '');
    const year           = form.date ? new Date(form.date).getFullYear() : new Date().getFullYear();
    const nbBuses        = Number(form.nbBuses);
    const capacityPerBus = Number(form.capacityPerBus);
    const tarif          = Number(form.tarif) || CARAVANE_FEE;
    const capaciteTotale = nbBuses * capacityPerBus;

    const buses = Array.from({ length: nbBuses }, (_, i) => ({
      id: `bus-${uid()}`, label: `Bus ${i + 1}`, capacity: capacityPerBus,
    }));

    // Objet complet du voyage créé
    const newVoyage = {
      id:              uid(),
      feteId:          form.feteId,
      feteLabel:       `${occasionBase} ${year}`,
      // Aller
      date:            form.date,
      time:            form.time,
      pickupPoints:    form.pickupPoints,
      // Retour
      dateRetour:      form.dateRetour,
      timeRetour:      form.timeRetour,
      lieuRetour:      form.lieuRetour.trim(),
      // Logistique
      price:           tarif,
      capaciteTotale,
      buses,
      status:          'open',
      createdAt:       new Date().toISOString(),
    };

    dispatch({ type: 'ADD_CARAVANE_TRIP', payload: newVoyage });
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: `Voyage "${newVoyage.feteLabel}" créé — ${capaciteTotale} places · ${formatCFA(tarif)}/pers.`, type: 'success' },
    });
    closeTripModal();
  }

  function toggleStatus(trip) {
    dispatch({
      type: 'UPDATE_CARAVANE_TRIP',
      payload: { id: trip.id, status: trip.status === 'open' ? 'closed' : 'open' },
    });
  }

  function getTripStats(tripId) {
    const regs = caravaneRegistrations.filter(r => r.tripId === tripId);
    return {
      total:   regs.length,
      paid:    regs.filter(r => r.paymentStatus === 'paid').length,
      pending: regs.filter(r => r.paymentStatus === 'pending').length,
    };
  }

  function confirmPayment(regId) {
    dispatch({ type: 'CONFIRM_CARAVANE_PAYMENT', payload: regId });
  }

  // ── Archiver un voyage (masqué des étudiants, gardé en historique) ──────────
  function handleArchiveVoyage(id) {
    dispatch({ type: 'UPDATE_CARAVANE_TRIP', payload: { id, status: 'archived' } });
    dispatch({ type: 'ADD_NOTIFICATION', payload: { message: 'Voyage archivé — visible uniquement dans l\'historique admin.', type: 'success' } });
    setOpenMenuId(null);
  }

  // ── Restaurer un voyage archivé ───────────────────────────────────────────
  function handleRestoreVoyage(id) {
    dispatch({ type: 'UPDATE_CARAVANE_TRIP', payload: { id, status: 'closed' } });
    dispatch({ type: 'ADD_NOTIFICATION', payload: { message: 'Voyage restauré.', type: 'success' } });
    setOpenMenuId(null);
  }

  // ── Ouvrir la modal de confirmation de suppression ────────────────────────
  function openDeleteConfirm(trip) {
    setDeleteModal({ tripId: trip.id, tripLabel: trip.feteLabel });
    setDeleteInput('');
    setOpenMenuId(null);
  }

  // ── Suppression définitive (après confirmation "SUPPRIMER") ───────────────
  function handleDeleteVoyage() {
    if (deleteInput !== 'SUPPRIMER') return;
    dispatch({ type: 'DELETE_CARAVANE_TRIP', payload: deleteModal.tripId });
    dispatch({ type: 'ADD_NOTIFICATION', payload: { message: `Voyage "${deleteModal.tripLabel}" supprimé définitivement.`, type: 'error' } });
    setDeleteModal({ tripId: null, tripLabel: '' });
    setDeleteInput('');
  }

  // Inscrits filtrés pour la modal
  const detailRegs = detailTrip
    ? caravaneRegistrations
        .filter(r => r.tripId === detailTrip.id)
        .map(r => ({ ...r, user: state.users.find(u => u.id === r.userId) }))
    : [];

  const filteredRegs = pickupFilter === 'all'
    ? detailRegs
    : detailRegs.filter(r => r.pickupPoint === pickupFilter);

  // Séparer les voyages actifs des archivés
  const activeTrips   = caravaneTrips.filter(t => t.status !== 'archived');
  const archivedTrips = caravaneTrips.filter(t => t.status === 'archived');

  const totalCapacity   = activeTrips.reduce((s, t) => s + t.buses.reduce((bs, b) => bs + b.capacity, 0), 0);
  const totalRegistered = caravaneRegistrations.length;
  const totalPaid       = caravaneRegistrations.filter(r => r.paymentStatus === 'paid').length;

  return (
    <div className="space-y-6 animate-fade-in">

      {/* En-tête */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Gestion Caravane</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Créez et gérez les voyages Dakar → Kédougou.
          </p>
        </div>
        <Button onClick={() => setTripModal(true)} size="sm">
          <Plus size={15} /> Nouveau voyage
        </Button>
      </div>

      {/* Stats globales */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Places totales',   val: totalCapacity,   color: 'bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300' },
          { label: 'Inscrits',         val: totalRegistered, color: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300' },
          { label: 'Paiements conf.',  val: totalPaid,       color: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-300' },
        ].map(({ label, val, color }) => (
          <div key={label} className={`rounded-2xl p-4 text-center ${color}`}>
            <p className="text-2xl font-black">{val}</p>
            <p className="text-xs font-medium mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* ── Liste des voyages actifs ──────────────────────────────────── */}
      {activeTrips.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center py-10 gap-3 text-center text-gray-400 dark:text-gray-600">
            <Bus size={40} className="opacity-30" />
            <p className="text-sm">Aucun voyage actif. Cliquez sur "Nouveau voyage".</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4" ref={menuRef}>
          {activeTrips.map(trip => {
            const stats      = getTripStats(trip.id);
            const totalSeats = trip.buses.reduce((s, b) => s + b.capacity, 0);
            const pct        = totalSeats > 0 ? Math.round((stats.total / totalSeats) * 100) : 0;
            const menuOpen   = openMenuId === trip.id;

            return (
              <Card key={trip.id}>
                {/* ── En-tête carte ── */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                      <Bus size={20} className="text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 dark:text-gray-100">{trip.feteLabel}</p>
                      <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        <span className="flex items-center gap-1">
                          <Calendar size={10} />
                          {new Date(trip.date).toLocaleDateString('fr-FR')}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock size={10} />{trip.time}
                        </span>
                        <span className="flex items-center gap-1">
                          <Bus size={10} />{trip.buses.length} bus
                        </span>
                      </div>
                      <PickupBadges pickupPoints={trip.pickupPoints} />
                    </div>
                  </div>

                  {/* Contrôles droite : statut + toggle + menu ⋮ */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {/* Badge statut */}
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      trip.status === 'open'
                        ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
                    }`}>
                      {trip.status === 'open' ? 'Ouvert' : 'Fermé'}
                    </span>

                    {/* Toggle ouvert/fermé */}
                    <button
                      onClick={() => toggleStatus(trip)}
                      className="text-gray-400 hover:text-emerald-600 transition-colors"
                      title="Ouvrir / Fermer les inscriptions"
                    >
                      {trip.status === 'open'
                        ? <ToggleRight size={22} className="text-emerald-500" />
                        : <ToggleLeft size={22} />}
                    </button>

                    {/* ── Menu 3 points ── */}
                    <div className="relative" data-menu>
                      <button
                        onClick={() => setOpenMenuId(menuOpen ? null : trip.id)}
                        className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                          menuOpen
                            ? 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200'
                            : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600 dark:hover:text-gray-300'
                        }`}
                        title="Options du voyage"
                      >
                        <MoreVertical size={16} />
                      </button>

                      {/* Dropdown */}
                      {menuOpen && (
                        <div className="absolute right-0 top-8 z-50 w-52 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-xl py-1.5 animate-fade-in">
                          {/* Archiver */}
                          <button
                            onClick={() => handleArchiveVoyage(trip.id)}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left"
                          >
                            <Archive size={15} className="text-gray-400 flex-shrink-0" />
                            <div>
                              <p className="font-medium">Archiver le voyage</p>
                              <p className="text-[10px] text-gray-400">Gardé en historique, masqué aux étudiants</p>
                            </div>
                          </button>

                          <div className="mx-3 my-1 border-t border-gray-100 dark:border-gray-700" />

                          {/* Supprimer */}
                          <button
                            onClick={() => openDeleteConfirm(trip)}
                            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left"
                          >
                            <Trash2 size={15} className="flex-shrink-0" />
                            <div>
                              <p className="font-medium">Supprimer définitivement</p>
                              <p className="text-[10px] text-red-400 dark:text-red-500">Irréversible — données effacées</p>
                            </div>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Barre d'occupation */}
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${pct >= 90 ? 'bg-red-500' : 'bg-emerald-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                    {stats.total}/{totalSeats} inscrits
                  </span>
                </div>

                {/* Mini stats */}
                <div className="grid grid-cols-3 gap-2 text-center text-xs mb-3">
                  <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg py-1.5">
                    <p className="font-bold text-gray-800 dark:text-gray-200">{stats.total}</p>
                    <p className="text-gray-400">Inscrits</p>
                  </div>
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg py-1.5">
                    <p className="font-bold text-yellow-700 dark:text-yellow-400">{stats.pending}</p>
                    <p className="text-yellow-500">En attente</p>
                  </div>
                  <div className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg py-1.5">
                    <p className="font-bold text-emerald-700 dark:text-emerald-400">{stats.paid}</p>
                    <p className="text-emerald-500">Payés</p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => { setDetailTrip(trip); setPickupFilter('all'); }}
                >
                  <Eye size={14} /> Voir les inscrits ({stats.total})
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Historique : voyages archivés ─────────────────────────────── */}
      {archivedTrips.length > 0 && (
        <div>
          <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
            <Archive size={12} /> Historique archivé ({archivedTrips.length})
          </p>
          <div className="space-y-3">
            {archivedTrips.map(trip => {
              const stats = getTripStats(trip.id);
              return (
                <div
                  key={trip.id}
                  className="bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700 rounded-2xl px-4 py-3 opacity-70 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                      <Bus size={16} className="text-gray-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm text-gray-600 dark:text-gray-400 truncate">
                          {trip.feteLabel}
                        </p>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-500 font-semibold flex-shrink-0">
                          Archivé
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {new Date(trip.date).toLocaleDateString('fr-FR')} · {stats.total} inscrits
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRestoreVoyage(trip.id)}
                      title="Restaurer ce voyage"
                    >
                      <RotateCcw size={13} /> Restaurer
                    </Button>
                    <button
                      onClick={() => openDeleteConfirm(trip)}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 transition-colors"
                      title="Supprimer définitivement"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Modal : liste des inscrits ──────────────────────────────────── */}
      <Modal
        open={!!detailTrip}
        onClose={() => { setDetailTrip(null); setPickupFilter('all'); }}
        title={`Inscrits — ${detailTrip?.feteLabel}`}
        size="lg"
      >
        {detailTrip && (
          <div className="space-y-4">

            {/* Distribution par point de ramassage */}
            {detailRegs.length > 0 && (
              <PickupDistribution
                regs={detailRegs}
                pickupPoints={detailTrip.pickupPoints}
              />
            )}

            {/* Filtres par point d'embarquement */}
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setPickupFilter('all')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  pickupFilter === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                }`}
              >
                <Filter size={11} /> Tous ({detailRegs.length})
              </button>
              {(detailTrip.pickupPoints ?? PICKUP_POINTS.map(p => p.label)).map(point => {
                const cnt = detailRegs.filter(r => r.pickupPoint === point).length;
                return (
                  <button
                    key={point}
                    onClick={() => setPickupFilter(point)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      pickupFilter === point
                        ? 'bg-emerald-600 text-white'
                        : `${PICKUP_COLORS[point] ?? 'bg-gray-100 text-gray-600'} border border-transparent`
                    }`}
                  >
                    {point} ({cnt})
                  </button>
                );
              })}
            </div>

            {/* Tableau des inscrits */}
            {filteredRegs.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">
                {detailRegs.length === 0
                  ? 'Aucun inscrit pour ce voyage.'
                  : 'Aucun inscrit pour ce point d\'embarquement.'}
              </p>
            ) : (
              <div className="space-y-2">
                {filteredRegs.map(reg => {
                  const isPaid    = reg.paymentStatus === 'paid';
                  const isPending = reg.paymentStatus === 'pending';
                  const isUnpaid  = !isPaid && !isPending;
                  return (
                    <div
                      key={reg.id}
                      className={`rounded-xl px-4 py-3 ${
                        isPaid
                          ? 'bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800/30'
                          : isPending
                            ? 'bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30'
                            : 'bg-gray-50 dark:bg-gray-700/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        {/* Infos étudiant */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* 🔒 Verrou si non payé */}
                            {!isPaid && (
                              <Lock
                                size={13}
                                className={isPending ? 'text-amber-400 flex-shrink-0' : 'text-red-400 flex-shrink-0'}
                              />
                            )}
                            <p className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                              {reg.user?.firstName} {reg.user?.lastName}
                            </p>
                            <KedCodeChip code={reg.kedCode} variant="inline" />
                          </div>

                          {/* Point d'embarquement */}
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <MapPin size={11} className="text-gray-400 flex-shrink-0" />
                            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                              reg.pickupPoint
                                ? PICKUP_COLORS[reg.pickupPoint] ?? 'bg-gray-100 text-gray-600'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-400'
                            }`}>
                              {reg.pickupPoint ?? 'Point non renseigné'}
                            </span>
                          </div>

                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                            {reg.busLabel} · Siège n°{reg.seatNumber} · {formatDate(reg.registeredAt)}
                          </p>
                          {reg.paymentProof && (
                            <p className="text-xs text-blue-600 dark:text-blue-400 mt-0.5">
                              Reçu : {reg.paymentProof}
                            </p>
                          )}
                        </div>

                        {/* Paiement */}
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          {/* Badge statut */}
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold flex items-center gap-1 ${PAYMENT_COLORS[reg.paymentStatus] ?? PAYMENT_COLORS.unpaid}`}>
                            {!isPaid && <Lock size={9} />}
                            {PAYMENT_LABELS[reg.paymentStatus] ?? PAYMENT_LABELS.unpaid}
                          </span>

                          {/* Preuve en attente → renvoi vers Paiements */}
                          {isPending && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 text-right leading-tight flex items-center gap-1 max-w-[110px]">
                              <Lock size={9} className="flex-shrink-0" />
                              Validez dans « Paiements »
                            </p>
                          )}

                          {/* Aucune preuve soumise */}
                          {isUnpaid && (
                            <p className="text-[10px] text-red-500 dark:text-red-400 text-right leading-tight flex items-center gap-1 max-w-[110px]">
                              <Lock size={9} className="flex-shrink-0" />
                              Aucune preuve soumise
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ── Modal : création d'un voyage ────────────────────────────────── */}
      <Modal
        open={tripModal}
        onClose={closeTripModal}
        title="Nouveau voyage caravane"
        size="md"
      >
        <form onSubmit={createTrip} className="space-y-5">

          {/* Fête / Occasion */}
          <div className="space-y-2">
            <div>
              <label className="label">Fête / Occasion</label>
              <select
                className="input-field"
                value={form.feteId}
                onChange={e => {
                  // Quand on quitte "autre", on efface le champ personnalisé
                  setForm(f => ({
                    ...f,
                    feteId: e.target.value,
                    customOccasion: e.target.value !== 'autre' ? '' : f.customOccasion,
                  }));
                }}
                required
              >
                {FETES.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
            </div>

            {/* Champ personnalisé — visible uniquement si "Autre occasion" */}
            {form.feteId === 'autre' && (
              <div className="animate-fade-in">
                <label className="label">Précisez l'occasion *</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ex : Caravane Médicale, Vacances de Noël…"
                  value={form.customOccasion}
                  onChange={set('customOccasion')}
                  required
                  autoFocus
                  maxLength={60}
                />
                {form.customOccasion.trim().length === 0 && (
                  <p className="text-xs text-red-500 mt-1">
                    Ce champ est requis pour une occasion personnalisée.
                  </p>
                )}
                {form.customOccasion.trim().length > 0 && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
                    <CheckCircle size={11} />
                    Occasion : <strong>"{form.customOccasion.trim()}"</strong>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* ══════════════════════════════════════════════════════════════
               🛫  TRAJET ALLER — Dakar → Kédougou
          ══════════════════════════════════════════════════════════════ */}
          <div className="rounded-2xl border-2 border-emerald-200 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-900/10 p-4 space-y-4">

            {/* En-tête section Aller */}
            <div className="flex items-center gap-2">
              <span className="text-base">🛫</span>
              <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                Trajet Aller
                <span className="ml-2 text-xs font-normal text-emerald-600 dark:text-emerald-400">
                  Dakar → Kédougou
                </span>
              </p>
            </div>

            {/* Date + Heure Aller */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Date de départ</label>
                <input
                  type="date" className="input-field"
                  value={form.date} onChange={set('date')} required
                />
              </div>
              <div>
                <label className="label">Heure de départ</label>
                <input
                  type="time" className="input-field"
                  value={form.time} onChange={set('time')} required
                />
              </div>
            </div>

            {/* Points de ramassage (Dakar) */}
            <div>
              <label className="label flex items-center gap-1">
                <MapPin size={12} className="text-gray-400" />
                Points de ramassage à Dakar
                <span className="text-gray-400 font-normal ml-1">(au moins 1 requis)</span>
              </label>
              <div className="flex gap-2 flex-wrap mt-1.5">
                {PICKUP_POINTS.map(p => {
                  const active = form.pickupPoints.includes(p.label);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => togglePickupPoint(p.label)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border-2 transition-all flex items-center gap-1.5 ${
                        active
                          ? `${PICKUP_COLORS[p.label] ?? 'bg-emerald-50 text-emerald-700'} border-current`
                          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 hover:border-gray-300'
                      }`}
                    >
                      {active && <CheckCircle size={11} />}
                      {p.label}
                    </button>
                  );
                })}
              </div>
              {form.pickupPoints.length === 0 && (
                <p className="text-xs text-red-500 mt-1.5">
                  Sélectionnez au moins un point d'embarquement.
                </p>
              )}
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
               🛬  TRAJET RETOUR — Kédougou → Dakar
          ══════════════════════════════════════════════════════════════ */}
          <div className="rounded-2xl border-2 border-blue-200 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-900/10 p-4 space-y-4">

            {/* En-tête section Retour */}
            <div className="flex items-center gap-2">
              <span className="text-base">🛬</span>
              <p className="text-sm font-bold text-blue-800 dark:text-blue-300">
                Trajet Retour
                <span className="ml-2 text-xs font-normal text-blue-600 dark:text-blue-400">
                  Kédougou → Dakar
                </span>
              </p>
            </div>

            {/* Date + Heure Retour */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Date de retour</label>
                <input
                  type="date" className="input-field"
                  value={form.dateRetour} onChange={set('dateRetour')}
                  min={form.date || undefined}
                />
              </div>
              <div>
                <label className="label">Heure de retour</label>
                <input
                  type="time" className="input-field"
                  value={form.timeRetour} onChange={set('timeRetour')}
                />
              </div>
            </div>

            {/* Lieu d'embarquement Retour */}
            <div>
              <label className="label flex items-center gap-1">
                <MapPin size={12} className="text-gray-400" />
                Lieu d'embarquement à Kédougou
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Ex : Garage central de Kédougou, Place de l'Indépendance…"
                value={form.lieuRetour}
                onChange={set('lieuRetour')}
                maxLength={100}
              />
              {form.lieuRetour.trim() ? (
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-1 flex items-center gap-1">
                  <CheckCircle size={11} /> <strong>"{form.lieuRetour.trim()}"</strong>
                </p>
              ) : (
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">
                  Facultatif — précisez le lieu de RDV pour le retour.
                </p>
              )}
            </div>
          </div>

          {/* Nombre de bus + Places par bus + Tarif */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Nb. de bus</label>
              <input
                type="number" min={1} max={10} className="input-field"
                value={form.nbBuses} onChange={set('nbBuses')} required
              />
            </div>
            <div>
              <label className="label">Places / bus</label>
              <input
                type="number" min={10} max={70} className="input-field"
                value={form.capacityPerBus} onChange={set('capacityPerBus')} required
              />
            </div>
            <div>
              <label className="label">Tarif (FCFA)</label>
              <input
                type="number"
                min={0}
                step={500}
                className="input-field"
                placeholder={String(CARAVANE_FEE)}
                value={form.tarif}
                onChange={set('tarif')}
                required
              />
            </div>
          </div>

          {/* ── Récapitulatif dynamique ─────────────────────────────────── */}
          {(() => {
            // Calcul des valeurs affichées dans le récap
            const isAutre      = form.feteId === 'autre';
            const fete         = FETES.find(f => f.id === form.feteId);
            const occasionBase = isAutre
              ? (form.customOccasion.trim() || 'Occasion personnalisée…')
              : (fete?.label ?? '');
            const year         = form.date ? new Date(form.date).getFullYear() : new Date().getFullYear();
            const labelFinal   = `${occasionBase} ${year}`;
            const capacite     = Number(form.nbBuses) * Number(form.capacityPerBus);
            const tarif        = Number(form.tarif);
            return (
              <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-2xl px-4 py-4 space-y-2">
                <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide mb-1">
                  Récapitulatif
                </p>

                {/* Occasion */}
                <div className="flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                  <span>Occasion</span>
                  <strong className={isAutre && !form.customOccasion.trim() ? 'text-gray-400 italic' : ''}>
                    {labelFinal}
                  </strong>
                </div>

                {/* Capacité totale */}
                <div className="flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                  <span className="flex items-center gap-1.5">
                    <Bus size={11} /> Capacité totale
                  </span>
                  <strong>{capacite} places</strong>
                </div>

                {/* Tarif / personne */}
                <div className="flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                  <span>Tarif / personne</span>
                  <strong className="text-sm text-emerald-700 dark:text-emerald-300">
                    {tarif > 0 ? formatCFA(tarif) : '—'}
                  </strong>
                </div>

                {/* Revenus estimés */}
                {tarif > 0 && capacite > 0 && (
                  <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 border-t border-emerald-200 dark:border-emerald-700 pt-2 mt-1">
                    <span>Revenus estimés (si complet)</span>
                    <strong>{formatCFA(capacite * tarif)}</strong>
                  </div>
                )}

                {/* ── Séparateur ── */}
                <div className="border-t border-emerald-200 dark:border-emerald-700 pt-2 mt-1 space-y-1.5">

                  {/* 📅 Date / heure Aller */}
                  <div className="flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                    <span className="flex items-center gap-1.5">🛫 <strong>Aller</strong></span>
                    <span>
                      {form.date
                        ? `${new Date(form.date).toLocaleDateString('fr-FR')} à ${form.time}`
                        : <span className="text-gray-400 italic">Date non renseignée</span>}
                    </span>
                  </div>

                  {/* Points de ramassage Aller */}
                  {form.pickupPoints.length > 0 && (
                    <div className="flex items-start gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 pl-5">
                      <MapPin size={10} className="flex-shrink-0 mt-0.5" />
                      <span>{form.pickupPoints.join(' · ')}</span>
                    </div>
                  )}

                  {/* 📅 Date / heure Retour */}
                  <div className="flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300 mt-1">
                    <span className="flex items-center gap-1.5">🛬 <strong>Retour</strong></span>
                    <span>
                      {form.dateRetour
                        ? `${new Date(form.dateRetour).toLocaleDateString('fr-FR')} à ${form.timeRetour}`
                        : <span className="text-gray-400 italic">Date non renseignée</span>}
                    </span>
                  </div>

                  {/* Lieu Retour */}
                  {form.lieuRetour.trim() && (
                    <div className="flex items-start gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 pl-5">
                      <MapPin size={10} className="flex-shrink-0 mt-0.5" />
                      <span>{form.lieuRetour.trim()}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}


          {/* ── Boutons d'action ────────────────────────────────────────── */}
          <div className="flex gap-3 pt-1">
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              onClick={closeTripModal}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={
                form.pickupPoints.length === 0 ||
                !form.date ||
                !form.tarif ||
                (form.feteId === 'autre' && !form.customOccasion.trim())
              }
            >
              <Plus size={15} /> Créer le voyage
            </Button>
          </div>

        </form>
      </Modal>

      {/* ── Modal : confirmation de suppression définitive ─────────────── */}
      <Modal
        open={deleteModal.tripId !== null}
        onClose={() => { setDeleteModal({ tripId: null, tripLabel: '' }); setDeleteInput(''); }}
        title="Supprimer définitivement"
        size="sm"
      >
        <div className="space-y-5">

          {/* Icône d'avertissement */}
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
              <AlertTriangle size={28} className="text-red-500" />
            </div>
            <div className="text-center">
              <p className="font-bold text-gray-900 dark:text-gray-100">
                Supprimer «&nbsp;{deleteModal.tripLabel}&nbsp;» ?
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                Cette action est <strong className="text-red-600 dark:text-red-400">irréversible</strong>.
                Toutes les inscriptions et preuves de paiement liées à ce voyage
                seront définitivement effacées.
              </p>
            </div>
          </div>

          {/* Champ de confirmation */}
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-2xl p-4 space-y-3">
            <p className="text-xs font-semibold text-red-700 dark:text-red-400">
              Pour confirmer, tapez exactement&nbsp;:
              <span className="ml-1 font-mono font-black tracking-widest">SUPPRIMER</span>
            </p>
            <input
              type="text"
              className="input-field font-mono tracking-widest text-center text-red-700 dark:text-red-400 border-red-300 dark:border-red-600 focus:border-red-500 focus:ring-red-500/20"
              placeholder="SUPPRIMER"
              value={deleteInput}
              onChange={e => setDeleteInput(e.target.value)}
              autoFocus
              maxLength={10}
            />
          </div>

          {/* Boutons */}
          <div className="flex gap-3">
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              onClick={() => { setDeleteModal({ tripId: null, tripLabel: '' }); setDeleteInput(''); }}
            >
              Annuler
            </Button>
            <button
              type="button"
              disabled={deleteInput !== 'SUPPRIMER'}
              onClick={handleDeleteVoyage}
              className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all duration-150 ${
                deleteInput === 'SUPPRIMER'
                  ? 'bg-red-600 hover:bg-red-700 active:scale-95 text-white shadow-sm'
                  : 'bg-red-100 dark:bg-red-900/20 text-red-300 dark:text-red-600 cursor-not-allowed'
              }`}
            >
              <Trash2 size={15} />
              Supprimer définitivement
            </button>
          </div>
        </div>
      </Modal>

    </div>
  );
}
