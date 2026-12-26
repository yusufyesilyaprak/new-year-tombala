import React, { useMemo } from 'react';

const ALL_NUMBERS = Array.from({ length: 90 }, (_, i) => i + 1);

export default function NumberBoard({ drawnNumbers }) {
  const drawnSet = useMemo(() => new Set(drawnNumbers), [drawnNumbers]);
  const lastNumber = drawnNumbers.length > 0 ? drawnNumbers[drawnNumbers.length - 1] : null;

  return (
    <div className="bg-[#112d28]/90 border border-white/10 rounded-2xl p-2.5 shrink-0">
      <div className="flex items-center justify-between mb-1.5 px-0.5">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-festiveGold">
          Çıkan Taşlar (1–90)
        </h3>
        <span className="text-[11px] font-semibold text-white/65 tabular-nums">
          {drawnNumbers.length} / 90
        </span>
      </div>

      {/* 15 columns x 6 rows */}
      <div className="grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1">
        {ALL_NUMBERS.map((num) => {
          const isDrawn = drawnSet.has(num);
          const isLast = num === lastNumber;

          return (
            <div
              key={num}
              className={`h-5 xl:h-6 rounded flex items-center justify-center text-[10px] xl:text-[11px] font-bold tabular-nums transition-all ${
                isLast
                  ? 'bg-festiveRed text-white ring-2 ring-festiveGold scale-110 z-10 shadow-md font-extrabold'
                  : isDrawn
                  ? 'bg-festiveGold/90 text-[#0B2922] shadow-sm'
                  : 'bg-white/[0.05] text-white/25'
              }`}
            >
              {num}
            </div>
          );
        })}
      </div>
    </div>
  );
}
