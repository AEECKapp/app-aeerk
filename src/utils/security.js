// ─── Utilitaires de sécurité AEECK ───────────────────────────────────────────

/**
 * Supprime toutes les balises HTML d'une chaîne pour prévenir les injections XSS.
 * À appliquer sur TOUT input utilisateur avant persistence dans le state.
 */
export function sanitize(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/<[^>]*>/g, '')   // supprime les balises HTML
    .replace(/javascript:/gi, '') // supprime les protocoles dangereux
    .replace(/on\w+\s*=/gi, '')   // supprime les gestionnaires d'événements inline
    .trim();
}

/**
 * Valide un email avec une regex stricte.
 */
export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email ?? ''));
}

/**
 * Valide un numéro de téléphone sénégalais (formats Wave, Orange Money…).
 * Accepte +221 XX XXX XX XX ou 07X, 06X, 07X…
 */
export function isValidPhone(phone) {
  return /^(\+221\s?)?[0-9\s\-]{8,15}$/.test(String(phone ?? ''));
}

/**
 * Vérifie qu'un rôle est autorisé à accéder à une page donnée.
 * Retourne true si l'accès est autorisé.
 */
const ROLE_PAGES = {
  admin:     ['dashboard', 'applications', 'housing-admin', 'payments', 'housing-config',
              'caravane-admin', 'patrimoine', 'histoire', 'settings'],
  electoral: ['election-admin', 'histoire', 'settings'],
  student:   ['dashboard', 'housing', 'vote', 'caravane', 'histoire', 'settings'],
};

export function canAccess(role, page) {
  const allowed = ROLE_PAGES[role] ?? [];
  return allowed.includes(page);
}
