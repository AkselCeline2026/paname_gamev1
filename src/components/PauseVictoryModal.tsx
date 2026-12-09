import React from 'react';
import { BookOpen, Car, Play, RotateCcw, Video } from 'lucide-react';
import { MEDALLIONS, MISSIONS, MONUMENTS } from '../game/data/monuments';
import { GamePhase } from '../game/types';

interface PauseVictoryModalProps {
  phase: Extract<GamePhase, 'paused' | 'victory' | 'busted'>;
  bustedReason: 'arrested' | 'wrecked' | null;
  canSecondWind: boolean;
  discoveredCount: number;
  medallionsCount: number;
  completedMissionsCount: number;
  cash: number;
  onResume: () => void;
  onRespawn: () => void;
  onSecondWindAd: () => void;
  onRestart: () => void;
  onOpenCodex: () => void;
  onOpenGarage: () => void;
}

export const PauseVictoryModal: React.FC<PauseVictoryModalProps> = ({
  phase,
  bustedReason,
  canSecondWind,
  discoveredCount,
  medallionsCount,
  completedMissionsCount,
  cash,
  onResume,
  onRespawn,
  onSecondWindAd,
  onRestart,
  onOpenCodex,
  onOpenGarage,
}) => {
  const isVictory = phase === 'victory';
  const isBusted = phase === 'busted';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 16, 0.84)' }}
    >
      <div className="w-full max-w-md rounded-xl border border-white/14 bg-[#16181F] text-[#F6F3EC] p-6 sm:p-7 shadow-2xl">
        <p
          className={`text-xs tracking-[0.2em] uppercase font-medium mb-1 ${
            isBusted ? 'text-rose-400' : 'text-[#E7B85A]'
          }`}
        >
          {isBusted
            ? bustedReason === 'wrecked'
              ? 'Véhicule détruit'
              : 'Interpellé par la Police'
            : isVictory
            ? 'Roi de Paris'
            : 'Pause'}
        </p>

        <h2 className="font-display text-3xl font-semibold text-[#F8F5EE]">
          {isBusted
            ? bustedReason === 'wrecked'
              ? 'Évacuation d’urgence'
              : 'Menotté sur le pavé'
            : isVictory
            ? 'Maître des Rues de la Lumière'
            : 'Partie en pause'}
        </h2>

        <p className="mt-2 text-sm text-[#D5CFC2] leading-relaxed">
          {isBusted
            ? 'La Préfecture saisit 200 € si vous rentrez au Champ-de-Mars — ou utilisez le Second Souffle pour repartir immédiatement ici.'
            : isVictory
            ? 'Tous les défis parisiens accomplis et les monuments historiques explorés.'
            : 'Reprenez le volant, passez au Garage ou lancez un nouveau défi express.'}
        </p>

        <div className="mt-5 py-3.5 px-4 rounded-lg border border-white/10 bg-white/[0.04] flex items-center justify-between text-xs sm:text-sm tabular-nums">
          <div>
            <div className="text-[#9B9488] text-xs">Cagnotte</div>
            <div className="font-mono-tabular font-semibold text-emerald-400 mt-0.5">
              {cash.toLocaleString('fr-FR')} €
            </div>
          </div>
          <div className="h-7 w-px bg-white/10" />
          <div>
            <div className="text-[#9B9488] text-xs">Défis</div>
            <div className="font-semibold text-[#F8F5EE] mt-0.5">
              {completedMissionsCount} / {MISSIONS.length}
            </div>
          </div>
          <div className="h-7 w-px bg-white/10" />
          <div>
            <div className="text-[#9B9488] text-xs">Monuments</div>
            <div className="font-semibold text-[#E7B85A] mt-0.5">{discoveredCount} / {MONUMENTS.length}</div>
          </div>
          <div className="h-7 w-px bg-white/10" />
          <div>
            <div className="text-[#9B9488] text-xs">Médaillons</div>
            <div className="font-semibold text-[#F8F5EE] mt-0.5">{medallionsCount} / {MEDALLIONS.length}</div>
          </div>
        </div>

        <div className="mt-5 text-xs text-[#A7A094] leading-relaxed">
          Commandes : ZQSD / Flèches pour bouger · Shift / N pour Nitro · Espace pour Drift · F pour
          Vélib’/voiture/bateau · E pour parler/entrer/Métro · B Garage · R Radio.
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          {isBusted ? (
            <>
              {canSecondWind && (
                <button
                  type="button"
                  onClick={onSecondWindAd}
                  className="cursor-pointer w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C] text-sm font-semibold transition-colors"
                >
                  <Video className="w-4 h-4" />
                  <span>Second souffle (Vidéo 5 s · Repartir ici)</span>
                </button>
              )}
              <button
                type="button"
                onClick={onRespawn}
                className={`cursor-pointer w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${
                  canSecondWind
                    ? 'border border-white/16 hover:border-white/30 text-[#F6F3EC]'
                    : 'bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C]'
                }`}
              >
                <Play className="w-4 h-4" />
                <span>Repartir du Champ-de-Mars (-200 €)</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onResume}
              className="cursor-pointer w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C] text-sm font-semibold transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>{isVictory ? 'Continuer en mode libre' : 'Reprendre la partie'}</span>
            </button>
          )}

          {!isBusted && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenCodex}
                className="cursor-pointer flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-white/14 hover:border-[#E7B85A]/60 text-xs sm:text-sm font-medium text-[#F6F3EC] transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-[#E7B85A]" />
                <span>Défis & Records</span>
              </button>

              <button
                type="button"
                onClick={onOpenGarage}
                className="cursor-pointer flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-white/14 hover:border-[#E7B85A]/60 text-xs sm:text-sm font-medium text-[#F6F3EC] transition-colors whitespace-nowrap"
              >
                <Car className="w-4 h-4 text-[#E7B85A]" />
                <span>Garage</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onRestart}
            className="cursor-pointer w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-white/10 hover:bg-white/5 text-sm font-medium text-[#D5CFC2] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Nouvelle partie</span>
          </button>
        </div>
      </div>
    </div>
  );
};
