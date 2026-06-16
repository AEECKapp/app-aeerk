import React, { useState } from 'react';
import { Copy, CheckCircle } from 'lucide-react';
import clsx from 'clsx';

/**
 * Composant réutilisable d'affichage du code KED avec bouton Copier.
 * Variantes : 'dark' (sur fond émeraude), 'light' (sur fond blanc), 'inline' (en ligne)
 */
export default function KedCodeChip({ code, variant = 'light', className }) {
  const [copied, setCopied] = useState(false);

  if (!code) return null;

  function handleCopy(e) {
    e.stopPropagation();
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  // ── Variante inline (petite pastille, ex: dans les tableaux admin) ─────────
  if (variant === 'inline') {
    return (
      <button
        onClick={handleCopy}
        title={copied ? 'Copié !' : 'Cliquer pour copier'}
        className={clsx(
          'inline-flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-1 rounded-lg',
          'bg-emerald-50 text-emerald-700 border border-emerald-200',
          'hover:bg-emerald-100 active:scale-95 transition-all',
          className
        )}
      >
        {code}
        {copied
          ? <CheckCircle size={11} className="text-emerald-500" />
          : <Copy size={11} className="text-emerald-400" />
        }
      </button>
    );
  }

  // ── Variante dark (sur fond émeraude, dans ProfileCard) ───────────────────
  if (variant === 'dark') {
    return (
      <button
        onClick={handleCopy}
        className={clsx(
          'w-full bg-white/10 hover:bg-white/20 border border-white/20 rounded-2xl px-4 py-3',
          'flex items-center justify-between transition-colors group',
          className
        )}
      >
        <div className="text-left">
          <p className="text-emerald-200 text-xs mb-0.5">Mon Code Unique AEECK</p>
          <p className="text-white font-black text-2xl tracking-widest font-mono leading-tight">
            {code}
          </p>
          <p className="text-emerald-300 text-xs mt-1">
            {copied ? '✓ Copié dans le presse-papiers !' : 'Utilisez ce code pour vos paiements'}
          </p>
        </div>
        <div className={clsx(
          'flex flex-col items-center gap-1 flex-shrink-0 ml-3 rounded-xl px-3 py-2',
          'bg-white/10 group-hover:bg-white/20 transition-colors'
        )}>
          {copied
            ? <CheckCircle size={20} className="text-emerald-300" />
            : <Copy size={18} className="text-emerald-300" />
          }
          <span className="text-[10px] text-emerald-300 font-medium">
            {copied ? 'Copié' : 'Copier'}
          </span>
        </div>
      </button>
    );
  }

  // ── Variante light (sur fond blanc) ──────────────────────────────────────
  return (
    <div className={clsx('flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3', className)}>
      <div>
        <p className="text-xs text-emerald-600 mb-0.5">Code Unique AEECK</p>
        <p className="font-black font-mono text-xl text-emerald-900 tracking-widest">{code}</p>
      </div>
      <button
        onClick={handleCopy}
        className="flex flex-col items-center gap-0.5 bg-white border border-emerald-200 rounded-xl px-3 py-2 hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all group"
      >
        {copied
          ? <CheckCircle size={16} className="text-emerald-600 group-hover:text-white" />
          : <Copy size={16} className="text-emerald-600 group-hover:text-white" />
        }
        <span className="text-[10px] font-semibold text-emerald-700 group-hover:text-white">
          {copied ? 'Copié !' : 'Copier'}
        </span>
      </button>
    </div>
  );
}
