import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Copy,
  Check,
  Volume2,
  VolumeX,
  Music,
  Flame,
  Users,
  Sparkles,
  ArrowLeft,
  LogOut,
} from 'lucide-react';
import socket from '../socket';
import sound from '../utils/sound';
import music from '../utils/music';
import VideoBackground from '../components/VideoBackground';
import LoadingVideo from '../components/LoadingVideo';
import FestiveDecor from '../components/FestiveDecor';
import Snowfall from '../components/Snowfall';
import HostControls from '../components/HostControls';
import TombalaCard from '../components/TombalaCard';
import NumberBoard from '../components/NumberBoard';
import PlayerList from '../components/PlayerList';
import WinnerModal from '../components/WinnerModal';
import LeaveDialog from '../components/LeaveDialog';

const TARGET_META = {
  cinko1: { button: '1. ÇİNKO YAP!', badge: '1. Çinko' },
  cinko2: { button: '2. ÇİNKO YAP!', badge: '2. Çinko' },
  tombala: { button: 'TOMBALA YAP!', badge: 'Tombala' },
};

function renderBallNumber(num) {
  if (num === 6 || num === 9) {
    return (
      <span className="inline-block border-b-[4px] border-current leading-none pb-0.5">
        {num}
      </span>
    );
  }
  return num;
}

export default function GamePage() {
  const { roomCode: rawCode } = useParams();
  const roomCode = (rawCode || '').toUpperCase();
  const location = useLocation();
  const navigate = useNavigate();

  const [gameState, setGameState] = useState(location.state?.initialState || null);
  const [showIntro, setShowIntro] = useState(Boolean(location.state?.playIntro));
  const [joinNickname, setJoinNickname] = useState('');
  const [needsJoin, setNeedsJoin] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [roomNotFound, setRoomNotFound] = useState(false);

  const [soundOn, setSoundOn] = useState(true);
  const [musicState, setMusicState] = useState(() => music.getState());
  const [copied, setCopied] = useState(false);
  const [shakingNumber, setShakingNumber] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [announcement, setAnnouncement] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const [hintNumbers, setHintNumbers] = useState(() => new Set());
  const hintTimersRef = useRef(new Map());
  const feedbackTimerRef = useRef(null);
  const announcementTimerRef = useRef(null);

  useEffect(() => {
    music.init();
    return music.subscribe(setMusicState);
  }, []);

  useEffect(() => {
    if (location.state?.playIntro) {
      window.history.replaceState({}, '');
    }
  }, [location.state]);

  const clearAllHintTimers = useCallback(() => {
    for (const t of hintTimersRef.current.values()) {
      clearTimeout(t);
    }
    hintTimersRef.current.clear();
    setHintNumbers(new Set());
  }, []);

  const showFeedback = useCallback((text, tone = 'warn') => {
    setFeedback({ text, tone });
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedback(null), 2600);
  }, []);

  const rejoinWithStoredSession = useCallback(() => {
    const savedRaw = localStorage.getItem(`tombala_session_${roomCode}`);
    let saved = null;
    try {
      saved = savedRaw ? JSON.parse(savedRaw) : null;
    } catch {
      saved = null;
    }

    if (saved?.playerId) {
      socket.emit(
        'room:join',
        { roomCode, playerId: saved.playerId, sessionToken: saved.sessionToken },
        (res) => {
          if (res?.ok) {
            setGameState(res.state);
            setNeedsJoin(false);
          } else {
            localStorage.removeItem(`tombala_session_${roomCode}`);
            socket.emit('room:check', { roomCode }, (chk) => {
              if (!chk?.exists) setRoomNotFound(true);
              else setNeedsJoin(true);
            });
          }
        }
      );
    } else {
      socket.emit('room:check', { roomCode }, (chk) => {
        if (!chk?.exists) setRoomNotFound(true);
        else setNeedsJoin(true);
      });
    }
  }, [roomCode]);

  useEffect(() => {
    if (!gameState) {
      rejoinWithStoredSession();
    }
  }, [gameState, rejoinWithStoredSession]);

  useEffect(() => {
    const onReconnect = () => {
      const savedRaw = localStorage.getItem(`tombala_session_${roomCode}`);
      if (!savedRaw) return;
      try {
        const saved = JSON.parse(savedRaw);
        if (saved?.playerId) {
          socket.emit(
            'room:join',
            { roomCode, playerId: saved.playerId, sessionToken: saved.sessionToken },
            (res) => {
              if (res?.ok) setGameState(res.state);
            }
          );
        }
      } catch {
        // Ignore a broken saved session
      }
    };

    socket.on('connect', onReconnect);
    return () => socket.off('connect', onReconnect);
  }, [roomCode]);

  useEffect(() => {
    const onPlayers = ({ players }) => {
      setGameState((prev) => {
        if (!prev) return prev;
        // The host can change when the previous one leaves
        const isHost = Boolean(players.find((p) => p.id === prev.me.id)?.isHost);
        return { ...prev, players, me: { ...prev.me, isHost } };
      });
    };

    const onPlayerScore = ({ id, m }) => {
      setGameState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.id === id ? { ...p, markedCount: m } : p
          ),
        };
      });
    };

    const onStatus = ({
      status,
      autoDraw,
      autoIntervalMs,
      hintEnabled,
      currentTarget,
      nearWinCount,
    }) => {
      setGameState((prev) =>
        prev
          ? {
              ...prev,
              status,
              autoDraw,
              autoIntervalMs,
              hintEnabled,
              currentTarget,
              nearWinCount,
            }
          : prev
      );
    };

    const onDrawn = ({
      number,
      remainingCount,
      currentTarget,
      nearWinCount,
      status,
    }) => {
      sound.playDraw();
      setGameState((prev) => {
        if (!prev) return prev;

        const nextDrawn = prev.drawnNumbers.includes(number)
          ? prev.drawnNumbers
          : [...prev.drawnNumbers, number];

        const onCard = prev.me.card.some((row) => row.includes(number));
        const alreadyMarked = prev.me.marked.includes(number);
        if (onCard && !alreadyMarked) {
          if (hintTimersRef.current.has(number)) {
            clearTimeout(hintTimersRef.current.get(number));
          }
          const t = setTimeout(() => {
            setHintNumbers((old) => {
              const next = new Set(old);
              next.add(number);
              return next;
            });
            hintTimersRef.current.delete(number);
          }, 5000);
          hintTimersRef.current.set(number, t);
        }

        return {
          ...prev,
          drawnNumbers: nextDrawn,
          remainingCount,
          currentTarget,
          nearWinCount,
          status,
        };
      });
    };

    const onWinner = ({
      type,
      winnerName,
      winners,
      status,
      autoDraw,
      currentTarget,
      nearWinCount,
    }) => {
      const isTombala = type === 'tombala';
      sound.playWin(isTombala);

      confetti({
        particleCount: isTombala ? 140 : 75,
        spread: isTombala ? 90 : 60,
        origin: { y: 0.55 },
        colors: ['#F5C563', '#D9383A', '#FFFFFF', '#22C55E'],
      });

      setGameState((prev) =>
        prev
          ? {
              ...prev,
              winners,
              status,
              autoDraw,
              currentTarget,
              nearWinCount,
            }
          : prev
      );

      setAnnouncement({ type, winnerName });
      if (announcementTimerRef.current) clearTimeout(announcementTimerRef.current);
      if (!isTombala) {
        announcementTimerRef.current = setTimeout(() => setAnnouncement(null), 4200);
      }
    };

    const onNewRound = (newState) => {
      clearAllHintTimers();
      setAnnouncement(null);
      setGameState(newState);
      showFeedback(`Tur ${newState.round} başladı! Yeni kartın dağıtıldı.`, 'info');
    };

    socket.on('room:players', onPlayers);
    socket.on('player:score', onPlayerScore);
    socket.on('game:status', onStatus);
    socket.on('game:drawn', onDrawn);
    socket.on('game:winner', onWinner);
    socket.on('game:newRound', onNewRound);

    return () => {
      socket.off('room:players', onPlayers);
      socket.off('player:score', onPlayerScore);
      socket.off('game:status', onStatus);
      socket.off('game:drawn', onDrawn);
      socket.off('game:winner', onWinner);
      socket.off('game:newRound', onNewRound);
    };
  }, [clearAllHintTimers, showFeedback]);

  useEffect(() => {
    return () => {
      clearAllHintTimers();
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (announcementTimerRef.current) clearTimeout(announcementTimerRef.current);
    };
  }, [clearAllHintTimers]);

  useEffect(() => {
    if (!gameState?.me?.isHost || showIntro || confirmLeave) return;
    const onKeyDown = (e) => {
      if (e.code !== 'Space') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (gameState.status === 'finished') return;
      e.preventDefault();
      socket.emit('host:draw');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState?.me?.isHost, gameState?.status, showIntro, confirmLeave]);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    sound.setEnabled(next);
  };

  const handleLeave = () => {
    localStorage.removeItem(`tombala_session_${roomCode}`);
    socket.emit('room:leave');
    navigate('/');
  };

  const handleCopyInvite = async () => {
    const inviteUrl = `${window.location.origin}/room/${roomCode}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      const input = document.createElement('input');
      input.value = inviteUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    music.ensurePlaying();
    const trimmed = joinNickname.trim();
    if (!trimmed) {
      setJoinError('Lütfen takma adını yaz.');
      return;
    }

    setJoinError('');
    socket.emit('room:join', { roomCode, nickname: trimmed }, (res) => {
      if (!res?.ok) {
        setJoinError(res?.error || 'Odaya katılınamadı.');
        return;
      }
      localStorage.setItem(
        `tombala_session_${roomCode}`,
        JSON.stringify({
          playerId: res.playerId,
          sessionToken: res.sessionToken,
          nickname: trimmed,
          roomCode,
        })
      );
      setGameState(res.state);
      setNeedsJoin(false);
      setShowIntro(true);
    });
  };

  const handleCellClick = (num) => {
    if (!gameState) return;
    if (gameState.me.marked.includes(num)) return;

    const isDrawn = gameState.drawnNumbers.includes(num);
    if (!isDrawn) {
      sound.playError();
      setShakingNumber(num);
      setTimeout(() => setShakingNumber(null), 350);
      showFeedback(`${num} henüz torbadan çıkmadı!`, 'warn');
      return;
    }

    sound.playMark();
    if (hintTimersRef.current.has(num)) {
      clearTimeout(hintTimersRef.current.get(num));
      hintTimersRef.current.delete(num);
    }
    setHintNumbers((old) => {
      if (!old.has(num)) return old;
      const next = new Set(old);
      next.delete(num);
      return next;
    });

    setGameState((prev) => {
      if (!prev || prev.me.marked.includes(num)) return prev;
      const nextMarked = [...prev.me.marked, num];
      return {
        ...prev,
        me: { ...prev.me, marked: nextMarked },
        players: prev.players.map((p) =>
          p.id === prev.me.id ? { ...p, markedCount: nextMarked.length } : p
        ),
      };
    });

    socket.emit('player:mark', { number: num });
  };

  const handleClaim = () => {
    if (!gameState?.currentTarget) return;
    socket.emit('player:claim', { type: gameState.currentTarget }, (res) => {
      if (!res?.ok) {
        sound.playError();
        showFeedback(res?.reason || 'Henüz eksik taşın var!', 'warn');
      }
    });
  };

  const markedSet = useMemo(
    () => new Set(gameState?.me?.marked || []),
    [gameState?.me?.marked]
  );

  const activeHintSet = useMemo(() => {
    if (!gameState?.hintEnabled) return new Set();
    return hintNumbers;
  }, [gameState?.hintEnabled, hintNumbers]);

  if (roomNotFound) {
    return (
      <div className="h-screen flex items-center justify-center p-6 relative overflow-hidden">
        <VideoBackground src="/media/login-bg.webm" overlayClass="bg-black/50" />
        <Snowfall />
        <div className="relative z-10 max-w-md w-full bg-[#112d28]/95 border border-white/15 rounded-3xl p-8 text-center shadow-2xl">
          <h2 className="text-2xl font-extrabold text-white">Oda Bulunamadı</h2>
          <p className="text-sm text-white/70 mt-2">
            <span className="font-mono font-bold text-festiveGold">{roomCode}</span> kodlu oda
            kapatılmış veya hatalı olabilir.
          </p>
          <button
            onClick={() => navigate('/')}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-festiveGold text-[#0B2922] font-bold text-sm hover:bg-[#ffd67e] transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Ana Sayfaya Dön
          </button>
        </div>
      </div>
    );
  }

  if (needsJoin || !gameState) {
    return (
      <div className="h-screen flex items-center justify-center p-6 relative overflow-hidden">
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

        <form
          onSubmit={handleJoinSubmit}
          className="relative z-10 max-w-md w-full bg-[#112d28]/95 border border-festiveGold/30 rounded-3xl p-8 shadow-2xl"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-festiveGold/15 text-festiveGold text-xs font-bold uppercase tracking-widest mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Oda: {roomCode}
          </div>
          <h1 className="text-3xl font-black text-white">Masaya Katıl</h1>
          <p className="text-sm text-white/70 mt-1.5">
            Takma adını yaz, tombala kartın hemen açılsın.
          </p>

          {joinError && (
            <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-festiveRed/25 border border-festiveRed/60 text-red-100 text-xs font-semibold">
              {joinError}
            </div>
          )}

          <div className="mt-5">
            <label className="block text-xs font-semibold text-white/75 uppercase tracking-wider mb-1.5">
              Takma Adın
            </label>
            <input
              type="text"
              autoFocus
              maxLength={18}
              value={joinNickname}
              onChange={(e) => setJoinNickname(e.target.value)}
              placeholder="Örn: Mert"
              className="w-full px-4 py-3 rounded-xl bg-black/30 border border-white/15 text-white placeholder-white/35 focus:outline-none focus:border-festiveGold transition"
            />
          </div>

          <button
            type="submit"
            className="mt-5 w-full py-3.5 rounded-xl bg-festiveGold hover:bg-[#ffd67e] text-[#0B2922] font-extrabold text-base transition shadow-lg"
          >
            Masaya Otur
          </button>
        </form>
        {/* Project label */}
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-black/50 border border-white/15 text-xs font-medium text-white/80 tracking-wide whitespace-nowrap">
          Bu bir <span className="text-festiveGold font-bold">NoelDayı`s</span> projesidir. Tüm hakları saklıdır.
        </div>
      </div>
    );
  }

  const drawn = gameState.drawnNumbers;
  const latestNumber = drawn.length > 0 ? drawn[drawn.length - 1] : null;
  const previousFive = drawn.length > 1 ? drawn.slice(-6, -1).reverse() : [];
  const targetMeta = gameState.currentTarget ? TARGET_META[gameState.currentTarget] : null;
  const botCount = gameState.players.filter((p) => p.isBot).length;

  return (
    <div className="min-h-[100dvh] lg:h-screen w-full overflow-x-hidden lg:overflow-hidden bg-festive-game flex flex-col relative">
      {showIntro && (
        <LoadingVideo
          src="/media/loading.webm"
          onFinish={() => setShowIntro(false)}
        />
      )}

      <Snowfall />

      {/* Top bar */}
      <header className="relative z-30 bg-[#081c19]/95 border-b border-white/10 px-3 lg:px-5 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 shrink-0">
        <div className="flex items-center justify-between lg:justify-start gap-3.5 w-full lg:w-auto">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎄</span>
            <h1 className="hidden sm:block text-lg font-black tracking-tight text-white">
              Yılbaşı <span className="text-festiveGold">Tombalası</span>
            </h1>
          </div>

          <div className="hidden lg:block h-5 w-px bg-white/15" />

          <div className="flex items-center gap-2 bg-white/[0.06] border border-white/10 rounded-xl pl-3 pr-1.5 py-1">
            <span className="text-xs text-white/60">Oda:</span>
            <span className="text-sm font-black tracking-widest text-festiveGold font-mono">
              {gameState.code}
            </span>
            <button
              onClick={handleCopyInvite}
              className={`ml-1 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                copied
                  ? 'bg-emerald-500 text-white'
                  : 'bg-festiveGold/15 hover:bg-festiveGold/25 text-festiveGold'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Kopyalandı!' : 'Davet Linkini Kopyala'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:gap-2.5 w-full lg:w-auto">
          {gameState.nearWinCount > 0 && targetMeta && (
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-festiveRed/25 border border-festiveRed/60 text-amber-200 text-xs font-bold animate-pulse">
              <Flame className="w-3.5 h-3.5 text-festiveGold" />
              <span>
                {gameState.nearWinCount} kişi {targetMeta.badge}'ya teke düştü!
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.07] border border-white/10 text-xs font-semibold text-white/85">
            <Users className="w-3.5 h-3.5 text-festiveGold" />
            <span>{gameState.players.length} kişi masada</span>
          </div>

          {/* Background music control */}
          {musicState.available && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.07] border border-white/10 text-xs font-semibold text-white/85">
              <button
                type="button"
                onClick={() => music.toggle()}
                title={musicState.enabled ? 'Müziği Durdur' : 'Müziği Başlat'}
                className="flex items-center gap-1.5 hover:text-festiveGold transition"
              >
                <Music
                  className={`w-4 h-4 ${
                    musicState.enabled ? 'text-festiveGold' : 'text-white/40'
                  }`}
                />
                <span>{musicState.enabled ? 'Müzik' : 'Kapalı'}</span>
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={musicState.enabled ? musicState.volume : 0}
                onChange={(e) => music.setVolume(e.target.value)}
                className="hidden sm:block w-14 accent-[#F5C563] cursor-pointer"
                title="Müzik Sesi"
              />
            </div>
          )}

          {/* Sound effects control */}
          <button
            onClick={handleToggleSound}
            title={soundOn ? 'Efekt Seslerini Kapat' : 'Efekt Seslerini Aç'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/15 border border-white/10 text-xs font-semibold text-white/85 transition"
          >
            {soundOn ? (
              <Volume2 className="w-4 h-4 text-festiveGold" />
            ) : (
              <VolumeX className="w-4 h-4 text-white/45" />
            )}
            <span>{soundOn ? 'Efekt' : 'Sessiz'}</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmLeave(true)}
            className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-festiveRed/20 hover:bg-festiveRed/40 border border-festiveRed/50 text-xs font-semibold text-red-100 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Odadan Çık</span>
          </button>
        </div>
      </header>

      {/* Host controls */}
      {gameState.me.isHost && (
        <div className="relative z-30 shrink-0">
          <HostControls
            status={gameState.status}
            autoDraw={gameState.autoDraw}
            autoIntervalMs={gameState.autoIntervalMs}
            hintEnabled={gameState.hintEnabled}
            botCount={botCount}
            onStart={() => socket.emit('host:start')}
            onPause={() => socket.emit('host:pause')}
            onDraw={() => socket.emit('host:draw')}
            onToggleAuto={(enabled) => socket.emit('host:autoToggle', { enabled })}
            onChangeInterval={(intervalMs) => socket.emit('host:autoToggle', { intervalMs })}
            onToggleHint={(enabled) => socket.emit('host:hintToggle', { enabled })}
            onNewRound={() => socket.emit('host:newRound')}
            onAddBots={() => socket.emit('host:addBots', { count: 10 })}
            onRemoveBots={() => socket.emit('host:removeBots')}
          />
        </div>
      )}

      {/* Game area with decorations */}
      <div className="relative flex-1 lg:min-h-0 flex flex-col overflow-hidden">
        <FestiveDecor />

        {/* On phones the warning floats, so the card does not jump under the player's finger */}
        {gameState.nearWinCount > 0 && targetMeta && (
          <div className="lg:hidden absolute top-1 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#5c1a1c] border border-festiveRed text-amber-200 text-[11px] font-bold">
            <Flame className="w-3 h-3 text-festiveGold" />
            {gameState.nearWinCount} kişi {targetMeta.badge}'ya teke düştü!
          </div>
        )}

        {/* Two-column desktop layout */}
        <main className="relative z-10 flex-1 lg:min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-3 lg:gap-3.5 px-3 lg:px-4 pt-8 lg:pt-9 pb-28 lg:pb-16 max-w-[1680px] w-full mx-auto">
          {/* Left: main area */}
          <section className="lg:col-span-8 flex flex-col justify-between lg:min-h-0 gap-2.5">
            {/* Last drawn number and the five before it */}
            <div className="bg-[#0e2924]/88 border border-white/10 rounded-2xl px-3 lg:px-5 py-2.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 shrink-0 shadow-lg">
              <div className="flex items-center gap-3 lg:gap-5">
                <div className="relative">
                  <div
                    key={latestNumber ?? 'empty'}
                    className={`w-20 h-20 2xl:w-24 2xl:h-24 rounded-full flex items-center justify-center shadow-2xl border-4 ${
                      latestNumber
                        ? 'animate-ball-pop bg-gradient-to-br from-[#FBE094] via-[#F5C563] to-[#C88E26] border-[#FFF5D6] text-[#0B2922]'
                        : 'bg-black/30 border-white/15 text-white/30'
                    }`}
                  >
                    <span className="text-4xl 2xl:text-5xl font-black tabular-nums">
                      {latestNumber ? renderBallNumber(latestNumber) : '—'}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-festiveGold/85">
                    {latestNumber
                      ? 'Son Çekilen Taş'
                      : gameState.status === 'waiting'
                      ? 'Oyun Başlamayı Bekliyor'
                      : 'Torbadan Taş Bekleniyor'}
                  </div>
                  <div className="text-xs 2xl:text-sm text-white/65 mt-0.5">
                    {latestNumber
                      ? `Kalan taş: ${gameState.remainingCount} / 90`
                      : gameState.me.isHost
                      ? 'Yukarıdan "Oyunu Başlat" veya Space ile ilk taşı çek.'
                      : 'Oda yöneticisi ilk taşı çektiğinde oyun başlayacak.'}
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    <span className="hidden sm:inline text-[11px] uppercase tracking-wider text-white/45 font-semibold mr-1">
                      Öncekiler:
                    </span>
                    {previousFive.length === 0 ? (
                      <span className="text-xs text-white/35">Henüz yok</span>
                    ) : (
                      previousFive.map((num) => (
                        <span
                          key={num}
                          className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-xs 2xl:text-sm font-bold text-white/90 tabular-nums"
                        >
                          {num === 6 || num === 9 ? (
                            <span className="border-b-2 border-current leading-none">{num}</span>
                          ) : (
                            num
                          )}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-1 lg:block items-center justify-between lg:text-right shrink-0">
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                    gameState.status === 'playing'
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                      : gameState.status === 'paused'
                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                      : gameState.status === 'finished'
                      ? 'bg-festiveGold/20 border-festiveGold/50 text-festiveGold'
                      : 'bg-white/10 border-white/15 text-white/75'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      gameState.status === 'playing'
                        ? 'bg-emerald-400 animate-pulse'
                        : gameState.status === 'paused'
                        ? 'bg-amber-400'
                        : gameState.status === 'finished'
                        ? 'bg-festiveGold'
                        : 'bg-white/50'
                    }`}
                  />
                  {gameState.status === 'playing'
                    ? 'Oyun Devam Ediyor'
                    : gameState.status === 'paused'
                    ? 'Duraklatıldı'
                    : gameState.status === 'finished'
                    ? 'Tur Tamamlandı'
                    : 'Lobi Bekleniyor'}
                </div>
                <div className="text-xs text-white/50 lg:mt-1.5">
                  Oyuncu: <span className="text-white/90 font-semibold">{gameState.me.nickname}</span>
                </div>
              </div>
            </div>

            {/* Player card */}
            <div className="flex-1 lg:min-h-0 flex items-center justify-center">
              <TombalaCard
                card={gameState.me.card}
                color={gameState.me.cardColor}
                markedSet={markedSet}
                hintNumbers={activeHintSet}
                shakingNumber={shakingNumber}
                onCellClick={handleCellClick}
                round={gameState.round}
              />
            </div>

            {/* Claim button */}
            <div className="shrink-0 flex items-center justify-between gap-3 lg:gap-4 bg-[#0e2924]/88 border border-white/10 rounded-2xl px-3 lg:px-5 py-2.5 shadow-lg">
              <div className="min-w-0 flex-1">
                {feedback ? (
                  <div
                    className={`text-sm font-semibold ${
                      feedback.tone === 'warn' ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {feedback.text}
                  </div>
                ) : (
                  <div className="text-xs text-white/60">
                    {targetMeta
                      ? `Sıradaki ödül: ${targetMeta.badge}. Satırın tamamlanınca butona bas!`
                      : 'Tur tamamlandı. Yönetici yeni tur başlatabilir.'}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleClaim}
                disabled={!targetMeta || gameState.status === 'finished'}
                className="px-5 lg:px-7 py-2.5 rounded-xl bg-gradient-to-r from-[#D9383A] to-[#B72225] hover:from-[#e84547] hover:to-[#cc292c] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-base 2xl:text-lg tracking-wide border-2 border-festiveGold/70 shadow-xl transition shrink-0"
              >
                {targetMeta ? targetMeta.button : 'TUR BİTTİ'}
              </button>
            </div>
          </section>

          {/* Right panel */}
          <aside className="lg:col-span-4 flex flex-col lg:min-h-0 gap-2.5">
            <NumberBoard drawnNumbers={drawn} />
            <PlayerList
              players={gameState.players}
              winners={gameState.winners}
              myId={gameState.me.id}
            />
          </aside>
        </main>
      </div>

      {confirmLeave && (
        <LeaveDialog
          isHost={gameState.me.isHost}
          onCancel={() => setConfirmLeave(false)}
          onConfirm={handleLeave}
        />
      )}

      <WinnerModal
        announcement={announcement}
        isHost={gameState.me.isHost}
        onClose={() => setAnnouncement(null)}
        onNewRound={() => {
          setAnnouncement(null);
          socket.emit('host:newRound');
        }}
      />
    </div>
  );
}
