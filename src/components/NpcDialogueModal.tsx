import React from 'react';
import { MessageSquare, X } from 'lucide-react';
import { ActiveDialogState } from '../game/types';

interface NpcDialogueModalProps {
  dialog: ActiveDialogState;
  onChooseOption: (optionId: string) => void;
  onClose: () => void;
}

export const NpcDialogueModal: React.FC<NpcDialogueModalProps> = ({
  dialog,
  onChooseOption,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(10, 12, 16, 0.72)' }}
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E7B85A]/45 bg-[#151820] text-[#F6F3EC] p-5 sm:p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E7B85A]/15 border border-[#E7B85A]/40 flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4 text-[#E7B85A]" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#E7B85A] font-medium">
                {dialog.npcRole}
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#F8F5EE] leading-tight">
                {dialog.npcName}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le dialogue"
            className="cursor-pointer p-1.5 rounded-lg border border-white/12 text-[#CFC8BA] hover:text-white hover:border-white/30 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-[#EAE4D7] leading-relaxed italic">
          {dialog.resolvedText ?? dialog.greeting}
        </p>

        {dialog.resolvedText ? (
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer px-5 py-2 rounded-lg bg-[#E7B85A] hover:bg-[#f0c770] text-[#14161C] text-sm font-semibold transition-colors"
            >
              Continuer (E / Échap)
            </button>
          </div>
        ) : (
          <div className="mt-5 flex flex-col gap-2">
            {dialog.options.map((opt, idx) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChooseOption(opt.id)}
                className="cursor-pointer w-full text-left px-4 py-2.5 rounded-lg border border-white/12 bg-white/[0.04] hover:border-[#E7B85A]/65 hover:bg-[#E7B85A]/12 text-sm text-[#F8F5EE] transition-colors flex items-center gap-3"
              >
                <span className="font-mono-tabular text-xs font-semibold text-[#E7B85A]">
                  {idx + 1}.
                </span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
