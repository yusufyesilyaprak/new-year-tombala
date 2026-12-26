import React from 'react';
import { Trophy, Sparkles, X, RotateCcw } from 'lucide-react';

const LABELS = {
  cinko1: '1. ÇİNKO!',
  cinko2: '2. ÇİNKO!',
  tombala: 'TOMBALA!',
};

export default function WinnerModal({ announcement, isHost, onClose, onNewRound }) {
  if (!announcement) return null;

  const isTombala = announcement.type === 'tombala';

  if (!isTombala) {
    return (
      <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-ball-pop">
        <div className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#D9383A] via-[#b82528] to-[#D9383A] border-2 border-festiveGold shadow-2xl">
          <Trophy className="w-6 h-6 text-festiveGold shrink-0" />
          <div>
            <div className="text-xs font-extrabold tracking-widest text-festiveGold uppercase">
              {LABELS[announcement.type]}
            </div>
            <div className="text-base font-bold text-white">
              {announcement.winnerName} kazandı! Oyun devam ediyor...
            </div>
          </div>
          <button
            onClick={onClose}
            className="ml-2 p-1 rounded-lg hover:bg-white/15 text-white/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="animate-ball-pop relative w-full max-w-md rounded-3xl bg-gradient-to-b from-[#134438] to-[#0B2922] border-2 border-festiveGold p-8 text-center shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/80"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-festiveGold/20 border border-festiveGold/50 flex items-center justify-center">
          <Trophy className="w-9 h-9 text-festiveGold" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-festiveRed text-xs font-extrabold tracking-widest uppercase mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          TOMBALA!
        </div>

        <h2 className="text-3xl font-black text-white mt-1">
          {announcement.winnerName}
        </h2>
        <p className="text-sm text-white/75 mt-2">
          Yeni yılın ilk büyük ödülünü kaptı! Mutlu seneler!
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          {isHost ? (
            <button
              onClick={onNewRound}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-festiveGold hover:bg-[#ffd67e] text-[#0B2922] font-extrabold text-sm transition shadow-lg"
            >
              <RotateCcw className="w-4 h-4" />
              Yeni Tur Başlat
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm transition"
            >
              Masaya Dön
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
