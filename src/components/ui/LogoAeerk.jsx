/**
 * LogoAeerk — Composant logo officiel AEECK
 *
 * ═══════════════════════════════════════════════════════════════
 *  UTILISATION AVEC VOTRE IMAGE RÉELLE
 * ═══════════════════════════════════════════════════════════════
 *  1. Placez votre fichier dans :  src/assets/logo-aeerk.png
 *     (Vite accepte : .png  .jpg  .svg  .webp)
 *
 *  2. Dans chaque composant qui l'utilise, importez :
 *       import logoAeerk from '../../assets/logo-aeerk.png';
 *       (ajustez le chemin relatif selon la profondeur du fichier)
 *
 *  3. Passez-le en prop :
 *       <LogoAeerk src={logoAeerk} size={48} />
 *
 * ═══════════════════════════════════════════════════════════════
 *  SANS FICHIER (SVG intégré automatique)
 * ═══════════════════════════════════════════════════════════════
 *       <LogoAeerk size={48} />
 *
 * Props :
 *   src?       string   Chemin vers l'image importée  (optionnel)
 *   size?      number   Dimension en px               (défaut : 40)
 *   whiteBg?   boolean  Fond blanc + padding interne  (défaut : false)
 *   border?    string   Épaisseur de la bordure or    ('none'|'sm'|'md'|'lg', défaut : 'sm')
 *   shadow?    boolean  Ombre portée                  (défaut : false)
 *   className? string   Classes Tailwind supplémentaires
 */
import React, { useId } from 'react';
import clsx from 'clsx';

const BORDER = {
  none: '',
  sm:   'ring-2  ring-[#F4E24A] ring-offset-1',
  md:   'ring-[3px] ring-[#F4E24A] ring-offset-2',
  lg:   'ring-4  ring-[#F4E24A] ring-offset-2',
};

export default function LogoAeerk({
  src,
  size      = 40,
  whiteBg   = false,
  border    = 'sm',
  shadow    = false,
  className = '',
}) {
  // ID unique par instance pour éviter les conflits SVG clipPath
  const uid    = useId().replace(/\W/g, '');
  const clipId = `lc-${uid}`;

  const ringCls   = BORDER[border] ?? BORDER.sm;
  const shadowCls = shadow ? 'shadow-xl' : '';

  // ── Wrapper commun (div blanc autour du SVG ou de l'image) ───────────────
  // bg-white sur un <svg> n'est pas visible car le SVG dessine son propre fond.
  // On encapsule dans un <div> circulaire blanc avec un léger padding.
  function Wrap({ children }) {
    if (!whiteBg) return children;
    return (
      <div
        className={clsx(
          'rounded-full bg-white flex items-center justify-center flex-shrink-0',
          ringCls, shadowCls, className,
        )}
        style={{ width: size + 8, height: size + 8, padding: 4 }}
      >
        {children}
      </div>
    );
  }

  // ── Mode image réelle ─────────────────────────────────────────────────────
  if (src) {
    const img = (
      <img
        src={src}
        alt="Logo officiel AEECK"
        width={size}
        height={size}
        className="rounded-full object-contain"
        style={{ width: size, height: size }}
      />
    );
    if (whiteBg) return <Wrap>{img}</Wrap>;
    return (
      <img
        src={src}
        alt="Logo officiel AEECK"
        width={size}
        height={size}
        className={clsx('rounded-full object-contain flex-shrink-0', ringCls, shadowCls, className)}
        style={{ width: size, height: size }}
      />
    );
  }

  // ── Mode SVG natif (composant de secours professionnel) ───────────────────
  // Dessin précis sur viewBox 100×100 :
  //   • Fond : cercle jaune-or  #F4E24A
  //   • Baobab : couronne verte #38A344  + tronc marron #6E4720
  //   • Livre ouvert : bleu royal #2A52BE avec lignes de pages blanches
  //   • Aucun texte — logo 100 % visuel
  const svgEl = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Logo officiel AEECK"
      className={clsx(
        'rounded-full flex-shrink-0',
        !whiteBg && ringCls,
        !whiteBg && shadowCls,
        !whiteBg && className,
      )}
    >
      <defs>
        {/* Masque circulaire — tous les éléments restent dans le cercle */}
        <clipPath id={clipId}>
          <circle cx="50" cy="50" r="49.5" />
        </clipPath>

        {/* Dégradé léger pour donner de la profondeur au feuillage */}
        <radialGradient id={`grad-green-${uid}`} cx="50%" cy="40%" r="60%">
          <stop offset="0%"   stopColor="#4aba59" />
          <stop offset="100%" stopColor="#22692b" />
        </radialGradient>

        {/* Dégradé subtil pour le livre */}
        <linearGradient id={`grad-blue-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%"   stopColor="#4a6ede" />
          <stop offset="100%" stopColor="#1a3580" />
        </linearGradient>
      </defs>

      {/* ── Fond jaune-or ────────────────────────────────────────── */}
      <circle cx="50" cy="50" r="50" fill="#F4E24A" />

      <g clipPath={`url(#${clipId})`}>

        {/* ════════════════════════════════════════════════════════
            BAOBAB
            Couronne : masse de cercles superposés → silhouette
            organique. Tronc : s'élargit vers le bas (style baobab).
        ════════════════════════════════════════════════════════ */}

        {/* Couronne — couche de base (plus sombre) */}
        <circle cx="50"  cy="28"  r="17"  fill="#2c8637" />
        <circle cx="35"  cy="34"  r="13"  fill="#2c8637" />
        <circle cx="65"  cy="34"  r="13"  fill="#2c8637" />

        {/* Couronne — couche principale */}
        <circle cx="50"  cy="24"  r="15"  fill={`url(#grad-green-${uid})`} />
        <circle cx="37"  cy="30"  r="12"  fill={`url(#grad-green-${uid})`} />
        <circle cx="63"  cy="30"  r="12"  fill={`url(#grad-green-${uid})`} />
        <circle cx="44"  cy="20"  r="10"  fill={`url(#grad-green-${uid})`} />
        <circle cx="56"  cy="20"  r="10"  fill={`url(#grad-green-${uid})`} />
        <circle cx="50"  cy="32"  r="12"  fill={`url(#grad-green-${uid})`} />

        {/* Reflets clairs sur la couronne */}
        <circle cx="45"  cy="18"  r="4.5" fill="#74d080" fillOpacity="0.45" />
        <circle cx="60"  cy="22"  r="3"   fill="#74d080" fillOpacity="0.35" />

        {/* Tronc — caractéristique du baobab : s'élargit à la base
            Haut  x≈46-54  (largeur 8px)
            Bas   x≈40-60  (largeur 20px)                         */}
        <path
          d="M46 42
             C 45 49, 42 56, 40 65
             L 60 65
             C 58 56, 55 49, 54 42
             Q 50 39.5, 46 42 Z"
          fill="#6E4720"
        />

        {/* Ombre portée sur le flanc droit du tronc */}
        <path
          d="M54 43
             C 55 50, 57.5 57, 59 65
             L 60 65
             C 58 56, 55 49, 54 42 Z"
          fill="#4a2e12"
          fillOpacity="0.4"
        />

        {/* ════════════════════════════════════════════════════════
            LIVRE OUVERT
            Deux pages qui se déploient depuis la reliure centrale.
            Les bords extérieurs sont clippés par le cercle.
        ════════════════════════════════════════════════════════ */}

        {/* Page gauche */}
        <path
          d="M 12 81
             C 22 74, 37 72, 50 75
             L 50 96
             C 37 93, 22 96, 12 103
             Z"
          fill={`url(#grad-blue-${uid})`}
        />

        {/* Page droite */}
        <path
          d="M 88 81
             C 78 74, 63 72, 50 75
             L 50 96
             C 63 93, 78 96, 88 103
             Z"
          fill={`url(#grad-blue-${uid})`}
        />

        {/* Reflet lumière sur page gauche (bord supérieur) */}
        <path
          d="M 16 82 C 30 76, 42 74, 50 76"
          stroke="white" strokeWidth="1" strokeOpacity="0.35"
          fill="none" strokeLinecap="round"
        />

        {/* Lignes de pages — gauche (3 lignes courbes) */}
        <path d="M 19 84 Q 34 79, 49 81"  stroke="white" strokeWidth="1"   strokeOpacity="0.55" fill="none" strokeLinecap="round" />
        <path d="M 19 88 Q 34 83, 49 85"  stroke="white" strokeWidth="1"   strokeOpacity="0.55" fill="none" strokeLinecap="round" />
        <path d="M 19 92 Q 34 87, 49 89"  stroke="white" strokeWidth="0.8" strokeOpacity="0.40" fill="none" strokeLinecap="round" />

        {/* Lignes de pages — droite (3 lignes courbes) */}
        <path d="M 81 84 Q 66 79, 51 81"  stroke="white" strokeWidth="1"   strokeOpacity="0.55" fill="none" strokeLinecap="round" />
        <path d="M 81 88 Q 66 83, 51 85"  stroke="white" strokeWidth="1"   strokeOpacity="0.55" fill="none" strokeLinecap="round" />
        <path d="M 81 92 Q 66 87, 51 89"  stroke="white" strokeWidth="0.8" strokeOpacity="0.40" fill="none" strokeLinecap="round" />

        {/* Reliure centrale */}
        <path
          d="M 50 75 L 50 96"
          stroke="#0c1c42"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Reflet brillant sur la reliure */}
        <path
          d="M 50 76 L 50 84"
          stroke="white"
          strokeWidth="0.8"
          strokeOpacity="0.4"
          strokeLinecap="round"
        />

      </g>

      {/* Bordure intérieure très fine pour délimiter proprement le cercle */}
      <circle cx="50" cy="50" r="49" stroke="#d4a820" strokeWidth="0.6" fill="none" />
    </svg>
  );

  // whiteBg : encapsule le SVG dans un div blanc circulaire
  if (whiteBg) return <Wrap>{svgEl}</Wrap>;
  return svgEl;
}
