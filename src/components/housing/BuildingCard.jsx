import React, { useState } from 'react';
import { Building2, ChevronDown, ChevronUp, BedDouble } from 'lucide-react';
import clsx from 'clsx';
import { getBuildingStats } from '../../utils/helpers';

export default function BuildingCard({ building, selected, onSelect, disabled }) {
  const [expanded, setExpanded] = useState(false);
  const { total, occupied, free } = getBuildingStats(building);
  const pct = total > 0 ? Math.round((occupied / total) * 100) : 0;
  const full = free === 0;

  return (
    <div
      className={clsx(
        'rounded-2xl border-2 transition-all',
        selected && !disabled  ? 'border-emerald-500 shadow-md bg-emerald-50' : 'border-gray-100 bg-white',
        full || disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:border-emerald-300',
      )}
    >
      {/* Header cliquable */}
      <div
        className="p-4 flex items-center gap-3"
        onClick={() => { if (!full && !disabled) onSelect(building.id); }}
      >
        <div className={clsx(
          'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
          selected ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-500'
        )}>
          <Building2 size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-900 text-sm">{building.name}</p>
          <p className="text-xs text-gray-500">{building.description}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className={clsx('text-sm font-bold', full ? 'text-red-600' : 'text-emerald-700')}>
            {free} libre{free > 1 ? 's' : ''}
          </p>
          <p className="text-xs text-gray-400">{occupied}/{total} lits</p>
        </div>
      </div>

      {/* Barre d'occupation */}
      <div className="px-4 pb-3">
        <div className="w-full bg-gray-100 rounded-full h-1.5">
          <div
            className={clsx('h-1.5 rounded-full', pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-gold-500' : 'bg-emerald-500')}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Toggle détail */}
      <button
        className="w-full px-4 py-2 flex items-center gap-1 text-xs text-gray-400 hover:text-emerald-700 border-t border-gray-50 transition-colors"
        onClick={() => setExpanded(v => !v)}
      >
        {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        Voir les appartements & chambres
      </button>

      {/* Détail dépliable */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          {building.apartments.map(apt => (
            <div key={apt.id} className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-gray-700 mb-2">{apt.name}</p>
              <div className="space-y-1.5">
                {apt.rooms.map(room => {
                  const occupiedBeds = room.beds.filter(b => b.occupantId !== null).length;
                  const freeBeds = room.capacity - occupiedBeds;
                  return (
                    <div key={room.id} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1 text-gray-600">
                        <BedDouble size={12} /> {room.name}
                      </span>
                      <span className={freeBeds === 0 ? 'text-red-500' : 'text-emerald-600'}>
                        {freeBeds}/{room.capacity} libres
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
