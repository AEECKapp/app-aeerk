import React from 'react';
import clsx from 'clsx';

const base =
  'inline-flex items-center justify-center gap-2 font-semibold text-sm rounded-xl ' +
  'transition-all duration-150 active:scale-95 ' +
  'disabled:opacity-50 disabled:cursor-not-allowed ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800';

const variants = {
  // ── Vert AEECK (action principale générique) ────────────────────
  primary:
    'bg-emerald-600 text-white hover:bg-emerald-700 ' +
    'focus-visible:ring-emerald-500 shadow-sm',

  // ── Jaune-or AEECK (connexion, soumission clé) ──────────────────
  gold:
    'bg-[#F4E24A] text-[#121214] font-bold hover:bg-yellow-300 ' +
    'focus-visible:ring-yellow-400 shadow-[0_2px_16px_rgba(244,226,74,0.35)]',

  // ── Bleu royal AEECK (info, navigation) ────────────────────────
  blue:
    'bg-[#2A52BE] text-white hover:bg-blue-600 ' +
    'focus-visible:ring-blue-400 shadow-sm',

  // ── Ambre / or Tailwind (cotisation, secondaire) ────────────────
  secondary:
    'bg-gold-500 text-white hover:bg-gold-600 ' +
    'focus-visible:ring-gold-400 shadow-sm',

  // ── Contour vert (action moins prioritaire) ─────────────────────
  outline:
    'border-2 border-emerald-600 text-emerald-700 hover:bg-emerald-50 ' +
    'focus-visible:ring-emerald-400 ' +
    'dark:border-emerald-500 dark:text-emerald-400 dark:hover:bg-emerald-900/30',

  // ── Fantôme (icône, secondaire discret) ─────────────────────────
  ghost:
    'text-gray-600 hover:bg-gray-100 focus-visible:ring-gray-400 ' +
    'dark:text-gray-300 dark:hover:bg-gray-700',

  // ── Rouge (action destructive) ───────────────────────────────────
  danger:
    'bg-red-500 text-white hover:bg-red-600 focus-visible:ring-red-400 shadow-sm',
};

const sizes = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-5 py-2.5',
  lg: 'px-6 py-3 text-base',
};

export default function Button({
  children,
  variant = 'primary',
  size    = 'md',
  className,
  ...props
}) {
  return (
    <button
      className={clsx(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </button>
  );
}
