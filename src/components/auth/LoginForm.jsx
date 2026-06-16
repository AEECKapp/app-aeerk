import React, { useState } from 'react';
import { LogIn, Eye, EyeOff, Info, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';
import Input  from '../ui/Input';

export default function LoginForm({ onRegister }) {
  const { login, authError, setAuthError } = useAuth();
  const [email,           setEmail]          = useState('');
  const [password,        setPassword]        = useState('');
  const [showPwd,         setShowPwd]         = useState(false);
  const [showHelpMessage, setShowHelpMessage] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    setAuthError('');
    login(email, password);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      {/* ── Email ──────────────────────────────────────────────── */}
      <Input
        label="Email"
        type="email"
        placeholder="votre@email.com"
        value={email}
        onChange={e => setEmail(e.target.value)}
        autoComplete="email"
        required
      />

      {/* ── Mot de passe ───────────────────────────────────────── */}
      <div className="relative">
        <Input
          label="Mot de passe"
          type={showPwd ? 'text' : 'password'}
          placeholder="••••••••"
          value={password}
          onChange={e => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        <button
          type="button"
          onClick={() => setShowPwd(v => !v)}
          className="absolute right-3 top-8 text-gray-400 hover:text-gray-600 transition-colors"
          aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        >
          {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>

      {/* ── Message d'erreur de connexion ──────────────────────── */}
      {authError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
          {authError}
        </p>
      )}

      {/* ── Bouton Se connecter — jaune-or AEECK ───────────────── */}
      <Button type="submit" variant="gold" size="lg" className="w-full">
        <LogIn size={18} />
        Se connecter
      </Button>

      {/* ── Mot de passe oublié ────────────────────────────────── */}
      <div className="text-center -mt-1">
        <button
          type="button"
          onClick={() => setShowHelpMessage(v => !v)}
          className="text-xs text-gray-400 hover:text-amber-600 transition-colors underline-offset-2 hover:underline"
        >
          Mot de passe oublié ?
        </button>
      </div>

      {/* ── Message d'aide contextuel ──────────────────────────── */}
      {showHelpMessage && (
        <div className="mt-1 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl
                        flex items-start gap-3 animate-fade-in">
          <Info size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-900 leading-snug">
              Veuillez vous rapprocher de la Commission Électorale pour récupérer votre mot de passe.
            </p>
            <p className="text-xs text-amber-700 mt-1.5 leading-relaxed">
              Pour des raisons de sécurité, votre mot de passe actuel correspond à votre
              Code Unique AEECK{' '}
              <code className="bg-amber-500/15 rounded px-1 font-mono">KED-26-XXX</code>.
              Si vous l'avez oublié ou perdu, un administrateur du Bureau peut vous le
              fournir instantanément après vérification de votre identité.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowHelpMessage(false)}
            aria-label="Fermer"
            className="flex-shrink-0 text-amber-400 hover:text-amber-700 transition-colors"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* ── Séparateur ─────────────────────────────────────────── */}
      <div className="relative my-2">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-100" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-white px-3 text-xs text-gray-400">ou</span>
        </div>
      </div>

      {/* ── Créer un compte ────────────────────────────────────── */}
      <button
        type="button"
        onClick={onRegister}
        className="w-full py-2.5 border-2 border-dashed border-gray-200 rounded-xl
                   text-sm text-gray-600
                   hover:border-[#2A52BE] hover:text-[#2A52BE]
                   transition-colors duration-150"
      >
        Première fois ?{' '}
        <span className="font-semibold">Créer un compte</span>
      </button>

      {/* ── Comptes de démonstration ────────────────────────────── */}
      <div className="rounded-xl overflow-hidden border border-[#F4E24A]/40">
        <div className="flex h-0.5">
          <div className="flex-1 bg-[#F4E24A]" />
          <div className="flex-1 bg-[#2A52BE]" />
          <div className="flex-1 bg-[#38A344]" />
        </div>
        <div className="bg-[#F4E24A]/8 p-3 text-xs text-gray-700 space-y-1">
          <p className="font-bold text-gray-900 mb-1.5">Comptes de démonstration</p>
          <p>
            <span className="font-medium text-[#2A52BE]">Étudiant :</span>{' '}
            <strong>etudiant@aeeck.sn</strong> / <strong>etudiant123</strong>
          </p>
          <p>
            <span className="font-medium text-[#2A52BE]">Admin :</span>{' '}
            <strong>admin@aeeck.sn</strong> / <strong>admin123</strong>
          </p>
          <p>
            <span className="font-medium text-[#2A52BE]">Élections :</span>{' '}
            <strong>election@aeeck.sn</strong> / <strong>elec123</strong>
          </p>
        </div>
      </div>

    </form>
  );
}
