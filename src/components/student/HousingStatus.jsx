import React from 'react';
import { Building2, BedDouble, DoorOpen, CheckCircle, CreditCard, Clock, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import Card, { CardHeader } from '../ui/Card';
import Badge from '../ui/Badge';
import { formatDate, formatCFA } from '../../utils/helpers';
import { PAYMENT_AMOUNT } from '../../data/mockData';

const PAYMENT_STATUS = {
  unpaid:  { label: 'Non payé',         color: 'red',    icon: AlertCircle },
  pending: { label: 'Preuve soumise',   color: 'yellow', icon: Clock },
  paid:    { label: `Payé (${formatCFA(PAYMENT_AMOUNT)})`, color: 'emerald', icon: CheckCircle },
};

export default function HousingStatus({ onNavigate }) {
  const { currentUser } = useAuth();
  const { state } = useApp();

  const myRequest = state.housingRequests.find(r => r.userId === currentUser?.id);

  if (!myRequest) {
    return (
      <Card>
        <CardHeader title="Mon Logement" subtitle="Aucune demande de logement trouvée." />
        <div className="flex flex-col items-center py-6 gap-3 text-gray-400">
          <Building2 size={40} className="opacity-30" />
          <p className="text-sm text-center max-w-xs">
            Vous n'avez pas encore soumis de demande de logement pour cette année.
          </p>
          {currentUser?.status === 'approved' && (
            <button onClick={() => onNavigate('housing')} className="btn-primary mt-2">
              Faire une demande de logement
            </button>
          )}
        </div>
      </Card>
    );
  }

  const { allocation, paymentStatus } = myRequest;
  const pInfo = PAYMENT_STATUS[paymentStatus] ?? PAYMENT_STATUS.unpaid;
  const PIcon = pInfo.icon;

  return (
    <Card>
      <CardHeader title="Mon Logement Actuel" subtitle={`Année ${myRequest.year}`} />

      {/* Allocation */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        {[
          { label: 'Immeuble',    value: allocation.buildingName,   icon: Building2 },
          { label: 'Appartement', value: allocation.apartmentName,  icon: DoorOpen },
          { label: 'Chambre',     value: allocation.roomName,       icon: DoorOpen },
          { label: 'Lit attribué',value: allocation.bedLabel,       icon: BedDouble },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-gray-50 rounded-xl p-3 flex items-center gap-2">
            <Icon size={16} className="text-emerald-600 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500">{label}</p>
              <p className="font-semibold text-sm text-gray-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Statut paiement */}
      <div className={`rounded-xl p-4 flex items-center justify-between ${
        paymentStatus === 'paid' ? 'bg-emerald-50' : paymentStatus === 'pending' ? 'bg-yellow-50' : 'bg-red-50'
      }`}>
        <div className="flex items-center gap-2">
          <PIcon size={18} className={`text-${pInfo.color}-600`} />
          <div>
            <p className="text-xs text-gray-500">Frais de logement</p>
            <p className={`font-semibold text-sm text-${pInfo.color}-800`}>{pInfo.label}</p>
          </div>
        </div>
        {paymentStatus !== 'paid' && (
          <button onClick={() => onNavigate('housing')} className="text-xs font-semibold text-emerald-700 hover:underline">
            Payer →
          </button>
        )}
      </div>

      {/* Historique (simulé) */}
      <div className="mt-4 pt-4 border-t border-gray-50">
        <p className="text-xs text-gray-400 mb-2">Demande soumise le {formatDate(myRequest.requestedAt)}</p>
      </div>
    </Card>
  );
}
