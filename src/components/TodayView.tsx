import {
  BellRing,
  Check,
  Droplets,
  Play,
  Plus,
  Volume2,
} from 'lucide-react';
import React, {useState} from 'react';
import {WaterReminderSettings} from '../types';
import {playWaterBeep} from '../utils/audio';
import {
  formatCountdown,
  formatPolishDate,
  getTimeHHMM,
  getTimeWithSeconds,
  TimelineEntry,
} from '../utils/scheduler';
import {PWAInstallButton} from './PWAInstallButton';

interface TodayViewProps {
  now: Date;
  timeline: TimelineEntry[];
  completedTodayCount: number;
  streakDays: number;
  activeSnoozeTime: string | null;
  waterReminder: WaterReminderSettings;
  volume: number;
  onUpdateWaterReminder: (patch: Partial<WaterReminderSettings>) => void;
  onDrinkWater: () => void;
  onAddManual: () => void;
  onQuickAddCustom: (payload: {time: string; title: string; description: string}) => void;
  onTestAlarm: () => void;
  onStartEntry: (entry: TimelineEntry) => void;
  onMarkEntryDone: (entry: TimelineEntry) => void;
  onOpenIntro: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  now,
  timeline,
  completedTodayCount,
  streakDays,
  activeSnoozeTime,
  waterReminder,
  volume,
  onUpdateWaterReminder,
  onDrinkWater,
  onAddManual,
  onQuickAddCustom,
  onTestAlarm,
  onStartEntry,
  onMarkEntryDone,
  onOpenIntro,
}) => {
  const [quickTime, setQuickTime] = useState(() => getTimeHHMM(new Date(Date.now() + 60 * 60 * 1000)));
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDesc, setQuickDesc] = useState('');

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nextEntry = timeline.find(
    (entry) => entry.status === 'pending' && entry.minutes >= nowMinutes
  );
  const doneInTimeline = timeline.filter((e) => e.status === 'done').length;
  const totalScheduled = timeline.length;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = quickTitle.trim();
    if (!cleanTitle) return;
    onQuickAddCustom({
      time: /^\d{2}:\d{2}$/.test(quickTime) ? quickTime : '09:00',
      title: cleanTitle,
      description: quickDesc.trim(),
    });
    setQuickTitle('');
    setQuickDesc('');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Live clock & next manual alarm hero anchor */}
        <section className="rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d] lg:col-span-5">
          <p className="text-sm capitalize text-[#4b4f58] dark:text-[#9cb1ca]">
            {formatPolishDate(now)}
          </p>
          <p className="mt-2 font-mono text-5xl font-medium tracking-tight text-[#0c3f80] tabular-nums dark:text-[#e8eef6] sm:text-6xl">
            {getTimeWithSeconds(now)}
          </p>

          <div className="mt-6 h-px bg-[#ececec] dark:bg-[#1c2d45]" />

          <div className="mt-5">
            <p className="text-xs font-medium text-[#4b4f58] dark:text-[#9cb1ca]">
              Najbliższe zaplanowane ćwiczenie
            </p>
            {activeSnoozeTime ? (
              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <p className="text-base font-semibold text-[#0c3f80] dark:text-[#6ec1e4]">
                  Drzemka aktywna
                </p>
                <span className="font-mono text-sm font-medium text-[#3a3a3a] tabular-nums dark:text-[#e8eef6]">
                  {activeSnoozeTime}
                </span>
              </div>
            ) : nextEntry ? (
              <div className="mt-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-base font-semibold text-[#3a3a3a] dark:text-[#e8eef6]">
                    {nextEntry.title}
                  </p>
                  <span className="shrink-0 font-mono text-sm font-medium text-[#0c3f80] tabular-nums dark:text-[#6ec1e4]">
                    {nextEntry.time}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                  <span className="tabular-nums">
                    {formatCountdown(nextEntry.minutes - nowMinutes)}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="tabular-nums">{nextEntry.durationMinutes} min</span>
                </p>
              </div>
            ) : (
              <p className="mt-1.5 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
                Brak kolejnych ćwiczeń zaplanowanych na dziś.
              </p>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onAddManual}
              className="flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0c3f80] px-4 text-sm font-medium text-white transition-colors hover:bg-[#00337f] active:scale-[0.98] dark:bg-[#6ec1e4] dark:text-[#0a1320] dark:hover:bg-[#8cd0ec]"
            >
              <Plus className="h-4 w-4" />
              Pełny alarm
            </button>
            <button
              type="button"
              onClick={onTestAlarm}
              className="flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d6dce4] bg-white px-4 text-sm font-medium text-[#0c3f80] transition-colors hover:bg-[#f0f4fa] active:scale-[0.98] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6] dark:hover:bg-[#16263c]"
            >
              <BellRing className="h-4 w-4" />
              Test dźwięku
            </button>
          </div>

          <div className="mt-6 grid grid-cols-3 gap-3 border-t border-[#ececec] pt-5 dark:border-[#1c2d45]">
            <div>
              <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">Dziś wykonane</p>
              <p className="mt-1 font-mono text-xl font-medium text-[#3a3a3a] tabular-nums dark:text-[#e8eef6]">
                {completedTodayCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">Plan dnia</p>
              <p className="mt-1 font-mono text-xl font-medium text-[#3a3a3a] tabular-nums dark:text-[#e8eef6]">
                {doneInTimeline}/{totalScheduled}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">Seria dni</p>
              <p className="mt-1 font-mono text-xl font-medium text-[#3a3a3a] tabular-nums dark:text-[#e8eef6]">
                {streakDays}
              </p>
            </div>
          </div>
        </section>

        {/* Today's clean MANUAL plan with inline custom exercise entry */}
        <section className="flex flex-col rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d] lg:col-span-7">
          <div>
            <h2 className="text-lg font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
              Plan na dziś
            </h2>
            <p className="mt-0.5 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
              Wyłącznie Twoje własne ćwiczenia i stałe alarmy — bez losowego planu
            </p>
          </div>

          {/* Inline custom exercise input right inside the plan */}
          <form
            onSubmit={handleQuickSubmit}
            className="mt-5 rounded-2xl border border-[#e5e5e5] bg-[#f7f9fc] p-3.5 dark:border-[#1c2d45] dark:bg-[#0a1320]"
          >
            <p className="text-xs font-medium text-[#0c3f80] dark:text-[#6ec1e4]">
              Wpisz własne ćwiczenie do planu
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input
                type="time"
                aria-label="Godzina ćwiczenia"
                value={quickTime}
                onChange={(e) => setQuickTime(e.target.value)}
                className="min-h-[42px] rounded-xl border border-[#d6dce4] bg-white px-3 font-mono text-sm text-[#3a3a3a] outline-none tabular-nums focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6] sm:col-span-3"
              />
              <input
                type="text"
                aria-label="Nazwa własnego ćwiczenia"
                placeholder="Nazwa ćwiczenia (np. Chwila ciszy)"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                className="min-h-[42px] rounded-xl border border-[#d6dce4] bg-white px-3.5 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6] sm:col-span-6"
              />
              <button
                type="submit"
                className="flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0c3f80] px-4 text-sm font-medium text-white transition-colors hover:bg-[#00337f] active:scale-[0.98] dark:bg-[#6ec1e4] dark:text-[#0a1320] sm:col-span-3"
              >
                <Plus className="h-4 w-4" />
                Dodaj
              </button>
            </div>
            <input
              type="text"
              aria-label="Krótki indywidualny opis"
              placeholder="Szybki opis / własna notatka (opcjonalnie)"
              value={quickDesc}
              onChange={(e) => setQuickDesc(e.target.value)}
              className="mt-2 min-h-[38px] w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 text-xs text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
            />
          </form>

          {timeline.length === 0 ? (
            <div className="my-auto flex flex-col items-center py-10 text-center">
              <p className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Twój plan na dziś jest pusty
              </p>
              <p className="mt-1 max-w-xs text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
                Wpisz powyżej własne ćwiczenie i godzinę, aby pojawiło się na dzisiejszej liście.
              </p>
            </div>
          ) : (
            <ul className="mt-5 divide-y divide-[#ececec] dark:divide-[#1c2d45]">
              {timeline.map((entry) => {
                const isPast = entry.status === 'pending' && entry.minutes < nowMinutes;
                const isDone = entry.status === 'done';
                const isSkipped = entry.status === 'skipped';

                return (
                  <li
                    key={entry.id}
                    className={`flex items-center gap-4 py-3.5 first:pt-1 last:pb-1 ${
                      isDone || isSkipped ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="w-14 shrink-0">
                      <span
                        className={`font-mono text-base font-medium tabular-nums ${
                          isPast
                            ? 'text-[#b54708] dark:text-[#fdb022]'
                            : 'text-[#0c3f80] dark:text-[#6ec1e4]'
                        }`}
                      >
                        {entry.time}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-sm font-semibold ${
                          isDone
                            ? 'text-[#4b4f58] line-through dark:text-[#9cb1ca]'
                            : 'text-[#3a3a3a] dark:text-[#e8eef6]'
                        }`}
                      >
                        {entry.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                        {entry.description ? (
                          <span className="truncate">{entry.description}</span>
                        ) : (
                          <span className="tabular-nums">{entry.durationMinutes} min</span>
                        )}
                        {isDone && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="font-medium text-[#0c3f80] dark:text-[#6ec1e4]">
                              Wykonane
                            </span>
                          </>
                        )}
                        {isSkipped && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>Pominięte</span>
                          </>
                        )}
                        {isPast && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="text-[#b54708] dark:text-[#fdb022]">Zaległe</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {!isDone && (
                        <button
                          type="button"
                          onClick={() => onStartEntry(entry)}
                          aria-label={`Uruchom ${entry.title}`}
                          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-[#e8f0fa] text-[#0c3f80] transition-colors hover:bg-[#d8e6f6] dark:bg-[#172c47] dark:text-[#6ec1e4] dark:hover:bg-[#1e3758]"
                        >
                          <Play className="h-4 w-4 fill-current" />
                        </button>
                      )}
                      {!isDone && (
                        <button
                          type="button"
                          onClick={() => onMarkEntryDone(entry)}
                          aria-label={`Oznacz jako wykonane: ${entry.title}`}
                          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#d6dce4] text-[#4b4f58] transition-colors hover:bg-[#f0f4fa] hover:text-[#0c3f80] dark:border-[#243955] dark:text-[#9cb1ca] dark:hover:bg-[#16263c] dark:hover:text-[#6ec1e4]"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      )}
                      {isDone && (
                        <span
                          aria-label="Ukończone"
                          className="flex min-h-[40px] min-w-[40px] items-center justify-center text-[#0c3f80] dark:text-[#6ec1e4]"
                        >
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Compact water reminder control card */}
      <section className="rounded-3xl border border-[#e5e5e5] bg-white p-5 dark:border-[#1c2d45] dark:bg-[#101c2d]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#e8f0fa] text-[#0c3f80] dark:bg-[#172c47] dark:text-[#6ec1e4]">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
                Przypomnienie o piciu wody
              </h2>
              <p className="mt-0.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                Jedno ciche piknięcie co {waterReminder.intervalMinutes} min w godzinach{' '}
                <span className="font-mono tabular-nums">
                  {waterReminder.startTime}–{waterReminder.endTime}
                </span>
                {' · '}Dzisiaj:{' '}
                <span className="font-mono font-medium text-[#0c3f80] tabular-nums dark:text-[#6ec1e4]">
                  {waterReminder.cupsToday}
                </span>{' '}
                szkl.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-xl bg-[#f0f3f7] p-1 dark:bg-[#0a1320]">
              {([30, 60] as const).map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onUpdateWaterReminder({intervalMinutes: min})}
                  className={`min-h-[34px] rounded-lg px-2.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                    waterReminder.intervalMinutes === min
                      ? 'bg-white text-[#0c3f80] shadow-xs dark:bg-[#172c47] dark:text-[#e8eef6]'
                      : 'text-[#4b4f58] dark:text-[#9cb1ca]'
                  }`}
                >
                  {min} min
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => playWaterBeep(volume)}
              aria-label="Test piknięcia wody"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#d6dce4] bg-white px-3 text-xs font-medium text-[#0c3f80] hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#6ec1e4]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Test piknięcia
            </button>

            <button
              type="button"
              onClick={onDrinkWater}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#e8f0fa] px-3 text-xs font-semibold text-[#0c3f80] hover:bg-[#d8e6f6] dark:bg-[#172c47] dark:text-[#6ec1e4]"
            >
              <Plus className="h-3.5 w-3.5" />
              1 szkl.
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={waterReminder.enabled}
              aria-label="Włącz lub wyłącz przypomnienie o piciu wody"
              onClick={() => onUpdateWaterReminder({enabled: !waterReminder.enabled})}
              className={`relative ml-1 h-7 w-12 shrink-0 rounded-full transition-colors ${
                waterReminder.enabled
                  ? 'bg-[#0c3f80] dark:bg-[#6ec1e4]'
                  : 'bg-[#cbd2d8] dark:bg-[#243955]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                  waterReminder.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      <PWAInstallButton variant="card" />

      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
        <span>
          Dostępne są 4 ciche śmiechy do wewnętrznego uśmiechu oraz 10 subtelnych dźwięków w zakładce „Więcej”.
        </span>
        <button
          type="button"
          onClick={onOpenIntro}
          className="font-medium text-[#0c3f80] hover:underline dark:text-[#6ec1e4]"
        >
          Obejrzyj film wprowadzający
        </button>
      </div>
    </div>
  );
};
