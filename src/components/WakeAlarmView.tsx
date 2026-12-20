import {
  BellRing,
  CalendarPlus,
  Check,
  ExternalLink,
  Moon,
  Music,
  Plus,
  RefreshCw,
  Square,
  Volume2,
} from 'lucide-react';
import React, {useState} from 'react';
import {WAKE_SOUND_OPTIONS} from '../data/defaults';
import {WakeAlarm} from '../types';
import {playWakeSound} from '../utils/audio';
import {buildYouTubeEmbedUrl, extractYouTubeId, isDirectAudioUrl} from '../utils/media';
import {formatDaysShort, getTimeWithSeconds, timeToMinutes} from '../utils/scheduler';

interface WakeAlarmViewProps {
  now: Date;
  wakeAlarms: WakeAlarm[];
  defaultSongUrl: string;
  customSongUrl: string;
  volume: number;
  currentQuote: string;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  onToggleWakeLock: () => void;
  onExportIcs: () => void;
  onNextQuote: () => void;
  onUpdateCustomSongUrl: (url: string) => void;
  onAddAlarm: () => void;
  onEditAlarm: (alarm: WakeAlarm) => void;
  onToggleAlarm: (id: string) => void;
  onPreviewAlarm: (alarm?: WakeAlarm) => void;
}

export const WakeAlarmView: React.FC<WakeAlarmViewProps> = ({
  now,
  wakeAlarms,
  defaultSongUrl,
  customSongUrl,
  volume,
  currentQuote,
  wakeLockSupported,
  wakeLockActive,
  onToggleWakeLock,
  onExportIcs,
  onNextQuote,
  onUpdateCustomSongUrl,
  onAddAlarm,
  onEditAlarm,
  onToggleAlarm,
  onPreviewAlarm,
}) => {
  const [showDefaultPlayer, setShowDefaultPlayer] = useState(false);
  const [songDraft, setSongDraft] = useState(customSongUrl);
  const [songFeedback, setSongFeedback] = useState('');

  const sorted = [...wakeAlarms].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  const soundLabel = (id: string) => WAKE_SOUND_OPTIONS.find((s) => s.id === id)?.label || id;
  const standardSounds = WAKE_SOUND_OPTIONS.filter((s) => !s.isYoutube);
  const defaultEmbed = buildYouTubeEmbedUrl(defaultSongUrl, true);

  const handleSaveCustomSong = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = songDraft.trim();
    if (!cleaned) {
      onUpdateCustomSongUrl('');
      setSongFeedback('Usunięto własną piosenkę.');
      return;
    }
    if (!extractYouTubeId(cleaned) && !isDirectAudioUrl(cleaned)) {
      setSongFeedback('Wklej poprawny link z YouTube lub bezpośredni link do pliku .mp3/.wav.');
      return;
    }
    onUpdateCustomSongUrl(cleaned);
    setSongFeedback('Zapisano Twoją własną piosenkę budzika.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
            Budzik
          </h1>
          <p className="mt-1 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
            Poranny budzik z główną piosenką z YouTube, 10 standardowymi dźwiękami i losowym cytatem na ekranie.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onPreviewAlarm(sorted[0])}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#d6dce4] bg-white px-4 text-sm font-medium text-[#0c3f80] hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
          >
            <BellRing className="h-4 w-4" />
            Przetestuj budzik
          </button>
          <button
            type="button"
            onClick={onAddAlarm}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#0c3f80] px-5 text-sm font-medium text-white transition-colors hover:bg-[#00337f] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
          >
            <Plus className="h-4 w-4" />
            Nowy budzik
          </button>
        </div>
      </div>

      {/* Top row: bedside clock + random quote from the 500 quotes file */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="flex flex-col justify-between rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d] lg:col-span-5">
          <div>
            <p className="text-xs font-medium text-[#4b4f58] dark:text-[#9cb1ca]">Aktualna godzina</p>
            <p className="mt-2 font-mono text-5xl font-medium tracking-tight text-[#0c3f80] tabular-nums dark:text-[#e8eef6]">
              {getTimeWithSeconds(now)}
            </p>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-[#4b4f58] dark:text-[#9cb1ca]">
            Gdy budzik zadzwoni, zobaczysz pełnoekranowy widok z piosenką oraz wylosowaną inspiracją na dziś.
          </p>
        </section>

        <section className="flex flex-col justify-between rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d] lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-[#0c3f80] dark:text-[#6ec1e4]">
              Inspiracja na dziś
            </span>
            <button
              type="button"
              onClick={onNextQuote}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#0c3f80] hover:bg-[#e8f0fa] dark:text-[#6ec1e4] dark:hover:bg-[#172c47]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Losuj inną
            </button>
          </div>
          <blockquote className="my-4 text-balance text-lg font-medium leading-relaxed text-[#3a3a3a] dark:text-[#e8eef6] sm:text-xl">
            „{currentQuote}”
          </blockquote>
          <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
            Inspiracje na dziś — losowane przypadkowo przy każdym budzeniu
          </p>
        </section>
      </div>

      {/* Wake-up alarms list */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
          Twoje budziki
        </h2>
        {sorted.length === 0 ? (
          <div className="rounded-3xl border border-[#e5e5e5] bg-white p-10 text-center dark:border-[#1c2d45] dark:bg-[#101c2d]">
            <p className="text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
              Dodaj swój pierwszy budzik poranny.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sorted.map((alarm) => (
              <div
                key={alarm.id}
                className={`rounded-3xl border border-[#e5e5e5] bg-white p-5 transition-opacity dark:border-[#1c2d45] dark:bg-[#101c2d] ${
                  alarm.enabled ? '' : 'opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onEditAlarm(alarm)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="font-mono text-4xl font-medium tracking-tight text-[#0c3f80] tabular-nums dark:text-[#e8eef6]">
                      {alarm.time}
                    </p>
                    <h3 className="mt-1.5 truncate text-base font-semibold text-[#3a3a3a] dark:text-[#e8eef6]">
                      {alarm.label}
                    </h3>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={alarm.enabled}
                    aria-label={`${alarm.enabled ? 'Wyłącz' : 'Włącz'} budzik ${alarm.time}`}
                    onClick={() => onToggleAlarm(alarm.id)}
                    className={`relative mt-1 h-8 w-14 shrink-0 rounded-full transition-colors ${
                      alarm.enabled
                        ? 'bg-[#0c3f80] dark:bg-[#6ec1e4]'
                        : 'bg-[#cbd2d8] dark:bg-[#243955]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white transition-transform ${
                        alarm.enabled ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#ececec] pt-3.5 dark:border-[#1c2d45]">
                  <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                    <span>{formatDaysShort(alarm.days)}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{soundLabel(alarm.sound)}</span>
                    {alarm.showQuote && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>Cytat</span>
                      </>
                    )}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPreviewAlarm(alarm)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#0c3f80] hover:bg-[#e8f0fa] dark:text-[#6ec1e4] dark:hover:bg-[#172c47]"
                    >
                      <BellRing className="h-3.5 w-3.5" />
                      Podgląd
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditAlarm(alarm)}
                      className="inline-flex min-h-[34px] items-center rounded-lg px-2.5 text-xs font-medium text-[#4b4f58] hover:bg-[#f0f4fa] dark:text-[#9cb1ca]"
                    >
                      Edytuj
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Main YouTube song + custom YouTube/audio song */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
                <Music className="h-4 w-4" />
                Główna piosenka budzika
              </h2>
              <p className="mt-1 text-xs font-medium text-[#3a3a3a] dark:text-[#dcebf6]">
                Hej miśki, czas wstać
              </p>
              <p className="mt-0.5 break-all text-[11px] text-[#4b4f58] dark:text-[#9cb1ca]">
                {defaultSongUrl}
              </p>
            </div>
            <a
              href={defaultSongUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Otwórz piosenkę na YouTube"
              className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-xl border border-[#d6dce4] text-[#0c3f80] hover:bg-[#f0f4fa] dark:border-[#243955] dark:text-[#6ec1e4]"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => setShowDefaultPlayer((v) => !v)}
            className={`mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-medium transition-colors ${
              showDefaultPlayer
                ? 'border border-[#0c3f80] bg-[#e8f0fa] text-[#0c3f80] dark:border-[#6ec1e4] dark:bg-[#172c47] dark:text-[#e8eef6]'
                : 'bg-[#0c3f80] text-white hover:bg-[#00337f] dark:bg-[#6ec1e4] dark:text-[#0a1320]'
            }`}
          >
            {showDefaultPlayer ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                Zatrzymaj dźwięk
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                Odsłuchaj główną piosenkę
              </>
            )}
          </button>

          {showDefaultPlayer && defaultEmbed && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#0c3f80]/15 bg-[#f7f9fc] px-4 py-3 dark:border-[#6ec1e4]/25 dark:bg-[#0a1320]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-5 items-end gap-0.5 shrink-0" aria-hidden="true">
                  <span className="h-2.5 w-1 animate-pulse rounded-full bg-[#0c3f80] dark:bg-[#6ec1e4]" />
                  <span className="h-4 w-1 animate-pulse rounded-full bg-[#0c3f80] [animation-delay:150ms] dark:bg-[#6ec1e4]" />
                  <span className="h-3 w-1 animate-pulse rounded-full bg-[#0c3f80] [animation-delay:300ms] dark:bg-[#6ec1e4]" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
                    Hej miśki, czas wstać
                  </p>
                </div>
              </div>
              <iframe
                title="Dźwięk głównej piosenki budzika"
                src={defaultEmbed}
                allow="autoplay; encrypted-media"
                tabIndex={-1}
                aria-hidden="true"
                className="pointer-events-none fixed -left-[9999px] top-0 h-[200px] w-[200px] opacity-0"
              />
            </div>
          )}

          <form onSubmit={handleSaveCustomSong} className="mt-6 border-t border-[#ececec] pt-5 dark:border-[#1c2d45]">
            <label htmlFor="custom-wake-url" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Własna piosenka (np. link z YouTube)
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id="custom-wake-url"
                type="url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={songDraft}
                onChange={(e) => {
                  setSongDraft(e.target.value);
                  setSongFeedback('');
                }}
                className="min-h-[42px] flex-1 rounded-xl border border-[#d6dce4] bg-[#f7f9fc] px-3.5 text-xs text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              />
              <button
                type="submit"
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#d6dce4] bg-white px-4 text-xs font-medium text-[#0c3f80] hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              >
                <Check className="h-3.5 w-3.5" />
                Zapisz link
              </button>
            </div>
            {songFeedback && (
              <p className="mt-2 text-xs font-medium text-[#0c3f80] dark:text-[#6ec1e4]">
                {songFeedback}
              </p>
            )}
          </form>
        </section>

        {/* 10 standard wake-up sounds audition grid */}
        <section className="rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d]">
          <h2 className="text-base font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
            10 standardowych dźwięków budzika
          </h2>
          <p className="mt-1 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
            Kliknij dowolny, aby odsłuchać — możesz przypisać je do wybranego budzika.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {standardSounds.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => playWakeSound(opt.id, Math.max(0.55, volume))}
                className="flex min-h-[46px] items-center justify-between gap-2 rounded-xl border border-[#e5e5e5] bg-[#f7f9fc] px-3.5 py-2 text-left transition-colors hover:border-[#0c3f80] hover:bg-[#e8f0fa] dark:border-[#1c2d45] dark:bg-[#0a1320] dark:hover:border-[#6ec1e4] dark:hover:bg-[#172c47]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#3a3a3a] dark:text-[#e8eef6]">
                    {opt.label}
                  </p>
                  <p className="truncate text-[11px] text-[#4b4f58] dark:text-[#9cb1ca]">
                    {opt.description}
                  </p>
                </div>
                <Volume2 className="h-4 w-4 shrink-0 text-[#0c3f80] dark:text-[#6ec1e4]" />
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Background operation & honest OS limitation guidance */}
      <section className="rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
              <Moon className="h-4 w-4" />
              Działanie w tle i niezawodna pobudka
            </h2>
            <p className="text-xs leading-relaxed text-[#4b4f58] dark:text-[#9cb1ca]">
              Systemy Android i iOS usypiają całkowicie zamknięte aplikacje przeglądarkowe (PWA), dlatego
              strona internetowa nie może sama wybudzić telefonu jak systemowy zegar. Włącz czuwanie
              ekranu przy łóżku albo wyeksportuj alarmy do kalendarza telefonu (.ics), aby zadzwoniły
              nawet po całkowitym zamknięciu aplikacji.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {wakeLockSupported && (
              <button
                type="button"
                onClick={onToggleWakeLock}
                className={`inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl border px-4 text-xs font-medium transition-colors ${
                  wakeLockActive
                    ? 'border-[#0c3f80] bg-[#e8f0fa] text-[#0c3f80] dark:border-[#6ec1e4] dark:bg-[#172c47] dark:text-[#e8eef6]'
                    : 'border-[#d6dce4] bg-white text-[#3a3a3a] hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]'
                }`}
              >
                <Moon className="h-4 w-4" />
                {wakeLockActive ? 'Czuwanie aktywne' : 'Czuwanie przy łóżku'}
              </button>
            )}
            <button
              type="button"
              onClick={onExportIcs}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl bg-[#0c3f80] px-4 text-xs font-medium text-white hover:bg-[#00337f] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
            >
              <CalendarPlus className="h-4 w-4" />
              Eksportuj do kalendarza (.ics)
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
