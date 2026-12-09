import React, { useState } from 'react';
import { AlertTriangle, Check, Compass, Eye, Play, Sparkles, Trophy, X } from 'lucide-react';
import {
  computeMissionDurationRange,
  GARAGE_SPOTS,
  MEDALLIONS,
  MISSIONS,
  MONUMENTS,
  TERRITORY_CHAPTERS,
} from '../game/data/monuments';
import { NEIGHBORHOOD_LEADERBOARD_BENCHMARKS } from '../game/data/persistence';
import {
  ChallengeTheme,
  MonumentId,
  PlayerRecords,
  SceneStatus,
  TerritoryZoneId,
} from '../game/types';

const THEME_LABELS: Record<ChallengeTheme, string> = {
  vitesse: 'Vitesse',
  drift: 'Cascades & Drift',
  livraison: 'Livraison Express',
  evasion: 'Évasion Express',
};

interface MonumentCodexModalProps {
  initialMonumentId: MonumentId | null;
  sceneStatus: SceneStatus;
  sceneError: string | null;
  discoveredMonuments: MonumentId[];
  collectedMedallions: string[];
  solvedQuizzes: MonumentId[];
  completedMissions: string[];
  activeMissionId: string | null;
  records: PlayerRecords;
  onClose: () => void;
  onTeleport: (id: MonumentId) => boolean;
  onInspect: (id: MonumentId) => boolean;
  onSolveQuiz: (id: MonumentId) => void;
  onQuizAttemptSound: (correct: boolean) => void;
  onStartMission: (missionId: string, instantDeploy?: boolean) => boolean;
}

export const MonumentCodexModal: React.FC<MonumentCodexModalProps> = ({
  initialMonumentId,
  sceneStatus,
  sceneError,
  discoveredMonuments,
  collectedMedallions,
  solvedQuizzes,
  completedMissions,
  activeMissionId,
  records,
  onClose,
  onTeleport,
  onInspect,
  onSolveQuiz,
  onQuizAttemptSound,
  onStartMission,
}) => {
  const [section, setSection] = useState<'contrats' | 'records' | 'monuments'>('contrats');
  const [zoneFilter, setZoneFilter] = useState<'all' | TerritoryZoneId>('all');
  const [themeFilter, setThemeFilter] = useState<'all' | ChallengeTheme>('all');
  const [selectedId, setSelectedId] = useState<MonumentId>(
    initialMonumentId || discoveredMonuments[0] || 'eiffel'
  );
  const [wrongChoice, setWrongChoice] = useState<number | null>(null);
  const [blockedMissionId, setBlockedMissionId] = useState<string | null>(null);
  const [monumentActionError, setMonumentActionError] = useState<string | null>(null);

  const sceneUnavailableMsg =
    sceneStatus === 'loading'
      ? 'La scène 3D termine son chargement. Réessayez dans un instant.'
      : sceneError ?? 'Action 3D impossible : WebGL est indisponible sur ce navigateur.';

  const filteredMissions = MISSIONS.filter((m) => {
    if (zoneFilter !== 'all' && m.zoneId !== zoneFilter) return false;
    if (themeFilter !== 'all' && m.theme !== themeFilter) return false;
    return true;
  });

  const allMissionsRange = computeMissionDurationRange(MISSIONS);
  const filteredRange = computeMissionDurationRange(filteredMissions);

  const selected = MONUMENTS.find((m) => m.id === selectedId) || MONUMENTS[0];
  const isDiscovered = discoveredMonuments.includes(selected.id);
  const isQuizSolved = solvedQuizzes.includes(selected.id);
  const monumentMedallions = MEDALLIONS.filter((m) => m.monumentId === selected.id);
  const collectedHere = monumentMedallions.filter((m) =>
    collectedMedallions.includes(m.id)
  ).length;

  const handleSelectMonument = (id: MonumentId) => {
    setSelectedId(id);
    setWrongChoice(null);
    setMonumentActionError(null);
  };

  const handleAnswer = (index: number) => {
    if (isQuizSolved) return;
    if (index === selected.quiz.correctIndex) {
      setWrongChoice(null);
      onQuizAttemptSound(true);
      onSolveQuiz(selected.id);
    } else {
      setWrongChoice(index);
      onQuizAttemptSound(false);
    }
  };

  const courierRank =
    completedMissions.length >= 6
      ? 'Légende de Paname'
      : completedMissions.length >= 3
      ? 'Coursier Confirmé'
      : completedMissions.length >= 1
      ? 'Coursier Actif'
      : 'Nouveau Coursier';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(10, 12, 16, 0.84)' }}
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl border border-white/14 bg-[#16181F] text-[#F6F3EC] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              Réseau Coursier · Contrats, Records & Monuments
            </h2>
            <p className="text-xs text-[#B9B2A4] mt-0.5 tabular-nums">
              Rang : <strong className="text-[#E7B85A]">{courierRank}</strong> ·{' '}
              {completedMissions.length}/{MISSIONS.length} contrats · {discoveredMonuments.length}/
              {MONUMENTS.length} monuments · {collectedMedallions.length}/{MEDALLIONS.length} médaillons
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
              <button
                type="button"
                onClick={() => setSection('contrats')}
                className={`cursor-pointer px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                  section === 'contrats'
                    ? 'bg-[#E7B85A] text-[#14161C]'
                    : 'text-[#D5CFC2] hover:text-white'
                }`}
              >
                Contrats & Défis
              </button>
              <button
                type="button"
                onClick={() => setSection('records')}
                className={`cursor-pointer px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                  section === 'records'
                    ? 'bg-[#E7B85A] text-[#14161C]'
                    : 'text-[#D5CFC2] hover:text-white'
                }`}
              >
                Records & Classement
              </button>
              <button
                type="button"
                onClick={() => setSection('monuments')}
                className={`cursor-pointer px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                  section === 'monuments'
                    ? 'bg-[#E7B85A] text-[#14161C]'
                    : 'text-[#D5CFC2] hover:text-white'
                }`}
              >
                Monuments ({MONUMENTS.length})
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="cursor-pointer p-2 rounded-lg border border-white/12 text-[#D5CFC2] hover:text-white hover:border-white/30 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {section === 'contrats' ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Territory Chapters (75 / 93 / 94 / 92) */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#F8F5EE]">
                    Secteurs Île-de-France
                  </h3>
                  <p className="text-xs text-[#A7A094] mt-0.5 tabular-nums">
                    Épreuves nerveuses de {allMissionsRange.label} pour gagner des euros et battre vos chronos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setZoneFilter('all')}
                  className={`cursor-pointer px-3 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap transition-colors ${
                    zoneFilter === 'all'
                      ? 'border-[#E7B85A] bg-[#E7B85A] text-[#14161C]'
                      : 'border-white/14 bg-white/[0.03] text-[#D5CFC2] hover:text-white'
                  }`}
                >
                  Tous les secteurs ({MISSIONS.length})
                </button>
              </div>

              <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {TERRITORY_CHAPTERS.map((chap) => {
                  const selectedChap = zoneFilter === chap.id;
                  const countInZone = MISSIONS.filter((m) => m.zoneId === chap.id).length;
                  return (
                    <button
                      key={chap.id}
                      type="button"
                      onClick={() => setZoneFilter(selectedChap ? 'all' : chap.id)}
                      className={`cursor-pointer text-left p-3 rounded-lg border transition-colors flex flex-col justify-between gap-2 ${
                        selectedChap
                          ? 'border-[#E7B85A] bg-[#E7B85A]/12'
                          : 'border-white/12 bg-white/[0.03] hover:border-white/25'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                          <span className="font-mono-tabular font-bold" style={{ color: chap.accentHex }}>
                            Secteur {chap.badge}
                          </span>
                          <span className="text-[11px] text-[#B9B2A4]">
                            {chap.status === 'soon'
                              ? 'Bientôt'
                              : `${countInZone} défi${countInZone > 1 ? 's' : ''}`}
                          </span>
                        </div>
                        <div className="mt-1.5 font-semibold text-xs text-[#F8F5EE]">
                          {chap.title}
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-[#A7A094]">
                          {chap.subtitle}
                        </p>
                      </div>
                      <div className="text-[10px] font-medium text-[#D5CFC2]">
                        {chap.statusLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Challenge Type Filter Tabs */}
            <div className="border-t border-white/10 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl font-semibold text-[#F8F5EE]">
                    Épreuves Express
                  </h3>
                  {filteredMissions.length > 0 && (
                    <p className="text-[11px] text-[#9B9488] tabular-nums">
                      Durée des contrats affichés : {filteredRange.label}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white/5 border border-white/10">
                  {(['all', 'evasion', 'livraison', 'drift', 'vitesse'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setThemeFilter(t)}
                      className={`cursor-pointer px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                        themeFilter === t
                          ? 'bg-[#E7B85A] text-[#14161C]'
                          : 'text-[#D5CFC2] hover:text-white'
                      }`}
                    >
                      {t === 'all' ? 'Tous' : THEME_LABELS[t]}
                    </button>
                  ))}
                </div>
              </div>

              {filteredMissions.length === 0 ? (
                <div className="mt-3 p-5 rounded-xl border border-white/10 bg-white/[0.03] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#D5CFC2]">
                    Aucun défi actif pour ce filtre. Réinitialisez les filtres pour accéder aux épreuves.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setZoneFilter('all');
                      setThemeFilter('all');
                    }}
                    className="cursor-pointer px-3 py-1.5 rounded-md bg-[#E7B85A] text-[#14161C] text-xs font-semibold"
                  >
                    Tout afficher
                  </button>
                </div>
              ) : (
                <div className="mt-3.5 grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {filteredMissions.map((mission) => {
                    const done = completedMissions.includes(mission.id);
                    const active = activeMissionId === mission.id;
                    const rec = records.challengesById[mission.id];
                    const isBlockedHere = blockedMissionId === mission.id;
                    return (
                      <div
                        key={mission.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-4 ${
                          mission.isIntro && !done
                            ? 'border-[#E7B85A]/55 bg-[#E7B85A]/[0.07]'
                            : 'border-white/12 bg-white/[0.03]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[#B9B2A4] tabular-nums">
                            <span className="flex items-center gap-1.5 flex-wrap">
                              {mission.isIntro && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#E7B85A]/20 border border-[#E7B85A]/45 text-[10px] font-semibold text-[#E7B85A]">
                                  <Sparkles className="w-2.5 h-2.5" />
                                  Mission d’initiation
                                </span>
                              )}
                              <span>
                                {mission.zoneId} · {THEME_LABELS[mission.theme]}
                              </span>
                            </span>
                            <span className="text-[#E7B85A] font-mono-tabular font-semibold shrink-0">
                              +{mission.rewardCash} €
                            </span>
                          </div>
                          <h4 className="font-display text-xl font-semibold text-[#F8F5EE] mt-1.5">
                            {mission.title}
                          </h4>
                          <p className="text-xs text-[#D5CFC2] mt-1.5 leading-relaxed">
                            {mission.subtitle}
                          </p>
                          <div className="mt-2 text-[11px] text-[#9B9488] tabular-nums">
                            Chrono {mission.timeLimitSec} s · Alerte {mission.wantedOnStart} ★
                            {rec ? ` · Record ${rec.bestScore} pts` : ''}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <button
                            type="button"
                            disabled={Boolean(activeMissionId)}
                            onClick={() => {
                              if (sceneStatus !== 'ready') {
                                setBlockedMissionId(mission.id);
                                return;
                              }
                              const started = onStartMission(mission.id, true);
                              if (!started) {
                                setBlockedMissionId(mission.id);
                                return;
                              }
                              setBlockedMissionId(null);
                              onClose();
                            }}
                            className={`cursor-pointer w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                              done
                                ? 'border border-emerald-400/40 bg-emerald-500/10 text-emerald-300'
                                : active
                                ? 'bg-[#38bdf8]/20 text-[#38bdf8] border border-[#38bdf8]/40'
                                : activeMissionId
                                ? 'bg-white/5 text-[#847E72] cursor-not-allowed'
                                : sceneStatus !== 'ready'
                                ? 'bg-[#E7B85A]/45 text-[#14161C]/80 border border-[#E7B85A]/40'
                                : 'bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C]'
                            }`}
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>
                              {done
                                ? 'Rejouer pour le record'
                                : active
                                ? 'Défi en cours'
                                : 'Lancer ici'}
                            </span>
                          </button>

                          {isBlockedHere && (
                            <p role="alert" className="text-[11px] text-rose-300 flex items-start gap-1.5 leading-snug">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{sceneUnavailableMsg}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-white/10 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03]">
                <h4 className="text-sm font-semibold text-[#38bdf8]">
                  Ateliers Clandestins (Points cyan sur le radar)
                </h4>
                <p className="text-xs text-[#D5CFC2] mt-1 leading-relaxed">
                  Traversez un atelier en véhicule pour réparer votre carrosserie et effacer
                  immédiatement vos étoiles de police.
                </p>
                <div className="mt-2 text-xs text-[#9B9488] space-y-1">
                  {GARAGE_SPOTS.map((g) => (
                    <div key={g.id}>· {g.name}</div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03]">
                <h4 className="text-sm font-semibold text-[#E7B85A]">
                  Radars, Tremplins & Drift (+150 € à +450 €)
                </h4>
                <p className="text-xs text-[#D5CFC2] mt-1 leading-relaxed">
                  Flashez les 4 radars automatiques à haute vitesse, prenez les tremplins dorés et
                  maintenez Espace dans les virages pour scorer du drift.
                </p>
              </div>
            </div>
          </div>
        ) : section === 'records' ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Personal Global Records */}
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#F8F5EE]">
                Vos Records Personnels
              </h3>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03]">
                  <div className="text-xs text-[#9B9488]">Pointe au Radar</div>
                  <div className="font-mono-tabular text-2xl font-semibold text-[#E7B85A] mt-1">
                    {records.maxRadarSpeedKmh} km/h
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03]">
                  <div className="text-xs text-[#9B9488]">Meilleur Drift</div>
                  <div className="font-mono-tabular text-2xl font-semibold text-sky-300 mt-1">
                    {records.bestDriftScore} pts
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03]">
                  <div className="text-xs text-[#9B9488]">Cascades Sauts</div>
                  <div className="font-mono-tabular text-2xl font-semibold text-emerald-300 mt-1">
                    {records.totalJumps}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-white/10 bg-white/[0.03]">
                  <div className="text-xs text-[#9B9488]">Radars Flashés</div>
                  <div className="font-mono-tabular text-2xl font-semibold text-[#F8F5EE] mt-1">
                    {records.totalRadarsFlashed}
                  </div>
                </div>
              </div>
            </div>

            {/* Per-Challenge Local Leaderboards */}
            <div className="border-t border-white/10 pt-5">
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="w-4 h-4 text-[#E7B85A]" />
                <h3 className="font-display text-xl font-semibold text-[#F8F5EE]">
                  Classements par Défi (Records du Quartier)
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {MISSIONS.map((m) => {
                  const playerRec = records.challengesById[m.id];
                  const rivals = NEIGHBORHOOD_LEADERBOARD_BENCHMARKS[m.id] ?? [];
                  const rows = [
                    ...rivals.map((r) => ({ ...r, isPlayer: false })),
                    ...(playerRec
                      ? [{ handle: 'Vous (Paname)', zone: m.zoneId, score: playerRec.bestScore, isPlayer: true }]
                      : []),
                  ].sort((a, b) => b.score - a.score);

                  return (
                    <div
                      key={m.id}
                      className="p-4 rounded-xl border border-white/12 bg-white/[0.03] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[11px] text-[#9B9488]">
                            Secteur {m.zoneId} · {THEME_LABELS[m.theme]}
                          </div>
                          <h4 className="font-semibold text-sm text-[#F8F5EE]">{m.title}</h4>
                        </div>
                        {playerRec && (
                          <span className="text-xs font-mono-tabular text-emerald-300">
                            Reste {playerRec.bestTimeRemainingSec} s
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 text-xs tabular-nums">
                        {rows.slice(0, 4).map((row, idx) => (
                          <div
                            key={`${m.id}-${row.handle}-${idx}`}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded ${
                              row.isPlayer
                                ? 'bg-[#E7B85A]/15 text-[#F8F5EE] font-semibold'
                                : 'text-[#C8C1B4]'
                            }`}
                          >
                            <span>
                              #{idx + 1} · {row.handle} ({row.zone})
                            </span>
                            <span className="font-mono-tabular">{row.score} pts</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
            {/* Monument Rail */}
            <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-white/10 overflow-y-auto p-3 space-y-1">
              {MONUMENTS.map((m) => {
                const found = discoveredMonuments.includes(m.id);
                const sealed = solvedQuizzes.includes(m.id);
                const active = m.id === selected.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectMonument(m.id)}
                    className={`cursor-pointer w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                      active
                        ? 'border-[#E7B85A]/70 bg-[#E7B85A]/12 text-[#F8F5EE]'
                        : 'border-transparent hover:bg-white/5 text-[#D5CFC2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm truncate">{m.shortName}</span>
                      {sealed ? (
                        <span className="text-[11px] text-emerald-400 font-medium shrink-0">
                          Sceau acquis
                        </span>
                      ) : found ? (
                        <span className="text-[11px] text-[#E7B85A] font-medium shrink-0">
                          Découvert
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#847E72] shrink-0">À explorer</span>
                      )}
                    </div>
                    <div className="text-xs text-[#9B9488] mt-0.5 truncate">{m.district}</div>
                  </button>
                );
              })}
            </div>

            {/* Monument Detail */}
            <div className="md:col-span-8 overflow-y-auto p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#B9B2A4]">
                    <span>{selected.district}</span>
                    <span aria-hidden="true">·</span>
                    <span>{selected.era}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{selected.heightLabel}</span>
                  </div>
                  <h3 className="font-display text-3xl font-semibold text-[#F8F5EE] mt-1">
                    {selected.name}
                  </h3>
                  <p className="text-xs text-[#A7A094] mt-1">
                    Architecte(s) : {selected.architect}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (sceneStatus !== 'ready' || !onTeleport(selected.id)) {
                          setMonumentActionError(sceneUnavailableMsg);
                          return;
                        }
                        setMonumentActionError(null);
                        onClose();
                      }}
                      className={`cursor-pointer flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        sceneStatus === 'ready'
                          ? 'bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C]'
                          : 'bg-[#E7B85A]/45 text-[#14161C]/80 border border-[#E7B85A]/40'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>S’y rendre</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (sceneStatus !== 'ready' || !onInspect(selected.id)) {
                          setMonumentActionError(sceneUnavailableMsg);
                          return;
                        }
                        setMonumentActionError(null);
                        onClose();
                      }}
                      className={`cursor-pointer flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                        sceneStatus === 'ready'
                          ? 'border-white/14 hover:border-[#E7B85A]/60 text-[#F6F3EC]'
                          : 'border-white/10 text-[#9B9488]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5 text-[#E7B85A]" />
                      <span>Inspecter 3D</span>
                    </button>
                  </div>

                  {monumentActionError && (
                    <p role="alert" className="text-[11px] text-rose-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{monumentActionError}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3 border-t border-white/10 pt-4">
                <p className="text-sm leading-relaxed text-[#E3DDD0]">{selected.summary}</p>
                <div className="p-3.5 rounded-lg bg-white/[0.04] border border-white/10">
                  <p className="text-xs font-semibold text-[#E7B85A] mb-1">Anecdote historique</p>
                  <p className="text-sm leading-relaxed text-[#D5CFC2]">{selected.anecdote}</p>
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold tracking-wide text-[#D5CFC2]">
                    Médaillons du quartier (+300 € chacun)
                  </h4>
                  <span className="text-xs text-[#E7B85A] tabular-nums">
                    {collectedHere} / {monumentMedallions.length} trouvés
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {monumentMedallions.map((med) => {
                    const got = collectedMedallions.includes(med.id);
                    return (
                      <div
                        key={med.id}
                        className={`p-2.5 rounded-lg border text-xs ${
                          got
                            ? 'border-emerald-400/35 bg-emerald-500/10 text-[#DCEEE4]'
                            : 'border-white/10 bg-white/[0.03] text-[#ACA598]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-medium mb-1">
                          {got && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          <span>{got ? 'Médaillon acquis' : 'Indice'}</span>
                        </div>
                        <p className="leading-snug">{med.hint}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-white/10 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold tracking-wide text-[#E7B85A]">
                    Défi d’Histoire (+400 €)
                  </h4>
                  {!isDiscovered && (
                    <span className="text-xs text-[#9B9488]">
                      Approchez-vous du monument ou répondez directement
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium text-[#F6F3EC] mb-3">{selected.quiz.question}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selected.quiz.choices.map((choice, idx) => {
                    const isCorrect = idx === selected.quiz.correctIndex;
                    const showSolved = isQuizSolved && isCorrect;
                    const showWrong = wrongChoice === idx;
                    return (
                      <button
                        key={choice}
                        type="button"
                        disabled={isQuizSolved}
                        onClick={() => handleAnswer(idx)}
                        className={`cursor-pointer text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors ${
                          showSolved
                            ? 'border-emerald-400/60 bg-emerald-500/18 text-[#F2FBF6]'
                            : showWrong
                            ? 'border-rose-400/60 bg-rose-500/15 text-rose-200'
                            : 'border-white/12 bg-white/[0.04] hover:border-[#E7B85A]/60 text-[#E5DFD3]'
                        }`}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>

                {isQuizSolved && (
                  <p className="mt-3 text-xs text-emerald-300 leading-relaxed">
                    Bravo ! {selected.quiz.explanation}
                  </p>
                )}
                {wrongChoice !== null && !isQuizSolved && (
                  <p className="mt-2 text-xs text-rose-300">
                    Ce n’est pas la bonne réponse. Essayez une autre proposition.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
