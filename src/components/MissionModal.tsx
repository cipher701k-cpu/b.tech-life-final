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
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#08162a]/70 p-4 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-sm border border-[#93c5fd]/50 bg-[#0f2744] p-5 text-[#f8fafc] animate-fade-in-up sm:p-6"
        style={{ boxShadow: '0 22px 48px rgba(8, 22, 42, 0.7)' }}
      >
        <div className="flex items-baseline justify-between gap-2 text-xs font-semibold tracking-wider text-[#93c5fd] uppercase">
          <span>{mission.speaker}</span>
          <span className="text-[#dbeafe]/80">{mission.shortLabel}</span>
        </div>
        <h2
          id="mission-modal-title"
          className="mt-1 font-display text-2xl font-extrabold tracking-wide text-[#f8fafc] uppercase sm:text-3xl"
        >
          {mission.title}
        </h2>

        {!resultFeedback ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-[#dbeafe]">
              “{mission.dialogue}”
            </p>
            <div className="mt-5 border-t border-[#dbeafe]/20 pt-4">
              <p className="mb-3 text-xs font-semibold tracking-wider text-[#93c5fd] uppercase">
                {mission.miniTaskHeading}
              </p>
              <div className="flex flex-col gap-2.5">
                {mission.choices.map((choice) => (
                  <button
                    key={choice.label}
                    type="button"
                    onClick={() => onSelectChoice(choice)}
                    className="w-full rounded-sm border border-[#dbeafe]/25 bg-[#164e8a]/45 px-4 py-3 text-left text-sm font-medium text-[#f8fafc] transition-colors hover:border-[#93c5fd] hover:bg-[#164e8a] cursor-pointer"
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="mt-4">
            <p className="text-base leading-relaxed text-[#dbeafe]">
              {resultFeedback}
            </p>
            <button
              type="button"
              onClick={onContinue}
              className="mt-6 w-full rounded-sm bg-[#2563eb] px-6 py-3 font-display text-2xl font-extrabold tracking-wider text-[#f8fafc] uppercase transition-colors hover:bg-[#1d4ed8] cursor-pointer"
            >
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
