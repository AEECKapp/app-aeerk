import React, { createContext, useContext, useReducer, useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { BUILDINGS, INITIAL_APP_CONFIG, INITIAL_USERS, INITIAL_CARAVANE_TRIPS } from '../data/mockData';
import { generateKedCode, findNextAvailableBed, uid } from '../utils/helpers';

// ─── Trombinoscope ────────────────────────────────────────────────────────────
const INITIAL_PRESIDENTS = [
  { id: 1,  ordre: 1,  permanent: true, nom: 'Papis Mamadou Ba',    mandat: 'Premier Président Officiel',  photo: 'PAPIS BA.jpeg',              badge: '1er Officiel', badgeColor: 'gold'  },
  { id: 2,  ordre: 2,  permanent: true, nom: 'Papis Sylla',          mandat: 'Ancien Président',            photo: 'PAPIS SYLLA.jpeg'                                                        },
  { id: 3,  ordre: 3,  permanent: true, nom: 'Diouldé Barry',        mandat: 'Ancien Président',            photo: 'AMADOU DIOULDE BARRY.jpeg'                                               },
  { id: 4,  ordre: 4,  permanent: true, nom: 'Korka Diallo',         mandat: 'Ancien Président',            photo: null                                                                      },
  { id: 5,  ordre: 5,  permanent: true, nom: 'Fily Cissokho',        mandat: 'Ancien Président',            photo: 'FILY CISSOKHO.jpeg',         objectPosition: '50% 20%'                   },
  { id: 6,  ordre: 6,  permanent: true, nom: 'Hamdiata Diakhaby',    mandat: 'Ancien Président',            photo: 'AMDIATA DIABY.jpeg',         objectFit: 'contain'                        },
  { id: 7,  ordre: 7,  permanent: true, nom: 'Jean Moussa Signaté',  mandat: 'Ancien Président',            photo: 'JEAN MOUSSA SIGNATE.jpeg'                                                },
  { id: 8,  ordre: 8,  permanent: true, nom: 'Kaou Samoura',         mandat: 'Ancien Président',            photo: 'KARAMOKHO SAMOURA.jpeg',     objectPosition: '50% 20%'                   },
  { id: 9,  ordre: 9,  permanent: true, nom: 'Younoussa Diallo',     mandat: 'Ancien Président',            photo: 'YOUNOUSSA DIALLO.jpeg'                                                   },
  { id: 10, ordre: 10, permanent: true, nom: 'Erwan Boubane',        mandat: 'Ancien Président',            photo: 'ERWAN THIARA BINDIA.jpeg',   objectPosition: '50% 20%'                   },
  { id: 11, ordre: 11, permanent: true, nom: 'Fodé Danfakha',        mandat: 'Président Sortant / Actuel', photo: 'FODE DANFAKHA.jpeg',         objectFit: 'cover', objectPosition: '50% 30%', badge: '✦ Actuel', badgeColor: 'green' },
];

// ─── État initial ─────────────────────────────────────────────────────────────
const initialState = {
  users:                 INITIAL_USERS,
  buildings:             BUILDINGS,
  config:                INITIAL_APP_CONFIG,
  kedCounter:            0,
  housingRequests:       [],
  housingApplications:   [],
  coalitions:            [],
  votes:                 [],
  notifications:         [],
  caravaneTrips:         INITIAL_CARAVANE_TRIPS,
  caravaneRegistrations: [],
  presidents:            INITIAL_PRESIDENTS,
};

// ─── Reducer ──────────────────────────────────────────────────────────────────
function appReducer(state, action) {
  switch (action.type) {

    // Hydratation initiale depuis Supabase (remplace tout le state)
    case 'HYDRATE':
      return { ...initialState, ...action.payload };

    // ── Utilisateurs ──────────────────────────────────────────────────────
    case 'ADD_USER':
      return {
        ...state,
        users: [...state.users, { ...action.payload, anneeAcademique: state.config.anneeActive }],
      };

    case 'UPDATE_USER':
      return {
        ...state,
        users: state.users.map(u => u.id === action.payload.id ? { ...u, ...action.payload } : u),
      };

    case 'APPROVE_USER': {
      const newCounter = state.kedCounter + 1;
      const kedCode = generateKedCode(newCounter);
      return {
        ...state,
        kedCounter: newCounter,
        users: state.users.map(u =>
          u.id === action.payload
            ? { ...u, status: 'approved', kedCode, approvedAt: new Date().toISOString() }
            : u
        ),
      };
    }

    case 'REJECT_USER':
      return {
        ...state,
        users: state.users.map(u =>
          u.id === action.payload ? { ...u, status: 'rejected' } : u
        ),
      };

    case 'MIGRATE_TO_KED_PASSWORD':
      return {
        ...state,
        users: state.users.map(u =>
          u.id === action.payload ? { ...u, password: u.kedCode } : u
        ),
      };

    // ── Paiement d'adhésion ────────────────────────────────────────────────
    case 'SUBMIT_MEMBERSHIP_PAYMENT':
      return {
        ...state,
        users: state.users.map(u =>
          u.id === action.payload.userId
            ? {
                ...u,
                membershipPaymentStatus: 'pending',
                membershipPaymentMethod: action.payload.paymentMethod,
                membershipTransactionId: action.payload.transactionId,
                membershipProofName:     action.payload.proofName,
                membershipRecuImage:     action.payload.recuImage ?? null,
                membershipSubmittedAt:   new Date().toISOString(),
                membershipMotifRejet:    null,
              }
            : u
        ),
      };

    case 'CONFIRM_MEMBERSHIP_PAYMENT':
      return {
        ...state,
        users: state.users.map(u =>
          u.id === action.payload
            ? { ...u, membershipPaymentStatus: 'paid', membershipMotifRejet: null }
            : u
        ),
      };

    case 'REJECT_MEMBERSHIP_PAYMENT':
      return {
        ...state,
        users: state.users.map(u =>
          u.id === action.payload.userId
            ? { ...u, membershipPaymentStatus: 'rejected', membershipMotifRejet: action.payload.motif }
            : u
        ),
      };

    case 'RESUBMIT_MEMBERSHIP_PAYMENT':
      return {
        ...state,
        users: state.users.map(u =>
          u.id === action.payload
            ? {
                ...u,
                membershipPaymentStatus: null,
                membershipPaymentMethod: null,
                membershipTransactionId: null,
                membershipProofName:     null,
                membershipRecuImage:     null,
                membershipMotifRejet:    null,
              }
            : u
        ),
      };

    // ── Configuration ──────────────────────────────────────────────────────
    case 'UPDATE_CONFIG':
      return { ...state, config: { ...state.config, ...action.payload } };

    case 'LAUNCH_ELECTION':
      return { ...state, config: { ...state.config, electionActive: true } };

    case 'STOP_ELECTION':
      return { ...state, config: { ...state.config, electionActive: false, resultsPublished: false } };

    case 'PUBLISH_RESULTS':
      return { ...state, config: { ...state.config, resultsPublished: true } };

    case 'RESET_ELECTION': {
      const anneeAReset = state.config.anneeActive;
      return {
        ...state,
        coalitions: state.coalitions.filter(c => c.anneeAcademique !== anneeAReset),
        votes:      state.votes.filter(v => v.anneeAcademique      !== anneeAReset),
        users: state.users.map(u => ({ ...u, hasVoted: false })),
        config: {
          ...state.config,
          electionActive:    false,
          electionStartDate: null,
          electionEndDate:   null,
          resultsPublished:  false,
        },
      };
    }

    case 'SET_BUILDING_SCHEDULE': {
      const { buildingId, openDate, openTime } = action.payload;
      return {
        ...state,
        config: {
          ...state.config,
          housingSchedules: {
            ...state.config.housingSchedules,
            [buildingId]: { openDate, openTime },
          },
        },
      };
    }

    // ── Immeubles ──────────────────────────────────────────────────────────
    case 'UPDATE_BUILDINGS':
      return { ...state, buildings: action.payload };

    // ── Demandes de logement ───────────────────────────────────────────────
    case 'REQUEST_HOUSING': {
      const allocation = findNextAvailableBed(state.buildings);
      if (!allocation) return state;

      const updatedBuildings = state.buildings.map(b => {
        if (b.id !== allocation.buildingId) return b;
        return {
          ...b,
          apartments: b.apartments.map(apt => {
            if (apt.id !== allocation.apartmentId) return apt;
            return {
              ...apt,
              rooms: apt.rooms.map(r => {
                if (r.id !== allocation.roomId) return r;
                return {
                  ...r,
                  beds: r.beds.map(bed =>
                    bed.id === allocation.bedId ? { ...bed, occupantId: action.payload.userId } : bed
                  ),
                };
              }),
            };
          }),
        };
      });

      const requestingUser = state.users.find(u => u.id === action.payload.userId);
      const req = {
        id: uid(),
        userId: action.payload.userId,
        kedCode: requestingUser?.kedCode ?? null,
        buildingChoice: action.payload.buildingChoice,
        requestedAt: new Date().toISOString(),
        anneeAcademique: state.config.anneeActive,
        allocation,
        paymentStatus: 'unpaid',
        paymentProof: null,
        paymentMethod: null,
        transactionId: null,
        motifRejet: null,
      };

      return {
        ...state,
        buildings: updatedBuildings,
        housingRequests: [...state.housingRequests, req],
      };
    }

    case 'UPLOAD_PAYMENT_PROOF':
      return {
        ...state,
        housingRequests: state.housingRequests.map(r =>
          r.id === action.payload.requestId
            ? {
                ...r,
                paymentProof:  action.payload.proofName,
                paymentStatus: 'pending',
                recuImage:     action.payload.recuImage   ?? null,
                transactionId: action.payload.transactionId ?? null,
              }
            : r
        ),
      };

    case 'CONFIRM_PAYMENT':
      return {
        ...state,
        housingRequests: state.housingRequests.map(r =>
          r.id === action.payload ? { ...r, paymentStatus: 'paid', motifRejet: null } : r
        ),
      };

    case 'REJECT_PAYMENT':
      return {
        ...state,
        housingRequests: state.housingRequests.map(r =>
          r.id === action.payload.requestId
            ? { ...r, paymentStatus: 'rejected', motifRejet: action.payload.motif }
            : r
        ),
      };

    case 'RESUBMIT_PAYMENT':
      return {
        ...state,
        housingRequests: state.housingRequests.map(r =>
          r.id === action.payload
            ? { ...r, paymentStatus: 'unpaid', paymentProof: null, recuImage: null, transactionId: null, motifRejet: null }
            : r
        ),
      };

    // ── Dossiers de codification ───────────────────────────────────────────
    case 'SUBMIT_HOUSING_APPLICATION': {
      const user = state.users.find(u => u.id === action.payload.userId);
      const already = state.housingApplications.find(
        a => a.userId === action.payload.userId && a.status === 'pending'
      );
      if (already) return state;
      const app = {
        id:  uid(),
        userId:          action.payload.userId,
        kedCode:         user?.kedCode ?? null,
        paymentMethod:    action.payload.paymentMethod    ?? null,
        transactionId:    action.payload.transactionId    ?? null,
        paymentProofName: action.payload.paymentProofName ?? null,
        paymentRecuImage: action.payload.paymentRecuImage ?? null,
        paymentRecuKey:   action.payload.paymentRecuKey   ?? null,
        docs:             action.payload.docs ?? {},
        etablissement:    action.payload.etablissement ?? null,
        niveau:           action.payload.niveau        ?? null,
        numeroCarte:      action.payload.numeroCarte   ?? null,
        motivations:      action.payload.motivations   ?? null,
        status:           'pending',
        submittedAt:      new Date().toISOString(),
        anneeAcademique:  state.config.anneeActive,
        assignedBuilding: null,
        assignedRoom:     null,
        approvedAt:       null,
        motifRejet:       null,
        paymentStatus:    'pending',
        docsStatus:       'pending',
      };
      return { ...state, housingApplications: [...state.housingApplications, app] };
    }

    case 'APPROVE_HOUSING_APPLICATION': {
      const { id, appartement, chambre, lit } = action.payload;
      return {
        ...state,
        housingApplications: state.housingApplications.map(a =>
          a.id === id
            ? { ...a, status: 'approved', appartement, chambre, lit, approvedAt: new Date().toISOString() }
            : a
        ),
      };
    }

    case 'REJECT_HOUSING_APPLICATION':
      return {
        ...state,
        housingApplications: state.housingApplications.map(a =>
          a.id === action.payload.id
            ? { ...a, status: 'rejected', motifRejet: action.payload.motif ?? null }
            : a
        ),
      };

    case 'RESUBMIT_HOUSING_APPLICATION':
      return {
        ...state,
        housingApplications: state.housingApplications.filter(a => a.id !== action.payload),
      };

    case 'CONFIRM_APPLICATION_PAYMENT':
      return {
        ...state,
        housingApplications: state.housingApplications.map(a =>
          a.id === action.payload ? { ...a, paymentStatus: 'confirmed' } : a
        ),
      };

    case 'REJECT_APPLICATION_PAYMENT':
      return {
        ...state,
        housingApplications: state.housingApplications.map(a =>
          a.id === action.payload ? { ...a, paymentStatus: 'rejected' } : a
        ),
      };

    case 'VALIDATE_APPLICATION_DOCS':
      return {
        ...state,
        housingApplications: state.housingApplications.map(a =>
          a.id === action.payload ? { ...a, docsStatus: 'valid' } : a
        ),
      };

    case 'INVALIDATE_APPLICATION_DOCS':
      return {
        ...state,
        housingApplications: state.housingApplications.map(a =>
          a.id === action.payload ? { ...a, docsStatus: 'incomplete' } : a
        ),
      };

    // ── Coalitions ────────────────────────────────────────────────────────
    case 'ADD_COALITION':
      return {
        ...state,
        coalitions: [
          ...state.coalitions,
          { ...action.payload, anneeAcademique: state.config.anneeActive },
        ],
      };

    case 'UPDATE_COALITION_STATUS':
      return {
        ...state,
        coalitions: state.coalitions.map(c =>
          c.id === action.payload.id ? { ...c, status: action.payload.status } : c
        ),
      };

    case 'DELETE_COALITION':
      return { ...state, coalitions: state.coalitions.filter(c => c.id !== action.payload) };

    // ── Nouvelle année académique ──────────────────────────────────────────
    case 'NOUVELLE_ANNEE': {
      const nouvelleAnnee = action.payload;
      const anneesExistantes = state.config.annees ?? [];
      if (anneesExistantes.includes(nouvelleAnnee)) return state;
      return {
        ...state,
        coalitions:            state.coalitions,
        votes:                 state.votes,
        housingApplications:   state.housingApplications,
        caravaneRegistrations: state.caravaneRegistrations,
        kedCounter:            0,
        config: {
          ...state.config,
          anneeActive:       nouvelleAnnee,
          annees:            [...anneesExistantes, nouvelleAnnee],
          electionActive:    false,
          electionStartDate: null,
          electionEndDate:   null,
          resultsPublished:  false,
        },
      };
    }

    // ── Purge complète ────────────────────────────────────────────────────
    case 'PURGE_ALL':
      return {
        ...state,
        users:                 state.users.filter(u => u.role !== 'student'),
        housingRequests:       [],
        housingApplications:   [],
        coalitions:            [],
        votes:                 [],
        notifications:         [],
        caravaneRegistrations: [],
        kedCounter:            0,
        config: {
          ...state.config,
          electionActive:    false,
          electionStartDate: null,
          electionEndDate:   null,
          resultsPublished:  false,
        },
      };

    case 'RESET_VOTES':
      return {
        ...state,
        votes: [],
        users: state.users.map(u => ({ ...u, hasVoted: false })),
      };

    // ── Votes ─────────────────────────────────────────────────────────────
    case 'CAST_VOTE': {
      const { userId, coalitionId } = action.payload;
      const voter = state.users.find(u => u.id === userId);
      if (!voter || voter.hasVoted) return state;
      if (!state.config.electionActive) return state;
      const bulletin = { id: uid(), coalitionId, timestamp: new Date().toISOString(), anneeAcademique: state.config.anneeActive };
      return {
        ...state,
        votes: [...state.votes, bulletin],
        users: state.users.map(u => u.id === userId ? { ...u, hasVoted: true } : u),
      };
    }

    // ── Caravane ──────────────────────────────────────────────────────────
    case 'ADD_CARAVANE_TRIP':
      return { ...state, caravaneTrips: [...state.caravaneTrips, action.payload] };

    case 'UPDATE_CARAVANE_TRIP':
      return {
        ...state,
        caravaneTrips: state.caravaneTrips.map(t =>
          t.id === action.payload.id ? { ...t, ...action.payload } : t
        ),
      };

    case 'REGISTER_CARAVANE': {
      const { userId, kedCode, tripId, pickupPoint, paymentMethod, transactionId, proofName, recuImage } = action.payload;
      const duplicate = state.caravaneRegistrations.find(r => r.tripId === tripId && r.kedCode === kedCode);
      if (duplicate) return state;
      const trip = state.caravaneTrips.find(t => t.id === tripId);
      if (!trip || trip.status !== 'open') return state;
      const occupied = state.caravaneRegistrations.filter(r => r.tripId === tripId);
      let seatNumber = null, busId = null, busLabel = null;
      for (const bus of trip.buses) {
        const busCount = occupied.filter(r => r.busId === bus.id).length;
        if (busCount < bus.capacity) {
          busId = bus.id; busLabel = bus.label; seatNumber = busCount + 1; break;
        }
      }
      if (!busId) return state;
      const reg = {
        id: uid(), userId, kedCode, tripId, busId, busLabel,
        seatNumber, registeredAt: new Date().toISOString(),
        pickupPoint:   pickupPoint   ?? null,
        paymentStatus: proofName     ? 'pending' : 'unpaid',
        paymentProof:  proofName     ?? null,
        paymentMethod: paymentMethod ?? null,
        transactionId: transactionId ?? null,
        recuImage:     recuImage     ?? null,
        motifRejet:    null,
      };
      return { ...state, caravaneRegistrations: [...state.caravaneRegistrations, reg] };
    }

    case 'UPLOAD_CARAVANE_PAYMENT':
      return {
        ...state,
        caravaneRegistrations: state.caravaneRegistrations.map(r =>
          r.id === action.payload.regId
            ? { ...r, paymentProof: action.payload.proofName, paymentStatus: 'pending', recuImage: action.payload.recuImage ?? null, transactionId: action.payload.transactionId ?? null }
            : r
        ),
      };

    case 'CONFIRM_CARAVANE_PAYMENT':
      return {
        ...state,
        caravaneRegistrations: state.caravaneRegistrations.map(r =>
          r.id === action.payload ? { ...r, paymentStatus: 'paid', motifRejet: null } : r
        ),
      };

    case 'REJECT_CARAVANE_PAYMENT':
      return {
        ...state,
        caravaneRegistrations: state.caravaneRegistrations.map(r =>
          r.id === action.payload.regId
            ? { ...r, paymentStatus: 'rejected', motifRejet: action.payload.motif }
            : r
        ),
      };

    case 'RESUBMIT_CARAVANE_PAYMENT':
      return {
        ...state,
        caravaneRegistrations: state.caravaneRegistrations.map(r =>
          r.id === action.payload
            ? { ...r, paymentStatus: 'unpaid', paymentProof: null, recuImage: null, transactionId: null, motifRejet: null }
            : r
        ),
      };

    case 'DELETE_CARAVANE_TRIP':
      return {
        ...state,
        caravaneTrips:         state.caravaneTrips.filter(t => t.id !== action.payload),
        caravaneRegistrations: state.caravaneRegistrations.filter(r => r.tripId !== action.payload),
      };

    // ── Notifications ──────────────────────────────────────────────────────
    case 'ADD_NOTIFICATION':
      return {
        ...state,
        notifications: [
          { id: uid(), timestamp: new Date().toISOString(), ...action.payload },
          ...state.notifications.slice(0, 19),
        ],
      };

    case 'CLEAR_NOTIFICATIONS':
      return { ...state, notifications: [] };

    // ── Trombinoscope ──────────────────────────────────────────────────────
    case 'ADD_PRESIDENT': {
      const next = state.presidents.length + 1;
      return {
        ...state,
        presidents: [...state.presidents, { ...action.payload, id: Date.now(), ordre: next, isNew: true }],
      };
    }

    case 'DELETE_PRESIDENT':
      return {
        ...state,
        presidents: state.presidents.filter(p => p.id !== action.payload).map((p, i) => ({ ...p, ordre: i + 1 })),
      };

    case 'REORDER_PRESIDENTS':
      return { ...state, presidents: action.payload.map((p, i) => ({ ...p, ordre: i + 1 })) };

    default:
      return state;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAPPERS  —  React camelCase  ↔  Supabase snake_case
// ═══════════════════════════════════════════════════════════════════════════════

// ── Profiles ──────────────────────────────────────────────────────────────────
function userToRow(u) {
  return {
    id:                       u.id,
    role:                     u.role            ?? 'student',
    first_name:               u.firstName       ?? null,
    last_name:                u.lastName        ?? null,
    email:                    u.email,
    phone:                    u.phone           ?? null,
    status:                   u.status          ?? 'pending',
    ked_code:                 u.kedCode         ?? null,
    annee_academique:         u.anneeAcademique ?? null,
    approved_at:              u.approvedAt      ?? null,
    created_at:               u.createdAt       ?? null,
    has_voted:                u.hasVoted        ?? false,
    membership_payment_status: u.membershipPaymentStatus ?? null,
    membership_payment_method: u.membershipPaymentMethod ?? null,
    membership_transaction_id: u.membershipTransactionId ?? null,
    membership_proof_name:     u.membershipProofName     ?? null,
    membership_recu_path:      u.membershipRecuKey       ?? null,
    membership_submitted_at:   u.membershipSubmittedAt   ?? null,
    membership_motif_rejet:    u.membershipMotifRejet    ?? null,
    // ⚠️  password exclut intentionnellement — ne jamais stocker en base
  };
}

function rowToUser(row, localPassword = null) {
  return {
    // Mot de passe préservé depuis localStorage (non persisté dans Supabase)
    password:                localPassword,
    id:                      row.id,
    role:                    row.role,
    firstName:               row.first_name,
    lastName:                row.last_name,
    email:                   row.email,
    phone:                   row.phone,
    status:                  row.status,
    kedCode:                 row.ked_code,
    anneeAcademique:         row.annee_academique,
    approvedAt:              row.approved_at,
    createdAt:               row.created_at,
    hasVoted:                row.has_voted,
    membershipPaymentStatus: row.membership_payment_status,
    membershipPaymentMethod: row.membership_payment_method,
    membershipTransactionId: row.membership_transaction_id,
    membershipProofName:     row.membership_proof_name,
    membershipRecuKey:       row.membership_recu_path,
    membershipSubmittedAt:   row.membership_submitted_at,
    membershipMotifRejet:    row.membership_motif_rejet,
  };
}

// ── Dossiers de codification ───────────────────────────────────────────────────
function housingAppToRow(a) {
  return {
    id:                  a.id,
    user_id:             a.userId,
    ked_code:            a.kedCode         ?? null,
    annee_academique:    a.anneeAcademique,
    payment_method:      a.paymentMethod   ?? null,
    transaction_id:      a.transactionId   ?? null,
    payment_proof_name:  a.paymentProofName ?? null,
    payment_recu_path:   a.paymentRecuKey  ?? null,
    payment_status:      a.paymentStatus   ?? 'pending',
    doc_bac_path:        a.docs?.bac?.fileKey         ?? null,
    doc_bac_name:        a.docs?.bac?.name            ?? null,
    doc_naiss_etud_path: a.docs?.naissEtud?.fileKey   ?? null,
    doc_naiss_etud_name: a.docs?.naissEtud?.name      ?? null,
    doc_naiss_parent_path: a.docs?.naissParent?.fileKey ?? null,
    doc_naiss_parent_name: a.docs?.naissParent?.name    ?? null,
    doc_carte_etud_path: a.docs?.carteEtud?.fileKey   ?? null,
    doc_carte_etud_name: a.docs?.carteEtud?.name      ?? null,
    doc_cni_path:        a.docs?.cni?.fileKey         ?? null,
    doc_cni_name:        a.docs?.cni?.name            ?? null,
    etablissement:       a.etablissement   ?? null,
    niveau:              a.niveau          ?? null,
    numero_carte:        a.numeroCarte     ?? null,
    motivations:         a.motivations     ?? null,
    status:              a.status          ?? 'pending',
    docs_status:         a.docsStatus      ?? 'pending',
    submitted_at:        a.submittedAt     ?? null,
    approved_at:         a.approvedAt      ?? null,
    assigned_building:   a.assignedBuilding ?? null,
    assigned_room:       a.assignedRoom     ?? null,
    motif_rejet:         a.motifRejet       ?? null,
  };
}

function rowToHousingApp(row) {
  return {
    id:               row.id,
    userId:           row.user_id,
    kedCode:          row.ked_code,
    anneeAcademique:  row.annee_academique,
    paymentMethod:    row.payment_method,
    transactionId:    row.transaction_id,
    paymentProofName: row.payment_proof_name,
    paymentRecuKey:   row.payment_recu_path,
    paymentRecuImage: null, // binaire stocké dans IndexedDB, jamais en base SQL
    docs: {
      bac:         { fileKey: row.doc_bac_path,          name: row.doc_bac_name          },
      naissEtud:   { fileKey: row.doc_naiss_etud_path,   name: row.doc_naiss_etud_name   },
      naissParent: { fileKey: row.doc_naiss_parent_path, name: row.doc_naiss_parent_name },
      carteEtud:   { fileKey: row.doc_carte_etud_path,   name: row.doc_carte_etud_name   },
      cni:         { fileKey: row.doc_cni_path,          name: row.doc_cni_name          },
    },
    etablissement:    row.etablissement,
    niveau:           row.niveau,
    numeroCarte:      row.numero_carte,
    motivations:      row.motivations,
    status:           row.status,
    docsStatus:       row.docs_status,
    submittedAt:      row.submitted_at,
    approvedAt:       row.approved_at,
    assignedBuilding: row.assigned_building,
    assignedRoom:     row.assigned_room,
    motifRejet:       row.motif_rejet,
    paymentStatus:    row.payment_status,
  };
}

// ── Demandes de logement ───────────────────────────────────────────────────────
function housingReqToRow(r) {
  return {
    id:               r.id,
    user_id:          r.userId,
    ked_code:         r.kedCode        ?? null,
    annee_academique: r.anneeAcademique,
    building_choice:  r.buildingChoice ?? null,
    requested_at:     r.requestedAt    ?? null,
    building_id:      r.allocation?.buildingId  ?? null,
    apartment_id:     r.allocation?.apartmentId ?? null,
    room_id:          r.allocation?.roomId      ?? null,
    bed_id:           r.allocation?.bedId       ?? null,
    payment_status:   r.paymentStatus  ?? 'unpaid',
    payment_proof:    r.paymentProof   ?? null,
    payment_method:   r.paymentMethod  ?? null,
    transaction_id:   r.transactionId  ?? null,
    recu_path:        r.recuKey        ?? null,
    motif_rejet:      r.motifRejet     ?? null,
  };
}

function rowToHousingReq(row) {
  return {
    id:              row.id,
    userId:          row.user_id,
    kedCode:         row.ked_code,
    anneeAcademique: row.annee_academique,
    buildingChoice:  row.building_choice,
    requestedAt:     row.requested_at,
    allocation: {
      buildingId:  row.building_id,
      apartmentId: row.apartment_id,
      roomId:      row.room_id,
      bedId:       row.bed_id,
    },
    paymentStatus: row.payment_status,
    paymentProof:  row.payment_proof,
    paymentMethod: row.payment_method,
    transactionId: row.transaction_id,
    recuKey:       row.recu_path,
    motifRejet:    row.motif_rejet,
  };
}

// ── Coalitions ────────────────────────────────────────────────────────────────
function coalitionToRow(c) {
  return {
    id:               c.id,
    annee_academique: c.anneeAcademique,
    name:             c.name,
    head_name:        c.headName  ?? null,
    slogan:           c.slogan    ?? null,
    members:          typeof c.members === 'string' ? c.members : JSON.stringify(c.members ?? []),
    status:           c.status    ?? 'pending',
    created_at:       c.createdAt ?? new Date().toISOString(),
  };
}

function rowToCoalition(row) {
  return {
    id:              row.id,
    anneeAcademique: row.annee_academique,
    name:            row.name,
    headName:        row.head_name,
    slogan:          row.slogan,
    members:         row.members,
    status:          row.status,
    createdAt:       row.created_at,
  };
}

// ── Votes (bulletins anonymes) ────────────────────────────────────────────────
function voteToRow(v) {
  return {
    id:               v.id,
    coalition_id:     v.coalitionId,
    annee_academique: v.anneeAcademique,
    voted_at:         v.timestamp ?? new Date().toISOString(),
  };
}

function rowToVote(row) {
  return {
    id:              row.id,
    coalitionId:     row.coalition_id,
    anneeAcademique: row.annee_academique,
    timestamp:       row.voted_at,
  };
}

// ── Trombinoscope ─────────────────────────────────────────────────────────────
function presidentToRow(p) {
  return {
    id:              p.id,
    ordre:           p.ordre,
    nom:             p.nom,
    mandat:          p.mandat          ?? null,
    photo_path:      p.photoUrl        ?? p.photo ?? null,
    badge:           p.badge           ?? null,
    badge_color:     p.badgeColor      ?? null,
    object_position: p.objectPosition  ?? null,
    object_fit:      p.objectFit       ?? null,
    is_permanent:    p.permanent       ?? true,
  };
}

function rowToPresident(row) {
  return {
    id:             row.id,
    ordre:          row.ordre,
    nom:            row.nom,
    mandat:         row.mandat,
    photo:          row.photo_path,
    photoUrl:       null, // URL blob recalculée dynamiquement, jamais persistée
    badge:          row.badge,
    badgeColor:     row.badge_color,
    objectPosition: row.object_position,
    objectFit:      row.object_fit,
    permanent:      row.is_permanent,
  };
}

// ── Configuration + kedCounter ────────────────────────────────────────────────
function configToRow(config, kedCounter) {
  return {
    id:                 1, // ligne unique
    annee_active:       config.anneeActive,
    annees:             config.annees,
    ked_counter:        kedCounter ?? 0,
    election_active:    config.electionActive    ?? false,
    results_published:  config.resultsPublished  ?? false,
    election_start_date: config.electionStartDate ?? null,
    election_end_date:   config.electionEndDate   ?? null,
    housing_schedules:  config.housingSchedules  ?? {},
  };
}

function rowToConfig(row) {
  return {
    anneeActive:       row.annee_active,
    annees:            row.annees            ?? ['2026-2027'],
    electionActive:    row.election_active,
    resultsPublished:  row.results_published,
    electionStartDate: row.election_start_date,
    electionEndDate:   row.election_end_date,
    housingSchedules:  row.housing_schedules ?? {},
  };
}

// ── Voyages caravane (avec champs extra dans metadata JSONB) ─────────────────
function tripToRow(t) {
  return {
    id:          t.id,
    name:        t.feteLabel ?? t.name ?? null,
    destination: t.lieu      ?? null,
    depart_date: t.date      ?? null,
    status:      t.status    ?? 'open',
    metadata: {
      feteId:       t.feteId       ?? null,
      time:         t.time         ?? null,
      price:        t.price        ?? 0,
      buses:        t.buses        ?? [],
      pickupPoints: t.pickupPoints ?? [],
    },
  };
}

function rowToTrip(row) {
  const m = row.metadata ?? {};
  return {
    id:           row.id,
    feteId:       m.feteId       ?? null,
    feteLabel:    row.name,
    date:         row.depart_date,
    time:         m.time         ?? null,
    lieu:         row.destination,
    price:        m.price        ?? 0,
    buses:        m.buses        ?? [],
    pickupPoints: m.pickupPoints ?? [],
    status:       row.status     ?? 'open',
    createdAt:    row.created_at,
  };
}

// ── Inscriptions caravane ─────────────────────────────────────────────────────
function regToRow(r) {
  return {
    id:            r.id,
    trip_id:       r.tripId,
    user_id:       r.userId,
    ked_code:      r.kedCode      ?? null,
    pickup_point:  r.pickupPoint  ?? null,
    payment_method: r.paymentMethod ?? null,
    transaction_id: r.transactionId ?? null,
    proof_name:    r.paymentProof ?? null,
    recu_path:     r.recuKey      ?? null,
    bus_id:        r.busId        ?? null,
    bus_label:     r.busLabel     ?? null,
    seat_number:   r.seatNumber   ?? null,
    registered_at: r.registeredAt ?? null,
    payment_status: r.paymentStatus ?? 'unpaid',
    motif_rejet:   r.motifRejet   ?? null,
  };
}

function rowToReg(row) {
  return {
    id:            row.id,
    tripId:        row.trip_id,
    userId:        row.user_id,
    kedCode:       row.ked_code,
    pickupPoint:   row.pickup_point,
    paymentMethod: row.payment_method,
    transactionId: row.transaction_id,
    paymentProof:  row.proof_name,
    recuKey:       row.recu_path,
    busId:         row.bus_id,
    busLabel:      row.bus_label,
    seatNumber:    row.seat_number,
    registeredAt:  row.registered_at,
    paymentStatus: row.payment_status,
    motifRejet:    row.motif_rejet,
  };
}

// ── Immeubles : nested ↔ flat ──────────────────────────────────────────────────
function flattenBuildings(buildings) {
  const bRows = [], aRows = [], rRows = [], bedRows = [];
  for (const b of buildings) {
    bRows.push({ id: b.id, name: b.name, genre: b.genre ?? null });
    for (const apt of (b.apartments ?? [])) {
      aRows.push({ id: apt.id, building_id: b.id, name: apt.name });
      for (const room of (apt.rooms ?? [])) {
        rRows.push({ id: room.id, apartment_id: apt.id, name: room.name, capacity: room.capacity ?? 2 });
        for (const bed of (room.beds ?? [])) {
          bedRows.push({ id: bed.id, room_id: room.id, label: bed.label, occupant_id: bed.occupantId ?? null });
        }
      }
    }
  }
  return { bRows, aRows, rRows, bedRows };
}

function reconstructBuildings(bRows, aRows, rRows, bedRows) {
  return bRows.map(b => ({
    id:   b.id,
    name: b.name,
    genre: b.genre,
    apartments: aRows
      .filter(a => a.building_id === b.id)
      .map(a => ({
        id:   a.id,
        name: a.name,
        rooms: rRows
          .filter(r => r.apartment_id === a.id)
          .map(r => ({
            id:       r.id,
            name:     r.name,
            capacity: r.capacity,
            beds: bedRows
              .filter(bed => bed.room_id === r.id)
              .map(bed => ({ id: bed.id, label: bed.label, occupantId: bed.occupant_id })),
          })),
      })),
  }));
}

// ═══════════════════════════════════════════════════════════════════════════════
// CHARGEMENT INITIAL DEPUIS SUPABASE
// ═══════════════════════════════════════════════════════════════════════════════
async function loadFromSupabase() {
  // Récupère tous les mots de passe stockés localement (non persistés dans Supabase)
  const localPasswords = {};
  try {
    const raw = localStorage.getItem('aeeck_passwords_v1');
    if (raw) Object.assign(localPasswords, JSON.parse(raw));
  } catch { /* ignore */ }

  // Chargement parallèle de toutes les tables
  const [
    { data: profilesData,    error: e1 },
    { data: housingAppsData, error: e2 },
    { data: housingReqsData, error: e3 },
    { data: coalitionsData,  error: e4 },
    { data: votesData,       error: e5 },
    { data: presidentsData,  error: e6 },
    { data: configData,      error: e7 },
    { data: bData,           error: e8 },
    { data: aData },
    { data: rData },
    { data: bedData },
    { data: tripsData },
    { data: regsData },
  ] = await Promise.all([
    supabase.from('profiles').select('*'),
    supabase.from('housing_applications').select('*'),
    supabase.from('housing_requests').select('*'),
    supabase.from('coalitions').select('*'),
    supabase.from('votes').select('*'),
    supabase.from('presidents').select('*').order('ordre'),
    supabase.from('app_config').select('*').eq('id', 1).maybeSingle(), // maybeSingle évite l'erreur PGRST116 si table vide
    supabase.from('buildings').select('*'),
    supabase.from('apartments').select('*'),
    supabase.from('rooms').select('*'),
    supabase.from('beds').select('*'),
    supabase.from('caravane_trips').select('*'),
    supabase.from('caravane_registrations').select('*'),
  ]);

  // Vérification des tables critiques — si l'une échoue, on bascule en mode offline
  const criticalErrors = [e1, e2, e3].filter(Boolean);
  if (criticalErrors.length) throw new Error(`Supabase : ${criticalErrors[0].message}`);
  // Tables secondaires : erreur loggée mais non bloquante
  [e4, e5, e6, e7, e8].forEach((e, i) => {
    if (e) console.warn(`[AEECK LOAD] Table secondaire [${i}] erreur :`, e.message);
  });

  const users = (profilesData ?? []).map(row =>
    rowToUser(row, localPasswords[row.id] ?? null)
  );

  const buildings = (bData ?? []).length
    ? reconstructBuildings(bData, aData ?? [], rData ?? [], bedData ?? [])
    : BUILDINGS;

  const config     = configData ? rowToConfig(configData)   : INITIAL_APP_CONFIG;
  const kedCounter = configData?.ked_counter ?? 0;

  return {
    users:                 users.length ? users : INITIAL_USERS,
    buildings,
    config,
    kedCounter,
    housingApplications:   (housingAppsData ?? []).map(rowToHousingApp),
    housingRequests:       (housingReqsData  ?? []).map(rowToHousingReq),
    coalitions:            (coalitionsData   ?? []).map(rowToCoalition),
    votes:                 (votesData        ?? []).map(rowToVote),
    presidents:            (presidentsData   ?? []).length
                             ? presidentsData.map(rowToPresident)
                             : INITIAL_PRESIDENTS,
    caravaneTrips:         (tripsData ?? []).length
                             ? tripsData.map(rowToTrip)
                             : INITIAL_CARAVANE_TRIPS,
    caravaneRegistrations: (regsData ?? []).map(rowToReg),
    notifications:         [], // éphémères, jamais persistées
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// SYNCHRONISATION VERS SUPABASE (débouée — appelée après chaque changement)
// ═══════════════════════════════════════════════════════════════════════════════
async function syncToSupabase(state) {
  // Sauvegarde des mots de passe locaux séparément (jamais dans Supabase)
  try {
    const passwords = {};
    state.users.forEach(u => { if (u.password) passwords[u.id] = u.password; });
    localStorage.setItem('aeeck_passwords_v1', JSON.stringify(passwords));
  } catch { /* quota ou mode privé */ }

  const jobs = [];

  // ── Config + kedCounter ────────────────────────────────────────────────────
  jobs.push(
    supabase.from('app_config')
      .upsert(configToRow(state.config, state.kedCounter))
      .then(({ error }) => { if (error) console.error('[Supabase] app_config:', error.message); })
  );

  // ── Profils utilisateurs ───────────────────────────────────────────────────
  const profileRows = state.users.map(userToRow);
  if (profileRows.length) {
    jobs.push(
      supabase.from('profiles')
        .upsert(profileRows, { onConflict: 'id' })
        .then(({ error }) => { if (error) console.error('[Supabase] profiles:', error.message); })
    );
  }

  // ── Dossiers de codification ───────────────────────────────────────────────
  if (state.housingApplications.length) {
    jobs.push(
      supabase.from('housing_applications')
        .upsert(state.housingApplications.map(housingAppToRow))
        .then(({ error }) => { if (error) console.error('[Supabase] housing_applications:', error.message); })
    );
  }

  // ── Demandes de logement ───────────────────────────────────────────────────
  if (state.housingRequests.length) {
    jobs.push(
      supabase.from('housing_requests')
        .upsert(state.housingRequests.map(housingReqToRow))
        .then(({ error }) => { if (error) console.error('[Supabase] housing_requests:', error.message); })
    );
  }

  // ── Coalitions ────────────────────────────────────────────────────────────
  if (state.coalitions.length) {
    jobs.push(
      supabase.from('coalitions')
        .upsert(state.coalitions.map(coalitionToRow))
        .then(({ error }) => { if (error) console.error('[Supabase] coalitions:', error.message); })
    );
  }

  // ── Votes ─────────────────────────────────────────────────────────────────
  if (state.votes.length) {
    jobs.push(
      supabase.from('votes')
        .upsert(state.votes.map(voteToRow))
        .then(({ error }) => { if (error) console.error('[Supabase] votes:', error.message); })
    );
  }

  // ── Trombinoscope ─────────────────────────────────────────────────────────
  jobs.push(
    supabase.from('presidents')
      .upsert(state.presidents.map(presidentToRow))
      .then(({ error }) => { if (error) console.error('[Supabase] presidents:', error.message); })
  );

  // ── Immeubles (structure imbriquée → 4 tables plates) ─────────────────────
  const { bRows, aRows, rRows, bedRows } = flattenBuildings(state.buildings);
  jobs.push(
    Promise.all([
      supabase.from('buildings').upsert(bRows),
      supabase.from('apartments').upsert(aRows),
      supabase.from('rooms').upsert(rRows),
      supabase.from('beds').upsert(bedRows),
    ]).then(results => {
      results.forEach(({ error }, i) => {
        if (error) console.error(`[Supabase] buildings[${i}]:`, error.message);
      });
    })
  );

  // ── Voyages caravane ──────────────────────────────────────────────────────
  if (state.caravaneTrips.length) {
    jobs.push(
      supabase.from('caravane_trips')
        .upsert(state.caravaneTrips.map(tripToRow))
        .then(({ error }) => { if (error) console.error('[Supabase] caravane_trips:', error.message); })
    );
  }

  // ── Inscriptions caravane ─────────────────────────────────────────────────
  if (state.caravaneRegistrations.length) {
    jobs.push(
      supabase.from('caravane_registrations')
        .upsert(state.caravaneRegistrations.map(regToRow))
        .then(({ error }) => { if (error) console.error('[Supabase] caravane_registrations:', error.message); })
    );
  }

  await Promise.all(jobs);
}

// ═══════════════════════════════════════════════════════════════════════════════
// FALLBACK LOCALSTORAGE  (utilisé si Supabase est inaccessible)
// ═══════════════════════════════════════════════════════════════════════════════
const STORAGE_KEY = 'aeeck_state_v13';

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const saved = JSON.parse(raw);

    const ANNEE_TEST = '2027-2028';
    const savedConfig = saved.config ?? {};
    const anneesPropres = [...new Set((savedConfig.annees ?? []).filter(a => a !== ANNEE_TEST))];
    const anneeActivePropre = savedConfig.anneeActive === ANNEE_TEST
      ? (anneesPropres[anneesPropres.length - 1] ?? initialState.config.anneeActive)
      : (savedConfig.anneeActive ?? initialState.config.anneeActive);

    return {
      ...initialState,
      ...saved,
      users:               (saved.users               ?? []).filter(u => !(u.role === 'student' && u.anneeAcademique === ANNEE_TEST)),
      housingApplications: (saved.housingApplications ?? []).filter(a => a.anneeAcademique !== ANNEE_TEST),
      housingRequests:     (saved.housingRequests     ?? []).filter(r => r.anneeAcademique !== ANNEE_TEST),
      coalitions:          (saved.coalitions          ?? []).filter(c => c.anneeAcademique !== ANNEE_TEST),
      votes:               (saved.votes               ?? []).filter(v => v.anneeAcademique !== ANNEE_TEST),
      config: {
        ...initialState.config,
        ...savedConfig,
        annees:      anneesPropres.length > 0 ? anneesPropres : [initialState.config.anneeActive],
        anneeActive: anneeActivePropre,
      },
    };
  } catch {
    return initialState;
  }
}

function saveToLocalStorage(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Quota dépassé ou mode privé — continue sans persistance locale
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONTEXTE
// ═══════════════════════════════════════════════════════════════════════════════
const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, dispatch]       = useReducer(appReducer, initialState);
  const [hydrated, setHydrated] = useState(false);
  const [offline, setOffline]   = useState(false);

  // Reconnexion automatique si le réseau revient après un démarrage offline
  useEffect(() => {
    if (!offline) return;
    const retry = setInterval(async () => {
      try {
        const { error } = await supabase.from('app_config').select('id').eq('id', 1).maybeSingle();
        if (!error) {
          console.log('[AEECK] Reconnexion Supabase détectée — resync en cours…');
          setOffline(false);
          syncToSupabase(state).catch(() => {});
        }
      } catch { /* toujours offline */ }
    }, 30_000); // re-teste toutes les 30s
    return () => clearInterval(retry);
  }, [offline, state]);

  // Verrou anti race-condition : empêche deux syncs de tourner en parallèle
  const syncInProgress = useRef(false);
  // Mémorise le state qui attend d'être synced si une sync était déjà en cours
  const pendingState   = useRef(null);

  // ── Chargement initial ──────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const data = await loadFromSupabase();
        dispatch({ type: 'HYDRATE', payload: data });
        setOffline(false);
        console.log('[AEECK LOAD] Source : Supabase ✓', { users: data.users?.length, config: data.config?.anneeActive });
      } catch (err) {
        console.warn('[AEECK LOAD] Supabase inaccessible → fallback localStorage :', err.message);
        const data = loadFromLocalStorage();
        dispatch({ type: 'HYDRATE', payload: data });
        setOffline(true);
        console.log('[AEECK LOAD] Source : localStorage ⚠', { users: data.users?.length });
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  // ── Synchronisation après chaque changement ─────────────────────────────────
  // Niveau 1 : localStorage immédiat (cache offline toujours à jour)
  // Niveau 2 : Supabase déboucé 800ms + verrou anti-concurrence
  useEffect(() => {
    if (!hydrated) return;

    // Écriture localStorage immédiate — jamais bloquée
    saveToLocalStorage(state);

    const timer = setTimeout(async () => {
      // Pas de sync si on sait qu'on est offline — évite les requêtes inutiles
      if (offline) {
        console.log('[AEECK SYNC] Mode offline — sync Supabase ignorée');
        return;
      }
      if (syncInProgress.current) {
        // Une sync tourne déjà : on mémorise le state courant pour le traiter après
        pendingState.current = state;
        console.log('[AEECK SYNC] Sync déjà en cours — state mis en attente');
        return;
      }

      syncInProgress.current = true;
      console.log('[AEECK SYNC] Début sync Supabase →', new Date().toLocaleTimeString());
      try {
        await syncToSupabase(state);
        console.log('[AEECK SYNC] Sync terminée ✓', new Date().toLocaleTimeString());
      } catch (err) {
        console.warn('[AEECK SYNC] Échec sync Supabase :', err.message);
      } finally {
        syncInProgress.current = false;
        // Si un state était en attente, on le sync maintenant
        if (pendingState.current) {
          const stateToSync = pendingState.current;
          pendingState.current = null;
          console.log('[AEECK SYNC] Traitement du state en attente…');
          syncToSupabase(stateToSync).catch(err =>
            console.warn('[AEECK SYNC] Échec state en attente :', err.message)
          );
        }
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [state, hydrated, offline]);

  // ── Écran de chargement ─────────────────────────────────────────────────────
  if (!hydrated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white dark:bg-slate-950">
        <div className="w-10 h-10 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
        <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
          Connexion à la base de données…
        </p>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ state, dispatch, offline }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé dans <AppProvider>');
  return ctx;
}
