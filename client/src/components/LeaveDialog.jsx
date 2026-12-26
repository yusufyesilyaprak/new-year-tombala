import React from 'react';
import { LogOut } from 'lucide-react';

export default function LeaveDialog({ isHost, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="leave-title"
        className="w-full max-w-sm rounded-3xl bg-[#112d28] border border-white/15 p-6 text-center shadow-2xl"
      >
        <h2 id="leave-title" className="text-xl font-extrabold text-white">
          Odadan çıkmak istiyor musun?
        </h2>
        <p className="text-sm text-white/70 mt-2">
          Kartın silinir. {isHost ? 'Yöneticilik sıradaki oyuncuya geçer.' : 'Tekrar katılırsan yeni bir kart alırsın.'}
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm transition"
          >
            Oyunda Kal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-festiveRed hover:bg-[#ea4648] text-white font-bold text-sm transition"
          >
            <LogOut className="w-4 h-4" />
            Odadan Çık
          </button>
        </div>
      </div>
    </div>
  );
}
