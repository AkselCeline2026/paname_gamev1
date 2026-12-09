import React from 'react';
import { ArrowRight, Car, Compass, PackageCheck, Sparkles, Wrench } from 'lucide-react';
import { getAffordableGarageRecommendation } from '../game/data/persistence';
import { GarageSaveData, IntroCompletionSummary } from '../game/types';

interface FirstDeliveryModalProps {
  summary: IntroCompletionSummary;
  garage: GarageSaveData;
  onOpenGarage: () => void;
  onContinue: () => void;
}

export const FirstDeliveryModal: React.FC<FirstDeliveryModalProps> = ({
  summary,
  garage,
  onOpenGarage,
  onContinue,
}) => {
  const recommendation = getAffordableGarageRecommendation(garage);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 16, 0.82)' }}
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E7B85A]/50 bg-[#16181F] text-[#F6F3EC] p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-emerald-400 font-medium">
          <PackageCheck className="w-4 h-4" />
          <span>Première livraison réussie</span>
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F8F5EE] mt-1.5">
          {summary.missionTitle}
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-[#D5CFC2] leading-relaxed">
          Le pli a été remis à temps sous la Tour Eiffel. Votre réseau de coursier à Paname est
          officiellement lancé.
        </p>

        {/* Reward & Updated Balance */}
        <div className="mt-4 grid grid-cols-2 gap-3 tabular-nums">
          <div className="p-3.5 rounded-lg border border-emerald-400/35 bg-emerald-500/10">
            <div className="text-[11px] uppercase tracking-wider text-emerald-300">
              Récompense reçue
            </div>
            <div className="font-mono-tabular text-2xl font-semibold text-emerald-300 mt-0.5">
              +{summary.rewardCash.toLocaleString('fr-FR')} €
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-white/12 bg-white/[0.04]">
            <div className="text-[11px] uppercase tracking-wider text-[#B9B2A4]">
              Solde actualisé
            </div>
            <div className="font-mono-tabular text-2xl font-semibold text-[#E7B85A] mt-0.5">
              {garage.cash.toLocaleString('fr-FR')} €
            </div>
          </div>
        </div>

        {/* Real Purchasable Garage Offer */}
        <div className="mt-4 p-4 rounded-lg border border-[#E7B85A]/40 bg-[#E7B85A]/10">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#E7B85A]">
            <span className="flex items-center gap-1.5">
              {recommendation?.kind === 'vehicle' ? (
                <Car className="w-4 h-4" />
              ) : (
                <Wrench className="w-4 h-4" />
              )}
              <span>
                {recommendation
                  ? 'Achetable dès maintenant au Garage'
                  : 'Atelier & Collection du Garage'}
              </span>
            </span>
            {recommendation && (
              <span className="font-mono-tabular text-emerald-300">
                {recommendation.price.toLocaleString('fr-FR')} €
              </span>
            )}
          </div>

          {recommendation ? (
            <>
              <div className="mt-1.5 font-semibold text-sm text-[#F8F5EE]">
                {recommendation.title}
              </div>
              <p className="mt-0.5 text-xs text-[#D5CFC2] leading-snug">
                {recommendation.subtitle}
              </p>
            </>
          ) : (
            <p className="mt-1.5 text-xs text-[#D5CFC2] leading-snug">
              Passez au Garage pour personnaliser votre peinture ou récupérer une prime Sponsor.
            </p>
          )}
        </div>

        {/* Discreet nearby Eiffel Medallion Guide */}
        {summary.nearbyEiffelMedallionHint && (
          <div className="mt-3.5 p-3 rounded-lg border border-amber-300/30 bg-amber-400/10 flex items-start gap-2.5 text-xs text-[#F5EAD3]">
            <Sparkles className="w-4 h-4 text-[#E7B85A] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-[#E7B85A]">Médaillon repéré tout près (+300 €) :</span>{' '}
              {summary.nearbyEiffelMedallionHint}. Il scintille en or sur votre radar.
            </div>
          </div>
        )}

        {/* Direct Garage CTA + Continue */}
        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onOpenGarage}
            className="cursor-pointer flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C] text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <Car className="w-4 h-4" />
            <span>Aller au Garage</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="cursor-pointer flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-white/16 hover:border-white/35 text-[#F6F3EC] text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Compass className="w-4 h-4 text-[#E7B85A]" />
            <span>Explorer Paris</span>
          </button>
        </div>
      </div>
    </div>
  );
};
