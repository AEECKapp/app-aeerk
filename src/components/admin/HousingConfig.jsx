import React, { useState } from 'react';
import { Calendar, Clock, Save, CheckCircle, AlertTriangle, Building2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Card, { CardHeader } from '../ui/Card';
import Button from '../ui/Button';
import { formatDate, isBuildingOpen, getBuildingSchedule, getBuildingStats } from '../../utils/helpers';

export default function HousingConfig() {
  const { state, dispatch } = useApp();
  const { config, buildings } = state;

  // Immeuble sélectionné dans le formulaire (par défaut le premier)
  const [selectedBuildingId, setSelectedBuildingId] = useState(buildings[0]?.id ?? '');
  const [form, setForm] = useState({ openDate: '', openTime: '' });
  const [saved, setSaved] = useState(false);

  // Quand on change d'immeuble, pré-remplir avec le planning existant
  function handleBuildingChange(buildingId) {
    setSelectedBuildingId(buildingId);
    const existing = getBuildingSchedule(config, buildingId);
    setForm({
      openDate: existing?.openDate ?? '',
      openTime: existing?.openTime ?? '',
    });
    setSaved(false);
  }

  function handleSave(e) {
    e.preventDefault();
    dispatch({
      type: 'SET_BUILDING_SCHEDULE',
      payload: { buildingId: selectedBuildingId, openDate: form.openDate, openTime: form.openTime },
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  const selectedBuilding = buildings.find(b => b.id === selectedBuildingId);

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Configuration des Logements</h1>
        <p className="text-gray-500 text-sm mt-1">
          Définissez la date d'ouverture des codifications par immeuble.
        </p>
      </div>

      {/* Formulaire de planification par immeuble */}
      <Card>
        <CardHeader
          title="Planifier l'ouverture d'un immeuble"
          subtitle="La date et l'heure sont liées à l'immeuble sélectionné."
        />
        <form onSubmit={handleSave} className="space-y-4">
          {/* Sélecteur d'immeuble */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Building2 size={14} className="inline mr-1" />Immeuble concerné
            </label>
            <select
              className="input-field"
              value={selectedBuildingId}
              onChange={e => handleBuildingChange(e.target.value)}
              required
            >
              {buildings.map(b => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>

          {/* Date + Heure */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <Calendar size={14} className="inline mr-1" />Date d'ouverture
              </label>
              <input
                type="date"
                className="input-field"
                value={form.openDate}
                onChange={e => setForm(f => ({ ...f, openDate: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                <Clock size={14} className="inline mr-1" />Heure précise
              </label>
              <input
                type="time"
                className="input-field"
                value={form.openTime}
                onChange={e => setForm(f => ({ ...f, openTime: e.target.value }))}
                required
              />
            </div>
          </div>

          <Button type="submit" className="w-full">
            {saved
              ? <><CheckCircle size={16} /> Planning enregistré !</>
              : <><Save size={16} /> Enregistrer pour {selectedBuilding?.name}</>
            }
          </Button>
        </form>
      </Card>

      {/* Vue globale de tous les immeubles */}
      <Card>
        <CardHeader title="Statut par Immeuble" subtitle="Ouverture et taux d'occupation en temps réel." />
        <div className="space-y-4">
          {buildings.map(building => {
            const schedule = getBuildingSchedule(config, building.id);
            const open = isBuildingOpen(config, building.id);
            const { total, occupied, free } = getBuildingStats(building);
            const pct = total > 0 ? Math.round((occupied / total) * 100) : 0;

            return (
              <div key={building.id} className="bg-gray-50 rounded-xl p-4 space-y-2">
                {/* Nom + statut */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 size={16} className="text-emerald-600" />
                    <p className="font-semibold text-gray-800 text-sm">{building.name}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    open
                      ? 'bg-emerald-100 text-emerald-700'
                      : schedule
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-gray-200 text-gray-500'
                  }`}>
                    {open ? 'OUVERT' : schedule ? 'Programmé' : 'Non configuré'}
                  </span>
                </div>

                {/* Date planifiée */}
                {schedule ? (
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <Calendar size={11} />
                    {open ? 'Ouvert depuis le' : 'Ouverture le'} {formatDate(`${schedule.openDate}T${schedule.openTime}`)}
                  </p>
                ) : (
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <AlertTriangle size={11} /> Aucune date fixée
                  </p>
                )}

                {/* Barre d'occupation */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all ${
                        pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-gold-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 flex-shrink-0">{occupied}/{total} lits · {free} libres</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
