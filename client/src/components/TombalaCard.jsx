import React from 'react';
import { Snowflake } from 'lucide-react';

const COLOR_THEMES = {
  pink: {
    outer: 'bg-[#F8C8D4] border-[#E598AE]',
    empty: 'bg-[#F2AFC0]/75 border-[#DF8EA5]/60',
    cell: 'bg-[#FFF9FA] border-[#E598AE]/80 text-[#3B1822]',
    headerText: 'text-[#6E283D]',
  },
  green: {
    outer: 'bg-[#C9E8B5] border-[#93C47D]',
    empty: 'bg-[#B1DA99]/75 border-[#82B66A]/60',
    cell: 'bg-[#F9FFF5] border-[#93C47D]/80 text-[#1D3515]',
    headerText: 'text-[#2C511F]',
  },
  yellow: {
    outer: 'bg-[#FBE6A2] border-[#E2BE5B]',
    empty: 'bg-[#F5D678]/75 border-[#D8B044]/60',
    cell: 'bg-[#FFFDF4] border-[#E2BE5B]/80 text-[#3F2E08]',
    headerText: 'text-[#6D500E]',
  },
  blue: {
    outer: 'bg-[#BCE0F7] border-[#7DBAE3]',
    empty: 'bg-[#9ED0F1]/75 border-[#6AA8D4]/60',
    cell: 'bg-[#F5FBFF] border-[#7DBAE3]/80 text-[#112F47]',
    headerText: 'text-[#1D4E75]',
  },
};

function renderNumberWithUnderline(num) {
  if (num === 6 || num === 9) {
    return (
      <span className="inline-block border-b-[3px] border-current leading-none pb-0.5">
        {num}
      </span>
    );
  }
  return num;
}

export default function TombalaCard({
  card,
  color = 'pink',
  markedSet,
  hintNumbers,
  shakingNumber,
  onCellClick,
  round,
}) {
  const theme = COLOR_THEMES[color] || COLOR_THEMES.pink;

  return (
    <div
      className={`w-full h-full max-h-[380px] rounded-2xl border-2 p-2 sm:p-3.5 2xl:p-5 shadow-2xl cardboard-texture flex flex-col justify-between transition-colors ${theme.outer}`}
    >
      <div className="flex items-center justify-between mb-2 px-1 shrink-0">
        <div className={`flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide sm:tracking-widest ${theme.headerText}`}>
          <Snowflake className="w-4 h-4" />
          <span>Yılbaşı Tombala Kartı • Tur {round}</span>
        </div>
        <div className={`text-xs font-bold ${theme.headerText}`}>
          İşaretli: {markedSet.size} / 15
        </div>
      </div>

      <div className="flex-1 min-h-0 grid grid-rows-3 gap-2">
        {card.map((row, rowIdx) => {
          const rowNumbers = row.filter((n) => n !== null);
          const rowComplete = rowNumbers.every((n) => markedSet.has(n));

          return (
            <div
              key={rowIdx}
              className={`grid grid-cols-9 gap-1 sm:gap-2 p-0.5 sm:p-1 rounded-xl transition min-h-0 ${
                rowComplete ? 'bg-emerald-600/20 ring-2 ring-emerald-700/40' : ''
              }`}
            >
              {row.map((num, colIdx) => {
                if (num === null) {
                  return (
                    <div
                      key={`${rowIdx}-${colIdx}`}
                      className={`h-full min-h-[52px] lg:min-h-[58px] rounded-lg sm:rounded-xl border flex items-center justify-center ${theme.empty}`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-black/5" />
                    </div>
                  );
                }

                const isMarked = markedSet.has(num);
                const isShaking = shakingNumber === num;
                const isHinted = !isMarked && hintNumbers.has(num);

                return (
                  <button
                    key={`${rowIdx}-${colIdx}`}
                    type="button"
                    onClick={() => onCellClick(num)}
                    className={`relative h-full min-h-[52px] lg:min-h-[58px] rounded-lg sm:rounded-xl border-2 flex items-center justify-center font-black text-lg sm:text-2xl xl:text-3xl 2xl:text-4xl tabular-nums select-none transition-transform active:scale-95 ${
                      theme.cell
                    } ${
                      isMarked
                        ? 'cursor-default'
                        : 'hover:-translate-y-0.5 hover:shadow-md cursor-pointer'
                    } ${isShaking ? 'animate-shake border-festiveRed bg-red-50' : ''} ${
                      isHinted ? 'animate-hint-glow z-10' : ''
                    }`}
                  >
                    <span className={isMarked ? 'opacity-40' : ''}>
                      {renderNumberWithUnderline(num)}
                    </span>

                    {isMarked && (
                      <div className="animate-token-drop absolute inset-x-0 sm:inset-1.5 aspect-square sm:aspect-auto m-auto rounded-full bg-gradient-to-br from-[#D9383A]/85 via-[#C42528]/80 to-[#8E1518]/85 border-2 border-[#F5C563] shadow-lg flex items-center justify-center">
                        <span className="text-base sm:text-lg xl:text-2xl font-black text-[#FFF4D6] drop-shadow">
                          {renderNumberWithUnderline(num)}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
