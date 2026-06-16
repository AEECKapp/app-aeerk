import React from 'react';
import { Phone, Mail, Calendar } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatDate, initials } from '../../utils/helpers';
import Badge from '../ui/Badge';

export default function ProfileCard() {
  const { currentUser } = useAuth();

  return (
    <div className="bg-gradient-to-br from-emerald-700 to-emerald-900 rounded-3xl p-5 text-white shadow-lg">
      {/* Avatar + nom */}
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-2xl font-black border border-white/30 flex-shrink-0">
          {initials(currentUser?.firstName, currentUser?.lastName)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-black text-lg leading-tight truncate">
            {currentUser?.firstName} {currentUser?.lastName}
          </p>
          <Badge variant="gold" className="mt-1">Étudiant AEECK</Badge>
        </div>
      </div>

      {/* Code KED — affichage simple sans bouton copier */}
      <div className="mt-5">
        {currentUser?.kedCode ? (
          <div className="w-full bg-white/10 border border-white/20 rounded-2xl px-4 py-3">
            <p className="text-emerald-200 text-xs mb-0.5">Mon Code Unique AEECK</p>
            <p className="text-white font-black text-2xl tracking-widest font-mono leading-tight">
              {currentUser.kedCode}
            </p>
          </div>
        ) : (
          <div className="w-full bg-yellow-400/20 border border-yellow-400/30 rounded-2xl px-4 py-3">
            <p className="text-yellow-200 text-xs mb-0.5">Statut du dossier</p>
            <p className="text-white font-semibold text-sm">En attente de validation par le Bureau</p>
          </div>
        )}
      </div>

      {/* Infos contact */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center gap-2 text-emerald-200 text-sm">
          <Mail size={14} className="opacity-70 flex-shrink-0" />
          <span className="truncate">{currentUser?.email}</span>
        </div>
        <div className="flex items-center gap-2 text-emerald-200 text-sm">
          <Phone size={14} className="opacity-70 flex-shrink-0" />
          <span>{currentUser?.phone}</span>
        </div>
        <div className="flex items-center gap-2 text-emerald-200 text-sm">
          <Calendar size={14} className="opacity-70 flex-shrink-0" />
          <span>Membre depuis {formatDate(currentUser?.createdAt)}</span>
        </div>
      </div>
    </div>
  );
}
