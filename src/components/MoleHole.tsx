import React from 'react';

interface MoleHoleProps {
  index: number;
  isActive: boolean;
  isHit: boolean;
  isPlaying: boolean;
  hitPopKey: number;
  missRingKey: number;
  onWhack: (index: number) => void;
}

export const MoleHole: React.FC<MoleHoleProps> = ({
  index,
  isActive,
  isHit,
  isPlaying,
  hitPopKey,
  missRingKey,
  onWhack,
}) => {
  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    // Only primary mouse button or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!isPlaying) return;
    onWhack(index);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!isPlaying) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onWhack(index);
    }
  };

  const showMole = isActive;

  return (
    <div className="relative select-none">
      {/* Floating +1 score pop when hit */}
      {hitPopKey > 0 && (
        <span
          key={`pop-${hitPopKey}`}
          aria-hidden="true"
          className="animate-score-pop pointer-events-none absolute top-1 left-1/2 z-30 text-lg font-extrabold tracking-tight text-[#B45309] drop-shadow-[0_1px_0_rgba(255,253,248,0.95)] tabular-nums"
        >
          +1
        </span>
      )}

      {/* Subtle miss ripple when clicking an empty hole */}
      {missRingKey > 0 && (
        <span
          key={`miss-${missRingKey}`}
          aria-hidden="true"
          className="animate-miss-ring pointer-events-none absolute top-1/2 left-1/2 z-20 h-14 w-14 rounded-full border-2 border-[#A68A64]/70"
        />
      )}

      <button
        type="button"
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
        disabled={!isPlaying}
        aria-label={
          showMole
            ? `${index + 1}번 구멍 두더지 출현! 잡기`
            : `${index + 1}번 구멍 비어 있음`
        }
        className={`group relative flex h-28 w-full items-end justify-center overflow-hidden rounded-2xl border transition-transform duration-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D7A4F] sm:h-32 ${
          isPlaying
            ? 'cursor-pointer border-[#7D9B5E]/60 bg-gradient-to-b from-[#D9E8BC] to-[#C6DC9E] active:scale-[0.98]'
            : 'cursor-default border-[#879E6D]/40 bg-gradient-to-b from-[#DCE8C5] to-[#CDDFAA]'
        }`}
      >
        {/* Soft sunlit grass blades on the back rim */}
        <svg
          aria-hidden="true"
          viewBox="0 0 140 100"
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
        >
          {/* Left grass tuft */}
          <path
            d="M16 74 Q12 61 19 56 Q20 66 23 74 Z"
            fill="#6E9A44"
            opacity="0.65"
          />
          <path
            d="M22 74 Q23 62 30 59 Q27 67 27 74 Z"
            fill="#5C8736"
            opacity="0.65"
          />
          {/* Right grass tuft */}
          <path
            d="M116 74 Q115 61 122 57 Q122 66 123 74 Z"
            fill="#6E9A44"
            opacity="0.65"
          />
          <path
            d="M122 74 Q126 63 132 61 Q128 69 127 74 Z"
            fill="#5C8736"
            opacity="0.65"
          />
        </svg>

        {/* Recessed burrow hole shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-1/2 h-11 w-[82%] -translate-x-1/2 rounded-[100%] bg-[#2E1A0E] shadow-[inset_0_8px_10px_rgba(0,0,0,0.65)]"
        />

        {/* Clipping mask for the mole emerging out of the burrow */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative z-10 flex h-24 w-[76%] items-end justify-center overflow-hidden rounded-b-[44%] pb-3 sm:h-28"
        >
          <div
            className="w-20 transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform sm:w-24"
            style={{
              transform: showMole
                ? isHit
                  ? 'translateY(14%) scaleX(1.09) scaleY(0.84)'
                  : 'translateY(4%) scale(1)'
                : 'translateY(108%) scale(0.95)',
            }}
          >
            <svg viewBox="0 0 120 110" className="h-auto w-full drop-shadow-sm">
              {/* Mole ears */}
              <ellipse cx="32" cy="36" rx="10" ry="12" fill="#68432B" />
              <ellipse cx="32" cy="36" rx="5.5" ry="7" fill="#D9A790" />
              <ellipse cx="88" cy="36" rx="10" ry="12" fill="#68432B" />
              <ellipse cx="88" cy="36" rx="5.5" ry="7" fill="#D9A790" />

              {/* Mole body / head */}
              <path
                d="M22 108 L22 58 C22 27 40 16 60 16 C80 16 98 27 98 58 L98 108 Z"
                fill="#7D5338"
              />
              {/* Soft head highlight */}
              <path
                d="M34 32 C42 22 52 20 60 20 C68 20 78 22 86 32 C76 26 67 25 60 25 C53 25 44 26 34 32 Z"
                fill="#936647"
                opacity="0.7"
              />

              {/* Cream snout & tummy patch */}
              <ellipse cx="60" cy="64" rx="22" ry="17" fill="#F2DEC4" />
              <ellipse cx="60" cy="96" rx="22" ry="16" fill="#E8CFB0" />

              {/* Rosy cheeks */}
              <ellipse cx="36" cy="58" rx="6.5" ry="4" fill="#E88B84" opacity="0.65" />
              <ellipse cx="84" cy="58" rx="6.5" ry="4" fill="#E88B84" opacity="0.65" />

              {/* Eyes: bright normal vs pinched dizzy on hit */}
              {isHit ? (
                <g stroke="#2C1A10" strokeWidth="3.2" strokeLinecap="round" fill="none">
                  <path d="M37 44 L45 48 L37 52" />
                  <path d="M83 44 L75 48 L83 52" />
                </g>
              ) : (
                <g>
                  <circle cx="42" cy="47" r="5" fill="#23140C" />
                  <circle cx="40.5" cy="45.2" r="1.7" fill="#FFFFFF" />
                  <circle cx="78" cy="47" r="5" fill="#23140C" />
                  <circle cx="76.5" cy="45.2" r="1.7" fill="#FFFFFF" />
                </g>
              )}

              {/* Pink button nose */}
              <ellipse cx="60" cy="56" rx="7.5" ry="5.2" fill="#E46B6B" />
              <ellipse cx="58" cy="54.2" rx="2.4" ry="1.3" fill="#F7B3B3" />

              {/* Mouth */}
              {isHit ? (
                <ellipse cx="60" cy="68" rx="4.5" ry="5" fill="#4A2518" />
              ) : (
                <path
                  d="M54 66 Q60 72 66 66"
                  fill="none"
                  stroke="#5C3824"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              )}

              {/* Whiskers */}
              <g stroke="#6B4A35" strokeWidth="1.7" strokeLinecap="round" opacity="0.75">
                <line x1="25" y1="58" x2="38" y2="60" />
                <line x1="24" y1="65" x2="38" y2="64" />
                <line x1="95" y1="58" x2="82" y2="60" />
                <line x1="96" y1="65" x2="82" y2="64" />
              </g>

              {/* Little front paws */}
              <ellipse cx="36" cy="86" rx="8.5" ry="6" fill="#68432B" />
              <ellipse cx="84" cy="86" rx="8.5" ry="6" fill="#68432B" />

              {/* Hit star spark */}
              {isHit && (
                <path
                  d="M60 4 L63 11 L70 11 L65 16 L67 23 L60 19 L53 23 L55 16 L50 11 L57 11 Z"
                  fill="#F59E0B"
                />
              )}
            </svg>
          </div>
        </div>

        {/* Front sculpted soil rim overlapping bottom of mole */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 h-6 w-[88%] -translate-x-1/2 rounded-b-[100%] border-t-4 border-[#6B442A] bg-gradient-to-b from-[#7D5134] to-[#5C3A23] shadow-sm"
        >
          <span className="absolute top-1.5 left-6 h-1.5 w-2 rounded-full bg-[#4A2E1B]/70" />
          <span className="absolute top-2 right-7 h-1.5 w-1.5 rounded-full bg-[#9B6D4C]/70" />
        </div>
      </button>
    </div>
  );
};
