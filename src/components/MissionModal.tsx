import type { MissionChoice, MissionTaskDefinition } from '../game/content/types';

interface MissionModalProps {
  mission: MissionTaskDefinition;
  resultFeedback: string | null;
  onSelectChoice: (choice: MissionChoice) => void;
  onContinue: () => void;
}

export function MissionModal({
  mission,
  resultFeedback,
  onSelectChoice,
  onContinue,
}: MissionModalProps) {
  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#08162a]/70 safe-p sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-modal-title"
    >
      <div
        className="modal-scroll max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-sm border border-[#93c5fd]/50 bg-[#0f2744] p-4 text-[#f8fafc] animate-fade-in-up sm:p-6 landscape-sm:max-w-xl landscape-sm:p-3.5"
        style={{ boxShadow: '0 22px 48px rgba(8, 22, 42, 0.7)' }}
      >
        <div className="flex items-baseline justify-between gap-2 text-[11px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-xs">
          <span>{mission.speaker}</span>
          <span className="text-[#dbeafe]/80">{mission.shortLabel}</span>
        </div>
        <h2
          id="mission-modal-title"
          className="mt-1 font-display text-2xl font-extrabold tracking-wide text-[#f8fafc] uppercase sm:text-3xl landscape-sm:text-xl"
        >
          {mission.title}
        </h2>

        {!resultFeedback ? (
          <>
            <p className="mt-2.5 text-sm leading-relaxed text-[#dbeafe] landscape-sm:mt-1.5 landscape-sm:text-xs">
              “{mission.dialogue}”
            </p>
            <div className="mt-4 border-t border-[#dbeafe]/20 pt-3 landscape-sm:mt-2.5 landscape-sm:pt-2">
              <p className="mb-2.5 text-[11px] font-semibold tracking-wider text-[#93c5fd] uppercase sm:text-xs landscape-sm:mb-1.5">
                {mission.miniTaskHeading}
              </p>
              <div className="flex flex-col gap-2 landscape-sm:grid landscape-sm:grid-cols-2 landscape-sm:gap-2">
                {mission.choices.map((choice) => (
                  <button
                    key={choice.label}
                    type="button"
                    onClick={() => onSelectChoice(choice)}
                    className="min-h-[44px] w-full rounded-sm border border-[#dbeafe]/25 bg-[#164e8a]/45 px-3.5 py-2.5 text-left text-sm font-medium text-[#f8fafc] transition-colors hover:border-[#93c5fd] hover:bg-[#164e8a] active:bg-[#1d4ed8] cursor-pointer landscape-sm:min-h-[40px] landscape-sm:px-3 landscape-sm:py-2 landscape-sm:text-xs"
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="mt-3 landscape-sm:mt-2">
            <p className="text-sm leading-relaxed text-[#dbeafe] sm:text-base landscape-sm:text-xs">
              {resultFeedback}
            </p>
            <button
              type="button"
              onClick={onContinue}
              className="mt-5 min-h-[46px] w-full rounded-sm bg-[#2563eb] px-6 py-3 font-display text-2xl font-extrabold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#1d4ed8] active:scale-[0.99] cursor-pointer landscape-sm:mt-3 landscape-sm:min-h-[40px] landscape-sm:py-2 landscape-sm:text-xl"
            >
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
