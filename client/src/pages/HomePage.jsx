import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, PlusCircle, LogIn, Music, VolumeX } from 'lucide-react';
import socket from '../socket';
import music from '../utils/music';
import VideoBackground from '../components/VideoBackground';
import Snowfall from '../components/Snowfall';

export default function HomePage() {
  const navigate = useNavigate();
  const [hostName, setHostName] = useState('');
  const [joinName, setJoinName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [musicState, setMusicState] = useState(() => music.getState());

  useEffect(() => {
    music.init();
    return music.subscribe(setMusicState);
  }, []);

  const handleCreateRoom = (e) => {
    e.preventDefault();
    music.ensurePlaying();
    const trimmed = hostName.trim();
    if (!trimmed) {
      setError('Oda kurmak için önce takma adını yaz.');
      return;
    }

    setError('');
    setLoading(true);
    socket.emit('room:create', { nickname: trimmed }, (res) => {
      setLoading(false);
      if (!res?.ok) {
        setError(res?.error || 'Oda kurulamadı.');
        return;
      }

      localStorage.setItem(
        `tombala_session_${res.roomCode}`,
        JSON.stringify({
          playerId: res.playerId,
          sessionToken: res.sessionToken,
          nickname: trimmed,
          roomCode: res.roomCode,
        })
      );

      navigate(`/room/${res.roomCode}`, {
        state: { initialState: res.state, playIntro: true },
      });
    });
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    music.ensurePlaying();
    const code = roomCode.trim().toUpperCase();
    const trimmed = joinName.trim();

    if (!code) {
      setError('Katılmak istediğin oda kodunu gir.');
      return;
    }
    if (!trimmed) {
      setError('Katılmak için takma adını yaz.');
      return;
    }

    setError('');
    setLoading(true);
    socket.emit('room:join', { roomCode: code, nickname: trimmed }, (res) => {
      setLoading(false);
      if (!res?.ok) {
        setError(res?.error || 'Odaya katılınamadı.');
        return;
      }

      localStorage.setItem(
        `tombala_session_${res.roomCode}`,
        JSON.stringify({
          playerId: res.playerId,
          sessionToken: res.sessionToken,
          nickname: trimmed,
          roomCode: res.roomCode,
        })
      );

      navigate(`/room/${res.roomCode}`, {
        state: { initialState: res.state, playIntro: true },
      });
    });
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 pt-20 md:p-6 overflow-hidden">
      <VideoBackground src="/media/login-bg.webm" overlayClass="bg-black/45" />
      <Snowfall />

      {/* Music control, top right */}
      {musicState.available && (
        <div className="fixed top-4 right-5 z-30 flex items-center gap-2 bg-black/55 border border-white/15 rounded-xl px-3 py-1.5">
          <button
            type="button"
            onClick={() => music.toggle()}
            className="flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-festiveGold transition"
          >
            {musicState.enabled ? (
              <Music className="w-4 h-4 text-festiveGold" />
            ) : (
              <VolumeX className="w-4 h-4 text-white/45" />
            )}
            <span>{musicState.enabled ? 'Müzik Açık' : 'Müzik Kapalı'}</span>
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={musicState.enabled ? musicState.volume : 0}
            onChange={(e) => music.setVolume(e.target.value)}
            className="w-16 accent-[#F5C563] cursor-pointer"
            title="Müzik Ses Seviyesi"
          />
        </div>
      )}

      <div className="relative z-10 w-full max-w-4xl">
        <div className="text-center mb-6 md:mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-festiveGold/15 border border-festiveGold/35 text-festiveGold text-xs font-bold uppercase tracking-widest mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Yeni Yıl Özel • 2027
          </div>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-white">
            Yılbaşı <span className="text-festiveGold">Tombalası</span>
          </h1>
          <p className="text-white/70 mt-3 text-base max-w-xl mx-auto">
            Odayı kur, davet linkini arkadaş grubuna at ve hep birlikte aynı masada yeni yıla gir.
          </p>
        </div>

        {error && (
          <div className="mb-6 max-w-xl mx-auto px-4 py-3 rounded-xl bg-festiveRed/25 border border-festiveRed/60 text-red-100 text-sm text-center font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <form
            onSubmit={handleCreateRoom}
            className="bg-[#12332c]/95 border border-festiveGold/30 rounded-3xl p-5 md:p-7 shadow-2xl flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 rounded-2xl bg-festiveGold/20 border border-festiveGold/40 flex items-center justify-center mb-4">
                <PlusCircle className="w-6 h-6 text-festiveGold" />
              </div>
              <h2 className="text-2xl font-extrabold text-white">Yeni Yıl Odası Kur</h2>
              <p className="text-sm text-white/65 mt-1.5">
                Odayı yönet, taşları çek ve aynı zamanda kendi kartınla oyuna katıl.
              </p>

              <div className="mt-6">
                <label className="block text-xs font-semibold text-white/75 uppercase tracking-wider mb-2">
                  Takma Adın
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder="Örn: Yusuf"
                  className="w-full px-4 py-3 rounded-xl bg-black/30 border border-white/15 text-white placeholder-white/35 focus:outline-none focus:border-festiveGold transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-festiveGold hover:bg-[#ffd67e] text-[#0B2922] font-extrabold text-base transition shadow-lg disabled:opacity-50"
            >
              Odayı Kur ve Başla
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <form
            onSubmit={handleJoinRoom}
            className="bg-[#112d28]/95 border border-white/15 rounded-3xl p-5 md:p-7 shadow-2xl flex flex-col justify-between"
          >
            <div>
              <div className="w-11 h-11 rounded-2xl bg-festiveRed/25 border border-festiveRed/45 flex items-center justify-center mb-4">
                <LogIn className="w-6 h-6 text-red-300" />
              </div>
              <h2 className="text-2xl font-extrabold text-white">Odaya Katıl</h2>
              <p className="text-sm text-white/65 mt-1.5">
                Davet linkin varsa doğrudan tıklayabilir veya oda kodunu buraya yazabilirsin.
              </p>

              <div className="mt-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-white/75 uppercase tracking-wider mb-1.5">
                    Oda Kodu
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    placeholder="Örn: 27AB3K"
                    className="w-full px-4 py-2.5 rounded-xl bg-black/30 border border-white/15 text-white uppercase tracking-widest font-bold placeholder-white/35 focus:outline-none focus:border-festiveGold transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/75 uppercase tracking-wider mb-1.5">
                    Takma Adın
                  </label>
                  <input
                    type="text"
                    maxLength={18}
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="Örn: Ahmet"
                    className="w-full px-4 py-2.5 rounded-xl bg-black/30 border border-white/15 text-white placeholder-white/35 focus:outline-none focus:border-festiveGold transition"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-6 w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-festiveRed hover:bg-[#ea4648] text-white font-extrabold text-base transition shadow-lg disabled:opacity-50"
            >
              Masaya Otur
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
