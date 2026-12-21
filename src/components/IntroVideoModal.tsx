import {
  AlarmClock,
  AlertCircle,
  BellRing,
  BookOpen,
  CalendarCheck,
  Check,
  Compass,
  Droplets,
  Loader2,
  Moon,
  Music,
  Pause,
  Play,
  Plus,
  Quote,
  RotateCcw,
  RotateCw,
  Shuffle,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';

interface IntroChapter {
  id: string;
  label: string;
  title: string;
  caption: string;
  estimatedSec: 11number;
}

const CHAPTERS: IntroChapter[] = [
  {
    id: 'welcome',
    label: 'Start',
    title: 'Witaj w aplikacji Rytm',
    caption:
      'Cześć! Ta aplikacja została stworzona dla osób ćwiczących, aby wspomóc je podczas codziennych ćwiczeń. W kilku krótkich ujęciach pokażę Ci wszystkie jej możliwości — na prawdziwych widokach z aplikacji.',
    estimatedSec: 16,
  },
  {
    id: 'manual-plan',
    label: 'Plan na dziś',
    title: 'Twój własny Plan na dziś',
    caption:
      'Na głównym ekranie widzisz aktualną godzinę i wyłącznie własne ćwiczenia — bez żadnych losowych planów. Zapisz sobie te ćwiczenia, które codziennie pragniesz wykonywać i które czujesz, i przede wszystkim, które wiesz, jakie zmiany wprowadzają w Twoim życiu.',
    estimatedSec: 12,
  },
  {
    id: 'water',
    label: 'Woda',
    title: 'Przypomnienie o piciu wody',
    caption:
      'Jednym przełącznikiem włączysz delikatne przypomnienie o wodzie. Co trzydzieści lub sześćdziesiąt minut usłyszysz jedno ciche piknięcie w godzinach dziennych i możesz wygodnie zliczać wypite szklanki.',
    estimatedSec: 24,
  },
  {
    id: 'random-window',
    label: 'Losowe',
    title: 'Wdzięczność i wewnętrzny uśmiech w losowych godzinach',
    caption:
      'W zakładce Losowe ustawisz bezpieczny przedział dzienny, na przykład od ósmej do dwudziestej, dla przypomnień o wdzięczności na dany moment i wewnętrznym uśmiechu. Chodzi o to, aby w ciągu dnia przypominać sobie o tych rzeczach w sposób randomowy, żeby stało się to naszą codziennością. Możesz wybrać, czy przypomnienie ma być tylko dźwiękiem, czy dźwiękiem razem z ekranem — a w nocy zawsze panuje cisza.',
    estimatedSec: 14,
  },
  {
    id: 'sounds',
    label: 'Dźwięki',
    title: '4 ciche śmiechy i 10 subtelnych dźwięków',
    caption:
      'Dla wewnętrznego uśmiechu czekają cztery ciche, delikatne dźwięki typu śmiech — w tym subtelne ha ha. Oprócz tego masz dziesięć bardzo spokojnych i cichych dźwięków do pozostałych ćwiczeń.',
    estimatedSec: 17,
  },
  {
    id: 'wake-alarm',
    label: 'Budzik',
    title: 'Poranny budzik z piosenką i inspiracją',
    caption:
      'Aplikacja służy też jako pełnoprawny budzik. Ma ustawioną główną piosenkę z YouTube — Hej miśki, czas wstać. Pozwala też wkleić własny utwór albo wybrać jeden z dziesięciu standardowych budzików. Przy każdym dzwonieniu zobaczysz na ekranie losową inspirację na dziś.',
    estimatedSec: 14,
  },
  {
    id: 'meetings',
    label: 'Spotkania',
    title: 'Nowe ćwiczenia poznasz na spotkaniach',
    caption:
      'W bazie znajdziesz sześć prostych ćwiczeń na start i możesz dodawać własne z indywidualnym opisem. Aplikacja nie zastępuje żywej praktyki — jeśli zechcesz poznać nowe ćwiczenia albo nie wiesz, jakie wybrać, dowiesz się tego na spotkaniach.',
    estimatedSec: 16,
  },
  {
    id: 'let-go',
    label: 'Samodzielność',
    title: 'Narzędzie na start, nie na zawsze',
    caption:
      'Pamiętaj, że Rytm ma Ci tylko ułatwić rozpoczęcie regularnej praktyki. Kiedy ćwiczenia wejdą Ci w nawyk, przestań z niej korzystać — nie uzależniaj się od aplikacji. Jedyną osobą odpowiedzialną za Twoje życie jesteś Ty. Pamiętaj o tym.',
    estimatedSec: 16,
  },
];

// Opcjonalne nagrania lektora: public/audio/intro_<id>.mp3. Bez nich lektorem jest
// syntezator mowy telefonu/przeglądarki (pl-PL), a w ostateczności same napisy.
const ttsUrlCache = new Map<string, string>();
const ttsInFlight = new Map<string, Promise<string>>();

async function fetchChapterAudioUrl(chapter: IntroChapter): Promise<string> {
  const cached = ttsUrlCache.get(chapter.id);
  if (cached) return cached;
  const existing = ttsInFlight.get(chapter.id);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}audio/intro_${chapter.id}.mp3`);
      const type = res.headers.get('content-type') || '';
      if (!res.ok || !type.startsWith('audio')) {
        throw new Error('Brak gotowego nagrania lektora.');
      }
      const url = URL.createObjectURL(await res.blob());
      ttsUrlCache.set(chapter.id, url);
      return url;
    } finally {
      ttsInFlight.delete(chapter.id);
    }
  })();
  ttsInFlight.set(chapter.id, promise);
  return promise;
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface IntroVideoModalProps {
  onClose: (dontShowAgain: boolean) => void;
  defaultVolume: number;
  initialDontShowAgain?: boolean;
}

export const IntroVideoModal: React.FC<IntroVideoModalProps> = ({
  onClose,
  defaultVolume,
  initialDontShowAgain = true,
}) => {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [chapterProgress, setChapterProgress] = useState(0); // 0..1
  const [chapterDuration, setChapterDuration] = useState(CHAPTERS[0].estimatedSec);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [dontShowAgain, setDontShowAgain] = useState(initialDontShowAgain);
  const [transitionKey, setTransitionKey] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const silentTimerRef = useRef<number | null>(null);
  const silentStartRef = useRef<number>(0);
  const silentBaseProgressRef = useRef<number>(0);
  const isMountedRef = useRef(true);
  const isPlayingRef = useRef(isPlaying);
  const isMutedRef = useRef(isMuted);
  isPlayingRef.current = isPlaying;
  isMutedRef.current = isMuted;

  const activeChapter = CHAPTERS[chapterIndex];

  const stopTimersAndAudio = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (silentTimerRef.current !== null) {
      window.clearInterval(silentTimerRef.current);
      silentTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.ontimeupdate = null;
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopTimersAndAudio();
    };
  }, [stopTimersAndAudio]);

  // Prefetch the next chapter in background so transitions are seamless
  const prefetchNext = useCallback((idx: number) => {
    const next = CHAPTERS[idx + 1];
    if (next && !ttsUrlCache.has(next.id)) {
      void fetchChapterAudioUrl(next).catch(() => {
        // Prefetch failure will surface cleanly when user reaches that chapter
      });
    }
  }, []);

  const advanceToNextChapter = useCallback(() => {
    setChapterIndex((prev) => {
      if (prev + 1 < CHAPTERS.length) {
        setChapterProgress(0);
        setTransitionKey((k) => k + 1);
        return prev + 1;
      }
      setChapterProgress(1);
      setIsPlaying(false);
      setIsFinished(true);
      return prev;
    });
  }, []);

  const startSilentTimer = useCallback(
    (chapter: IntroChapter, initialProgress = 0) => {
      if (silentTimerRef.current !== null) {
        window.clearInterval(silentTimerRef.current);
      }
      setChapterDuration(chapter.estimatedSec);
      silentStartRef.current = performance.now();
      silentBaseProgressRef.current = initialProgress;
      silentTimerRef.current = window.setInterval(() => {
        const elapsedSec = (performance.now() - silentStartRef.current) / 1000;
        const p = Math.min(1, silentBaseProgressRef.current + elapsedSec / chapter.estimatedSec);
        setChapterProgress(p);
        if (p >= 1) {
          if (silentTimerRef.current !== null) {
            window.clearInterval(silentTimerRef.current);
            silentTimerRef.current = null;
          }
          advanceToNextChapter();
        }
      }, 60);
    },
    [advanceToNextChapter]
  );

  const playChapterWithVoice = useCallback(
    async (idx: number, resumeOnly = false) => {
      const chapter = CHAPTERS[idx];
      if (!chapter) return;

      stopTimersAndAudio();
      setAudioError(null);

      if (isMutedRef.current) {
        startSilentTimer(chapter, resumeOnly ? chapterProgress : 0);
        return;
      }

      // If resuming an already-loaded audio element for the exact same chapter
      if (
        resumeOnly &&
        audioRef.current &&
        audioRef.current.dataset.chapterId === chapter.id &&
        audioRef.current.src
      ) {
        audioRef.current.volume = Math.max(0.25, Math.min(1, defaultVolume + 0.35));
        try {
          await audioRef.current.play();
          const tick = () => {
            if (!isMountedRef.current || !audioRef.current || !isPlayingRef.current) return;
            const dur = audioRef.current.duration || chapter.estimatedSec;
            setChapterDuration(dur);
            setChapterProgress(Math.min(1, audioRef.current.currentTime / dur));
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
          return;
        } catch {
          // Reload below if resume failed
        }
      }

      setIsLoadingAudio(true);
      try {
        const url = await fetchChapterAudioUrl(chapter);
        if (!isMountedRef.current || !isPlayingRef.current) return;
        setIsLoadingAudio(false);
        prefetchNext(idx);

        if (!audioRef.current) {
          audioRef.current = new Audio();
        }
        const audio = audioRef.current;
        audio.dataset.chapterId = chapter.id;
        audio.src = url;
        audio.currentTime = 0;
        audio.volume = Math.max(0.25, Math.min(1, defaultVolume + 0.35));

        audio.onloadedmetadata = () => {
          if (isMountedRef.current && Number.isFinite(audio.duration) && audio.duration > 0) {
            setChapterDuration(audio.duration);
          }
        };

        audio.onended = () => {
          if (!isMountedRef.current) return;
          if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          // Brief natural breathing pause before sliding to next scene
          window.setTimeout(() => {
            if (isMountedRef.current && isPlayingRef.current) {
              advanceToNextChapter();
            }
          }, 380);
        };

        await audio.play();

        const tick = () => {
          if (!isMountedRef.current || !audioRef.current || !isPlayingRef.current) return;
          const dur =
            Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0
              ? audioRef.current.duration
              : chapter.estimatedSec;
          setChapterDuration(dur);
          setChapterProgress(Math.min(1, audioRef.current.currentTime / dur));
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        if (!isMountedRef.current) return;
        setIsLoadingAudio(false);
        if (!isPlayingRef.current) return;
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          const synth = window.speechSynthesis;
          const utter = new SpeechSynthesisUtterance(chapter.caption);
          utter.lang = 'pl-PL';
          utter.rate = 0.95;
          utter.volume = Math.max(0.25, Math.min(1, defaultVolume + 0.35));
          const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('pl'));
          if (voice) utter.voice = voice;
          let finished = false;
          const done = () => {
            if (finished || !isMountedRef.current) return;
            finished = true;
            if (silentTimerRef.current !== null) {
              window.clearInterval(silentTimerRef.current);
              silentTimerRef.current = null;
            }
            window.setTimeout(() => {
              if (isMountedRef.current && isPlayingRef.current) advanceToNextChapter();
            }, 380);
          };
          utter.onend = done;
          utter.onerror = (e) => {
            // cancel() wywołane przy zmianie rozdziału nie może przeskakiwać dalej
            if (e.error === 'canceled' || e.error === 'interrupted') return;
            done();
          };
          setChapterDuration(chapter.estimatedSec);
          const t0 = performance.now();
          silentTimerRef.current = window.setInterval(() => {
            setChapterProgress(Math.min(0.98, (performance.now() - t0) / 1000 / chapter.estimatedSec));
          }, 80);
          synth.speak(utter);
          return;
        }
        startSilentTimer(chapter, 0);
      }
    },
    [advanceToNextChapter, chapterProgress, defaultVolume, prefetchNext, startSilentTimer, stopTimersAndAudio]
  );

  // React to chapter changes while playing
  const lastStartedIndexRef = useRef<number | null>(null);
  useEffect(() => {
    if (!isPlaying) return;
    if (lastStartedIndexRef.current !== chapterIndex) {
      lastStartedIndexRef.current = chapterIndex;
      void playChapterWithVoice(chapterIndex, false);
    }
  }, [chapterIndex, isPlaying, playChapterWithVoice]);

  // React to mute toggle during playback
  useEffect(() => {
    if (!isPlaying) return;
    if (isMuted) {
      if (audioRef.current) audioRef.current.pause();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      startSilentTimer(CHAPTERS[chapterIndex], chapterProgress);
    } else {
      if (silentTimerRef.current !== null) {
        window.clearInterval(silentTimerRef.current);
        silentTimerRef.current = null;
      }
      lastStartedIndexRef.current = chapterIndex;
      void playChapterWithVoice(chapterIndex, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMuted]);

  const handleTogglePlay = () => {
    if (isFinished) {
      lastStartedIndexRef.current = null;
      setIsFinished(false);
      setChapterIndex(0);
      setChapterProgress(0);
      setTransitionKey((k) => k + 1);
      setIsPlaying(true);
      return;
    }
    if (isPlaying) {
      setIsPlaying(false);
      stopTimersAndAudio();
    } else {
      setIsPlaying(true);
      if (lastStartedIndexRef.current === chapterIndex && audioError === null) {
        void playChapterWithVoice(chapterIndex, true);
      } else {
        lastStartedIndexRef.current = chapterIndex;
        void playChapterWithVoice(chapterIndex, false);
      }
    }
  };

  const handleSelectChapter = (idx: number) => {
    const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, idx));
    stopTimersAndAudio();
    lastStartedIndexRef.current = null;
    setAudioError(null);
    setIsFinished(false);
    setChapterIndex(clamped);
    setChapterProgress(0);
    setChapterDuration(CHAPTERS[clamped].estimatedSec);
    setTransitionKey((k) => k + 1);
    if (isPlaying) {
      lastStartedIndexRef.current = clamped;
      void playChapterWithVoice(clamped, false);
    }
  };

  const handleRetryAudio = () => {
    setAudioError(null);
    setIsMuted(false);
    lastStartedIndexRef.current = chapterIndex;
    setIsPlaying(true);
    void playChapterWithVoice(chapterIndex, false);
  };

  const handleClose = () => {
    stopTimersAndAudio();
    onClose(dontShowAgain);
  };

  const totalProgressPct =
    ((chapterIndex + (isFinished ? 1 : chapterProgress)) / CHAPTERS.length) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-video-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061224]/85 p-2.5 backdrop-blur-md sm:p-5"
    >
      <div className="animate-fade-up flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-[#1f3758] bg-[#0a1320] text-white shadow-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 text-sm">
            <span className="font-semibold text-[#6ec1e4]">Rytm</span>
            <span className="text-white/30" aria-hidden="true">·</span>
            <span id="intro-video-title" className="text-white/85">
              Przewodnik po aplikacji
            </span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Zamknij film wprowadzający"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main animated stage with real miniature app views */}
        <div className="relative flex flex-1 flex-col justify-between overflow-y-auto bg-gradient-to-br from-[#00337f] via-[#0c3f80] to-[#081b36] px-5 py-6 sm:px-8 sm:py-7">
          {/* Chapter progress header */}
          <div className="flex items-center justify-between text-xs text-[#b9ddf2]">
            <span className="font-medium tabular-nums">
              {chapterIndex + 1} / {CHAPTERS.length} · {activeChapter.label}
            </span>
            <span className="font-mono tabular-nums">
              {formatClock(chapterProgress * chapterDuration)} / {formatClock(chapterDuration)}
            </span>
          </div>

          {/* Real miniature UI preview + smooth cross-fade */}
          <div
            key={transitionKey}
            className="animate-fade-up my-5 grid flex-1 grid-cols-1 items-center gap-6 md:grid-cols-12"
          >
            <div className="flex items-center justify-center md:col-span-6">
              <div className="w-full max-w-[360px] overflow-hidden rounded-[26px] border-2 border-white/20 bg-[#f5f5f5] text-[#3a3a3a] shadow-2xl">
                {/* Real mini app header */}
                <div className="flex items-center justify-between border-b border-[#e5e5e5] bg-white px-4 py-2.5">
                  <span className="text-xs font-bold tracking-tight text-[#0c3f80]">Rytm</span>
                  <div className="flex items-center gap-2 text-[10px] text-[#4b4f58]">
                    <span className={chapterIndex <= 2 ? 'font-semibold text-[#0c3f80]' : ''}>
                      Dziś
                    </span>
                    <span className={chapterIndex === 5 ? 'font-semibold text-[#0c3f80]' : ''}>
                      Budzik
                    </span>
                    <span className={chapterIndex === 3 ? 'font-semibold text-[#0c3f80]' : ''}>
                      Losowe
                    </span>
                    <span className={chapterIndex === 6 ? 'font-semibold text-[#0c3f80]' : ''}>
                      Baza
                    </span>
                  </div>
                </div>
                <div className="min-h-[218px] p-3.5">
                  <AppMockupScene chapterId={activeChapter.id} isPlaying={isPlaying} />
                </div>
              </div>
            </div>

            <div className="text-center md:col-span-6 md:text-left">
              <h2 className="text-balance text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {activeChapter.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#e1eff9] sm:text-base">
                {activeChapter.caption}
              </p>

              {isLoadingAudio && (
                <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#6ec1e4]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Przygotowuję naturalny głos lektora...
                </p>
              )}

              {audioError && (
                <div className="mt-4 rounded-2xl border border-[#fdb022]/40 bg-[#1a2232]/85 p-3 text-left text-xs text-[#fde68a]">
                  <p className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#fdb022]" />
                    <span>{audioError}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleRetryAudio}
                      className="rounded-lg bg-white/15 px-3 py-1.5 font-medium text-white hover:bg-white/25"
                    >
                      Spróbuj ponownie
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAudioError(null);
                        setIsMuted(true);
                        setIsPlaying(true);
                        startSilentTimer(activeChapter, 0);
                      }}
                      className="rounded-lg border border-white/20 px-3 py-1.5 text-white/85 hover:bg-white/10"
                    >
                      Odtwórz z samymi napisami
                    </button>
                  </div>
                </div>
              )}

              {!isPlaying && !isFinished && chapterIndex === 0 && chapterProgress === 0 && !audioError && (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-white px-6 text-sm font-semibold text-[#00337f] shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Odtwórz przewodnik
                </button>
              )}

              {isFinished && (
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-white px-6 text-sm font-semibold text-[#00337f] shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  Przejdź do aplikacji
                </button>
              )}
            </div>
          </div>

          {/* Clickable chapter pills strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleSelectChapter(idx)}
                className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  idx === chapterIndex
                    ? 'bg-white text-[#00337f]'
                    : idx < chapterIndex
                      ? 'bg-[#6ec1e4]/25 text-white hover:bg-[#6ec1e4]/35'
                      : 'bg-white/10 text-white/75 hover:bg-white/20'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>
        </div>

        {/* Transport controls */}
        <div className="space-y-3 bg-[#0a1320] px-5 py-4 sm:px-6">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              style={{width: `${Math.min(100, totalProgressPct)}%`}}
              className="h-full bg-[#6ec1e4] transition-[width] duration-150 ease-linear"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? 'Wstrzymaj' : 'Odtwórz'}
                className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl bg-[#6ec1e4] text-[#0a1320] transition-colors hover:bg-[#8cd0ec]"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={() => handleSelectChapter(chapterIndex - 1)}
                disabled={chapterIndex === 0}
                aria-label="Poprzedni rozdział"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-35"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectChapter(chapterIndex + 1)}
                disabled={chapterIndex === CHAPTERS.length - 1}
                aria-label="Następny rozdział"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-35"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Włącz głos lektora' : 'Wycisz głos lektora'}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <span className="ml-1 hidden text-xs text-white/65 sm:inline">
                {isMuted ? 'Tylko napisy' : 'Naturalny głos PL'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-white/75">
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => setDontShowAgain(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#6ec1e4]"
                />
                Nie pokazuj przy starcie
              </label>
              <button
                type="button"
                onClick={handleClose}
                className="min-h-[40px] whitespace-nowrap rounded-xl border border-white/25 px-4 text-xs font-medium text-white transition-colors hover:bg-white/10"
              >
                Przejdź do aplikacji
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AppMockupScene: React.FC<{chapterId: string; isPlaying: boolean}> = ({
  chapterId,
  isPlaying,
}) => {
  if (chapterId === 'welcome') {
    return (
      <div className="space-y-2.5">
        <div className="rounded-2xl border border-[#e5e5e5] bg-white p-4">
          <p className="text-[10px] text-[#4b4f58]">Niedziela, 20 grudnia</p>
          <p className="mt-1 font-mono text-3xl font-medium tracking-tight text-[#0c3f80] tabular-nums">
            08:42:15
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-[#ececec] pt-2.5 text-[11px]">
            <span className="font-medium text-[#3a3a3a]">Wewnętrzny uśmiech</span>
            <span className="font-mono font-medium text-[#0c3f80] tabular-nums">09:00</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0c3f80] py-2 text-[11px] font-medium text-white">
            <Plus className="h-3.5 w-3.5" />
            Nowy alarm
          </div>
          <div className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d6dce4] bg-white py-2 text-[11px] font-medium text-[#0c3f80]">
            <BellRing className="h-3.5 w-3.5" />
            Test dźwięku
          </div>
        </div>
      </div>
    );
  }

  if (chapterId === 'manual-plan') {
    return (
      <div className="rounded-2xl border border-[#e5e5e5] bg-white p-3.5 space-y-2.5">
        <p className="text-xs font-semibold text-[#0c3f80]">Plan na dziś</p>
        <div className="rounded-xl border border-[#e5e5e5] bg-[#f7f9fc] p-2 space-y-1.5">
          <div className="flex gap-1.5">
            <span className="rounded-lg border border-[#d6dce4] bg-white px-2 py-1 font-mono text-[10px] text-[#3a3a3a] tabular-nums">
              14:30
            </span>
            <span className="flex-1 truncate rounded-lg border border-[#d6dce4] bg-white px-2 py-1 text-[10px] text-[#4b4f58]">
              Chwila ciszy...
            </span>
            <span className="rounded-lg bg-[#0c3f80] px-2 py-1 text-[10px] font-medium text-white">
              +
            </span>
          </div>
        </div>
        <div className="divide-y divide-[#ececec] text-[11px]">
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="font-semibold text-[#3a3a3a]">Wewnętrzny uśmiech</p>
              <p className="text-[10px] text-[#4b4f58]">Własna notatka · 2 min</p>
            </div>
            <span className="font-mono font-medium text-[#0c3f80] tabular-nums">09:00</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="font-semibold text-[#3a3a3a]">Wdzięczność</p>
              <p className="text-[10px] text-[#4b4f58]">Spokojna chwila · 2 min</p>
            </div>
            <span className="font-mono font-medium text-[#0c3f80] tabular-nums">20:00</span>
          </div>
        </div>
      </div>
    );
  }

  if (chapterId === 'water') {
    return (
      <div className="space-y-2.5">
        <div className="rounded-2xl border border-[#e5e5e5] bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f0fa] text-[#0c3f80]">
                <Droplets className={`h-4 w-4 ${isPlaying ? 'animate-pulse' : ''}`} />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#0c3f80]">Picie wody</p>
                <p className="text-[10px] text-[#4b4f58]">1 ciche piknięcie · 08:00–20:00</p>
              </div>
            </div>
            <div className="flex h-5 w-9 items-center justify-end rounded-full bg-[#0c3f80] p-0.5">
              <span className="h-4 w-4 rounded-full bg-white" />
            </div>
          </div>
          <div className="mt-3.5 flex items-center justify-between gap-2">
            <div className="flex gap-1 rounded-lg bg-[#f0f3f7] p-0.5 text-[10px] font-mono tabular-nums">
              <span className="rounded-md px-2 py-1 text-[#4b4f58]">30 min</span>
              <span className="rounded-md bg-white px-2 py-1 font-semibold text-[#0c3f80] shadow-xs">
                60 min
              </span>
            </div>
            <span className="rounded-lg bg-[#e8f0fa] px-2.5 py-1 text-[10px] font-semibold text-[#0c3f80]">
              +1 szkl. (4)
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-[#0c3f80]/20 bg-white px-3.5 py-2.5 text-[11px] shadow-sm">
          <p className="font-semibold text-[#0c3f80]">Czas na łyk wody</p>
          <p className="text-[10px] text-[#4b4f58]">Pojedyncze, bardzo łagodne piknięcie</p>
        </div>
      </div>
    );
  }

  if (chapterId === 'random-window') {
    return (
      <div className="rounded-2xl border border-[#e5e5e5] bg-white p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0c3f80]">
              <Shuffle className="h-3.5 w-3.5" />
              Wdzięczność i wewnętrzny uśmiech
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-[#0c3f80] tabular-nums">
              Dozwolone: 08:00 – 20:00
            </p>
          </div>
          <div className="flex h-5 w-9 shrink-0 items-center justify-end rounded-full bg-[#0c3f80] p-0.5">
            <span className="h-4 w-4 rounded-full bg-white" />
          </div>
        </div>
        <div className="flex h-3 overflow-hidden rounded-full bg-[#0b1f3a]">
          <div className="flex w-[33%] items-center justify-center">
            <Moon className="h-2 w-2 text-white/50" />
          </div>
          <div className="w-[50%] bg-[#6ec1e4]" />
          <div className="flex w-[17%] items-center justify-center">
            <Moon className="h-2 w-2 text-white/50" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          <div className="flex items-center gap-1.5 rounded-xl border border-[#0c3f80] bg-[#e8f0fa] px-2.5 py-2 font-medium text-[#0c3f80]">
            <Volume2 className="h-3.5 w-3.5 shrink-0" />
            Tylko dźwięk
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-[#e5e5e5] bg-[#f7f9fc] px-2.5 py-2 text-[#4b4f58]">
            <Smartphone className="h-3.5 w-3.5 shrink-0" />
            Dźwięk + ekran
          </div>
        </div>
        <div className="flex justify-between rounded-xl bg-[#f5f7fa] px-3 py-1.5 font-mono text-[10px] text-[#3a3a3a] tabular-nums">
          <span>10:18</span>
          <span>14:42</span>
          <span>18:27</span>
        </div>
      </div>
    );
  }

  if (chapterId === 'sounds') {
    return (
      <div className="rounded-2xl border border-[#e5e5e5] bg-white p-3.5 space-y-2.5">
        <p className="text-[11px] font-semibold text-[#0c3f80]">
          4 ciche śmiechy (wewnętrzny uśmiech)
        </p>
        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          {['Ciche „ha ha”', 'Subtelny chichot', 'Ciepły śmiech', 'Łagodny rechot'].map((label, i) => (
            <div
              key={label}
              className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 ${
                i === 0
                  ? 'border-[#0c3f80] bg-[#e8f0fa] font-semibold text-[#0c3f80]'
                  : 'border-[#e5e5e5] bg-[#f7f9fc] text-[#3a3a3a]'
              }`}
            >
              <span className="truncate">{label}</span>
              <Volume2 className="h-3 w-3 shrink-0" />
            </div>
          ))}
        </div>
        <p className="pt-1 text-[11px] font-semibold text-[#0c3f80]">
          + 10 cichych dźwięków alarmu
        </p>
        <div className="flex flex-wrap gap-1 text-[9px] text-[#4b4f58]">
          {['Misa', 'Gong', 'Krople', 'Puls', 'Wiatr', 'Harfa', 'Dzwonek', 'Kwinta'].map((s) => (
            <span key={s} className="rounded-md bg-[#f0f3f7] px-2 py-1">
              {s}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (chapterId === 'wake-alarm') {
    return (
      <div className="overflow-hidden rounded-2xl bg-[#00337f] p-4 text-center text-white">
        <p className="text-[10px] text-[#b9ddf2]">Budzik</p>
        <p className="mt-0.5 font-mono text-3xl font-medium tracking-tight tabular-nums">07:00</p>
        <div className="mt-2.5 rounded-xl border border-white/20 bg-white/10 p-2.5 text-left">
          <p className="flex items-start gap-1.5 text-[10px] leading-snug text-white">
            <Quote className="mt-0.5 h-3 w-3 shrink-0 text-[#6ec1e4]" />
            <span>„Dzień, który zaczynasz z uśmiechem, nabiera spokojnego rytmu.”</span>
          </p>
        </div>
        <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-white/15 py-1.5 text-[10px] text-[#dcebf6]">
          <Music className="h-3 w-3 text-[#6ec1e4]" />
          Hej miśki, czas wstać
        </div>
        <div className="mt-2.5 rounded-xl bg-white py-1.5 text-[10px] font-semibold text-[#00337f]">
          Wyłącz budzik
        </div>
      </div>
    );
  }

  if (chapterId === 'meetings') {
    return (
      <div className="rounded-2xl border border-[#e5e5e5] bg-white p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0c3f80]">
            <BookOpen className="h-3.5 w-3.5" />
            6 ćwiczeń na start
          </span>
          <span className="text-[10px] text-[#0c3f80]">+ Dodaj własne</span>
        </div>
        <div className="space-y-1.5 text-[10px]">
          <div className="flex items-center justify-between rounded-xl bg-[#f7f9fc] px-2.5 py-2">
            <span className="font-medium text-[#3a3a3a]">Wewnętrzny uśmiech</span>
            <Check className="h-3 w-3 text-[#0c3f80]" />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#f7f9fc] px-2.5 py-2">
            <span className="font-medium text-[#3a3a3a]">Wdzięczność</span>
            <Check className="h-3 w-3 text-[#0c3f80]" />
          </div>
        </div>
        <div className="flex items-start gap-2 rounded-xl border border-[#0c3f80]/20 bg-[#e8f0fa] p-2.5 text-[10px] text-[#0c3f80]">
          <Users className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Nowe ćwiczenia poznasz na spotkaniach — nie na szkoleniach.</span>
        </div>
      </div>
    );
  }

  // closing 'let-go'
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center rounded-2xl border border-[#e5e5e5] bg-white p-5 text-center">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f0f3f7] text-[#4b4f58]/60">
          <AlarmClock className="h-5 w-5" />
        </span>
        <CalendarCheck className="h-4 w-4 text-[#6ec1e4]" />
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0c3f80] text-white">
          <Compass className="h-6 w-6" />
        </span>
      </div>
      <p className="mt-4 text-xs font-semibold text-[#0c3f80]">
        Gdy wejdzie w nawyk — odłóż aplikację
      </p>
      <p className="mt-1 text-[10px] text-[#4b4f58]">
        Jedyną osobą odpowiedzialną za Twoje życie jesteś Ty. Pamiętaj o tym.
      </p>
    </div>
  );
};
