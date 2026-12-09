import React from 'react';
import { AlertTriangle, Car, Compass, Flame, Loader2, Package, Smartphone } from 'lucide-react';
import { MISSIONS } from '../game/data/monuments';
import { SceneStatus } from '../game/types';

interface TitleScreenProps {
  introCompleted: boolean;
  sceneStatus: SceneStatus;
  sceneError: string | null;
  blockedActionMessage: string | null;
  onStartCourierCampaign: () => void;
  onStartFreeMode: () => void;
  onStartChallengesMode: () => void;
  onOpenGarage: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  introCompleted,
  sceneStatus,
  sceneError,
  blockedActionMessage,
  onStartCourierCampaign,
  onStartFreeMode,
  onStartChallengesMode,
  onOpenGarage,
}) => {
  const introMission = MISSIONS.find((m) => m.isIntro);
  const sceneUnavailable = sceneStatus === 'unavailable';
  const sceneLoading = sceneStatus === 'loading';

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none select-none">
      {/* Top sky scrim */}
      <div
        className="w-full pt-7 sm:pt-10 pb-10 px-6 flex flex-col items-center text-center"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,17,24,0.88) 0%, rgba(14,17,24,0.45) 68%, rgba(14,17,24,0) 100%)',
        }}
      >
        <svg
          width="58"
          height="58"
          viewBox="0 0 68 68"
          fill="none"
          aria-hidden="true"
          className="mb-2"
        >
          <circle cx="34" cy="34" r="30" stroke="#E7B85A" strokeWidth="1.4" strokeOpacity="0.7" />
          <path
            d="M34 10L36.8 29L42 49H26L31.2 29L34 10Z"
            stroke="#F6F3EC"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M29 35H39" stroke="#E7B85A" strokeWidth="1.5" />
          <path d="M27.5 42H40.5" stroke="#E7B85A" strokeWidth="1.5" />
          <path d="M16 53H52" stroke="#E7B85A" strokeWidth="1.2" strokeLinecap="round" />
        </svg>

        <p className="text-xs tracking-[0.26em] uppercase text-[#E7B85A] font-medium mb-1.5">
          Coursier Paname · Paris 75 · Secteurs 93 & 94
        </p>

        <h1
          className="font-display text-4xl sm:text-6xl font-semibold tracking-tight text-[#F8F5EE] max-w-2xl"
          style={{ textWrap: 'balance', textShadow: '0 4px 24px rgba(0,0,0,0.45)' }}
        >
          Paname Stories
        </h1>

        <p className="mt-2.5 text-sm sm:text-base text-[#EAE4D7] max-w-xl leading-relaxed">
          Enfourchez votre scooter entre les avenues haussmanniennes, livrez vos colis urgents
          aux commerçants parisiens et préparez vos véhicules au garage.
        </p>

        {!introCompleted && introMission && (
          <div className="mt-3 px-3.5 py-1.5 rounded-lg border border-[#E7B85A]/45 bg-[#141822]/85 text-xs text-[#F5EAD3]">
            <span className="font-semibold text-[#E7B85A]">Mission d’initiation :</span>{' '}
            {introMission.title} · {introMission.timeLimitSec} s · +{introMission.rewardCash} €
          </div>
        )}

        {sceneLoading && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-sky-400/40 bg-[#141822]/90 text-xs text-sky-200"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-300" />
            <span>Chargement de la scène 3D de Paris en cours…</span>
          </div>
        )}

        {sceneUnavailable && (
          <div
            role="alert"
            className="pointer-events-auto mt-3 max-w-xl px-4 py-2.5 rounded-lg border border-amber-400/50 bg-[#1B1E26]/95 text-xs text-[#F6F3EC] shadow-lg"
          >
            <div className="flex items-center justify-center gap-2 font-semibold text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Rendu 3D indisponible</span>
            </div>
            <p className="mt-1 text-[#D5CFC2]">
              {sceneError ?? 'WebGL n’est pas actif sur ce navigateur.'} Vous pouvez toujours
              consulter les contrats, les records, les fiches des monuments et le garage.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Mode Selection CTAs & Control Hint Line */}
      <div
        className="w-full pb-6 sm:pb-10 pt-10 px-4 sm:px-6 flex flex-col items-center gap-3.5"
        style={{
          background:
            'linear-gradient(0deg, rgba(14,17,24,0.92) 0%, rgba(14,17,24,0.5) 70%, rgba(14,17,24,0) 100%)',
        }}
      >
        {blockedActionMessage && (
          <div
            role="alert"
            className="pointer-events-auto max-w-xl px-4 py-2 rounded-lg border border-rose-400/55 bg-[#1D161C]/95 text-xs sm:text-sm text-rose-100 text-center shadow-lg"
          >
            {blockedActionMessage}
          </div>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onStartCourierCampaign}
            aria-disabled={sceneStatus !== 'ready'}
            className={`cursor-pointer flex items-center gap-2 px-5 sm:px-6 py-3 rounded-lg font-semibold text-sm sm:text-base tracking-wide shadow-lg transition-transform duration-150 whitespace-nowrap ${
              sceneStatus === 'ready'
                ? 'bg-[#E7B85A] hover:bg-[#f0c770] active:scale-[0.98] text-[#14161C]'
                : 'bg-[#E7B85A]/45 text-[#14161C]/80 border border-[#E7B85A]/40'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>
              {introCompleted
                ? 'Reprendre la route · Paname'
                : 'Initiation · Premier Colis'}
            </span>
          </button>

          <button
            type="button"
            onClick={onStartChallengesMode}
            className="cursor-pointer flex items-center gap-2 px-4 sm:px-5 py-3 rounded-lg border border-sky-400/60 bg-[#141822]/90 hover:border-sky-300 text-[#F8F5EE] font-semibold text-sm sm:text-base tracking-wide shadow-lg transition-colors whitespace-nowrap"
          >
            <Flame className="w-4 h-4 text-sky-300" />
            <span>Contrats, Records & Monuments</span>
          </button>

          <button
            type="button"
            onClick={onStartFreeMode}
            aria-disabled={sceneStatus !== 'ready'}
            className={`cursor-pointer flex items-center gap-2 px-4 py-3 rounded-lg border text-sm tracking-wide transition-colors whitespace-nowrap ${
              sceneStatus === 'ready'
                ? 'border-white/20 bg-[#141822]/90 hover:border-[#E7B85A]/60 text-[#EAE4D7] font-medium'
                : 'border-white/10 bg-[#141822]/70 text-[#9B9488]'
            }`}
          >
            <Compass className="w-4 h-4 text-[#E7B85A]" />
            <span>Mode Libre</span>
          </button>

          <button
            type="button"
            onClick={onOpenGarage}
            className="cursor-pointer flex items-center gap-2 px-4 py-3 rounded-lg border border-white/20 bg-[#141822]/90 hover:border-[#E7B85A]/60 text-[#EAE4D7] font-medium text-sm tracking-wide transition-colors whitespace-nowrap"
          >
            <Car className="w-4 h-4 text-[#E7B85A]" />
            <span>Garage</span>
          </button>
        </div>

        <div className="flex flex-col items-center gap-1 text-center">
          <p className="hidden sm:block text-xs text-[#D6CFC2] tracking-wide">
            ZQSD Conduire · Shift Nitro · Espace Drift · F Monter / Vélib’ · E Parler / Entrer · B Garage · R Radio
          </p>
          <p className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#B9B2A4]">
            <Smartphone className="w-3.5 h-3.5 text-[#E7B85A] shrink-0" />
            <span>
              Sur mobile : commandes tactiles affichées automatiquement dès l’entrée en jeu (bouton Tactile dans le HUD).
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};
