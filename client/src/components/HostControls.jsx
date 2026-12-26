import React from 'react';
import {
  Play,
  Pause,
  Dices,
  Timer,
  RotateCcw,
  Sparkles,
  Bot,
  Trash2,
} from 'lucide-react';

export default function HostControls({
  status,
  autoDraw,
  autoIntervalMs,
  hintEnabled,
  botCount,
  onStart,
  onPause,
  onDraw,
  onToggleAuto,
  onChangeInterval,
  onToggleHint,
  onNewRound,
  onAddBots,
  onRemoveBots,
}) {
  const isPlaying = status === 'playing';
  const isFinished = status === 'finished';

  return (
    <div className="relative z-10 bg-[#081d18]/95 border-b border-festiveGold/20 px-3 lg:px-5 py-1.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="hidden sm:inline text-[11px] font-bold uppercase tracking-wider text-festiveGold/80 mr-1">
          Yönetici
        </span>

        {!isPlaying ? (
          <button
            onClick={onStart}
            disabled={isFinished}
            className="flex items-center gap-1.5 px-3 py-2 lg:py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <Play className="w-3.5 h-3.5" />
            {status === 'paused' ? 'Devam Et' : 'Oyunu Başlat'}
          </button>
        ) : (
          <button
            onClick={onPause}
            className="flex items-center gap-1.5 px-3 py-2 lg:py-1 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 transition"
          >
            <Pause className="w-3.5 h-3.5" />
            Duraklat
          </button>
        )}

        <button
          onClick={onDraw}
          disabled={isFinished}
          title="Kısayol: Space tuşu"
          className="flex items-center gap-1.5 px-3.5 py-2 lg:py-1 rounded-lg text-xs font-bold bg-festiveGold text-[#0B2922] hover:bg-[#ffd67e] disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm"
        >
          <Dices className="w-3.5 h-3.5" />
          Taş Çek
          <span className="hidden lg:inline text-[10px] font-semibold px-1.5 py-0.5 rounded bg-black/15 ml-0.5">
            Space
          </span>
        </button>

        <div className="hidden lg:block h-4 w-px bg-white/15 mx-0.5" />

        <button
          onClick={() => onToggleAuto(!autoDraw)}
          disabled={isFinished}
          className={`flex items-center gap-1.5 px-3 py-2 lg:py-1 rounded-lg text-xs font-semibold border transition disabled:opacity-40 ${
            autoDraw
              ? 'bg-festiveRed/90 border-festiveRed text-white'
              : 'bg-white/5 border-white/15 text-white/80 hover:bg-white/10'
          }`}
        >
          <Timer className="w-3.5 h-3.5" />
          Oto: {autoDraw ? 'Açık' : 'Kapalı'}
        </button>

        <div className="flex items-center bg-white/5 border border-white/10 rounded-lg p-0.5">
          {[3000, 4000, 5000].map((ms) => (
            <button
              key={ms}
              onClick={() => onChangeInterval(ms)}
              className={`px-2.5 py-1.5 lg:px-2 lg:py-0.5 rounded-md text-[11px] font-semibold transition ${
                autoIntervalMs === ms
                  ? 'bg-festiveGold text-[#0B2922]'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              {ms / 1000}sn
            </button>
          ))}
        </div>

        <div className="hidden lg:block h-4 w-px bg-white/15 mx-0.5" />

        <button
          onClick={() => onToggleHint(!hintEnabled)}
          title="5 saniye işaretlenmeyen çıkan taşlarda hafif altın parıltı"
          className={`flex items-center gap-1.5 px-2.5 py-2 lg:py-1 rounded-lg text-xs font-medium border transition ${
            hintEnabled
              ? 'bg-festiveGold/15 border-festiveGold/40 text-festiveGold'
              : 'bg-white/5 border-white/15 text-white/55 hover:text-white/80'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          İpucu: {hintEnabled ? 'Açık' : 'Kapalı'}
        </button>

        <button
          onClick={onNewRound}
          className="flex items-center gap-1.5 px-3 py-2 lg:py-1 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Yeni Tur
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={onAddBots}
          className="flex items-center gap-1.5 px-2.5 py-2 lg:py-1 rounded-lg text-xs font-medium bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-200 border border-indigo-400/30 transition"
        >
          <Bot className="w-3.5 h-3.5" />
          +10 Test Botu
        </button>
        {botCount > 0 && (
          <button
            onClick={onRemoveBots}
            className="flex items-center gap-1 px-2.5 py-2 lg:py-1 rounded-lg text-xs font-medium bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/30 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Botları Sil ({botCount})
          </button>
        )}
      </div>
    </div>
  );
}
