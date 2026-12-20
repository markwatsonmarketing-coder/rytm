import {Check, Pause, Play, RotateCcw, X} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {CATEGORY_LABELS} from '../data/defaults';
import {ExerciseCategory} from '../types';
import {playChime} from '../utils/audio';

export interface GuidedExerciseItem {
  title: string;
  instructions: string;
  durationMinutes: number;
  category: ExerciseCategory;
  isBreathing?: boolean;
  breathPattern?: [number, number, number, number];
  source: 'manual' | 'random' | 'library';
  alarmId?: string;
  slotId?: string;
}

interface GuidedExerciseModalProps {
  exercise: GuidedExerciseItem;
  volume: number;
  onComplete: () => void;
  onClose: () => void;
}

const BREATH_LABELS = ['Wdech', 'Zatrzymaj', 'Wydech', 'Pauza'];

export const GuidedExerciseModal: React.FC<GuidedExerciseModalProps> = ({
  exercise,
  volume,
  onComplete,
  onClose,
}) => {
  const totalSeconds = Math.max(30, exercise.durationMinutes * 60);
  const [remaining, setRemaining] = useState(totalSeconds);
  const [isRunning, setIsRunning] = useState(true);
  const [elapsedBreath, setElapsedBreath] = useState(0);

  const breathCycle = useMemo(() => {
    if (!exercise.isBreathing) return null;
    const pat = exercise.breathPattern || [4, 4, 4, 4];
    const segments = pat
      .map((sec, idx) => ({label: BREATH_LABELS[idx], seconds: sec, index: idx}))
      .filter((s) => s.seconds > 0);
    const total = segments.reduce((sum, s) => sum + s.seconds, 0);
    return total > 0 ? {segments, total} : null;
  }, [exercise.isBreathing, exercise.breathPattern]);

  useEffect(() => {
    if (!isRunning || remaining <= 0) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          playChime('bowl', volume);
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
      setElapsedBreath((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, remaining, volume]);

  const currentBreath = useMemo(() => {
    if (!breathCycle) return null;
    let t = elapsedBreath % breathCycle.total;
    for (const seg of breathCycle.segments) {
      if (t < seg.seconds) {
        return {
          label: seg.label,
          secondsLeft: seg.seconds - t,
          isExpand: seg.index === 0 || seg.index === 1,
        };
      }
      t -= seg.seconds;
    }
    return null;
  }, [breathCycle, elapsedBreath]);

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  const progress = 1 - remaining / totalSeconds;
  const circleCircumference = 2 * Math.PI * 86;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex flex-col bg-[#f5f5f5] text-[#3a3a3a] dark:bg-[#0a1320] dark:text-[#e8eef6]"
    >
      <div className="mx-auto flex h-full w-full max-w-lg flex-col justify-between px-6 py-6 pt-safe pb-safe">
        <div className="flex items-center justify-between gap-4">
          <div className="text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
            <span>{CATEGORY_LABELS[exercise.category]}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="tabular-nums">{exercise.durationMinutes} min</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij ćwiczenie"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#4b4f58] transition-colors hover:bg-[#e5e9f0] dark:text-[#9cb1ca] dark:hover:bg-[#16263c]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-auto flex flex-col items-center py-4 text-center">
          <h2 className="text-balance text-2xl font-semibold text-[#0c3f80] dark:text-[#e8eef6] sm:text-3xl">
            {exercise.title}
          </h2>

          <div className="relative my-8 flex h-52 w-52 items-center justify-center">
            {breathCycle && currentBreath && (
              <div
                aria-hidden="true"
                style={{
                  transform: `scale(${currentBreath.isExpand ? 1.08 : 0.78})`,
                  transition: 'transform 1000ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="absolute inset-4 rounded-full bg-[#0c3f80]/12 dark:bg-[#6ec1e4]/16"
              />
            )}
            <svg className="h-52 w-52 -rotate-90" viewBox="0 0 200 200">
              <circle
                cx="100"
                cy="100"
                r="86"
                fill="none"
                strokeWidth="5"
                className="stroke-[#dde2ea] dark:stroke-[#1c2d45]"
              />
              <circle
                cx="100"
                cy="100"
                r="86"
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circleCircumference}
                strokeDashoffset={circleCircumference * (1 - progress)}
                className="stroke-[#0c3f80] transition-[stroke-dashoffset] duration-700 ease-linear dark:stroke-[#6ec1e4]"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-4xl font-medium text-[#0c3f80] tabular-nums dark:text-[#e8eef6]">
                {mm}:{ss}
              </span>
              {remaining === 0 ? (
                <span className="mt-1.5 text-sm font-medium text-[#0c3f80] dark:text-[#6ec1e4]">
                  Ukończone
                </span>
              ) : currentBreath ? (
                <span className="mt-1.5 text-sm font-medium text-[#0c3f80] tabular-nums dark:text-[#6ec1e4]">
                  {currentBreath.label} · {currentBreath.secondsLeft} s
                </span>
              ) : (
                <span className="mt-1.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                  {isRunning ? 'W trakcie' : 'Wstrzymane'}
                </span>
              )}
            </div>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-[#4b4f58] dark:text-[#c0d0e3] sm:text-base">
            {exercise.instructions}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setRemaining(totalSeconds);
                setElapsedBreath(0);
                setIsRunning(true);
              }}
              aria-label="Od nowa"
              className="flex min-h-[52px] min-w-[52px] items-center justify-center rounded-2xl border border-[#d6dce4] bg-white text-[#0c3f80] transition-colors hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              disabled={remaining === 0}
              className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[#d6dce4] bg-white px-6 text-sm font-medium text-[#3a3a3a] transition-colors hover:bg-[#f0f4fa] disabled:opacity-50 dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4" />
                  Wstrzymaj
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Wznów
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0c3f80] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#00337f] active:scale-[0.98] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
          >
            <Check className="h-5 w-5" />
            Zakończ i zapisz jako wykonane
          </button>
        </div>
      </div>
    </div>
  );
};
