import React, { useState } from 'react';
import { Vote, ShieldCheck, Clock, CheckCircle, AlertTriangle, PartyPopper, Lock, Trophy } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import Card, { CardHeader } from '../ui/Card';
import Button from '../ui/Button';
import CoalitionCard from './CoalitionCard';
import Modal from '../ui/Modal';
import { isElectionActive, formatDate } from '../../utils/helpers';

export default function VotingInterface() {
  const { currentUser } = useAuth();
  const { state, dispatch } = useApp();
  const { config, coalitions, votes } = state;

  const [selected, setSelected]       = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [voted, setVoted]             = useState(false);

  const anneeActive      = config.anneeActive;
  const electionActive   = isElectionActive(config);
  const resultsPublished = config.resultsPublished ?? false;
  const alreadyVoted     = currentUser?.hasVoted;

  // Filtrer coalitions et votes sur l'année académique active uniquement
  const yearCoalitions = coalitions.filter(c => c.anneeAcademique === anneeActive);
  const yearVotes      = votes.filter(v => v.anneeAcademique === anneeActive);
  const approvedCoals  = yearCoalitions.filter(c => c.status === 'approved');

  const totalVotes = yearVotes.length;
  const results = approvedCoals
    .map(c => {
      const count = yearVotes.filter(v => v.coalitionId === c.id).length;
      const pct = totalVotes > 0
        ? parseFloat(((count / totalVotes) * 100).toFixed(1))
        : 0;
      return { ...c, count, pct };
    })
    .sort((a, b) => b.count - a.count);

  const winner   = results[0] ?? null;
  const isTie    = results.length > 1 && winner?.count > 0 && results[0].count === results[1].count;

  function submitVote() {
    if (!selected) return;
    dispatch({ type: 'CAST_VOTE', payload: { userId: currentUser.id, coalitionId: selected } });
    setConfirmOpen(false);
    setVoted(true);
  }

  // ── Compte non approuvé ──────────────────────────────────────────────────────
  if (currentUser?.status !== 'approved' || !currentUser?.kedCode) {
    return (
      <div className="space-y-4 animate-fade-in">
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Élections</h1>
        <Card>
          <div className="flex flex-col items-center py-10 gap-3 text-center">
            <AlertTriangle className="text-yellow-500" size={40} />
            <p className="font-bold text-gray-800 dark:text-gray-200">Accès restreint</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
              Seuls les membres validés avec un code KED peuvent accéder au bureau de vote.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  // ── Vote déjà soumis ─────────────────────────────────────────────────────────
  if (alreadyVoted || voted) {
    return (
      <div className="space-y-5 animate-fade-in">
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Élections</h1>

        {/* Carte merci */}
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 rounded-3xl p-6 text-white text-center">
          <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-4">
            <PartyPopper size={36} className="text-white" />
          </div>
          <p className="text-xl font-black mb-2">Merci d'avoir voté !</p>
          <p className="text-emerald-100 text-sm max-w-xs mx-auto leading-relaxed">
            Votre suffrage a été pris en compte de manière anonyme et sécurisée.
            Votre voix compte pour l'avenir de l'AEECK.
          </p>
          <div className="mt-4 bg-white/10 rounded-xl px-4 py-2 inline-flex items-center gap-2 text-xs text-emerald-100">
            <ShieldCheck size={13} />
            Système anti-fraude actif — aucun double vote possible
          </div>
        </div>

        {/* ── Résultats : 3 phases ───────────────────────────────────────────── */}
        {electionActive ? (

          /* Phase 1 — Scrutin en cours : urnes scellées */
          <div className="bg-zinc-900/50 border border-zinc-800 p-8 rounded-2xl text-center">
            <Lock className="mx-auto mb-3 text-zinc-500" size={36} />
            <p className="text-zinc-400 text-sm leading-relaxed max-w-sm mx-auto">
              🗳️ Scrutin en cours… Les urnes électroniques sont actuellement scellées pour garantir
              la neutralité du vote. Les scores et les barres de progression s'afficheront
              automatiquement dès la clôture définitive du scrutin.
            </p>
          </div>

        ) : !resultsPublished ? (

          /* Phase 2 — Scrutin clos, résultats en vérification */
          <div className="bg-zinc-900/50 border border-zinc-800 p-8 rounded-2xl text-center">
            <ShieldCheck className="mx-auto mb-3 text-zinc-500" size={36} />
            <p className="text-zinc-300 font-semibold mb-2">Scrutin clôturé</p>
            <p className="text-zinc-400 text-sm leading-relaxed max-w-sm mx-auto">
              🗳️ Le scrutin est clos. Les résultats sont en cours de vérification par la Commission
              Électorale. Ils seront publiés officiellement très prochainement.
            </p>
          </div>

        ) : totalVotes > 0 ? (

          /* Résultats officiels après clôture */
          <div className="space-y-4 animate-fade-in">

            {/* Bannière vainqueur */}
            <div className="bg-amber-500/10 border border-amber-500/30 p-6 rounded-2xl text-center shadow-lg">
              <div className="w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mx-auto mb-3">
                <Trophy size={28} className="text-amber-500" />
              </div>
              {isTie ? (
                <>
                  <p className="text-lg font-black text-gray-900 dark:text-gray-100 mb-1">
                    🤝 Égalité parfaite !
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Les coalitions sont à égalité. La Commission Électorale tranchera.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-lg font-black text-gray-900 dark:text-gray-100 mb-1">
                    🎉 Victoire officielle !
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
                    La coalition <strong className="text-amber-600 dark:text-amber-400">{winner.name}</strong> remporte
                    les élections de l'AEECK.
                  </p>
                </>
              )}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-zinc-900/90 text-zinc-300 border border-zinc-800 rounded-full text-sm font-medium mt-3 shadow-inner mx-auto">
                📊 Suffrages exprimés : <strong>{totalVotes}</strong> votant{totalVotes > 1 ? 's' : ''}
              </div>
            </div>

            {/* Scores côte à côte */}
            <div className={`grid gap-3 ${results.length === 2 ? 'grid-cols-2' : 'grid-cols-2'}`}>
              {results.map((c, i) => (
                <div
                  key={c.id}
                  className={`rounded-2xl p-4 text-center border ${
                    i === 0 && !isTie
                      ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700'
                      : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                  }`}
                >
                  {i === 0 && !isTie && (
                    <span className="inline-block text-xs font-bold text-amber-600 dark:text-amber-400 mb-1">
                      🏆 Vainqueur
                    </span>
                  )}
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 truncate mb-1">
                    {c.name}
                  </p>
                  <p className={`text-3xl font-black leading-none ${
                    i === 0 && !isTie
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-gray-800 dark:text-gray-200'
                  }`}>
                    {c.count}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                    voix · {c.pct}%
                  </p>
                </div>
              ))}
            </div>

            {/* Barres de progression détaillées */}
            <Card>
              <CardHeader
                title="Résultats officiels"
                subtitle={`${totalVotes} suffrage(s) exprimé(s) — scrutin clôturé`}
              />
              <div className="space-y-4">
                {results.map((c, i) => (
                  <div key={c.id}>
                    <div className="flex justify-between items-center mb-1.5">
                      <div className="flex items-center gap-1.5">
                        {i === 0 && !isTie && <Trophy size={13} className="text-amber-500" />}
                        <p className="font-bold text-sm text-gray-800 dark:text-gray-200">{c.name}</p>
                      </div>
                      <span className="text-sm font-black text-gray-700 dark:text-gray-300">
                        {c.count} voix ({c.pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                      <div
                        className="h-3 rounded-full bg-gradient-to-r from-blue-600 to-yellow-500 transition-all duration-700 ease-out"
                        style={{ width: `${c.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

          </div>
        ) : null}
      </div>
    );
  }

  // ── Scrutin inactif ───────────────────────────────────────────────────────────
  if (!electionActive) {

    // ── État vide : aucun scrutin configuré ──────────────────────────────────
    // Aucune coalition et aucun vote = pas de scrutin passé ni présent.
    // On affiche l'état neutre plutôt que le message de clôture par défaut.
    if (yearCoalitions.length === 0 && yearVotes.length === 0) {
      return (
        <div className="space-y-5 animate-fade-in">
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Élections</h1>
          <div className="flex flex-col items-center justify-center p-12 text-center
                          border border-dashed border-zinc-200 dark:border-zinc-800
                          rounded-2xl bg-zinc-50/50 dark:bg-zinc-900/10
                          max-w-md mx-auto mt-8">
            <Vote className="w-12 h-12 text-zinc-400 dark:text-zinc-600 mb-4" />
            <p className="font-semibold text-zinc-700 dark:text-zinc-300 text-lg">
              Aucune élection en cours
            </p>
            <p className="text-sm text-zinc-400 dark:text-zinc-500 mt-1 leading-relaxed max-w-xs">
              Il n'y a aucun vote planifié pour le moment. La Commission Électorale vous informera
              dès qu'une nouvelle session de vote sera ouverte sur la plateforme.

            </p>
          </div>
        </div>
      );
    }

    // Phase 2 : clos mais résultats pas encore publiés
    if (!resultsPublished) {
      return (
        <div className="space-y-5 animate-fade-in">
          <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Élections</h1>
          <Card>
            <div className="flex flex-col items-center py-10 gap-3 text-center">
              <div className="w-16 h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                <ShieldCheck className="text-zinc-400 dark:text-zinc-500" size={32} />
              </div>
              <p className="font-bold text-gray-800 dark:text-gray-200">Scrutin clôturé</p>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs leading-relaxed">
                🗳️ Le scrutin est clos. Les résultats sont en cours de vérification par la Commission
                Électorale. Ils seront publiés officiellement très prochainement.
              </p>
            </div>
          </Card>
        </div>
      );
    }

    // Phase 3 : résultats publiés — afficher les résultats complets
    const totalVotes = votes.length;
    const results = approvedCoals
      .map(c => {
        const count = votes.filter(v => v.coalitionId === c.id).length;
        const pct   = totalVotes > 0 ? parseFloat(((count / totalVotes) * 100).toFixed(1)) : 0;
        return { ...c, count, pct };
      })
      .sort((a, b) => b.count - a.count);
    const winner = results[0] ?? null;
    const isTie  = results.length > 1 && winner?.count > 0 && results[0].count === results[1].count;

    return (
      <div className="space-y-5 animate-fade-in">
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Élections</h1>

        {/* Bannière vainqueur */}
        {winner?.count > 0 && (
          <div className="bg-amber-500/10 border border-amber-500/30 p-6 rounded-2xl text-center shadow-lg">
            <div className="w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center mx-auto mb-3">
              <Trophy size={28} className="text-amber-500" />
            </div>
            {isTie ? (
              <p className="text-lg font-black text-gray-900 dark:text-gray-100">🤝 Égalité parfaite !</p>
            ) : (
              <>
                <p className="text-lg font-black text-gray-900 dark:text-gray-100 mb-1">🎉 Victoire officielle !</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  La coalition <strong className="text-amber-600 dark:text-amber-400">{winner.name}</strong> remporte les élections de l'AEECK.
                </p>
              </>
            )}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-zinc-900/90 text-zinc-300 border border-zinc-800 rounded-full text-sm font-medium mt-3 shadow-inner mx-auto">
              📊 Suffrages exprimés : <strong>{totalVotes}</strong> votant{totalVotes > 1 ? 's' : ''}
            </div>
          </div>
        )}

        {/* Scores côte à côte */}
        <div className={`grid gap-3 ${results.length >= 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {results.map((c, i) => {
            const isLeader = i === 0 && !isTie && c.count > 0;
            return (
              <div key={c.id} className={`rounded-2xl p-4 text-center border ${
                isLeader
                  ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700'
                  : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
              }`}>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 truncate mb-1">{c.name}</p>
                <p className={`text-3xl font-black leading-none ${isLeader ? 'text-amber-600 dark:text-amber-400' : 'text-gray-800 dark:text-gray-200'}`}>
                  {c.count}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">voix · {c.pct}%</p>
              </div>
            );
          })}
        </div>

        {/* Barres */}
        <Card>
          <CardHeader title="Résultats officiels" subtitle={`${totalVotes} suffrage(s) — scrutin clôturé et publié`} />
          <div className="space-y-4">
            {results.map((c, i) => {
              const isLeader = i === 0 && !isTie && c.count > 0;
              return (
                <div key={c.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      {isLeader && <Trophy size={13} className="text-amber-500" />}
                      <p className="font-bold text-sm text-gray-800 dark:text-gray-200">{c.name}</p>
                    </div>
                    <span className="text-sm font-black text-gray-700 dark:text-gray-300">
                      {c.count} voix ({c.pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-3 rounded-full bg-gradient-to-r from-blue-600 to-yellow-500 transition-all duration-700 ease-out"
                      style={{ width: `${c.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    );
  }

  // ── Scrutin actif — Interface de vote ────────────────────────────────────────
  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-gray-900 dark:text-gray-100">Bureau de Vote</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
          Scrutin en cours — Choisissez votre coalition et validez votre vote.
        </p>
      </div>

      {/* Bandeau scrutin ouvert */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-2xl px-5 py-4 flex items-center gap-3 text-white">
        <div className="w-3 h-3 rounded-full bg-white animate-pulse flex-shrink-0" />
        <div className="flex-1">
          <p className="font-black text-sm">Scrutin OUVERT</p>
          {config.electionEndDate && (
            <p className="text-emerald-100 text-xs mt-0.5">
              Clôture le {formatDate(config.electionEndDate)}
            </p>
          )}
        </div>
        <ShieldCheck size={22} className="text-emerald-200 flex-shrink-0" />
      </div>

      {/* Identité électeur */}
      <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 flex items-center gap-2 text-sm">
        <ShieldCheck size={15} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
        <span className="text-gray-600 dark:text-gray-400">
          Électeur : <strong className="font-mono text-gray-900 dark:text-gray-100">{currentUser.kedCode}</strong>
        </span>
      </div>

      {/* Bulletins de vote */}
      {approvedCoals.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-400 text-center py-6">
            Aucune coalition validée pour ce scrutin.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            Sélectionnez votre coalition :
          </p>
          {approvedCoals.map(c => (
            <CoalitionCard
              key={c.id}
              coalition={c}
              selected={selected === c.id}
              onSelect={setSelected}
            />
          ))}
        </div>
      )}

      <Button
        className="w-full"
        size="lg"
        disabled={!selected}
        onClick={() => setConfirmOpen(true)}
      >
        <Vote size={18} /> Valider mon vote
      </Button>

      {/* ── Modal confirmation ─────────────────────────────────────────────── */}
      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Confirmer votre vote" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Vous êtes sur le point de voter pour la coalition :
          </p>
          {selected && (
            <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700 rounded-xl p-4 text-center">
              <p className="font-black text-emerald-800 dark:text-emerald-300 text-lg">
                {approvedCoals.find(c => c.id === selected)?.name}
              </p>
            </div>
          )}
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-xl px-4 py-3 text-xs text-yellow-800 dark:text-yellow-300 flex items-start gap-2">
            <AlertTriangle size={13} className="flex-shrink-0 mt-0.5" />
            <span>Ce choix est <strong>définitif et irréversible</strong>. Votre vote sera enregistré de manière anonyme.</span>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmOpen(false)}>
              Annuler
            </Button>
            <Button className="flex-1" onClick={submitVote}>
              <CheckCircle size={15} /> Confirmer mon vote
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
