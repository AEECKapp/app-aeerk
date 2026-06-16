import React, { useState } from 'react';
import {
  Moon, Sun, User, Bell, Shield, Globe, ChevronRight,
  Mail, Phone, LogOut, Palette, Info,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Card, { CardHeader } from '../components/ui/Card';
import KedCodeChip from '../components/ui/KedCodeChip';
import { formatDate, ROLE_LABELS } from '../utils/helpers';

// ── Sous-composant ligne de réglage ──────────────────────────────────────────
function SettingRow({ icon: Icon, label, description, children, onClick }) {
  const base = 'flex items-center justify-between py-3.5 px-4 rounded-xl transition-colors';
  const interactive = onClick
    ? 'hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer'
    : '';
  return (
    <div className={`${base} ${interactive}`} onClick={onClick}>
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div className="w-9 h-9 rounded-xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
            <Icon size={17} className="text-gray-500 dark:text-gray-400" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{label}</p>
          {description && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{description}</p>}
        </div>
      </div>
      <div className="flex-shrink-0 ml-3">
        {children ?? (onClick && <ChevronRight size={16} className="text-gray-300 dark:text-gray-600" />)}
      </div>
    </div>
  );
}

// ── Toggle switch ─────────────────────────────────────────────────────────────
function Toggle({ enabled, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none ${
        enabled ? 'bg-emerald-600' : 'bg-gray-200 dark:bg-gray-600'
      }`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
        enabled ? 'translate-x-5' : 'translate-x-0'
      }`} />
    </button>
  );
}

// ── Page Paramètres ───────────────────────────────────────────────────────────
export default function SettingsPage() {
  const { currentUser, logout } = useAuth();
  const { dark, toggle }        = useTheme();

  const [notifEnabled, setNotifEnabled] = useState(true);

  // Pour les rôles admin et electoral, on n'affiche jamais le nom individuel
  const isBureau   = currentUser?.role === 'admin' || currentUser?.role === 'electoral';
  const displayName = isBureau
    ? (currentUser?.role === 'electoral' ? 'Commission Électorale' : 'Administration AEECK')
    : `${currentUser?.firstName ?? ''} ${currentUser?.lastName ?? ''}`.trim();
  const avatarLabel = isBureau
    ? (currentUser?.role === 'electoral' ? 'CE' : 'AE')
    : `${currentUser?.firstName?.[0] ?? ''}${currentUser?.lastName?.[0] ?? ''}`;

  return (
    <div className="space-y-6 animate-fade-in max-w-xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Paramètres</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Personnalisez votre expérience AEECK.</p>
      </div>

      {/* ── Profil ──────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader title="Mon Profil" />

        {/* Avatar + nom */}
        <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-50 dark:border-gray-700">
          <div className={`w-16 h-16 rounded-2xl text-white flex items-center justify-center text-2xl font-black flex-shrink-0 ${
            isBureau ? 'bg-blue-700 dark:bg-blue-800' : 'bg-emerald-600'
          }`}>
            {isBureau ? <Shield size={28} /> : avatarLabel}
          </div>
          <div>
            <p className="font-bold text-gray-900 dark:text-gray-100 text-lg">
              {displayName}
            </p>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              {ROLE_LABELS[currentUser?.role] ?? currentUser?.role}
            </p>
            {!isBureau && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                Membre depuis {formatDate(currentUser?.createdAt)}
              </p>
            )}
          </div>
        </div>

        {/* Code KED */}
        {currentUser?.kedCode && !['ADMIN','ELEC'].includes(currentUser.kedCode) && (
          <div className="mb-4">
            <KedCodeChip code={currentUser.kedCode} variant="light" />
          </div>
        )}

        <div className="space-y-1">
          <SettingRow
            icon={Mail}
            label="Email"
            description={currentUser?.email}
          />
          {!isBureau && (
            <SettingRow
              icon={Phone}
              label="Téléphone"
              description={currentUser?.phone}
            />
          )}
          <SettingRow
            icon={Shield}
            label="Statut du compte"
            description="Approuvé par le Bureau"
          >
            <span className="text-xs bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full font-semibold">
              Actif
            </span>
          </SettingRow>
        </div>
      </Card>

      {/* ── Apparence ───────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader title="Apparence" />
        <div className="space-y-1">
          <SettingRow
            icon={dark ? Moon : Sun}
            label="Mode sombre"
            description={dark ? 'Thème sombre activé' : 'Thème clair activé'}
          >
            <Toggle enabled={dark} onToggle={toggle} />
          </SettingRow>

          {/* Aperçu thème */}
          <div className="mt-3 grid grid-cols-2 gap-2 px-4">
            <button
              onClick={() => !dark || toggle()}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                !dark
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
              }`}
            >
              <div className="w-full h-8 bg-white rounded-lg border border-gray-200 shadow-sm flex items-center px-2 gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <div className="flex-1 h-1.5 bg-gray-100 rounded" />
              </div>
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Clair</p>
              {!dark && <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-white" />
              </div>}
            </button>

            <button
              onClick={() => dark || toggle()}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                dark
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
              }`}
            >
              <div className="w-full h-8 bg-gray-900 rounded-lg border border-gray-700 shadow-sm flex items-center px-2 gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                <div className="flex-1 h-1.5 bg-gray-700 rounded" />
              </div>
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Sombre</p>
              {dark && <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-white" />
              </div>}
            </button>
          </div>
        </div>
      </Card>

      {/* ── Notifications ───────────────────────────────────────────────────── */}
      <Card>
        <CardHeader title="Notifications" />
        <div className="space-y-1">
          <SettingRow
            icon={Bell}
            label="Notifications in-app"
            description="Alertes logement, vote, caravane"
          >
            <Toggle enabled={notifEnabled} onToggle={() => setNotifEnabled(v => !v)} />
          </SettingRow>
        </div>
      </Card>

      {/* ── Langue ──────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader title="Langue & Région" />
        <SettingRow icon={Globe} label="Langue de l'interface" description="Français (Sénégal)">
          <span className="text-xs text-gray-400 dark:text-gray-500 font-medium">🇸🇳 FR</span>
        </SettingRow>
      </Card>

      {/* ── À propos ────────────────────────────────────────────────────────── */}
      <Card>
        <CardHeader title="À propos" />
        <SettingRow icon={Info} label="Version de l'application" description="AEECK Portail v2.0 · 2026">
          <span className="text-xs bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full font-mono">
            v2.0
          </span>
        </SettingRow>
      </Card>

      {/* ── Déconnexion ─────────────────────────────────────────────────────── */}
      <button
        onClick={logout}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 font-semibold hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
      >
        <LogOut size={16} /> Se déconnecter
      </button>

      <p className="text-center text-xs text-gray-300 dark:text-gray-600 pb-4">
        AEECK — Commune de Kédougou · Sénégal
      </p>
    </div>
  );
}
