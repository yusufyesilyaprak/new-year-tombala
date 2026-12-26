import React, { useMemo } from 'react';
import { Crown, Trophy, Users, Bot } from 'lucide-react';

export default function PlayerList({ players, winners, myId }) {
  const sortedPlayers = useMemo(() => {
    const getWinScore = (playerId) => {
      if (winners?.tombala?.playerId === playerId) return 3;
      if (winners?.cinko2?.playerId === playerId) return 2;
      if (winners?.cinko1?.playerId === playerId) return 1;
      return 0;
    };

    return [...players].sort((a, b) => {
      if (b.markedCount !== a.markedCount) {
        return b.markedCount - a.markedCount;
      }
      const winDiff = getWinScore(b.id) - getWinScore(a.id);
      if (winDiff !== 0) return winDiff;
      return a.nickname.localeCompare(b.nickname, 'tr');
    });
  }, [players, winners]);

  const getRankStyle = (index) => {
    if (index === 0) return 'bg-festiveGold text-[#0B2922] font-black';
    if (index === 1) return 'bg-slate-300 text-slate-900 font-extrabold';
    if (index === 2) return 'bg-amber-700 text-amber-50 font-extrabold';
    return 'bg-white/10 text-white/65 font-bold';
  };

  return (
    <div className="flex-1 lg:min-h-0 flex flex-col gap-2.5">
      {/* Winners strip */}
      <div className="bg-[#112d28]/90 border border-festiveGold/25 rounded-2xl p-2.5 shrink-0">
        <div className="grid grid-cols-3 gap-1.5 text-center">
          {[
            { key: 'cinko1', label: '1. Çinko' },
            { key: 'cinko2', label: '2. Çinko' },
            { key: 'tombala', label: 'TOMBALA' },
          ].map(({ key, label }) => {
            const win = winners?.[key];
            return (
              <div
                key={key}
                className={`px-2 py-1.5 rounded-xl border ${
                  win
                    ? key === 'tombala'
                      ? 'bg-festiveGold/20 border-festiveGold/60 text-festiveGold'
                      : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-100'
                    : 'bg-black/25 border-white/5 text-white/40'
                }`}
              >
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider opacity-80">
                  {key === 'tombala' && <Trophy className="w-3 h-3" />}
                  <span>{label}</span>
                </div>
                <div className="text-xs font-extrabold truncate mt-0.5">
                  {win ? win.nickname : '—'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live ranking */}
      <div className="flex-1 lg:min-h-0 bg-[#112d28]/90 border border-white/15 rounded-2xl p-3.5 flex flex-col shadow-xl">
        <div className="flex items-center justify-between mb-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-festiveGold" />
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-festiveGold">
              Canlı Sıralama
            </h3>
          </div>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-white/80">
            {players.length} kişi
          </span>
        </div>

        <div className="flex-1 max-h-96 lg:max-h-none lg:min-h-0 overflow-y-auto thin-scroll pr-1 space-y-1.5">
          {sortedPlayers.map((p, index) => {
            const percent = Math.round((p.markedCount / 15) * 100);
            const isLeader = index === 0 && p.markedCount > 0;

            return (
              <div
                key={p.id}
                className={`relative overflow-hidden px-3 py-2 rounded-xl border transition-all ${
                  p.id === myId
                    ? 'bg-festiveGold/15 border-festiveGold/50 text-white'
                    : isLeader
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-white'
                    : 'bg-black/25 border-white/5 text-white/90'
                }`}
              >
                <div
                  className="absolute inset-y-0 left-0 bg-festiveGold/10 transition-all duration-300 pointer-events-none"
                  style={{ width: `${percent}%` }}
                />

                <div className="relative flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs shrink-0 ${getRankStyle(
                        index
                      )}`}
                    >
                      {index + 1}
                    </span>

                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        p.connected ? 'bg-emerald-400' : 'bg-white/25'
                      }`}
                    />

                    {p.isHost && (
                      <Crown className="w-4 h-4 text-festiveGold shrink-0" title="Oda Sahibi" />
                    )}
                    {p.isBot && (
                      <Bot className="w-4 h-4 text-indigo-300 shrink-0" title="Test Botu" />
                    )}

                    <span className="text-sm font-semibold truncate">
                      {p.nickname}
                      {p.id === myId ? ' (Sen)' : ''}
                    </span>
                  </div>

                  <span className="text-sm font-black text-festiveGold tabular-nums shrink-0">
                    {p.markedCount}
                    <span className="text-xs font-semibold text-white/45">/15</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
