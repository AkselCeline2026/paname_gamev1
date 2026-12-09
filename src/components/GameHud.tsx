import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Car,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Gamepad2,
  Moon,
  Pause,
  Radio,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { MEDALLIONS, MISSIONS, MONUMENTS, MONUMENT_BY_ID } from '../game/data/monuments';
import { CameraMode, HudSnapshot, MonumentId, RadioStationId, TimeOfDay } from '../game/types';

type TouchControlKey = 'forward' | 'backward' | 'left' | 'right' | 'brake' | 'nitro';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  dockCollapsed: boolean;
  toastText: string | null;
  onToggleDock: () => void;
  onToggleMute: () => void;
  onOpenCodex: (monumentId?: MonumentId) => void;
  onOpenGarage: () => void;
  onDismissGarageSuggestion: () => void;
  onOpenPause: () => void;
  onChangeTime: (tod: TimeOfDay) => void;
  onChangeCamera: (mode: CameraMode) => void;
  onTeleport: (id: MonumentId) => void;
  onStopInspection: () => void;
  onToggleVehicle: () => void;
  onStartMission: (missionId: string) => void;
  onCycleRadio: () => void;
  onUseMetro: () => void;
  onTalkNpc: () => void;
  onBuildingInteract: () => void;
  onPunch: () => void;
  onTouchControl: (key: TouchControlKey, active: boolean) => void;
}

const RADIO_LABELS: Record<RadioStationId, string> = {
  frenchtouch: '101.2 French Touch',
  rap: '94.8 Paname Rap',
  fanfare: '104.5 Fanfare République',
  info: '88.4 Info Périph’',
  off: 'Radio Coupée',
};

const TIME_OPTIONS: { id: TimeOfDay; label: string; Icon: React.FC<{ className?: string }> }[] = [
  { id: 'morning', label: 'Matin', Icon: Sunrise },
  { id: 'golden', label: 'Doré', Icon: Sun },
  { id: 'twilight', label: 'Crépuscule', Icon: Sunset },
  { id: 'night', label: 'Nuit', Icon: Moon },
];

function detectTouchViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse =
    typeof window.matchMedia === 'function' &&
    (window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(any-pointer: coarse)').matches);
  const touchPoints =
    typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  return coarse || touchPoints || window.innerWidth < 900;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  dockCollapsed,
  toastText,
  onToggleDock,
  onToggleMute,
  onOpenCodex,
  onOpenGarage,
  onDismissGarageSuggestion,
  onOpenPause,
  onChangeTime,
  onChangeCamera,
  onTeleport,
  onStopInspection,
  onToggleVehicle,
  onStartMission,
  onCycleRadio,
  onUseMetro,
  onTalkNpc,
  onBuildingInteract,
  onPunch,
  onTouchControl,
}) => {
  const [activeTab, setActiveTab] = useState<'voyage' | 'lumiere'>('voyage');
  const [touchMode, setTouchMode] = useState<boolean>(detectTouchViewport);
  const [touchModeManual, setTouchModeManual] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || touchModeManual) return;
    const onResize = () => setTouchMode(detectTouchViewport());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [touchModeManual]);

  const bindTouchKey = (key: TouchControlKey) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onTouchControl(key, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      onTouchControl(key, false);
    },
    onPointerLeave: () => onTouchControl(key, false),
    onPointerCancel: () => onTouchControl(key, false),
  });

  const nearbyMonument = hud.nearbyMonumentId
    ? MONUMENT_BY_ID[hud.nearbyMonumentId]
    : null;
  const inspectingMonument = hud.inspectingMonumentId
    ? MONUMENT_BY_ID[hud.inspectingMonumentId]
    : null;
  const nearbyMission = hud.nearbyMissionId
    ? MISSIONS.find((m) => m.id === hud.nearbyMissionId)
    : null;
  const activeMission = hud.activeMissionId
    ? MISSIONS.find((m) => m.id === hud.activeMissionId)
    : null;

  const healthVal = hud.inVehicle ? hud.vehicleHealth : hud.playerHealth;

  // Radar scaling: covers ~120 world units radius around player
  const radarRadiusPx = 54;
  const radarWorldRange = 120;

  const showEiffelMedallionCue =
    hud.nearbyMonumentId === 'eiffel' &&
    !hud.activeMissionId &&
    !hud.collectedMedallions.includes('med-eiffel-1');

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none flex flex-col justify-between p-2.5 sm:p-5">
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left: District, Discovery Progress & Active Mission */}
        <div className="flex flex-col gap-2">
          <div
            className="px-4 py-2.5 rounded-lg border border-white/12 text-[#F6F3EC]"
            style={{ backgroundColor: 'rgba(17, 19, 24, 0.88)' }}
          >
            <div className="flex items-center gap-2 text-xs text-[#E7B85A] font-medium">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-[240px]">{hud.currentDistrict}</span>
            </div>
            <div className="mt-1 flex items-center gap-2.5 text-xs text-[#D5CFC2] tabular-nums">
              <span>
                Monuments <strong className="text-[#F6F3EC]">{hud.discoveredMonuments.length}/{MONUMENTS.length}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Médaillons <strong className="text-[#E7B85A]">{hud.collectedMedallions.length}/{MEDALLIONS.length}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Contrats <strong className="text-emerald-400">{hud.completedMissions.length}/{MISSIONS.length}</strong>
              </span>
            </div>
          </div>

          {hud.activeMissionLabel && (
            <div
              className={`px-4 py-2 rounded-lg border text-xs text-[#F8F5EE] max-w-[315px] transition-colors ${
                hud.fragileShockAlert ? 'border-rose-500' : 'border-[#38bdf8]/45'
              }`}
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
            >
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium text-[#38bdf8] truncate">
                  {activeMission
                    ? `${activeMission.title}${
                        activeMission.steps.length > 1
                          ? ` · ${hud.activeMissionStepIndex + 1}/${activeMission.steps.length}`
                          : ''
                      }`
                    : 'Défi en cours'}
                </span>
                <span className="font-mono-tabular font-semibold text-[#F8F5EE] shrink-0">
                  {hud.activeMissionTimer} s
                </span>
              </div>
              <p className="mt-0.5 text-[#F8F5EE] font-medium">{hud.activeMissionLabel}</p>
              {hud.activeMissionControlHint && (
                <p className="mt-1 text-[11px] text-[#E7B85A] leading-snug">
                  {hud.activeMissionControlHint}
                </p>
              )}
              {hud.activeChallengeProgress && activeMission?.challengeKind === 'stunt-radar' && (
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#E7B85A] font-mono-tabular">
                  <span>
                    Radars {hud.activeChallengeProgress.radars}/{activeMission.targetRadars ?? 2}
                  </span>
                  <span>
                    Sauts {hud.activeChallengeProgress.jumps}/{activeMission.targetJumps ?? 1}
                  </span>
                  <span>
                    Drift {Math.round(hud.activeChallengeProgress.driftScore)}/
                    {activeMission.targetDriftPts ?? 400}
                  </span>
                </div>
              )}
              {hud.activeChallengeProgress && activeMission?.challengeKind === 'evasion-survive' && (
                <div className="mt-1.5 text-[11px] text-amber-300 font-mono-tabular">
                  Tenir encore {Math.max(0, hud.activeMissionTimer)} s sous alerte police
                </div>
              )}
              {activeMission?.minVehicleHealthPct && hud.inVehicle && (
                <div className="mt-2 pt-1.5 border-t border-white/10">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <span className={hud.fragileShockAlert ? 'text-rose-300 font-semibold' : 'text-[#D5CFC2]'}>
                      {hud.fragileShockAlert ? 'Choc ! État du colis' : 'État du colis / Bonus intact'}
                    </span>
                    <span
                      className={
                        hud.vehicleHealth >= activeMission.minVehicleHealthPct
                          ? 'text-emerald-300 font-semibold'
                          : 'text-rose-400 font-semibold'
                      }
                    >
                      {hud.vehicleHealth >= activeMission.minVehicleHealthPct
                        ? `${hud.vehicleHealth}% · +400 €`
                        : `${hud.vehicleHealth}% · Perdu`}
                    </span>
                  </div>
                  <div className="relative mt-1 w-full h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        hud.fragileShockAlert
                          ? 'bg-rose-500'
                          : hud.vehicleHealth >= activeMission.minVehicleHealthPct + 18
                          ? 'bg-emerald-400'
                          : hud.vehicleHealth >= activeMission.minVehicleHealthPct
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, hud.vehicleHealth))}%` }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-0.5 bg-[#F8F5EE]"
                      style={{ left: `${activeMission.minVehicleHealthPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {hud.suggestGarageUpgrade && !hud.activeMissionLabel && (
            <div
              className="pointer-events-auto px-4 py-2.5 rounded-lg border border-[#E7B85A]/65 text-xs text-[#F8F5EE] max-w-[315px] shadow-lg"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.94)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-[#E7B85A]">
                    Première paie reçue : {hud.cash.toLocaleString('fr-FR')} €
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#D5CFC2] leading-snug">
                    Passez au Garage pour booster votre moteur, Nitro ou débloquer la Fourgonnette.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onDismissGarageSuggestion}
                  aria-label="Fermer la suggestion"
                  className="cursor-pointer text-[#9B9488] hover:text-white text-xs px-1"
                >
                  ×
                </button>
              </div>
              <button
                type="button"
                onClick={onOpenGarage}
                className="cursor-pointer mt-2 w-full py-1.5 px-3 rounded-md bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C] font-semibold text-xs transition-colors"
              >
                Ouvrir le Garage (B)
              </button>
            </div>
          )}

          {/* Radio Parisienne Widget (compact, clickable, R hotkey) */}
          <div className="pointer-events-auto flex flex-col gap-1 max-w-[290px]">
            <button
              type="button"
              onClick={onCycleRadio}
              title="Changer de station FM (R)"
              className="cursor-pointer self-start flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/12 hover:border-[#E7B85A]/60 text-xs text-[#F6F3EC] transition-colors"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.88)' }}
            >
              <Radio
                className={`w-3.5 h-3.5 shrink-0 ${
                  hud.radioStation === 'off' ? 'text-[#8C867A]' : 'text-[#E7B85A]'
                }`}
              />
              <span className="font-medium truncate">{RADIO_LABELS[hud.radioStation]}</span>
              <span className="text-[10px] font-mono-tabular text-[#A9A295] border border-white/15 rounded px-1">
                R
              </span>
            </button>
            {hud.radioHeadline && hud.radioStation !== 'off' && (
              <div
                className="px-3 py-1.5 rounded-lg border border-[#E7B85A]/30 text-[11px] leading-snug text-[#EAE4D7]"
                style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
              >
                {hud.radioHeadline}
              </div>
            )}
            {hud.republiqueChantLine && (
              <div
                className="px-3 py-1.5 rounded-lg border border-violet-400/55 text-[11px] leading-snug text-[#F3EAFF] font-medium"
                style={{ backgroundColor: 'rgba(26, 17, 36, 0.92)' }}
              >
                {hud.republiqueChantLine}
              </div>
            )}
            {hud.streetChatter && (
              <div
                className="px-3 py-1.5 rounded-lg border border-emerald-400/35 text-[11px] leading-snug text-[#E2F4EB]"
                style={{ backgroundColor: 'rgba(17, 22, 24, 0.92)' }}
              >
                {hud.streetChatter}
              </div>
            )}
            {showEiffelMedallionCue && !hud.activeMissionLabel && (
              <div
                className="px-3 py-1.5 rounded-lg border border-[#E7B85A]/45 text-[11px] leading-snug text-[#F5EAD3] flex items-center gap-1.5"
                style={{ backgroundColor: 'rgba(17, 19, 24, 0.9)' }}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E7B85A] shrink-0" />
                <span>
                  Lueur dorée sous les piliers Eiffel : un médaillon brille tout près.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Center Notification Toast */}
        {toastText && (
          <div
            className="hidden md:flex items-center px-5 py-2.5 rounded-lg border border-[#E7B85A]/50 text-sm font-medium text-[#F8F5EE] shadow-lg"
            style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
          >
            {toastText}
          </div>
        )}

        {/* Top-Right: GTA Wanted Stars + Cash + Health + Actions */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={onOpenGarage}
              title="Garage & Tuning (B)"
              className="cursor-pointer flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-white/12 text-xs font-medium text-[#F6F3EC] hover:border-[#E7B85A]/60 transition-colors whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.88)' }}
            >
              <Car className="w-3.5 h-3.5 text-[#E7B85A]" />
              <span>Garage (B)</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCodex()}
              title="Défis Express, Records & Codex (C)"
              className="cursor-pointer flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border border-white/12 text-xs font-medium text-[#F6F3EC] hover:border-[#E7B85A]/60 transition-colors whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.88)' }}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#E7B85A]" />
              <span>Défis & Codex (C)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTouchModeManual(true);
                setTouchMode((t) => !t);
              }}
              title="Afficher / masquer les commandes tactiles mobile"
              aria-label="Commandes tactiles"
              aria-pressed={touchMode}
              className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors shrink-0 ${
                touchMode
                  ? 'border-[#E7B85A] text-[#E7B85A]'
                  : 'border-white/12 text-[#A9A295] hover:border-[#E7B85A]/60 hover:text-[#F6F3EC]'
              }`}
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.88)' }}
            >
              <Gamepad2 className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline sm:inline">Tactile</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Activer le son (M)' : 'Couper le son (M)'}
              aria-label={muted ? 'Activer le son' : 'Couper le son'}
              className="cursor-pointer p-2 rounded-lg border border-white/12 text-[#F6F3EC] hover:border-[#E7B85A]/60 transition-colors shrink-0"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.88)' }}
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-[#A9A295]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#E7B85A]" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenPause}
              title="Pause (Échap)"
              aria-label="Pause"
              className="cursor-pointer p-2 rounded-lg border border-white/12 text-[#F6F3EC] hover:border-[#E7B85A]/60 transition-colors shrink-0"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.88)' }}
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* GTA Cash / Wanted / Health Cluster */}
          <div
            className="px-3.5 py-2 rounded-lg border border-white/12 flex flex-col items-end gap-1.5"
            style={{ backgroundColor: 'rgba(17, 19, 24, 0.88)' }}
          >
            {/* Wanted Stars */}
            <div className="flex items-center gap-1" aria-label={`Indice de recherche : ${hud.wantedStars} étoiles`}>
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= hud.wantedStars;
                return (
                  <svg
                    key={star}
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill={active ? '#F59E0B' : 'none'}
                    stroke={active ? '#FBBF24' : 'rgba(255,255,255,0.22)'}
                    strokeWidth="2"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                );
              })}
            </div>

            {hud.wantedStars > 0 && hud.wantedEvadeProgress > 0 && (
              <div className="flex flex-col items-end gap-0.5">
                {hud.stealthEvading && (
                  <span className="text-[10px] font-medium text-emerald-300">
                    Furtif · Ruelle (×2)
                  </span>
                )}
                <div className="w-28 h-1 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full ${hud.stealthEvading ? 'bg-emerald-400' : 'bg-[#38bdf8]'}`}
                    style={{ width: `${Math.round(hud.wantedEvadeProgress * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {(hud.helicopterActive || hud.roadblockCount > 0) && (
              <div className="flex flex-col items-end gap-0.5 text-[11px] font-medium tabular-nums">
                {hud.helicopterActive && (
                  <span className={hud.inHeliSpotlight ? 'text-rose-400' : 'text-amber-300'}>
                    {hud.inHeliSpotlight ? 'Hélicoptère · Repéré !' : 'Hélicoptère en vol'}
                  </span>
                )}
                {hud.roadblockCount > 0 && (
                  <span className="text-orange-400">
                    {hud.roadblockCount} Barrage{hud.roadblockCount > 1 ? 's' : ''} actif{hud.roadblockCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="font-mono-tabular font-semibold text-emerald-400">
                {hud.cash.toLocaleString('fr-FR')} €
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#B9B2A4]">
                  {hud.inVehicle ? 'Véhicule' : 'Santé'}
                </span>
                <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full ${
                      healthVal > 45 ? 'bg-emerald-400' : healthVal > 20 ? 'bg-amber-400' : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, healthVal))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Toast (compact, non-blocking) */}
      {toastText && (
        <div className="md:hidden self-center px-3.5 py-1.5 rounded-lg border border-[#E7B85A]/55 bg-[#111318]/92 text-xs font-medium text-[#F8F5EE] text-center max-w-[90vw] shadow-lg">
          {toastText}
        </div>
      )}

      {/* BOTTOM AREA */}
      <div className="flex items-end justify-between gap-2 sm:gap-4">
        {/* Bottom-Left: Touch Steering (above radar) + Circular Paris Radar Minimap */}
        <div className="flex flex-col items-start gap-2 shrink-0">
          {touchMode && (
            <div
              className="pointer-events-auto touch-none flex items-center gap-1.5"
              aria-label="Direction tactile"
            >
              <button
                type="button"
                aria-label="Tourner à gauche"
                {...bindTouchKey('left')}
                className="cursor-pointer w-11 h-11 sm:w-12 sm:h-12 rounded-xl border border-white/25 bg-[#141822]/92 active:bg-[#E7B85A] active:text-[#14161C] text-[#F8F5EE] flex items-center justify-center shadow-lg select-none"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Tourner à droite"
                {...bindTouchKey('right')}
                className="cursor-pointer w-11 h-11 sm:w-12 sm:h-12 rounded-xl border border-white/25 bg-[#141822]/92 active:bg-[#E7B85A] active:text-[#14161C] text-[#F8F5EE] flex items-center justify-center shadow-lg select-none"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          )}

          <div
            className="flex flex-col items-center p-1 sm:p-1.5 rounded-full border border-white/16 shadow-xl"
            style={{ backgroundColor: 'rgba(15, 18, 24, 0.9)' }}
          >
            <svg
              className="w-[84px] h-[84px] sm:w-[108px] sm:h-[108px]"
              viewBox={`${-radarRadiusPx} ${-radarRadiusPx} ${radarRadiusPx * 2} ${radarRadiusPx * 2}`}
              aria-label="Radar de Paris"
            >
              <circle cx="0" cy="0" r={radarRadiusPx - 1} fill="#161A23" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
              {/* Crosshair */}
              <line x1={-radarRadiusPx} y1="0" x2={radarRadiusPx} y2="0" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <line x1="0" y1={-radarRadiusPx} x2="0" y2={radarRadiusPx} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />

              {/* Detection radii (police patrols & helicopter spotlight) clipped inside radar */}
              <defs>
                <clipPath id="radar-clip">
                  <circle cx="0" cy="0" r={radarRadiusPx - 1} />
                </clipPath>
              </defs>
              <g clipPath="url(#radar-clip)">
                {hud.blips.map((b, idx) => {
                  if (!b.radiusWorld) return null;
                  const rx = ((b.x - hud.playerX) / radarWorldRange) * radarRadiusPx;
                  const rz = ((b.z - hud.playerZ) / radarWorldRange) * radarRadiusPx;
                  const rPx = (b.radiusWorld / radarWorldRange) * radarRadiusPx;
                  if (b.kind === 'police') {
                    return (
                      <circle
                        key={`pr-${idx}`}
                        cx={rx}
                        cy={rz}
                        r={rPx}
                        fill="rgba(239, 68, 68, 0.08)"
                        stroke="rgba(239, 68, 68, 0.48)"
                        strokeWidth="0.9"
                        strokeDasharray="3 2"
                      />
                    );
                  }
                  if (b.kind === 'helicopter') {
                    return (
                      <circle
                        key={`hr-${idx}`}
                        cx={rx}
                        cy={rz}
                        r={rPx}
                        fill="rgba(245, 158, 11, 0.16)"
                        stroke="rgba(252, 165, 165, 0.72)"
                        strokeWidth="1"
                      />
                    );
                  }
                  return null;
                })}
              </g>

              {/* Blips */}
              {hud.blips.map((b, idx) => {
                const rx = ((b.x - hud.playerX) / radarWorldRange) * radarRadiusPx;
                const rz = ((b.z - hud.playerZ) / radarWorldRange) * radarRadiusPx;
                const d = Math.hypot(rx, rz);
                const clampedScale = d > radarRadiusPx - 5 ? (radarRadiusPx - 5) / d : 1;
                const px = rx * clampedScale;
                const pz = rz * clampedScale;

                if (b.kind === 'monument') {
                  return <circle key={`m-${idx}`} cx={px} cy={pz} r="3" fill="#E7B85A" />;
                }
                if (b.kind === 'medallion') {
                  return (
                    <polygon
                      key={`md-${idx}`}
                      points={`${px},${pz - 3.6} ${px + 3.6},${pz} ${px},${pz + 3.6} ${px - 3.6},${pz}`}
                      fill="#FDE68A"
                      stroke="#D97706"
                      strokeWidth="0.9"
                    />
                  );
                }
                if (b.kind === 'mission') {
                  return <rect key={`ms-${idx}`} x={px - 3} y={pz - 3} width="6" height="6" fill="#38bdf8" />;
                }
                if (b.kind === 'police') {
                  return <circle key={`p-${idx}`} cx={px} cy={pz} r="3.2" fill="#EF4444" stroke="#3B82F6" strokeWidth="1.2" />;
                }
                if (b.kind === 'roadblock') {
                  return (
                    <polygon
                      key={`rb-${idx}`}
                      points={`${px},${pz - 4} ${px + 4},${pz} ${px},${pz + 4} ${px - 4},${pz}`}
                      fill="#F97316"
                      stroke="#FEF3C7"
                      strokeWidth="0.8"
                    />
                  );
                }
                if (b.kind === 'helicopter') {
                  return (
                    <g key={`hl-${idx}`} transform={`translate(${px}, ${pz})`}>
                      <circle cx="0" cy="0" r="4.8" fill="none" stroke="#EF4444" strokeWidth="1.2" />
                      <line x1="-4" y1="-4" x2="4" y2="4" stroke="#FCA5A5" strokeWidth="1.2" />
                      <line x1="4" y1="-4" x2="-4" y2="4" stroke="#FCA5A5" strokeWidth="1.2" />
                    </g>
                  );
                }
                if (b.kind === 'garage') {
                  return <circle key={`g-${idx}`} cx={px} cy={pz} r="2.6" fill="#22D3EE" />;
                }
                if (b.kind === 'metro') {
                  return (
                    <g key={`mt-${idx}`} transform={`translate(${px}, ${pz})`}>
                      <circle cx="0" cy="0" r="3.6" fill="#10B981" stroke="#F8F5EE" strokeWidth="0.9" />
                    </g>
                  );
                }
                if (b.kind === 'velib') {
                  return <circle key={`vb-${idx}`} cx={px} cy={pz} r="2.6" fill="#2DD4BF" />;
                }
                if (b.kind === 'building') {
                  return <rect key={`bd-${idx}`} x={px - 2.6} y={pz - 2.6} width="5.2" height="5.2" fill="#F472B6" />;
                }
                if (b.kind === 'radar') {
                  return (
                    <circle
                      key={`rd-${idx}`}
                      cx={px}
                      cy={pz}
                      r="2.8"
                      fill="#FBBF24"
                      stroke="#14161C"
                      strokeWidth="0.9"
                    />
                  );
                }
                return <circle key={`v-${idx}`} cx={px} cy={pz} r="1.7" fill="rgba(255,255,255,0.45)" />;
              })}

              {/* Player Arrow */}
              <g transform={`rotate(${(-hud.playerHeadingRad * 180) / Math.PI + 180})`}>
                <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#F8F5EE" />
              </g>
            </svg>
          </div>
        </div>

        {/* Bottom-Center: Context Prompts + Collapsible Dock */}
        <div className="flex-1 min-w-0 flex flex-col items-center gap-2">
          {inspectingMonument ? (
            <div
              className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-lg border border-[#E7B85A]/50 text-xs sm:text-sm text-[#F8F5EE]"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
            >
              <span>
                Inspection 3D · <strong>{inspectingMonument.name}</strong> · Glisser pour pivoter
              </span>
              <button
                type="button"
                onClick={onStopInspection}
                className="cursor-pointer px-2.5 py-1 rounded bg-[#E7B85A] text-[#14161C] font-semibold text-xs whitespace-nowrap"
              >
                Quitter (E)
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {hud.nearbyBuildingLabel && hud.nearbyBuildingAction && !hud.inBoat && (
                <button
                  type="button"
                  onClick={onBuildingInteract}
                  className="pointer-events-auto cursor-pointer px-3.5 py-1.5 rounded-lg border border-pink-400/60 text-xs font-medium text-[#F8F5EE]"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
                >
                  <span className="text-pink-300 font-semibold">E</span>{' '}
                  {hud.nearbyBuildingAction === 'enter' ? (
                    <>
                      Entrer · <strong>{hud.nearbyBuildingLabel}</strong>
                    </>
                  ) : hud.nearbyBuildingAction === 'exit' ? (
                    <strong>Sortir dans Paris</strong>
                  ) : (
                    <strong>{hud.nearbyBuildingLabel}</strong>
                  )}
                </button>
              )}

              {hud.inVehicle && (
                <button
                  type="button"
                  onClick={onToggleVehicle}
                  className="pointer-events-auto cursor-pointer px-3.5 py-1.5 rounded-lg border border-[#E7B85A]/65 text-xs font-medium text-[#F8F5EE] hover:border-[#E7B85A] transition-colors"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
                >
                  <span className="text-[#E7B85A] font-semibold">
                    {hud.inBike ? 'F / E' : 'F'}
                  </span>{' '}
                  {hud.inBoat ? (
                    <strong>Accoster sur le quai</strong>
                  ) : hud.inBike ? (
                    <strong>Poser le Vélib’</strong>
                  ) : (
                    <>
                      Sortir · <strong>{hud.vehicleName}</strong>
                    </>
                  )}
                </button>
              )}

              {hud.nearbyNpcLabel && !hud.inVehicle && !hud.nearbyBuildingAction && (
                <button
                  type="button"
                  onClick={onTalkNpc}
                  className="pointer-events-auto cursor-pointer px-3.5 py-1.5 rounded-lg border border-amber-300/60 text-xs font-medium text-[#F8F5EE]"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
                >
                  <span className="text-amber-300 font-semibold">E</span> Parler ·{' '}
                  <strong>{hud.nearbyNpcLabel}</strong>
                </button>
              )}

              {hud.nearbyVehicleName && !hud.inVehicle && (
                <button
                  type="button"
                  onClick={onToggleVehicle}
                  className="pointer-events-auto cursor-pointer px-3.5 py-1.5 rounded-lg border border-[#E7B85A]/60 text-xs font-medium text-[#F8F5EE]"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
                >
                  <span className="text-[#E7B85A] font-semibold">F</span> Monter ·{' '}
                  <strong>{hud.nearbyVehicleName}</strong>
                </button>
              )}

              {hud.nearbyMetroName && !hud.inVehicle && (
                <button
                  type="button"
                  onClick={onUseMetro}
                  className="pointer-events-auto cursor-pointer px-3.5 py-1.5 rounded-lg border border-emerald-400/60 text-xs font-medium text-[#F8F5EE]"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
                >
                  <span className="text-emerald-400 font-semibold">E</span> Prendre le{' '}
                  <strong>{hud.nearbyMetroName}</strong>
                </button>
              )}

              {nearbyMission && !hud.activeMissionId && !hud.nearbyMetroName && !hud.nearbyNpcLabel && !hud.nearbyBuildingAction && (
                <button
                  type="button"
                  onClick={() => onStartMission(nearbyMission.id)}
                  className="pointer-events-auto cursor-pointer px-3.5 py-1.5 rounded-lg border border-[#38bdf8]/60 text-xs font-medium text-[#F8F5EE]"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
                >
                  <span className="text-[#38bdf8] font-semibold">E</span> Lancer :{' '}
                  <strong>{nearbyMission.title}</strong> ({nearbyMission.rewardCash} €)
                </button>
              )}

              {nearbyMonument && !nearbyMission && !hud.nearbyMetroName && !hud.nearbyNpcLabel && !hud.nearbyBuildingAction && (
                <button
                  type="button"
                  onClick={() => onOpenCodex(nearbyMonument.id)}
                  className="pointer-events-auto cursor-pointer px-3.5 py-1.5 rounded-lg border border-white/18 text-xs font-medium text-[#F8F5EE]"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.9)' }}
                >
                  <span className="text-[#E7B85A] font-semibold">E</span> Explorer{' '}
                  <strong>{nearbyMonument.shortName}</strong>
                </button>
              )}

              {!hud.inVehicle && !hud.insideBuildingName && (
                <button
                  type="button"
                  onClick={onPunch}
                  title="Frapper (G ou Clic)"
                  className="pointer-events-auto cursor-pointer px-3 py-1.5 rounded-lg border border-rose-400/45 text-xs font-medium text-[#F8F5EE] hover:border-rose-400/80 transition-colors"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.88)' }}
                >
                  <span className="text-rose-400 font-semibold">G / Clic</span> Frapper
                </button>
              )}
            </div>
          )}

          {/* Collapsible Bottom Control Dock */}
          <div className="pointer-events-auto flex flex-col items-center max-w-[min(940px,94vw)]">
            <button
              type="button"
              onClick={onToggleDock}
              className="cursor-pointer flex items-center gap-1.5 px-3 py-1 rounded-t-lg border border-b-0 border-white/12 text-[11px] font-medium text-[#D5CFC2] hover:text-[#F8F5EE] transition-colors"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.9)' }}
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5 text-[#E7B85A]" />
                  <span>Afficher Contrôles (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5 text-[#E7B85A]" />
                  <span>Masquer (H)</span>
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div
                className="w-full px-3 py-2 rounded-lg border border-white/12 flex flex-wrap items-center justify-center gap-2 sm:gap-3 shadow-xl"
                style={{ backgroundColor: 'rgba(17, 19, 24, 0.9)' }}
              >
                <div className="flex items-center gap-1 p-0.5 rounded-md bg-white/5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('voyage')}
                    className={`cursor-pointer px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                      activeTab === 'voyage'
                        ? 'bg-[#E7B85A] text-[#14161C]'
                        : 'text-[#D5CFC2] hover:text-white'
                    }`}
                  >
                    Quartiers
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('lumiere')}
                    className={`cursor-pointer px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                      activeTab === 'lumiere'
                        ? 'bg-[#E7B85A] text-[#14161C]'
                        : 'text-[#D5CFC2] hover:text-white'
                    }`}
                  >
                    Lumière & Caméra
                  </button>
                </div>

                <div className="h-4 w-px bg-white/15 hidden sm:block" />

                {activeTab === 'voyage' ? (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {MONUMENTS.map((m, idx) => {
                      const isFound = hud.discoveredMonuments.includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onTeleport(m.id)}
                          className={`cursor-pointer px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap border transition-colors ${
                            hud.nearbyMonumentId === m.id
                              ? 'border-[#E7B85A] bg-[#E7B85A]/20 text-[#F8F5EE]'
                              : isFound
                              ? 'border-emerald-400/35 bg-emerald-500/10 text-[#DCEEE4] hover:border-emerald-300/60'
                              : 'border-white/10 bg-white/5 text-[#D5CFC2] hover:border-white/30 hover:text-white'
                          }`}
                        >
                          <span className="text-[#E7B85A] mr-1 font-mono-tabular">{idx + 1}</span>
                          {m.shortName}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <div className="flex items-center gap-1">
                      {TIME_OPTIONS.map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onChangeTime(id)}
                          className={`cursor-pointer flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap border transition-colors ${
                            hud.timeOfDay === id
                              ? 'border-[#E7B85A] bg-[#E7B85A]/20 text-[#F8F5EE]'
                              : 'border-white/10 bg-white/5 text-[#D5CFC2] hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 text-[#E7B85A]" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>

                    <div className="h-4 w-px bg-white/15 hidden sm:block" />

                    <button
                      type="button"
                      onClick={() =>
                        onChangeCamera(
                          hud.cameraMode === 'third-person' ? 'aerial' : 'third-person'
                        )
                      }
                      className="cursor-pointer flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap border border-white/12 bg-white/5 text-[#F6F3EC] hover:border-[#E7B85A]/60 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#E7B85A]" />
                      <span>
                        {hud.cameraMode === 'third-person' ? 'Caméra Suiveuse' : 'Vue Aérienne'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom-Right: Driving Speedometer, Nitro & Touch Pedals */}
        <div className="flex flex-col items-end gap-2 min-w-[130px]">
          {hud.inVehicle && (hud.driftComboScore > 5 || hud.comboMultiplier > 1) && (
            <div className="flex items-center gap-1.5">
              {hud.comboMultiplier > 1 && (
                <div
                  className="px-2.5 py-1 rounded-lg border border-sky-400/60 text-xs font-semibold text-sky-300 font-mono-tabular"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
                >
                  Combo ×{hud.comboMultiplier}
                </div>
              )}
              {hud.driftComboScore > 5 && (
                <div
                  className="px-3 py-1 rounded-lg border border-amber-400/60 text-xs font-semibold text-amber-300 font-mono-tabular"
                  style={{ backgroundColor: 'rgba(17, 19, 24, 0.92)' }}
                >
                  Drift +{Math.round(hud.driftComboScore)} pts
                </div>
              )}
            </div>
          )}

          {hud.inVehicle && (
            <div
              className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-lg border border-white/14 text-right"
              style={{ backgroundColor: 'rgba(17, 19, 24, 0.9)' }}
            >
              <div className="flex items-center justify-end gap-1.5 text-[11px] text-[#E7B85A] font-medium">
                <span className="truncate max-w-[130px]">{hud.vehicleName}</span>
                <span aria-hidden="true" className="text-[#9B9488]">·</span>
                <span className="text-[#B9B2A4]">
                  {hud.surfaceType === 'water'
                    ? 'Seine'
                    : hud.surfaceType === 'cobble'
                    ? 'Pavés'
                    : hud.surfaceType === 'park'
                    ? 'Parc'
                    : 'Bitume'}
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-end gap-1.5 font-mono-tabular text-xl sm:text-2xl font-semibold text-[#F8F5EE] leading-none">
                {hud.isBraking && (
                  <span className="text-[10px] font-semibold tracking-wider text-rose-400">
                    FREIN
                  </span>
                )}
                <span>
                  {hud.speedKmh}{' '}
                  <span className="text-xs font-normal text-[#B9B2A4]">km/h</span>
                </span>
              </div>

              {!hud.inBike && !hud.inBoat && (
                <div className="mt-2 flex items-center justify-end gap-1.5">
                  <Zap
                    className={`w-3 h-3 ${
                      hud.nitroActive ? 'text-sky-300' : 'text-[#9B9488]'
                    }`}
                  />
                  <span className="text-[10px] text-[#B9B2A4]">Nitro</span>
                  <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className={`h-full ${hud.nitroActive ? 'bg-sky-300' : 'bg-[#38bdf8]'}`}
                      style={{ width: `${Math.round(Math.max(0, Math.min(1, hud.nitroCharge)) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="hidden sm:block mt-1 text-[10px] text-[#9B9488]">
                {hud.inBoat
                  ? 'F Accoster sur le quai · R Radio'
                  : hud.inBike
                  ? 'F ou E Poser Vélib’ · Espace Sonner'
                  : 'F Sortir · Shift Nitro · Espace Drift · R Radio'}
              </div>
            </div>
          )}

          {touchMode && (
            <div className="pointer-events-auto touch-none flex items-end gap-2" aria-label="Pédales tactiles">
              <div className="flex flex-col gap-1.5">
                {hud.inVehicle && !hud.inBike && !hud.inBoat && (
                  <button
                    type="button"
                    {...bindTouchKey('nitro')}
                    className="cursor-pointer px-3 py-2 rounded-lg border border-sky-400/60 bg-[#141822]/92 active:bg-sky-400 active:text-[#14161C] text-xs font-semibold text-sky-200 select-none"
                  >
                    NITRO
                  </button>
                )}
                <button
                  type="button"
                  {...bindTouchKey('brake')}
                  className="cursor-pointer px-3 py-2 rounded-lg border border-amber-400/50 bg-[#141822]/92 active:bg-amber-400 active:text-[#14161C] text-xs font-semibold text-amber-200 select-none"
                >
                  {hud.inVehicle ? 'DRIFT' : 'SAUT'}
                </button>
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  {...bindTouchKey('forward')}
                  className="cursor-pointer px-4 py-3 rounded-lg border border-emerald-400/60 bg-[#141822]/92 active:bg-emerald-400 active:text-[#14161C] text-xs font-semibold text-emerald-200 select-none"
                >
                  GAZ
                </button>
                <button
                  type="button"
                  {...bindTouchKey('backward')}
                  className="cursor-pointer px-4 py-2.5 rounded-lg border border-rose-400/50 bg-[#141822]/92 active:bg-rose-400 active:text-[#14161C] text-xs font-semibold text-rose-200 select-none"
                >
                  FREIN
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
