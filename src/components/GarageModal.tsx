import React, { useState } from 'react';
import { AlertTriangle, Car, Check, Play, Shield, Sparkles, Video, X, Zap } from 'lucide-react';
import {
  GARAGE_CATALOG,
  getUpgradeCost,
  PAINT_PALETTE,
  UPGRADE_MAX_LEVEL,
} from '../game/data/persistence';
import { GarageSaveData, GarageVehicleKind, SceneStatus } from '../game/types';

interface GarageModalProps {
  garage: GarageSaveData;
  sceneStatus: SceneStatus;
  sceneError: string | null;
  onClose: () => void;
  onUnlockVehicle: (kind: GarageVehicleKind) => void;
  onSelectVehicle: (kind: GarageVehicleKind) => void;
  onSelectPaint: (colorHex: number) => void;
  onBuyUpgrade: (kind: 'speed' | 'nitro' | 'armor') => void;
  onDeliverVehicle: () => boolean;
  onWatchSponsorAd: () => void;
}

const RatingDots: React.FC<{ value: number }> = ({ value }) => (
  <span className="inline-flex items-center gap-1" aria-label={`${value} sur 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <span
        key={i}
        className={`w-2 h-1.5 rounded-sm ${i <= value ? 'bg-[#E7B85A]' : 'bg-white/15'}`}
      />
    ))}
  </span>
);

export const GarageModal: React.FC<GarageModalProps> = ({
  garage,
  sceneStatus,
  sceneError,
  onClose,
  onUnlockVehicle,
  onSelectVehicle,
  onSelectPaint,
  onBuyUpgrade,
  onDeliverVehicle,
  onWatchSponsorAd,
}) => {
  const [deliveryBlockedMsg, setDeliveryBlockedMsg] = useState<string | null>(null);
  const selectedEntry =
    GARAGE_CATALOG.find((c) => c.id === garage.selectedVehicle) || GARAGE_CATALOG[0];

  const upgradeRows: {
    id: 'speed' | 'nitro' | 'armor';
    title: string;
    desc: string;
    level: number;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'speed',
      title: 'Moteur & Vitesse Max',
      desc: '+10 % de pointe et accélération par niveau',
      level: garage.upgrades.speed,
      Icon: Zap,
    },
    {
      id: 'nitro',
      title: 'Injection Nitro (Shift / N)',
      desc: 'Recharge accélérée du boost sur les grands axes',
      level: garage.upgrades.nitro,
      Icon: Sparkles,
    },
    {
      id: 'armor',
      title: 'Châssis Renforcé',
      desc: '-18 % de dégâts aux chocs et barrages par niveau',
      level: garage.upgrades.armor,
      Icon: Shield,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(10, 12, 16, 0.85)' }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl border border-white/14 bg-[#16181F] text-[#F6F3EC] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
              Garage Coursier Paname · Collection & Préparation
            </h2>
            <p className="text-xs text-[#B9B2A4] mt-0.5 tabular-nums">
              {garage.unlockedVehicles.length}/{GARAGE_CATALOG.length} véhicules débloqués · Cagnotte{' '}
              <strong className="text-emerald-400">{garage.cash.toLocaleString('fr-FR')} €</strong>
              {garage.cash >= 600 ? ' · Préparation atelier disponible' : ''}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onWatchSponsorAd}
              className="cursor-pointer flex items-center gap-1.5 px-3 py-2 rounded-lg border border-sky-400/45 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-medium text-sky-200 transition-colors whitespace-nowrap"
            >
              <Video className="w-3.5 h-3.5 text-sky-300" />
              <span>Sponsor +500 € (5 s)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le garage"
              className="cursor-pointer p-2 rounded-lg border border-white/12 text-[#D5CFC2] hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Vehicle Collection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-xl font-semibold text-[#F8F5EE]">
                Parc de véhicules
              </h3>
              <span className="text-xs text-[#9B9488]">
                Sélection : {selectedEntry.name}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {GARAGE_CATALOG.map((car) => {
                const unlocked = garage.unlockedVehicles.includes(car.id);
                const selected = garage.selectedVehicle === car.id;
                const canAfford = garage.cash >= car.price;
                return (
                  <div
                    key={car.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                      selected
                        ? 'border-[#E7B85A] bg-[#E7B85A]/10'
                        : 'border-white/12 bg-white/[0.03]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#B9B2A4]">
                        <span>{car.category}</span>
                        <span className="font-mono-tabular font-semibold text-[#E7B85A]">
                          {unlocked ? 'Débloqué' : `${car.price.toLocaleString('fr-FR')} €`}
                        </span>
                      </div>
                      <h4 className="font-display text-lg font-semibold text-[#F8F5EE] mt-1">
                        {car.name}
                      </h4>
                      <p className="text-xs text-[#A7A094] mt-1 leading-snug">{car.tagline}</p>
                      <p className="text-[11px] text-[#38bdf8] mt-1.5 leading-snug font-medium">
                        {car.tacticalPerk}
                      </p>

                      <div className="mt-3 space-y-1.5 text-[11px] text-[#D5CFC2]">
                        <div className="flex items-center justify-between">
                          <span>Vitesse</span>
                          <RatingDots value={car.speedRating} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Agilité</span>
                          <RatingDots value={car.handlingRating} />
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Solidité</span>
                          <RatingDots value={car.armorRating} />
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectVehicle(car.id)}
                        className={`cursor-pointer w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          selected
                            ? 'bg-[#E7B85A] text-[#14161C]'
                            : 'border border-white/15 hover:border-[#E7B85A]/60 text-[#F6F3EC]'
                        }`}
                      >
                        {selected ? <Check className="w-3.5 h-3.5" /> : <Car className="w-3.5 h-3.5" />}
                        <span>{selected ? 'Sélectionné' : 'Choisir'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onUnlockVehicle(car.id)}
                        className={`cursor-pointer w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          canAfford
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-[#0E1318]'
                            : 'bg-white/5 text-[#7F786C] cursor-not-allowed'
                        }`}
                      >
                        {canAfford
                          ? `Acheter (${car.price.toLocaleString('fr-FR')} €)`
                          : `Manque ${(car.price - garage.cash).toLocaleString('fr-FR')} €`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Paint Swatches & Mechanical Upgrades */}
          <div className="border-t border-white/10 pt-5 grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-5">
              <h3 className="font-display text-lg font-semibold text-[#F8F5EE]">
                Peinture Carrosserie
              </h3>
              <p className="text-xs text-[#A7A094] mt-0.5">
                Appliquée lors de la livraison de votre véhicule.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {PAINT_PALETTE.map((swatch) => {
                  const active = garage.selectedColorHex === swatch.hex;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() => onSelectPaint(swatch.hex)}
                      className={`cursor-pointer flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs transition-colors ${
                        active
                          ? 'border-[#E7B85A] bg-[#E7B85A]/15 text-[#F8F5EE]'
                          : 'border-white/10 bg-white/[0.03] text-[#D5CFC2] hover:border-white/25'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                        style={{ backgroundColor: swatch.css }}
                      />
                      <span className="truncate">{swatch.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-7">
              <h3 className="font-display text-lg font-semibold text-[#F8F5EE]">
                Préparation Atelier (Niveaux 1 à 3)
              </h3>
              <div className="mt-3 space-y-2.5">
                {upgradeRows.map(({ id, title, desc, level, Icon }) => {
                  const maxed = level >= UPGRADE_MAX_LEVEL;
                  const cost = getUpgradeCost(level);
                  const canBuy = !maxed && garage.cash >= cost;
                  return (
                    <div
                      key={id}
                      className="p-3 rounded-lg border border-white/10 bg-white/[0.03] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <Icon className="w-4 h-4 text-[#E7B85A] mt-0.5 shrink-0" />
                        <div>
                          <div className="text-xs font-semibold text-[#F8F5EE]">
                            {title}{' '}
                            <span className="text-[#E7B85A] font-mono-tabular">
                              · Niv. {level}/3
                            </span>
                          </div>
                          <div className="text-[11px] text-[#9B9488] mt-0.5">{desc}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuyUpgrade(id)}
                        className={`cursor-pointer px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                          maxed
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 cursor-default'
                            : canBuy
                            ? 'bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C]'
                            : 'bg-white/5 text-[#7F786C] cursor-not-allowed'
                        }`}
                      >
                        {maxed ? 'Max' : `Améliorer (${cost} €)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-6 py-4 border-t border-white/10 flex flex-col gap-2 bg-[#12141A]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#B9B2A4]">
              {sceneStatus === 'ready'
                ? 'Faites livrer votre véhicule personnalisé juste à côté de vous dans Paris.'
                : 'Consultation, achats et améliorations disponibles ; la livraison en ville nécessite WebGL.'}
            </span>
            <button
              type="button"
              onClick={() => {
                if (sceneStatus !== 'ready' || !onDeliverVehicle()) {
                  setDeliveryBlockedMsg(
                    sceneStatus === 'loading'
                      ? 'La scène 3D termine son chargement. Réessayez dans un instant.'
                      : sceneError ??
                          'Livraison 3D indisponible sans WebGL — votre sélection et vos achats restent enregistrés.'
                  );
                  return;
                }
                setDeliveryBlockedMsg(null);
              }}
              className={`cursor-pointer flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                sceneStatus === 'ready'
                  ? 'bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C]'
                  : 'bg-[#E7B85A]/45 text-[#14161C]/80 border border-[#E7B85A]/40'
              }`}
            >
              <Play className="w-4 h-4" />
              <span>Livrer et conduire : {selectedEntry.name}</span>
            </button>
          </div>
          {deliveryBlockedMsg && (
            <p role="alert" className="text-xs text-rose-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{deliveryBlockedMsg}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
