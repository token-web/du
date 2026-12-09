import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Award, Clock, Play, Sparkles, Square, Star, Volume2, VolumeX } from 'lucide-react';
import { MoleHole } from './components/MoleHole';
import { RankingBoard } from './components/RankingBoard';
import { soundEngine } from './utils/audio';
import {
  clearStoredGameData,
  loadGameData,
  loadMutedPreference,
  loadSavedNickname,
  recordGameResult,
  saveMutedPreference,
  saveNickname,
  type GameResultOutcome,
  type StoredGameData,
} from './utils/storage';

type GamePhase = 'READY' | 'PLAYING' | 'GAME_OVER';

const GAME_DURATION_SECONDS = 30;
const SPAWN_INTERVAL_MS = 800;
const HOLE_COUNT = 9;
const INITIAL_KEYS = Array.from({ length: HOLE_COUNT }, () => 0);

export default function App() {
  const [gameData, setGameData] = useState<StoredGameData>(() => loadGameData());
  const [nickname, setNickname] = useState<string>(() => loadSavedNickname());
  const [nicknameError, setNicknameError] = useState<string>('');
  const [muted, setMuted] = useState<boolean>(() => {
    const pref = loadMutedPreference();
    soundEngine.setMuted(pref);
    return pref;
  });

  const [phase, setPhase] = useState<GamePhase>('READY');
  const [timeLeft, setTimeLeft] = useState<number>(GAME_DURATION_SECONDS);
  const [score, setScore] = useState<number>(0);
  const [activeHole, setActiveHole] = useState<number | null>(null);
  const [hitHole, setHitHole] = useState<number | null>(null);
  const [hitPopKeys, setHitPopKeys] = useState<number[]>(INITIAL_KEYS);
  const [missRingKeys, setMissRingKeys] = useState<number[]>(INITIAL_KEYS);
  const [lastOutcome, setLastOutcome] = useState<GameResultOutcome | null>(null);

  // Refs for synchronous access inside timers and pointer handlers
  const phaseRef = useRef<GamePhase>(phase);
  const scoreRef = useRef<number>(score);
  const remainingRef = useRef<number>(timeLeft);
  const activeHoleRef = useRef<number | null>(activeHole);
  const lastHoleRef = useRef<number | null>(null);
  const hitLockedRef = useRef<boolean>(false);
  const nicknameRef = useRef<string>(nickname);
  const gameDataRef = useRef<StoredGameData>(gameData);

  const countdownTimerRef = useRef<number | null>(null);
  const spawnTimerRef = useRef<number | null>(null);
  const hitHideTimeoutRef = useRef<number | null>(null);
  const nicknameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    nicknameRef.current = nickname;
  }, [nickname]);

  useEffect(() => {
    gameDataRef.current = gameData;
  }, [gameData]);

  const clearAllTimers = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (spawnTimerRef.current !== null) {
      window.clearInterval(spawnTimerRef.current);
      spawnTimerRef.current = null;
    }
    if (hitHideTimeoutRef.current !== null) {
      window.clearTimeout(hitHideTimeoutRef.current);
      hitHideTimeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  const spawnNextMole = useCallback(() => {
    if (hitHideTimeoutRef.current !== null) {
      window.clearTimeout(hitHideTimeoutRef.current);
      hitHideTimeoutRef.current = null;
    }

    const candidates: number[] = [];
    for (let i = 0; i < HOLE_COUNT; i += 1) {
      if (i !== lastHoleRef.current) {
        candidates.push(i);
      }
    }
    const nextIndex = candidates[Math.floor(Math.random() * candidates.length)];

    lastHoleRef.current = nextIndex;
    activeHoleRef.current = nextIndex;
    hitLockedRef.current = false;

    setActiveHole(nextIndex);
    setHitHole(null);
  }, []);

  const finishGame = useCallback(() => {
    clearAllTimers();

    phaseRef.current = 'GAME_OVER';
    activeHoleRef.current = null;
    hitLockedRef.current = false;

    setPhase('GAME_OVER');
    setTimeLeft(0);
    setActiveHole(null);
    setHitHole(null);

    const outcome = recordGameResult(
      gameDataRef.current,
      nicknameRef.current,
      scoreRef.current,
    );

    gameDataRef.current = outcome.data;
    setGameData(outcome.data);
    setLastOutcome(outcome);

    soundEngine.playGameOver(outcome.isNewBest);
  }, [clearAllTimers]);

  const startGame = useCallback(() => {
    const trimmed = nicknameRef.current.trim();
    if (!trimmed) {
      setNicknameError('게임을 시작하려면 닉네임을 입력해주세요.');
      nicknameInputRef.current?.focus();
      return;
    }

    setNickname(trimmed);
    nicknameRef.current = trimmed;
    setNicknameError('');
    saveNickname(trimmed);

    clearAllTimers();
    soundEngine.unlock();
    soundEngine.playStart();

    scoreRef.current = 0;
    remainingRef.current = GAME_DURATION_SECONDS;
    lastHoleRef.current = null;
    activeHoleRef.current = null;
    hitLockedRef.current = false;
    phaseRef.current = 'PLAYING';

    setScore(0);
    setTimeLeft(GAME_DURATION_SECONDS);
    setHitHole(null);
    setLastOutcome(null);
    setHitPopKeys(INITIAL_KEYS);
    setMissRingKeys(INITIAL_KEYS);
    setPhase('PLAYING');

    // First mole appears right away, then moves every 0.8 seconds
    spawnNextMole();
    spawnTimerRef.current = window.setInterval(spawnNextMole, SPAWN_INTERVAL_MS);

    countdownTimerRef.current = window.setInterval(() => {
      remainingRef.current -= 1;
      if (remainingRef.current <= 0) {
        finishGame();
      } else {
        setTimeLeft(remainingRef.current);
      }
    }, 1000);
  }, [clearAllTimers, finishGame, spawnNextMole]);

  const stopGameEarly = useCallback(() => {
    clearAllTimers();
    phaseRef.current = 'READY';
    activeHoleRef.current = null;
    hitLockedRef.current = false;
    scoreRef.current = 0;
    remainingRef.current = GAME_DURATION_SECONDS;

    setPhase('READY');
    setTimeLeft(GAME_DURATION_SECONDS);
    setScore(0);
    setActiveHole(null);
    setHitHole(null);
    setLastOutcome(null);
  }, [clearAllTimers]);

  const handleChangeNicknameMode = useCallback(() => {
    clearAllTimers();
    phaseRef.current = 'READY';
    activeHoleRef.current = null;
    hitLockedRef.current = false;
    scoreRef.current = 0;
    remainingRef.current = GAME_DURATION_SECONDS;

    setPhase('READY');
    setTimeLeft(GAME_DURATION_SECONDS);
    setScore(0);
    setActiveHole(null);
    setHitHole(null);
    setLastOutcome(null);

    window.setTimeout(() => {
      nicknameInputRef.current?.focus();
      nicknameInputRef.current?.select();
    }, 30);
  }, [clearAllTimers]);

  const handleWhack = useCallback((index: number) => {
    if (phaseRef.current !== 'PLAYING') return;

    if (index === activeHoleRef.current && !hitLockedRef.current) {
      hitLockedRef.current = true;
      scoreRef.current += 1;
      setScore(scoreRef.current);
      setHitHole(index);

      setHitPopKeys((prev) => {
        const next = [...prev];
        next[index] += 1;
        return next;
      });

      soundEngine.playWhack();

      if (hitHideTimeoutRef.current !== null) {
        window.clearTimeout(hitHideTimeoutRef.current);
      }
      hitHideTimeoutRef.current = window.setTimeout(() => {
        if (activeHoleRef.current === index) {
          activeHoleRef.current = null;
          setActiveHole(null);
          setHitHole(null);
        }
      }, 170);
    } else {
      setMissRingKeys((prev) => {
        const next = [...prev];
        next[index] += 1;
        return next;
      });
      soundEngine.playMiss();
    }
  }, []);

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    soundEngine.setMuted(nextMuted);
    saveMutedPreference(nextMuted);
    if (!nextMuted) {
      soundEngine.unlock();
    }
  };

  const handleResetRecords = () => {
    const cleared = clearStoredGameData();
    gameDataRef.current = cleared;
    setGameData(cleared);
    setLastOutcome(null);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase === 'PLAYING') return;
    startGame();
  };

  const isPlaying = phase === 'PLAYING';
  const isUrgent = isPlaying && timeLeft <= 5;
  const progressPercent = Math.max(0, Math.min(100, (timeLeft / GAME_DURATION_SECONDS) * 100));

  return (
    <div className="min-h-screen px-4 py-5 text-[#2C241B] sm:px-6 sm:py-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        {/* Top Bar: Clean wordmark + single audio toggle action */}
        <header className="flex items-center justify-between gap-8 border-b border-[#DFD5C0] pb-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#2C241B] whitespace-nowrap shrink-0 sm:text-3xl">
            정원 두더지 잡기
          </h1>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-pressed={muted}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8CEB8] bg-[#FFFDF8] px-3.5 py-2 text-sm font-medium text-[#4A3F33] transition-colors hover:bg-[#F4EDE0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D7A4F] whitespace-nowrap shrink-0"
          >
            {muted ? (
              <>
                <VolumeX className="h-4 w-4 text-[#8A7C6A]" aria-hidden="true" />
                <span>음소거</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-[#2D7A4F]" aria-hidden="true" />
                <span>효과음 켜짐</span>
              </>
            )}
          </button>
        </header>

        {/* Primary HUD Strip: Time, Score, Best Score */}
        <section
          aria-label="게임 현황판"
          className="grid grid-cols-3 gap-3 rounded-2xl border border-[#DFD5C0] bg-[#FFFDF8] p-4 shadow-[0_6px_20px_rgba(74,55,34,0.05)] sm:gap-5 sm:px-6 sm:py-4"
        >
          {/* Time Left */}
          <div className="flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#7A6D5D] sm:text-sm">
              <Clock
                className={`h-4 w-4 ${isUrgent ? 'text-[#DC2626]' : 'text-[#5C7A42]'}`}
                aria-hidden="true"
              />
              <span>남은 시간</span>
              {isUrgent && (
                <span className="font-bold text-[#DC2626]">· 마무리!</span>
              )}
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className={`text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl ${
                  isUrgent ? 'text-[#DC2626]' : 'text-[#2C241B]'
                }`}
              >
                {timeLeft}초
              </span>
            </div>
            {/* Clean time bar */}
            <div
              aria-hidden="true"
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE7D6]"
            >
              <div
                className={`h-full transition-[width,background-color] duration-300 ${
                  isUrgent ? 'bg-[#DC2626]' : 'bg-[#2D7A4F]'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Current Score */}
          <div className="flex flex-col justify-between border-l border-[#EFE7D6] pl-3 sm:pl-5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#7A6D5D] sm:text-sm">
              <Sparkles className="h-4 w-4 text-[#2D7A4F]" aria-hidden="true" />
              <span>현재 점수</span>
            </div>
            <div className="mt-1">
              <span className="text-2xl font-extrabold tracking-tight text-[#2C241B] tabular-nums sm:text-3xl">
                {score}점
              </span>
            </div>
            <p className="mt-2 truncate text-xs text-[#8A7C6A]">
              {nickname.trim() ? `도전자 · ${nickname.trim()}` : '닉네임 대기 중'}
            </p>
          </div>

          {/* Best Score */}
          <div className="flex flex-col justify-between border-l border-[#EFE7D6] pl-3 sm:pl-5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#7A6D5D] sm:text-sm">
              <Star className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
              <span>최고 점수</span>
            </div>
            <div className="mt-1">
              <span className="text-2xl font-extrabold tracking-tight text-[#B45309] tabular-nums sm:text-3xl">
                {gameData.bestScore}점
              </span>
            </div>
            <p className="mt-2 truncate text-xs text-[#8A7C6A]">
              {gameData.rankings[0]
                ? `1위 · ${gameData.rankings[0].nickname}`
                : '첫 기록을 기다리는 중'}
            </p>
          </div>
        </section>

        {/* Main 2-Column Workspace: 9-Hole Garden Board + Top 3 Ranking */}
        <main className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1.28fr_0.82fr]">
          {/* Left Column: Nickname Bar + 3x3 Wooden Garden Board */}
          <section className="flex flex-col gap-4">
            {/* Nickname & Start Control Bar */}
            <form
              onSubmit={handleFormSubmit}
              className="rounded-2xl border border-[#DFD5C0] bg-[#FFFDF8] p-4 shadow-[0_6px_20px_rgba(74,55,34,0.05)]"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <label htmlFor="nickname-input" className="sr-only">
                    닉네임
                  </label>
                  <input
                    ref={nicknameInputRef}
                    id="nickname-input"
                    type="text"
                    value={nickname}
                    maxLength={12}
                    disabled={isPlaying}
                    onChange={(e) => {
                      setNickname(e.target.value);
                      if (nicknameError) setNicknameError('');
                    }}
                    placeholder="닉네임을 입력하세요 (최대 12자)"
                    className="w-full rounded-xl border border-[#D8CEB8] bg-[#FAF6EC] px-3.5 py-2.5 text-sm font-medium text-[#2C241B] placeholder:text-[#9C8E7B] focus:border-[#2D7A4F] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-70"
                  />
                </div>

                {isPlaying ? (
                  <button
                    type="button"
                    onClick={stopGameEarly}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D8CEB8] bg-[#FAF6EC] px-5 py-2.5 text-sm font-semibold text-[#5E5244] transition-colors hover:bg-[#EFE7D6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8C5A3C] whitespace-nowrap shrink-0"
                  >
                    <Square className="h-4 w-4" aria-hidden="true" />
                    <span>중단하기</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2D7A4F] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#24633F] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D7A4F] whitespace-nowrap shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>{phase === 'GAME_OVER' ? '다시 하기' : '게임 시작'}</span>
                  </button>
                )}
              </div>

              {nicknameError && (
                <p role="alert" className="mt-2 text-xs font-semibold text-[#DC2626]">
                  {nicknameError}
                </p>
              )}
            </form>

            {/* Wooden Framed 3x3 Garden Board */}
            <div className="relative flex-1 rounded-3xl border-[6px] border-[#8C5A3C] bg-[#E2EDD0] p-4 shadow-[0_12px_28px_rgba(74,55,34,0.14),inset_0_2px_0_rgba(255,255,255,0.45)] sm:p-6">
              {/* 9 Mole Holes Grid */}
              <div
                aria-label="3x3 두더지 정원 보드"
                className="grid grid-cols-3 gap-3 sm:gap-4"
              >
                {Array.from({ length: HOLE_COUNT }, (_, idx) => (
                  <MoleHole
                    key={idx}
                    index={idx}
                    isActive={activeHole === idx}
                    isHit={hitHole === idx}
                    isPlaying={isPlaying}
                    hitPopKey={hitPopKeys[idx]}
                    missRingKey={missRingKeys[idx]}
                    onWhack={handleWhack}
                  />
                ))}
              </div>

              {/* Game Over Summary Overlay */}
              {phase === 'GAME_OVER' && lastOutcome && (
                <div
                  role="dialog"
                  aria-modal="false"
                  aria-labelledby="game-over-title"
                  className="absolute inset-0 z-30 flex items-center justify-center rounded-[18px] bg-[#2C241B]/45 p-4 backdrop-blur-[2px]"
                >
                  <div className="w-full max-w-sm rounded-2xl border border-[#DFD5C0] bg-[#FFFDF8] p-6 text-center shadow-xl">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
                      <Award className="h-6 w-6" aria-hidden="true" />
                    </div>

                    <h2
                      id="game-over-title"
                      className="text-xl font-extrabold tracking-tight text-[#2C241B]"
                    >
                      게임 종료!
                    </h2>
                    <p className="mt-1 text-sm font-medium text-[#6F6354]">
                      {nickname.trim()}님의 이번 기록
                    </p>

                    <p className="mt-4 text-4xl font-black tracking-tight text-[#2D7A4F] tabular-nums">
                      {score}점
                    </p>

                    <div className="mt-4 space-y-1.5 border-y border-[#EFE7D6] py-3 text-sm">
                      {lastOutcome.isNewBest ? (
                        <p className="font-bold text-[#B45309]">
                          최고점수 경신! ({lastOutcome.previousBest}점 → {lastOutcome.data.bestScore}점)
                        </p>
                      ) : (
                        <p className="text-[#5E5244]">
                          현재 최고점수 <span className="font-bold tabular-nums">{lastOutcome.data.bestScore}점</span> 유지
                        </p>
                      )}

                      {lastOutcome.rankPosition !== null ? (
                        <p className="font-medium text-[#2D7A4F]">
                          명예의 전당 {lastOutcome.rankPosition}위에 올랐습니다!
                        </p>
                      ) : (
                        <p className="text-xs text-[#8A7C6A]">
                          Top 3 진입에 조금 못 미쳤어요. 다시 도전해보세요!
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={startGame}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2D7A4F] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#24633F] whitespace-nowrap shrink-0"
                      >
                        다시 하기
                      </button>
                      <button
                        type="button"
                        onClick={handleChangeNicknameMode}
                        className="inline-flex items-center justify-center rounded-xl border border-[#D8CEB8] bg-[#FAF6EC] px-4 py-2.5 text-sm font-semibold text-[#4A3F33] transition-colors hover:bg-[#EFE7D6] whitespace-nowrap shrink-0"
                      >
                        닉네임 바꾸기
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Right Column: Top 3 Ranking Board */}
          <RankingBoard
            rankings={gameData.rankings}
            bestScore={gameData.bestScore}
            currentNickname={nickname}
            isPlaying={isPlaying}
            onResetRecords={handleResetRecords}
          />
        </main>
      </div>
    </div>
  );
}
