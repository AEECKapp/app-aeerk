import React, { createContext, useContext, useState } from 'react';
import { useApp } from './AppContext';
import { uid } from '../utils/helpers';
import { sanitize, isValidEmail } from '../utils/security';

// ─── Constantes de sécurité ───────────────────────────────────────────────────
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS   = 15 * 60 * 1000; // 15 min
const RATE_KEY     = 'aeeck_login_attempts';

// ── Helpers rate limiting (localStorage) ─────────────────────────────────────
function getAttempts(email) {
  try {
    const raw = localStorage.getItem(RATE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[email] ?? { count: 0, lockedUntil: null };
  } catch { return { count: 0, lockedUntil: null }; }
}

function setAttempts(email, data) {
  try {
    const raw = localStorage.getItem(RATE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[email] = data;
    localStorage.setItem(RATE_KEY, JSON.stringify(map));
  } catch {}
}

function clearAttempts(email) {
  try {
    const raw = localStorage.getItem(RATE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    delete map[email];
    localStorage.setItem(RATE_KEY, JSON.stringify(map));
  } catch {}
}

function isLocked(email) {
  const { count, lockedUntil } = getAttempts(email);
  if (lockedUntil && Date.now() < lockedUntil) return true;
  if (lockedUntil && Date.now() >= lockedUntil) clearAttempts(email);
  return count >= MAX_ATTEMPTS;
}

function recordFailure(email) {
  const rec   = getAttempts(email);
  const count = (rec.count ?? 0) + 1;
  setAttempts(email, {
    count,
    lockedUntil: count >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : null,
  });
  return count;
}

function remainingLockout(email) {
  const { lockedUntil } = getAttempts(email);
  if (!lockedUntil) return 0;
  return Math.max(0, Math.ceil((lockedUntil - Date.now()) / 60000));
}

// ─── Contexte Auth ────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { state, dispatch } = useApp();

  const [currentUser,   setCurrentUser]   = useState(null);
  const [authError,     setAuthError]     = useState('');

  // Contient le code KED après une première connexion avec mot de passe personnel.
  // Déclenche l'affichage du modal de bienvenue. Remis à null après fermeture.
  const [firstLoginKed, setFirstLoginKed] = useState(null);

  // ── login() ───────────────────────────────────────────────────────────────
  // Trois cas d'authentification :
  //
  //   Cas A — Connexions courantes (post-migration)
  //     L'étudiant saisit son Code KED comme mot de passe.
  //     Condition : password === user.kedCode
  //
  //   Cas B — Première connexion (avant migration)
  //     L'étudiant saisit son mot de passe personnel créé à l'inscription.
  //     Condition : user.kedCode existe + password === user.password
  //                 + user.password !== user.kedCode (migration pas encore faite)
  //     Effet : migration automatique — user.password ← user.kedCode
  //             Modal de bienvenue affiché avec le Code KED.
  //
  //   Cas Direct — Comptes non-étudiant (admin, electoral)
  //     Pas de kedCode pertinent — authentification par mot de passe fixe.
  //
  function login(email, password) {
    setAuthError('');
    const safeEmail = sanitize(email).toLowerCase();

    // ── Verrou anti-brute-force ───────────────────────────────────────────
    if (isLocked(safeEmail)) {
      const mins = remainingLockout(safeEmail);
      setAuthError(
        mins > 0
          ? `Compte temporairement bloqué. Réessayez dans ${mins} minute(s).`
          : 'Trop de tentatives échouées. Veuillez patienter.'
      );
      return false;
    }

    // ── Recherche de l'utilisateur par email ──────────────────────────────
    const user = state.users.find(u => u.email === safeEmail);

    if (!user) {
      const count     = recordFailure(safeEmail);
      const remaining = MAX_ATTEMPTS - count;
      setAuthError(
        remaining > 0
          ? `Identifiants incorrects. ${remaining} tentative(s) restante(s) avant blocage.`
          : 'Compte bloqué 15 minutes suite à trop de tentatives.'
      );
      return false;
    }

    // ── Statut du dossier ─────────────────────────────────────────────────
    if (user.status === 'pending') {
      setAuthError('Votre dossier est en attente de validation par le Bureau AEECK.');
      return false;
    }
    if (user.status === 'rejected') {
      setAuthError('Votre dossier a été rejeté. Contactez le Bureau AEECK.');
      return false;
    }

    // ── Détermination du cas d'authentification ───────────────────────────
    const isStudent = user.role === 'student';

    // Cas A : le mot de passe saisi est le code KED officiel
    const matchKed = isStudent && !!user.kedCode && password === user.kedCode;

    // Cas B : mot de passe personnel + dossier approuvé (kedCode présent)
    //         ET migration pas encore effectuée (password ≠ kedCode)
    const matchPersonal =
      isStudent &&
      !!user.kedCode &&
      password === user.password &&
      user.password !== user.kedCode;

    // Cas Direct : comptes admin/electoral — authentification classique
    const matchDirect = !isStudent && password === user.password;

    if (!matchKed && !matchPersonal && !matchDirect) {
      const count     = recordFailure(safeEmail);
      const remaining = MAX_ATTEMPTS - count;
      setAuthError(
        remaining > 0
          ? `Mot de passe incorrect. ${remaining} tentative(s) restante(s).`
          : 'Compte bloqué 15 minutes suite à trop de tentatives.'
      );
      return false;
    }

    // ── Connexion réussie ─────────────────────────────────────────────────
    clearAttempts(safeEmail);

    // Cas B — migration : remplace le mot de passe perso par le Code KED
    if (matchPersonal) {
      dispatch({ type: 'MIGRATE_TO_KED_PASSWORD', payload: user.id });
      // Signal pour afficher le modal de bienvenue
      setFirstLoginKed(user.kedCode);
    }

    setCurrentUser(user);
    return true;
  }

  // ── register() ────────────────────────────────────────────────────────────
  function register({ firstName, lastName, phone, email, password, justificatifName, justificatifUrl }) {
    setAuthError('');

    const safeFirst  = sanitize(firstName);
    const safeLast   = sanitize(lastName);
    const safePhone  = sanitize(phone);
    const safeEmail  = sanitize(email).toLowerCase();
    const safeJustif = sanitize(justificatifName);

    if (!safeFirst || !safeLast)  { setAuthError('Prénom et nom requis.'); return false; }
    if (!isValidEmail(safeEmail)) { setAuthError('Adresse email invalide.'); return false; }
    if (password.length < 6)      { setAuthError('Le mot de passe doit contenir au moins 6 caractères.'); return false; }

    const exists = state.users.find(u => u.email === safeEmail);
    if (exists) { setAuthError('Un compte avec cet email existe déjà.'); return false; }

    const newUser = {
      id:               uid(),
      role:             'student',
      firstName:        safeFirst,
      lastName:         safeLast,
      phone:            safePhone,
      email:            safeEmail,
      password,
      justificatifName: safeJustif,
      justificatifUrl:  justificatifUrl ?? null,
      kedCode:          null,
      status:           'pending',
      hasVoted:         false,
      createdAt:        new Date().toISOString(),
    };

    dispatch({ type: 'ADD_USER', payload: newUser });
    dispatch({
      type: 'ADD_NOTIFICATION',
      payload: { message: `Nouvelle inscription : ${safeFirst} ${safeLast}`, type: 'info' },
    });
    return true;
  }

  // ── logout() ──────────────────────────────────────────────────────────────
  function logout() {
    setCurrentUser(null);
    setAuthError('');
    setFirstLoginKed(null);
  }

  // ── refreshCurrentUser() ──────────────────────────────────────────────────
  function refreshCurrentUser() {
    if (!currentUser) return;
    const updated = state.users.find(u => u.id === currentUser.id);
    if (updated) setCurrentUser(updated);
  }

  // ── clearFirstLogin() ─────────────────────────────────────────────────────
  // Appelé par le modal de bienvenue après que l'étudiant ait pris note du code.
  function clearFirstLogin() {
    setFirstLoginKed(null);
  }

  return (
    <AuthContext.Provider value={{
      currentUser,
      login,
      register,
      logout,
      authError,
      setAuthError,
      refreshCurrentUser,
      firstLoginKed,
      clearFirstLogin,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
