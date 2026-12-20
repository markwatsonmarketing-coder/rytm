import {BellRing, Check, Clock, Play, RefreshCw, Volume2} from 'lucide-react';
import React, {useState} from 'react';
import {ActiveAlarmPayload} from '../types';
import {buildYouTubeEmbedUrl} from '../utils/media';

interface AlarmModalProps {
  alarm: ActiveAlarmPayload;
  snoozeMinutes: number;
  onStartExercise?: () => void;
  onSnooze: () => void;
  onDismiss: () => void;
  onNextQuote?: () => void;
}

export const AlarmModal: React.FC<AlarmModalProps> = ({
  alarm,
  snoozeMinutes,
  onStartExercise,
  onSnooze,
  onDismiss,
  onNextQuote,
}) => {
  const [audioReplayKey, setAudioReplayKey] = useState(0);
  const isWake = alarm.source === 'wake';
  const youtubeEmbed =
    isWake && alarm.youtubeUrl ? buildYouTubeEmbedUrl(alarm.youtubeUrl, true) : null;

  const sourceLabel =
    alarm.source === 'wake'
      ? 'Budzik'
      : alarm.source === 'manual'
        ? 'Alarm ręczny'
        : alarm.source === 'random'
          ? 'Losowe przypomnienie'
          : 'Test dźwięku';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="active-alarm-title"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[#00337f] px-6 py-8 text-white dark:bg-[#071830] sm:items-center sm:justify-center"
    >
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-between gap-6 text-center sm:flex-none">
        <div className="mt-2 flex flex-col items-center sm:mt-0">
          <div className="relative flex h-20 w-20 items-center justify-center">
            <span className="animate-ring-pulse absolute inset-0 rounded-full border-2 border-[#6ec1e4]/60" />
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
              <BellRing className="h-7 w-7 text-white" />
            </div>
          </div>

          <p className="mt-4 text-sm font-medium text-[#b9ddf2]">
            {sourceLabel}
            {alarm.isSnoozed ? ' · Po drzemce' : ''}
          </p>

          <p className="mt-1 font-mono text-6xl font-medium tracking-tight tabular-nums sm:text-7xl">
            {alarm.scheduledTime}
          </p>
          <h2
            id="active-alarm-title"
            className="mt-2 text-balance text-xl font-semibold text-white sm:text-2xl"
          >
            {alarm.title}
          </h2>
        </div>

        {/* Random inspirational quote shown on screen when used as a wake-up alarm */}
        {alarm.quote && (
          <div className="w-full rounded-3xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm">
            <blockquote className="text-balance text-lg font-medium leading-relaxed text-white sm:text-xl">
              „{alarm.quote}”
            </blockquote>
            {onNextQuote && (
              <button
                type="button"
                onClick={onNextQuote}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#b9ddf2] hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Kolejna inspiracja
              </button>
            )}
          </div>
        )}

        {/* Audio-only YouTube song playback (no visible video frame) */}
        {youtubeEmbed && (
          <div className="w-full space-y-2">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-left backdrop-blur-sm">
              <div className="flex items-center gap-3 min-w-0">
                <Volume2 className="h-5 w-5 shrink-0 text-[#6ec1e4]" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    Hej miśki, czas wstać
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAudioReplayKey((k) => k + 1)}
                className="shrink-0 rounded-lg bg-white/15 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-white/25"
              >
                Włącz dźwięk
              </button>
            </div>
            <iframe
              key={audioReplayKey}
              title="Dźwięk piosenki budzika"
              src={youtubeEmbed}
              allow="autoplay; encrypted-media"
              tabIndex={-1}
              aria-hidden="true"
              className="pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[200px] opacity-0"
            />
          </div>
        )}

        {!alarm.quote && alarm.description && (
          <div className="max-w-sm">
            <p className="text-base leading-relaxed text-[#dcebf6]">{alarm.description}</p>
            <p className="mt-2 text-sm text-[#a6cce6] tabular-nums">
              Sugerowany czas: {alarm.durationMinutes} min
            </p>
          </div>
        )}

        <div className="w-full space-y-3 pb-safe">
          {!isWake && onStartExercise && (
            <button
              type="button"
              onClick={onStartExercise}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 text-base font-semibold text-[#00337f] transition-transform active:scale-[0.98]"
            >
              <Play className="h-5 w-5 fill-current" />
              Wykonaj ćwiczenie teraz
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onSnooze}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-white/15 px-4 text-sm font-medium text-white transition-colors hover:bg-white/25 active:scale-[0.98]"
            >
              <Clock className="h-4 w-4" />
              Drzemka {snoozeMinutes} min
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className={`flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold transition-colors active:scale-[0.98] ${
                isWake
                  ? 'bg-white text-[#00337f] hover:bg-[#eef5fc]'
                  : 'border border-white/30 text-white hover:bg-white/10'
              }`}
            >
              <Check className="h-4 w-4" />
              {isWake ? 'Wyłącz budzik' : 'Odrzuć'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
