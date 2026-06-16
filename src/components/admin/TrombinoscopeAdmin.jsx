import React, { useState, useRef } from 'react';
import { UserPlus, Upload, CheckCircle, Trophy, Trash2, User, ChevronUp, ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';

// Import des photos statiques pour l'aperçu côté admin
const _photoModules = import.meta.glob(
  '/src/assets/presidents/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}',
  { eager: true },
);
function resolvePhoto(p) {
  if (p.photoUrl) return p.photoUrl;
  if (!p.photo)   return null;
  return _photoModules[`/src/assets/presidents/${p.photo}`]?.default ?? null;
}

export default function TrombinoscopeAdmin() {
  const { state, dispatch } = useApp();
  const presidents = [...(state.presidents ?? [])].sort((a, b) => a.ordre - b.ordre);

  // ── Formulaire d'ajout ────────────────────────────────────────────────────
  const [form, setForm]         = useState({ nom: '', mandat: '' });
  const [preview, setPreview]   = useState(null);   // URL blob pour l'aperçu
  const [photoUrl, setPhotoUrl] = useState(null);   // URL blob pour le state
  const [success, setSuccess]   = useState(false);
  const fileRef = useRef();

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    setPhotoUrl(url);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.nom.trim() || !form.mandat.trim()) return;

    dispatch({
      type: 'ADD_PRESIDENT',
      payload: {
        nom:      form.nom.trim(),
        mandat:   form.mandat.trim(),
        photoUrl: photoUrl ?? null,
        photo:    null,
      },
    });

    // Reset
    setForm({ nom: '', mandat: '' });
    setPreview(null);
    setPhotoUrl(null);
    if (fileRef.current) fileRef.current.value = '';
    setSuccess(true);
    setTimeout(() => setSuccess(false), 3000);
  }

  function handleDelete(id) {
    if (window.confirm('Retirer ce président du trombinoscope ?'))
      dispatch({ type: 'DELETE_PRESIDENT', payload: id });
  }

  function move(index, direction) {
    const list = [...presidents];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    dispatch({ type: 'REORDER_PRESIDENTS', payload: list });
  }

  // ── Rendu ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* ── En-tête ──────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-[#F4E24A]/15 border border-[#F4E24A]/30
                        flex items-center justify-center">
          <Trophy size={18} className="text-[#F4E24A]" />
        </div>
        <div>
          <h2 className="font-black text-gray-900 dark:text-gray-100 text-lg">
            Gestion du Trombinoscope
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {presidents.length} présidents · affiché dans "Notre Histoire"
          </p>
        </div>
      </div>

      {/* ── Formulaire d'ajout ────────────────────────────────────────────── */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
        <h3 className="text-white font-bold text-sm mb-4 flex items-center gap-2">
          <UserPlus size={16} className="text-[#F4E24A]" />
          Ajouter un nouveau président
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Nom */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Prénom & Nom *
              </label>
              <input
                type="text"
                value={form.nom}
                onChange={e => setForm(f => ({ ...f, nom: e.target.value }))}
                placeholder="Mamadou Diallo"
                required
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700
                           text-white placeholder-zinc-500 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#F4E24A]/50
                           focus:border-[#F4E24A]/60 transition-all"
              />
            </div>

            {/* Mandat */}
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Années du mandat *
              </label>
              <input
                type="text"
                value={form.mandat}
                onChange={e => setForm(f => ({ ...f, mandat: e.target.value }))}
                placeholder="2024 – 2026"
                required
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-800 border border-zinc-700
                           text-white placeholder-zinc-500 text-sm
                           focus:outline-none focus:ring-2 focus:ring-[#F4E24A]/50
                           focus:border-[#F4E24A]/60 transition-all"
              />
            </div>
          </div>

          {/* Upload photo */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-2">
              Photo officielle
            </label>
            <div className="flex items-center gap-4">
              {/* Aperçu */}
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-zinc-700
                              bg-zinc-800 flex items-center justify-center flex-shrink-0">
                {preview
                  ? <img src={preview} alt="aperçu" className="w-full h-full object-cover" />
                  : <User size={24} className="text-zinc-600" />
                }
              </div>

              {/* Bouton upload */}
              <label className="flex-1 cursor-pointer">
                <div className="border-2 border-dashed border-zinc-700 hover:border-[#F4E24A]/50
                                rounded-xl px-4 py-3 text-center transition-colors group">
                  <Upload size={16} className="mx-auto mb-1 text-zinc-500 group-hover:text-[#F4E24A]" />
                  <p className="text-xs text-zinc-500 group-hover:text-zinc-300">
                    {preview ? 'Changer la photo' : 'Cliquer pour choisir'}
                  </p>
                  <p className="text-[10px] text-zinc-600 mt-0.5">JPG, PNG, WEBP</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  ref={fileRef}
                  onChange={handleFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Bouton soumettre */}
          <button
            type="submit"
            disabled={!form.nom.trim() || !form.mandat.trim()}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700
                       text-white font-bold text-sm flex items-center justify-center gap-2
                       disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {success
              ? <><CheckCircle size={16} /> Ajouté avec succès !</>
              : <><UserPlus size={16} /> Ajouter au Trombinoscope</>
            }
          </button>
        </form>
      </div>

      {/* ── Liste actuelle avec suppression ──────────────────────────────── */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
        <h3 className="text-white font-bold text-sm mb-4">
          Liste actuelle — {presidents.length} présidents
        </h3>

        <div className="space-y-2">
          {presidents.map((p, i) => {
            const src = resolvePhoto(p);
            return (
              <div
                key={p.id}
                className="flex items-center gap-3 bg-zinc-800 rounded-xl px-4 py-2.5
                           border border-zinc-700"
              >
                {/* Numéro */}
                <span className="w-6 h-6 rounded-full bg-zinc-700 text-zinc-300
                                 text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                  {i + 1}
                </span>

                {/* Photo miniature */}
                <div className="w-9 h-9 rounded-full overflow-hidden border border-zinc-600
                                bg-zinc-700 flex items-center justify-center flex-shrink-0">
                  {src
                    ? <img src={src} alt={p.nom} className="w-full h-full object-cover" />
                    : <User size={16} className="text-zinc-500" />
                  }
                </div>

                {/* Infos */}
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-semibold truncate">{p.nom}</p>
                  <p className="text-zinc-500 text-xs truncate">{p.mandat}</p>
                </div>

                {/* Badge */}
                {p.badge && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex-shrink-0
                    ${p.badgeColor === 'gold'
                      ? 'bg-[#F4E24A]/15 text-[#F4E24A] border-[#F4E24A]/30'
                      : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    }`}>
                    {p.badge}
                  </span>
                )}

                {/* Monter / Descendre */}
                <div className="flex flex-col gap-0.5 flex-shrink-0">
                  <button
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    className="p-1 rounded hover:bg-zinc-700 text-zinc-500 hover:text-white
                               disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
                    title="Monter"
                  >
                    <ChevronUp size={13} />
                  </button>
                  <button
                    onClick={() => move(i, 1)}
                    disabled={i === presidents.length - 1}
                    className="p-1 rounded hover:bg-zinc-700 text-zinc-500 hover:text-white
                               disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
                    title="Descendre"
                  >
                    <ChevronDown size={13} />
                  </button>
                </div>

                {/* Supprimer — uniquement pour les présidents ajoutés manuellement */}
                {p.isNew ? (
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 rounded-lg hover:bg-red-500/20 text-zinc-500
                               hover:text-red-400 transition-colors flex-shrink-0"
                    title="Retirer"
                  >
                    <Trash2 size={14} />
                  </button>
                ) : (
                  <div className="w-7 flex-shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
