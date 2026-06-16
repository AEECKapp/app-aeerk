import React, { useState } from 'react';
import { Send, GraduationCap, CreditCard, Building2, FileText, CheckCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';

const NIVEAUX = [
  'Licence 1', 'Licence 2', 'Licence 3',
  'Master 1', 'Master 2',
  'Doctorat', 'BTS / DUT', 'Autre',
];

const ETABLISSEMENTS = [
  'UCAD (Université Cheikh Anta Diop)',
  'UGB (Université Gaston Berger)',
  'UASZ (Université Assane Seck de Ziguinchor)',
  'ISEP Dakar',
  'ESP (École Supérieure Polytechnique)',
  'Université de Thiès',
  'Autre établissement',
];

export default function HousingRequestForm({ open, onClose }) {
  const { currentUser } = useAuth();
  const { dispatch } = useApp();

  const [form, setForm] = useState({
    etablissement: '', niveau: '', numeroCarte: '', motivations: '',
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  function validate() {
    const errs = {};
    if (!form.etablissement) errs.etablissement = 'Établissement requis';
    if (!form.niveau)        errs.niveau        = 'Niveau requis';
    if (!form.numeroCarte.trim()) errs.numeroCarte = 'Numéro de carte requis';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    dispatch({
      type: 'SUBMIT_HOUSING_APPLICATION',
      payload: { userId: currentUser.id, ...form },
    });
    setSuccess(true);
  }

  function handleClose() {
    setForm({ etablissement: '', niveau: '', numeroCarte: '', motivations: '' });
    setErrors({});
    setSuccess(false);
    onClose();
  }

  return (
    <Modal open={open} onClose={handleClose} title="Demande de logement" size="md">
      {success ? (
        /* ── Succès ─────────────────────────────────────────────────────── */
        <div className="flex flex-col items-center text-center gap-4 py-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
            <CheckCircle className="text-emerald-600" size={36} />
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900 dark:text-gray-100">Demande soumise !</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 max-w-xs">
              Votre dossier est en attente de validation par le Bureau.
              Vous serez notifié dès qu'une décision sera prise.
            </p>
          </div>
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-xl px-4 py-2 text-xs text-yellow-800 dark:text-yellow-300">
            Statut : <strong>En attente de validation</strong>
          </div>
          <Button onClick={handleClose} variant="outline" size="sm">Fermer</Button>
        </div>
      ) : (
        /* ── Formulaire ─────────────────────────────────────────────────── */
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Remplissez ce formulaire pour soumettre votre demande de logement à l'AEECK.
            Le Bureau examinera votre dossier et vous assignera une chambre.
          </p>

          {/* Établissement */}
          <div>
            <label className="label">
              <Building2 size={13} className="inline mr-1" />Établissement d'enseignement
            </label>
            <select
              className="input-field"
              value={form.etablissement}
              onChange={set('etablissement')}
            >
              <option value="">— Sélectionner —</option>
              {ETABLISSEMENTS.map(e => <option key={e} value={e}>{e}</option>)}
            </select>
            {errors.etablissement && <p className="mt-1 text-xs text-red-500">{errors.etablissement}</p>}
          </div>

          {/* Niveau */}
          <div>
            <label className="label">
              <GraduationCap size={13} className="inline mr-1" />Niveau d'étude
            </label>
            <select
              className="input-field"
              value={form.niveau}
              onChange={set('niveau')}
            >
              <option value="">— Sélectionner —</option>
              {NIVEAUX.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            {errors.niveau && <p className="mt-1 text-xs text-red-500">{errors.niveau}</p>}
          </div>

          {/* Numéro carte */}
          <div>
            <label className="label">
              <CreditCard size={13} className="inline mr-1" />Numéro de carte étudiant
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="Ex : 2024-12345"
              value={form.numeroCarte}
              onChange={set('numeroCarte')}
            />
            {errors.numeroCarte && <p className="mt-1 text-xs text-red-500">{errors.numeroCarte}</p>}
          </div>

          {/* Motivations */}
          <div>
            <label className="label">
              <FileText size={13} className="inline mr-1" />Motivations / Critères spécifiques
              <span className="text-gray-400 font-normal ml-1">(optionnel)</span>
            </label>
            <textarea
              className="input-field resize-none h-24"
              placeholder="Expliquez votre situation, vos besoins particuliers, critères de logement…"
              value={form.motivations}
              onChange={set('motivations')}
            />
          </div>

          {/* Code KED en rappel */}
          <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-xl px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle size={13} />
            Demande liée à votre code : <strong className="font-mono">{currentUser?.kedCode}</strong>
          </div>

          <div className="flex gap-3 pt-1">
            <Button type="button" variant="ghost" className="flex-1" onClick={handleClose}>
              Annuler
            </Button>
            <Button type="submit" className="flex-1">
              <Send size={15} /> Soumettre la demande
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
