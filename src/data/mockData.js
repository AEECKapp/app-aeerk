// ─── Données initiales simulant une base de données en mémoire ───────────────

export const BUILDINGS = [
  {
    id: 'b1',
    name: 'Immeuble Zone',
    description: 'Bâtiment principal, rez-de-chaussée',
    apartments: [
      {
        id: 'b1-a',
        name: 'Appartement A',
        rooms: [
          { id: 'b1-a-1', name: 'Chambre A1', capacity: 8, beds: Array.from({ length: 8 }, (_, i) => ({ id: `b1-a-1-l${i + 1}`, label: `Lit ${i + 1}`, occupantId: null })) },
          { id: 'b1-a-2', name: 'Chambre A2', capacity: 6, beds: Array.from({ length: 6 }, (_, i) => ({ id: `b1-a-2-l${i + 1}`, label: `Lit ${i + 1}`, occupantId: null })) },
        ],
      },
      {
        id: 'b1-b',
        name: 'Appartement B',
        rooms: [
          { id: 'b1-b-1', name: 'Chambre B1', capacity: 10, beds: Array.from({ length: 10 }, (_, i) => ({ id: `b1-b-1-l${i + 1}`, label: `Lit ${i + 1}`, occupantId: null })) },
          { id: 'b1-b-2', name: 'Chambre B2', capacity: 5, beds: Array.from({ length: 5 }, (_, i) => ({ id: `b1-b-2-l${i + 1}`, label: `Lit ${i + 1}`, occupantId: null })) },
        ],
      },
    ],
  },
  {
    id: 'b2',
    name: 'Immeuble 39',
    description: 'Deuxième bâtiment, étage 1',
    apartments: [
      {
        id: 'b2-a',
        name: 'Appartement A',
        rooms: [
          { id: 'b2-a-1', name: 'Chambre A1', capacity: 8, beds: Array.from({ length: 8 }, (_, i) => ({ id: `b2-a-1-l${i + 1}`, label: `Lit ${i + 1}`, occupantId: null })) },
          { id: 'b2-a-2', name: 'Chambre A2', capacity: 7, beds: Array.from({ length: 7 }, (_, i) => ({ id: `b2-a-2-l${i + 1}`, label: `Lit ${i + 1}`, occupantId: null })) },
        ],
      },
    ],
  },
  {
    id: 'b3',
    name: 'Immeuble 43',
    description: 'Troisième bâtiment, étage 2',
    apartments: [
      {
        id: 'b3-a',
        name: 'Appartement A',
        rooms: [
          { id: 'b3-a-1', name: 'Chambre A1', capacity: 9, beds: Array.from({ length: 9 }, (_, i) => ({ id: `b3-a-1-l${i + 1}`, label: `Lit ${i + 1}`, occupantId: null })) },
        ],
      },
      {
        id: 'b3-b',
        name: 'Appartement B',
        rooms: [
          { id: 'b3-b-1', name: 'Chambre B1', capacity: 6, beds: Array.from({ length: 6 }, (_, i) => ({ id: `b3-b-1-l${i + 1}`, label: `Lit ${i + 1}`, occupantId: null })) },
          { id: 'b3-b-2', name: 'Chambre B2', capacity: 5, beds: Array.from({ length: 5 }, (_, i) => ({ id: `b3-b-2-l${i + 1}`, label: `Lit ${i + 1}`, occupantId: null })) },
        ],
      },
    ],
  },
];

// Compteur global pour les codes KED
export const KED_COUNTER_KEY = 'aeeck_ked_counter';
export const HOUSING_FEE    = 31000; // FCFA
export const CARAVANE_FEE   = 12000; // FCFA

// Points de ramassage officiels AEECK (bâtiments de départ)
export const PICKUP_POINTS = [
  { id: 'zone-a', label: 'Immeuble Zone A' },
  { id: 'imm-39', label: 'Immeuble 39'     },
  { id: 'imm-43', label: 'Immeuble 43'     },
];

export const FETES = [
  { id: 'tabaski',  label: 'Tabaski' },
  { id: 'korite',   label: 'Korité' },
  { id: 'tamkharit',label: 'Tamkharit' },
  { id: 'noel',     label: 'Noël / Fin d\'année' },
  { id: 'autre',    label: 'Autre occasion' },
];

// Voyages caravane pré-configurés (démo)
export const INITIAL_CARAVANE_TRIPS = [
  {
    id: 'trip-tabaski-26',
    feteId: 'tabaski',
    feteLabel: 'Tabaski 2026',
    date: '2026-06-06',
    time: '05:30',
    lieu: 'Gare Routière Pompiers, Dakar',
    price: CARAVANE_FEE,
    buses: [
      { id: 'bus-1', label: 'Bus 1', capacity: 55 },
      { id: 'bus-2', label: 'Bus 2', capacity: 55 },
    ],
    // Points de ramassage actifs pour ce voyage (par défaut : tous les 3)
    pickupPoints: ['Immeuble Zone A', 'Immeuble 39', 'Immeuble 43'],
    status: 'open', // 'open' | 'closed' | 'completed'
    createdAt: '2026-05-01T00:00:00Z',
  },
];

// Données initiales timeline histoire AEECK (historiquement correctes)
export const AEECK_TIMELINE = [
  {
    year: '~1988',
    title: 'Naissance informelle à Tambacounda',
    desc: 'Des lycéens kédovins s\'organisent à Tambacounda pour s\'entraider face aux difficultés académiques et d\'intégration. Premiers liens fraternels tissés par Marouf Touré et Founéké Touré.',
  },
  {
    year: '~1993',
    title: 'Arrivée à l\'UCAD de Dakar',
    desc: 'Après le baccalauréat, la communauté rejoint l\'Université Cheikh Anta Diop. Malgré les galères, la dynamique de solidarité intergénérationnelle se renforce.',
  },
  {
    year: 'Av. 1998',
    title: 'Relance par l\'équipe fondatrice',
    desc: 'Mohamed Hadi, Salouma Doukouré, Mariama Diaby (paix à son âme) et Mamoudou Tounkara dit "Koumbel" relancent les activités de l\'association.',
  },
  {
    year: '1998',
    title: 'Réunions au COUD — Structuration',
    desc: 'Les aînés se réunissent dans les pavillons G et A du COUD pour redynamiser la structure. Formation d\'un bureau à la faculté de droit et d\'une commission ad hoc.',
  },
  {
    year: 'Fin 1990s',
    title: 'Obtention du Récépissé Officiel',
    desc: 'Tournant historique : l\'AEERK obtient sa reconnaissance juridique officielle. Premier président officiel : Papis Mamadou Ba. Légitimité acquise auprès de la mairie de Kédougou.',
  },
  {
    year: '2000s',
    title: 'Caravanes, cours & journées médicales',
    desc: 'Lancement des caravanes de vacances citoyennes, des cours de vacances pour les élèves de Kédougou et des journées médicales avec l\'appui de Dr Toura Sylla et Pr Younoussa Keïta.',
  },
  {
    year: '2015',
    title: 'Caravane Sociale institutionnalisée',
    desc: 'La caravane Dakar–Kédougou devient un événement phare, permettant aux étudiants de rentrer pour les grandes fêtes dans la dignité et la fraternité.',
  },
  {
    year: '2022',
    title: '1 000+ membres actifs',
    desc: 'L\'AEERK franchit le cap symbolique du millier de membres à travers le Sénégal, témoignant de son rayonnement auprès de la jeunesse kédovine.',
  },
  {
    year: '2026',
    title: 'Portail Numérique AEECK v2',
    desc: 'Lancement de la plateforme numérique intégrée : gestion des logements, élections en ligne, inscription à la caravane et paiement de la cotisation.',
  },
];

export const AEECK_ANCIENS_PRESIDENTS = [
  { nom: 'Papis Mamadou Ba',       mandat: 'Fin années 1990' },
  { nom: 'Ibrahima Sow',           mandat: '2000 – 2003'     },
  { nom: 'Fatoumata Diallo',       mandat: '2003 – 2007'     },
  { nom: 'Moussa Camara',          mandat: '2007 – 2012'     },
  { nom: 'Aissatou Baldé',         mandat: '2012 – 2017'     },
  { nom: 'Oumar Traoré',           mandat: '2017 – 2022'     },
];

// Comptes officiels uniquement — aucun compte étudiant de test
export const INITIAL_USERS = [
  {
    id: 'admin-1',
    role: 'admin',
    firstName: '',
    lastName: 'Bureau AEECK',
    phone: '+221 77 000 0001',
    email: 'admin@aeeck.sn',
    password: 'admin123',
    kedCode: 'ADMIN',
    status: 'approved',
    createdAt: '2026-01-01T08:00:00Z',
  },
  {
    id: 'elec-1',
    role: 'electoral',
    firstName: '',
    lastName: 'Commission Électorale',
    phone: '+221 77 000 0002',
    email: 'election@aeeck.sn',
    password: 'elec123',
    kedCode: 'ELEC',
    status: 'approved',
    createdAt: '2026-01-01T08:00:00Z',
  },
];

export const INITIAL_APP_CONFIG = {
  housingSchedules:   {},
  electionStartDate:  null,
  electionEndDate:    null,
  electionActive:     false,
  resultsPublished:   false,
  anneeActive:        '2026-2027',
  annees:             ['2026-2027'],
};

export const PAYMENT_AMOUNT = HOUSING_FEE;
