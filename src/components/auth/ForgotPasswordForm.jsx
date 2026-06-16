import React, { useState } from 'react';
import { Mail, ArrowLeft, Send, KeyRound } from 'lucide-react';
import { sanitize, isValidEmail } from '../../utils/security';

export default function ForgotPasswordForm({ onBack }) {
  const [email, setEmail]   = useState('');
  const [sent, setSent]     = useState(false);
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const safeEmail = sanitize(email).toLowerCase();

    if (!isValidEmail(safeEmail)) {
      setError('Veuillez saisir une adresse email valide.');
      return;
    }

    setLoading(true);

    // Simulation d'un délai réseau (500ms)
    // En production, remplacer par un appel API réel.
    // On affiche le même message que l'email existe ou non (sécurité : évite
    // de révéler quels emails sont enregistrés dans le système).
    setTimeout(() => {
      setLoading(false);
      setSent(true);
    }, 500);
  }

  // ── Écran de confirmation ───────────────────────────────────────────────────
  if (sent) {
    return (
      <div className="space-y-5 text-center">
        <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
          <Mail className="text-green-600" size={30} />
        </div>

        <div>
          <p className="font-black text-gray-900 text-base mb-1">Email envoyé !</p>
          <p className="text-sm text-gray-500 leading-relaxed">
            Si un compte correspond à <strong className="text-gray-700">{sanitize(email).toLowerCase()}</strong>,
            vous recevrez un lien de réinitialisation sous quelques minutes.
          </p>
        </div>

        <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-700 rounded-xl text-sm text-center font-medium">
          📩 Un email contenant un lien de réinitialisation sécurisé a été envoyé à l'adresse indiquée.
          Pensez à vérifier vos spams.
        </div>

        <button
          type="button"
          onClick={onBack}
          className="flex items-center justify-center gap-2 w-full py-2.5 text-sm text-gray-600
                     hover:text-gray-900 border border-gray-200 hover:border-gray-300
                     rounded-xl transition-all font-medium"
        >
          <ArrowLeft size={15} /> Retour à la connexion
        </button>
      </div>
    );
  }

  // ── Formulaire de saisie ────────────────────────────────────────────────────
  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      <div className="text-center pb-1">
        <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-3">
          <Mail className="text-blue-600" size={26} />
        </div>
        <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">
          Saisissez l'email associé à votre compte. Vous recevrez un lien pour réinitialiser votre mot de passe.
        </p>
      </div>

      {/* Rappel code KED */}
      <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
        <KeyRound size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-amber-800 leading-relaxed">
          <strong>Déjà connecté(e) une première fois ?</strong><br />
          Votre mot de passe est désormais votre <strong>Code Unique KED</strong>
          {' '}(format <code className="bg-amber-100 rounded px-1">KED-26-XXX</code>).
          Il vous a été affiché lors de votre première connexion.
        </p>
      </div>

      {/* Champ email */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          Adresse email
        </label>
        <input
          type="email"
          className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50
                     text-sm text-gray-900 placeholder-gray-400
                     focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                     transition-all"
          placeholder="votre@email.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </div>

      {/* Erreur */}
      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      {/* Bouton envoyer */}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60
                   text-white font-semibold rounded-lg transition-all flex items-center
                   justify-center gap-2 text-sm"
      >
        {loading ? (
          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          <Send size={15} />
        )}
        {loading ? 'Envoi en cours…' : 'Envoyer le lien de réinitialisation'}
      </button>

      {/* Retour */}
      <button
        type="button"
        onClick={onBack}
        className="flex items-center justify-center gap-2 w-full py-2 text-sm text-gray-500
                   hover:text-gray-800 transition-colors"
      >
        <ArrowLeft size={14} /> Retour à la connexion
      </button>

    </form>
  );
}
