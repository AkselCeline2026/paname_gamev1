import React, { useEffect, useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import { PARODY_ADS } from '../game/data/persistence';

interface RewardedAdModalProps {
  rewardTitle: string;
  rewardSubtitle: string;
  onComplete: () => void;
  onCancel: () => void;
}

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  rewardTitle,
  rewardSubtitle,
  onComplete,
  onCancel,
}) => {
  const [ad] = useState(
    () => PARODY_ADS[Math.floor(Math.random() * PARODY_ADS.length)]
  );
  const [remaining, setRemaining] = useState(5);

  useEffect(() => {
    if (remaining <= 0) return;
    const t = window.setTimeout(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [remaining]);

  const progressPct = ((5 - remaining) / 5) * 100;
  const ready = remaining === 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 10, 14, 0.92)' }}
    >
      <div className="w-full max-w-md rounded-xl border border-white/16 bg-[#16181F] text-[#F6F3EC] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[#9B9488] font-medium">
            Sponsorisé · Fiction Paname
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fermer la publicité"
            className="cursor-pointer p-1.5 rounded-lg border border-white/12 text-[#B9B2A4] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 p-5 rounded-xl border border-white/10 bg-[#10131A]">
          <div
            className="text-xs font-semibold tracking-wide"
            style={{ color: ad.accentCss }}
          >
            {ad.brand}
          </div>
          <h3 className="font-display text-2xl font-semibold text-[#F8F5EE] mt-1">
            {ad.slogan}
          </h3>
          <p className="text-xs sm:text-sm text-[#D5CFC2] mt-2 leading-relaxed">
            {ad.detail}
          </p>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-[#B9B2A4] mb-1.5 tabular-nums">
              <span>{ready ? 'Récompense prête' : 'Lecture du spot...'}</span>
              <span className="font-mono-tabular font-semibold text-[#F8F5EE]">
                {ready ? 'Terminé' : `${remaining} s`}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full transition-all duration-700"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: ad.accentCss,
                }}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 text-xs text-[#D5CFC2]">
          <div className="font-semibold text-[#E7B85A]">{rewardTitle}</div>
          <p className="text-[#9B9488] mt-0.5">{rewardSubtitle}</p>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            disabled={!ready}
            onClick={onComplete}
            className={`cursor-pointer flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
              ready
                ? 'bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C]'
                : 'bg-white/10 text-[#847E72] cursor-not-allowed'
            }`}
          >
            {ready ? <Check className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{ready ? 'Activer maintenant' : `Patientez (${remaining} s)`}</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer py-2.5 px-4 rounded-lg border border-white/12 text-xs font-medium text-[#D5CFC2] hover:text-white transition-colors whitespace-nowrap"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
};
