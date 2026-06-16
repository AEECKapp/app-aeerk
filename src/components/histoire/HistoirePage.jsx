import React, { useState } from 'react';
import {
  BookOpen, Star, Sprout, ScrollText, HandHeart,
  ChevronDown, ChevronUp, User, Trophy,
} from 'lucide-react';
import Card, { CardHeader } from '../ui/Card';
import Timeline from './Timeline';
import { AEECK_TIMELINE } from '../../data/mockData';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

// ── Import automatique des photos statiques via Vite ─────────────────────────
const _photoModules = import.meta.glob(
  '/src/assets/presidents/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}',
  { eager: true },
);

/**
 * Résout l'URL d'affichage d'un président :
 *   1. photoUrl (blob URL depuis upload admin)  → priorité
 *   2. photo    (nom de fichier statique)       → import.meta.glob
 */
function resolvePhoto(president) {
  if (president.photoUrl) return president.photoUrl;
  if (!president.photo)   return null;
  const key = `/src/assets/presidents/${president.photo}`;
  return _photoModules[key]?.default ?? null;
}

// ── Textes officiels ─────────────────────────────────────────────────────────

const GENESE = `L'Association des Étudiants et Élèves Ressortissants de Kédougou (AEERK) est née de manière informelle à Tambacounda. À l'origine, elle rassemblait les lycéens kédovins qui s'organisaient pour s'entraider face aux difficultés académiques, pédagogiques et d'intégration. Des figures emblématiques comme Marouf Touré et Founéké Touré ont joué un rôle crucial pour tisser ces premiers liens fraternels et établir des contacts avec les personnalités politiques de Kédougou, notamment sous l'égide du président Abdou Diouf et du temps de Mamba Guirassi.

Après l'obtention de leur baccalauréat, ils ont rejoint l'UCAD à Dakar. Malgré des galères amères, la communauté a maintenu une forte dynamique de solidarité intergénérationnelle. Avant 1998, une équipe composée de Mohamed Hadi, Salouma Doukouré, Mariama Diaby (paix à son âme) et Mamoudou Tounkara dit "Koumbel" a relancé les activités. À partir de 1998, les aînés se rencontraient dans les pavillons du COUD (Pavillon G et A) pour redynamiser la structure, formant un bureau à la faculté de droit et une commission ad hoc.`;

const OFFICIELLE = `Le tournant historique a lieu à la fin des années 1990 avec l'obtention du récépissé officiel, offrant une légitimité indispensable auprès des autorités et de la mairie de Kédougou. Le premier président officiel de cette ère fut Papis Mamadou Ba.

Le bureau s'est rajeuni et professionnalisé, lançant des caravanes de vacances citoyennes, des cours de vacances et des journées médicales avec l'appui d'étudiants en médecine devenus cadres (Dr Toura Sylla, Pr Younoussa Keïta). Cette institutionnalisation a permis de stabiliser les subventions et les rapports avec les partenaires politiques historiques (Amath Dansokho, Youssouf Keïta, Moustapha Mamba Guirassy, Opa Ndiaye, Mamadou Sidibé). Plusieurs présidents dévoués ont porté le flambeau au fil des années, perpétuant la vision des fondateurs et adaptant l'association aux défis de chaque époque.`;

const ACTIONS = `L'AEERK s'est toujours distinguée par la concrétude de ses actions au service de la jeunesse kédovine. Parmi ses réalisations majeures :

• Caravane de vacances citoyenne : rapatriement groupé des étudiants de Dakar vers Kédougou pour les grandes fêtes (Tabaski, Korité, Noël), garantissant dignité et sécurité dans le voyage.

• Cours de vacances : encadrement pédagogique des élèves de Kédougou pendant les vacances scolaires, assurés bénévolement par des étudiants avancés.

• Journées médicales et sociales : consultations gratuites offertes aux populations avec l'appui des étudiants en médecine et des cadres du corps médical issus de l'association.

• Logement étudiant : gestion d'immeubles à Dakar pour héberger les étudiants kédovins dans des conditions décentes, à tarif solidaire.

• Codification et cotisation : système de membership structuré permettant de financer les actions collectives et d'identifier les membres actifs.`;

const VALEURS = `L'AEERK est portée par des valeurs fondatrices inaliénables qui ont traversé les décennies et les générations :

🤝 Solidarité — Avant tout, se serrer les coudes. La communauté kédovine se reconnaît dans cet idéal de fraternité qui ne connaît ni clan, ni appartenance, ni rang social.

🎓 Excellence — Accompagner chaque étudiant vers la réussite académique, en faisant de la communauté un levier d'ambition collective plutôt qu'un refuge passif.

🌿 Enracinement culturel — Rester fier de son identité kédovine, préserver les valeurs culturelles et maintenir le lien vivant avec la terre natale, même depuis Dakar.

💡 Innovation & Engagement — Adapter constamment les méthodes, digitaliser les services, impliquer la jeunesse dans la gouvernance associative et dans le développement local de Kédougou.`;

// Les présidents viennent du contexte global — voir AppContext.jsx (INITIAL_PRESIDENTS)

// ── Carte d'un président (Trombinoscope) ─────────────────────────────────────

function PresidentCard({ president, index }) {
  const [imgError, setImgError] = useState(false);
  const photoSrc    = resolvePhoto(president);
  const showFallback = imgError || !photoSrc;

  // Couleur du contour selon le statut
  const ringColor =
    president.badgeColor === 'gold'  ? 'border-[#F4E24A]' :
    president.badgeColor === 'green' ? 'border-emerald-500' :
                                       'border-[#2A52BE]/70';

  const cardBorder =
    president.badgeColor === 'gold'  ? 'border-[#F4E24A]/40 hover:border-[#F4E24A]' :
    president.badgeColor === 'green' ? 'border-emerald-700/50 hover:border-emerald-500' :
                                       'border-zinc-800 hover:border-[#2A52BE]/60';

  return (
    <div
      className={`bg-zinc-900 border ${cardBorder} rounded-2xl p-4 text-center
                  shadow-md hover:shadow-xl hover:-translate-y-1
                  transition-all duration-200 cursor-default`}
    >
      {/* ── Photo circulaire ────────────────────────────────────── */}
      <div
        className={`relative h-28 w-28 mx-auto mb-3 rounded-full overflow-hidden
                    border-2 ${ringColor} bg-zinc-800
                    flex items-center justify-center`}
      >
        {showFallback ? (
          /* Icône de secours si image absente ou cassée */
          <div className="flex items-center justify-center w-full h-full">
            <User size={36} className="text-zinc-500" />
          </div>
        ) : (
          <img
            src={photoSrc}
            alt={president.nom}
            className="h-full w-full"
            style={{
              objectFit:      president.objectFit ?? 'cover',
              objectPosition: president.objectPosition ?? 'center',
              imageRendering: 'auto',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'translateZ(0)',
            }}
            onError={() => setImgError(true)}
          />
        )}

        {/* Numéro de rang — pastille en bas à droite */}
        <span className="absolute bottom-0.5 right-0.5 w-5 h-5 rounded-full
                         bg-zinc-700 border border-zinc-600
                         text-[9px] font-bold text-zinc-300
                         flex items-center justify-center leading-none">
          {index + 1}
        </span>
      </div>

      {/* ── Badge statut ────────────────────────────────────────── */}
      {president.badge && (
        <span
          className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full mb-2 border
            ${president.badgeColor === 'gold'
              ? 'bg-[#F4E24A]/15 text-[#F4E24A] border-[#F4E24A]/30'
              : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
            }`}
        >
          {president.badge}
        </span>
      )}

      {/* ── Nom ─────────────────────────────────────────────────── */}
      <p className="text-white font-semibold text-sm leading-snug">
        {president.nom}
      </p>

      {/* ── Mandat ──────────────────────────────────────────────── */}
      <p className="text-zinc-400 text-xs mt-1 leading-tight">
        {president.mandat}
      </p>

    </div>
  );
}

// ── Carte d'histoire expandable ──────────────────────────────────────────────

function HistoryCard({ icon: Icon, iconBg, iconColor, borderColor, title, subtitle, text, accentLine }) {
  const [expanded, setExpanded] = useState(false);
  const preview = text.slice(0, 280);
  const hasMore  = text.length > 280;

  return (
    <div className={`rounded-2xl border-2 ${borderColor} bg-white dark:bg-gray-800 overflow-hidden shadow-sm transition-all duration-200`}>
      {accentLine && <div className={`h-1 w-full ${accentLine}`} />}
      <div className="p-6">
        <div className="flex items-start gap-4 mb-4">
          <div className={`flex-shrink-0 w-11 h-11 rounded-2xl ${iconBg} flex items-center justify-center`}>
            <Icon size={20} className={iconColor} />
          </div>
          <div>
            <h3 className="font-black text-gray-900 dark:text-gray-100 text-base leading-tight">{title}</h3>
            {subtitle && <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>}
          </div>
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-line">
          {hasMore && !expanded ? `${preview}…` : text}
        </div>
        {hasMore && (
          <button
            onClick={() => setExpanded(v => !v)}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold
                       text-[#2A52BE] dark:text-blue-400 hover:underline transition-colors"
          >
            {expanded
              ? <><ChevronUp size={14} /> Réduire</>
              : <><ChevronDown size={14} /> Lire la suite</>
            }
          </button>
        )}
      </div>
    </div>
  );
}

// ── Page principale ──────────────────────────────────────────────────────────

export default function HistoirePage() {
  const { state, dispatch } = useApp();
  const { currentUser }     = useAuth();
  const isAdmin = currentUser?.role === 'admin';

  // Présidents triés par ordre chronologique
  const presidents = [...(state.presidents ?? [])].sort((a, b) => a.ordre - b.ordre);

  function handleDelete(id) {
    if (window.confirm('Retirer ce président du trombinoscope ?'))
      dispatch({ type: 'DELETE_PRESIDENT', payload: id });
  }

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Bannière hero ─────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-emerald-800 to-emerald-900 rounded-3xl p-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-56 h-56 rounded-full bg-[#F4E24A]/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-40 h-40 rounded-full bg-white/5 blur-2xl pointer-events-none" />
        <div className="absolute top-4 right-4 w-20 h-20 rounded-full bg-[#2A52BE]/20 blur-2xl pointer-events-none" />

        <div className="relative">
          <div className="inline-flex items-center gap-2 bg-[#F4E24A]/20 border border-[#F4E24A]/40 rounded-full px-3 py-1 mb-4">
            <BookOpen size={13} className="text-[#F4E24A]" />
            <span className="text-[#F4E24A] text-xs font-semibold tracking-wide">Notre Histoire</span>
          </div>
          <h1 className="text-3xl font-black leading-tight tracking-tight">
            <span className="text-[#F4E24A]">AE</span>ERK
          </h1>
          <p className="text-emerald-200 text-sm mt-1 max-w-xs leading-relaxed">
            Association des Étudiants et Élèves<br />Ressortissants de Kédougou
          </p>
          <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 gap-3">
            <div>
              <p className="text-xl font-black text-[#F4E24A]">Fin 1990</p>
              <p className="text-xs text-emerald-300 mt-0.5">Récépissé obtenu</p>
            </div>
            <div>
              <p className="text-xl font-black text-[#F4E24A]">1 000+</p>
              <p className="text-xs text-emerald-300 mt-0.5">Membres actifs</p>
            </div>
          </div>
          <div className="mt-3 flex items-start gap-2 bg-white/8 rounded-2xl px-4 py-3 border border-white/10">
            <Star size={14} className="text-[#F4E24A] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] text-emerald-300 uppercase tracking-widest font-semibold mb-0.5">Devise</p>
              <p className="text-sm text-white font-bold italic leading-snug">
                "Unis nous tiendrons, désunis nous tomberons"
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── Cartes histoire 1 & 2 ─────────────────────────────────── */}
      <HistoryCard
        icon={Sprout}
        iconBg="bg-emerald-100 dark:bg-emerald-900/50"
        iconColor="text-emerald-700 dark:text-emerald-400"
        borderColor="border-emerald-200 dark:border-emerald-800"
        accentLine="bg-gradient-to-r from-emerald-500 to-emerald-300"
        title="🌱 Genèse et Aperçu Historique"
        subtitle="Des origines informelles à Tambacounda"
        text={GENESE}
      />

      <HistoryCard
        icon={ScrollText}
        iconBg="bg-[#2A52BE]/10 dark:bg-[#2A52BE]/20"
        iconColor="text-[#2A52BE] dark:text-blue-400"
        borderColor="border-[#2A52BE]/30 dark:border-blue-800"
        accentLine="bg-gradient-to-r from-[#2A52BE] to-blue-400"
        title="📜 Reconnaissance Juridique Officielle"
        subtitle="Le récépissé et la structuration institutionnelle"
        text={OFFICIELLE}
      />

      {/* ══════════════════════════════════════════════════════════════
          TROMBINOSCOPE — Les Présidents qui ont porté le flambeau
      ══════════════════════════════════════════════════════════════ */}
      <div className="rounded-3xl overflow-hidden border border-zinc-800 bg-zinc-950 shadow-xl">

        {/* En-tête de section */}
        <div className="relative px-6 pt-6 pb-4 border-b border-zinc-800 overflow-hidden">
          {/* Halos décoratifs */}
          <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-[#F4E24A]/5 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-[#2A52BE]/10 blur-2xl pointer-events-none" />

          <div className="relative flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F4E24A]/15 border border-[#F4E24A]/30
                            flex items-center justify-center flex-shrink-0">
              <Trophy size={18} className="text-[#F4E24A]" />
            </div>
            <div>
              <h2 className="text-white font-black text-lg leading-tight tracking-tight">
                🏆 Les Présidents qui ont porté le flambeau
              </h2>
              <p className="text-zinc-400 text-xs mt-0.5">
                {presidents.length} présidents depuis la reconnaissance juridique officielle
              </p>
            </div>
          </div>

          {/* Barre tricolore AEECK */}
          <div className="flex h-0.5 mt-4 rounded-full overflow-hidden">
            <div className="flex-1 bg-[#F4E24A]" />
            <div className="flex-1 bg-[#2A52BE]" />
            <div className="flex-1 bg-[#38A344]" />
          </div>
        </div>

        {/* Grille des présidents */}
        <div className="p-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
            {presidents.map((president, i) => (
              <PresidentCard
                key={president.id ?? president.nom}
                president={president}
                index={i}
              />
            ))}
          </div>

          {/* Note sur les photos */}
          <p className="mt-5 text-center text-zinc-600 text-[11px]">
            📁 Déposez les photos dans{' '}
            <code className="bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded text-[10px]">
              src/assets/presidents/
            </code>{' '}
            pour les faire apparaître.
          </p>
        </div>
      </div>

      {/* ── Cartes histoire 3 & 4 ─────────────────────────────────── */}
      <HistoryCard
        icon={HandHeart}
        iconBg="bg-[#F4E24A]/20 dark:bg-[#F4E24A]/10"
        iconColor="text-yellow-700 dark:text-yellow-400"
        borderColor="border-[#F4E24A]/50 dark:border-yellow-700/40"
        accentLine="bg-gradient-to-r from-[#F4E24A] to-yellow-300"
        title="🤝 Actions & Services aux Étudiants"
        subtitle="Caravane, logements, cours et journées médicales"
        text={ACTIONS}
      />

      <HistoryCard
        icon={Star}
        iconBg="bg-amber-100 dark:bg-amber-900/30"
        iconColor="text-amber-700 dark:text-amber-400"
        borderColor="border-amber-200 dark:border-amber-800/50"
        accentLine="bg-gradient-to-r from-amber-400 via-[#F4E24A] to-emerald-400"
        title="💫 Valeurs & Identité"
        subtitle="Les piliers qui traversent les décennies"
        text={VALEURS}
      />

      {/* ── Ligne du Temps ────────────────────────────────────────── */}
      <Card>
        <CardHeader
          title="Ligne du Temps"
          subtitle="Les grandes étapes de l'AEERK, des origines à aujourd'hui"
        />
        <Timeline items={AEECK_TIMELINE} />
      </Card>

      {/* ── Pied de page ─────────────────────────────────────────── */}
      <div className="text-center pb-4">
        <div className="inline-flex items-center gap-2 text-xs text-gray-400">
          <span className="w-8 h-px bg-gray-200 dark:bg-gray-700" />
          <span>AEERK — Kédougou, Sénégal · Fondée fin des années 1990</span>
          <span className="w-8 h-px bg-gray-200 dark:bg-gray-700" />
        </div>
      </div>

    </div>
  );
}
