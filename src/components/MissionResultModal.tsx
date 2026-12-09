import React from 'react';
import { Award, CheckCircle2, Compass, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { NEIGHBORHOOD_LEADERBOARD_BENCHMARKS } from '../game/data/persistence';
import { MissionResultSummary } from '../game/types';

interface MissionResultModalProps {
  summary: MissionResultSummary;
  onReplay: () => void;
  onClose: () => void;
}

export const MissionResultModal: React.FC<MissionResultModalProps> = ({
  summary,
  onReplay,
  onClose,
}) => {
  const rivals = NEIGHBORHOOD_LEADERBOARD_BENCHMARKS[summary.missionId] ?? [];
  const topRivalScore = rivals.length > 0 ? Math.max(...rivals.map((r) => r.score)) : null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 16, 0.82)' }}
    >
      <div
        className={`w-full max-w-lg rounded-xl border ${
          summary.success ? 'border-[#E7B85A]/55' : 'border-rose-400/50'
        } bg-[#16181F] text-[#F6F3EC] p-6 sm:p-7 shadow-2xl`}
      >
        <div
          className={`flex items-center gap-2 text-xs uppercase tracking-[0.2em] font-medium ${
            summary.success ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {summary.success ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <XCircle className="w-4 h-4" />
          )}
          <span>{summary.success ? 'Contrat rempli' : 'Contrat expiré'}</span>
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F8F5EE] mt-1.5">
          {summary.title}
        </h2>

        {summary.success ? (
          <>
            <p className="mt-1.5 text-xs sm:text-sm text-[#D5CFC2] leading-relaxed">
              Livraison validée avec {summary.timeRemainingSec} s restantes au chronomètre.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3 tabular-nums">
              <div className="p-3.5 rounded-lg border border-emerald-400/35 bg-emerald-500/10">
                <div className="text-[11px] uppercase tracking-wider text-emerald-300">
                  Gain total
                </div>
                <div className="font-mono-tabular text-2xl font-semibold text-emerald-300 mt-0.5">
                  +{summary.rewardCash.toLocaleString('fr-FR')} €
                </div>
                {summary.intactBonus > 0 && (
                  <div className="mt-0.5 text-[11px] text-emerald-200">
                    Dont +{summary.intactBonus} € colis intact
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-lg border border-white/12 bg-white/[0.04]">
                <div className="text-[11px] uppercase tracking-wider text-[#B9B2A4]">
                  Score obtenu
                </div>
                <div className="font-mono-tabular text-2xl font-semibold text-[#E7B85A] mt-0.5">
                  {summary.score.toLocaleString('fr-FR')}
                </div>
                {summary.isNewBest && (
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-300 font-medium">
                    <Award className="w-3.5 h-3.5" />
                    <span>Nouveau record personnel</span>
                  </div>
                )}
              </div>
            </div>

            {rivals.length > 0 && (
              <div className="mt-4 p-4 rounded-lg border border-white/12 bg-white/[0.03]">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#E7B85A]">
                  <span className="flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" />
                    <span>Classement du quartier</span>
                  </span>
                  {topRivalScore !== null && summary.score >= topRivalScore && (
                    <span className="text-emerald-300 text-[11px]">
                      1re place du secteur !
                    </span>
                  )}
                </div>
                <div className="mt-2.5 space-y-1.5 text-xs tabular-nums">
                  {rivals.map((r) => {
                    const beaten = summary.score >= r.score;
                    return (
                      <div
                        key={r.handle}
                        className="flex items-center justify-between py-1 border-b border-white/8 last:border-none"
                      >
                        <span className="text-[#EAE4D7]">
                          {r.handle}{' '}
                          <span className="text-[#9B9488]">· Secteur {r.zone}</span>
                        </span>
                        <span
                          className={`font-mono-tabular font-medium ${
                            beaten ? 'text-emerald-300' : 'text-[#D5CFC2]'
                          }`}
                        >
                          {r.score.toLocaleString('fr-FR')} pts
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="mt-2 text-xs sm:text-sm text-[#D5CFC2] leading-relaxed">
            Le chronomètre est tombé à zéro avant l’arrivée. Ajustez votre itinéraire via les ponts
            ou améliorez votre moteur au Garage avant de retenter ce défi.
          </p>
        )}

        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="cursor-pointer flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C] text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Rejouer ce défi</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-white/16 hover:border-white/35 text-[#F6F3EC] text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Compass className="w-4 h-4 text-[#E7B85A]" />
            <span>Continuer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
