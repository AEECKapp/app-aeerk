/**
 * AEECK_DB — Couche de persistance IndexedDB pour les fichiers binaires (base64).
 *
 * Architecture hybride :
 *   - localStorage  → métadonnées légères (profils, config, statuts)  < 1 Mo
 *   - IndexedDB     → fichiers binaires (reçus, pièces justificatives) illimité
 *
 * Chaque fichier est identifié par une clé unique :
 *   "file_{userId}_{timestamp}_{champ}"
 *   ex : "file_abc123_1718000000_bac"
 */

import { openDB } from 'idb';

// ── Configuration ─────────────────────────────────────────────────────────────
const DB_NAME    = 'AEECK_DB';
const DB_VERSION = 1;
const STORE_FILES    = 'files';    // binaires (base64 images/PDF)
const STORE_STUDENTS = 'students'; // snapshot complet étudiant (optionnel)

// ── Singleton de connexion ────────────────────────────────────────────────────
let _db = null;

async function getDB() {
  if (_db) return _db;
  _db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES);
      }
      if (!db.objectStoreNames.contains(STORE_STUDENTS)) {
        db.createObjectStore(STORE_STUDENTS, { keyPath: 'id' });
      }
    },
  });
  return _db;
}

// ─────────────────────────────────────────────────────────────────────────────
// API FICHIERS
// Utilisé pour stocker reçus de paiement et pièces justificatives en base64.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Génère une clé unique pour un fichier.
 * @param {string} userId  - ID de l'étudiant
 * @param {string} champ   - ex: 'bac', 'paymentRecu', 'cni'
 */
export function makeFileKey(userId, champ) {
  return `file_${userId}_${Date.now()}_${champ}`;
}

/**
 * Sauvegarde un fichier (base64 string) dans IndexedDB.
 * @param {string} key    - Clé unique (issue de makeFileKey)
 * @param {string} data   - Contenu base64 (ex: "data:image/png;base64,...")
 */
export async function saveFile(key, data) {
  const db = await getDB();
  await db.put(STORE_FILES, data, key);
}

/**
 * Récupère un fichier par sa clé.
 * @param {string|null} key
 * @returns {Promise<string|null>} base64 ou null si absent
 */
export async function getFile(key) {
  if (!key) return null;
  const db = await getDB();
  return (await db.get(STORE_FILES, key)) ?? null;
}

/**
 * Supprime un fichier par sa clé.
 */
export async function deleteFile(key) {
  if (!key) return;
  const db = await getDB();
  await db.delete(STORE_FILES, key);
}

/**
 * Supprime tous les fichiers dont la clé commence par un préfixe.
 * Utile pour nettoyer tous les fichiers d'un étudiant ou d'un dossier.
 * @param {string} prefix - ex: "file_abc123"
 */
export async function deleteFilesByPrefix(prefix) {
  const db   = await getDB();
  const tx   = db.transaction(STORE_FILES, 'readwrite');
  const keys = await tx.store.getAllKeys();
  await Promise.all(
    keys
      .filter(k => String(k).startsWith(prefix))
      .map(k => tx.store.delete(k))
  );
  await tx.done;
}

// ─────────────────────────────────────────────────────────────────────────────
// API ÉTUDIANTS (snapshot complet — optionnel, pour consultation hors-ligne)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sauvegarde ou met à jour un étudiant complet dans IndexedDB.
 * @param {Object} studentData - Objet étudiant avec au moins un champ `id`
 */
export async function saveStudent(studentData) {
  const db = await getDB();
  await db.put(STORE_STUDENTS, studentData);
}

/**
 * Récupère un étudiant par son ID.
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
export async function getStudent(id) {
  const db = await getDB();
  return (await db.get(STORE_STUDENTS, id)) ?? null;
}

/**
 * Récupère tous les étudiants.
 * @returns {Promise<Object[]>}
 */
export async function getAllStudents() {
  const db = await getDB();
  return db.getAll(STORE_STUDENTS);
}

/**
 * Supprime un étudiant par son ID.
 */
export async function deleteStudent(id) {
  const db = await getDB();
  await db.delete(STORE_STUDENTS, id);
}

/**
 * Supprime tous les étudiants (utilisé lors d'une purge complète).
 */
export async function clearAllStudents() {
  const db = await getDB();
  await db.clear(STORE_STUDENTS);
}

/**
 * Vide complètement la base IndexedDB (purge totale).
 * À appeler en même temps que PURGE_ALL dans AppContext.
 */
export async function purgeDatabase() {
  const db = await getDB();
  await Promise.all([
    db.clear(STORE_FILES),
    db.clear(STORE_STUDENTS),
  ]);
}
