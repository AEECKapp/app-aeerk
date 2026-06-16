// ─── Utilitaires globaux ──────────────────────────────────────────────────────

/** Génère un code KED incrémental : KED-26-001, KED-26-002, … */
export function generateKedCode(counter) {
  const year = new Date().getFullYear().toString().slice(-2);
  const seq = String(counter).padStart(3, '0');
  return `KED-${year}-${seq}`;
}

/** Formate un montant en FCFA */
export function formatCFA(amount) {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' FCFA';
}

/** Formate une date ISO en français */
export function formatDate(isoString) {
  if (!isoString) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(isoString));
}

/** Vérifie si un immeuble spécifique est ouvert aux codifications */
export function isBuildingOpen(config, buildingId) {
  const s = config.housingSchedules?.[buildingId];
  if (!s?.openDate || !s?.openTime) return false;
  return new Date() >= new Date(`${s.openDate}T${s.openTime}`);
}

/** Vérifie si au moins un immeuble est ouvert */
export function isHousingOpen(config) {
  return Object.values(config.housingSchedules ?? {}).some(s => {
    if (!s?.openDate || !s?.openTime) return false;
    return new Date() >= new Date(`${s.openDate}T${s.openTime}`);
  });
}

/** Retourne le planning d'un immeuble ou null */
export function getBuildingSchedule(config, buildingId) {
  return config.housingSchedules?.[buildingId] ?? null;
}

/** Vérifie si un scrutin est actif maintenant */
export function isElectionActive(config) {
  // Lancement manuel prioritaire
  if (config.electionActive === true) return true;
  // Sinon, vérification par plage horaire
  if (!config.electionStartDate || !config.electionEndDate) return false;
  const now = new Date();
  return now >= new Date(config.electionStartDate) && now <= new Date(config.electionEndDate);
}

/** Trouve le premier lit libre dans tous les immeubles (ordre chronologique) */
export function findNextAvailableBed(buildings) {
  for (const building of buildings) {
    for (const apt of building.apartments) {
      for (const room of apt.rooms) {
        const freeBed = room.beds.find(b => b.occupantId === null);
        if (freeBed) {
          return {
            buildingId: building.id,
            buildingName: building.name,
            apartmentId: apt.id,
            apartmentName: apt.name,
            roomId: room.id,
            roomName: room.name,
            bedId: freeBed.id,
            bedLabel: freeBed.label,
          };
        }
      }
    }
  }
  return null; // Complet
}

/** Calcule les stats de capacité pour un immeuble */
export function getBuildingStats(building) {
  let total = 0, occupied = 0;
  for (const apt of building.apartments) {
    for (const room of apt.rooms) {
      total += room.capacity;
      occupied += room.beds.filter(b => b.occupantId !== null).length;
    }
  }
  return { total, occupied, free: total - occupied };
}

/** Génère un UUID v4 compatible Supabase (et les anciens IDs locaux restent valides en TEXT) */
export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  // Fallback navigateurs anciens
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Initiales depuis prénom + nom (étudiants uniquement) */
export function initials(firstName, lastName) {
  return `${(firstName?.[0] ?? '').toUpperCase()}${(lastName?.[0] ?? '').toUpperCase()}`;
}

/** Titre d'affichage : institutionnel pour admin/electoral, nom réel pour les étudiants */
export function displayName(user) {
  if (!user) return '';
  if (user.role === 'admin')     return 'Bureau AEECK';
  if (user.role === 'electoral') return 'Commission Électorale';
  return user.firstName ? `${user.firstName} ${user.lastName ?? ''}`.trim() : (user.lastName ?? '');
}

/** Mappe un rôle en libellé lisible */
export const ROLE_LABELS = {
  student:   'Étudiant',
  admin:     'Bureau Exécutif',
  electoral: 'Commission Électorale',
};

/** Mappe un statut en libellé + couleur Tailwind */
export const STATUS_MAP = {
  pending:  { label: 'En attente',     color: 'bg-yellow-100 text-yellow-800' },
  approved: { label: 'Approuvé',       color: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'Rejeté',         color: 'bg-red-100 text-red-800' },
  voted:    { label: 'A voté',         color: 'bg-blue-100 text-blue-800' },
};
