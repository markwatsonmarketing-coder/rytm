import {
  Bell,
  Check,
  Download,
  Droplets,
  Moon,
  Play,
  RotateCcw,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import React, {useMemo, useRef, useState} from 'react';
import {CATEGORY_LABELS, LAUGH_SOUND_OPTIONS, QUIET_SOUND_OPTIONS} from '../data/defaults';
import {AppSettings, CompletionLog, SoundId, WaterReminderSettings} from '../types';
import {playChime, playWaterBeep} from '../utils/audio';
import {getDateKey} from '../utils/scheduler';
import {PWAInstallButton} from './PWAInstallButton';
import {SoundLevelSlider} from './SoundLevelSlider';

interface SettingsHistoryViewProps {
  settings: AppSettings;
  waterReminder: WaterReminderSettings;
  history: CompletionLog[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateWaterReminder: (patch: Partial<WaterReminderSettings>) => void;
  onSoundLevel: (id: string, level: number) => void;
  onRequestNotifications: () => Promise<NotificationPermission | 'unsupported'>;
  onBuildBackupJson: () => string;
  onExportJson: () => void;
  onImportJson: (raw: string) => boolean;
  onResetDefaults: () => void;
  onOpenIntro: () => void;
}

export const SettingsHistoryView: React.FC<SettingsHistoryViewProps> = ({
  settings,
  waterReminder,
  history,
  onUpdateSettings,
  onUpdateWaterReminder,
  onSoundLevel,
  onRequestNotifications,
  onBuildBackupJson,
  onExportJson,
  onImportJson,
  onResetDefaults,
  onOpenIntro,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const notificationStatus: NotificationPermission | 'unsupported' =
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported';

  const weeklyStats = useMemo(() => {
    const days: {dateKey: string; label: string; count: number}[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = getDateKey(d);
      const label = new Intl.DateTimeFormat('pl-PL', {weekday: 'short'}).format(d);
      const count = history.filter((item) => item.date === key).length;
      days.push({dateKey: key, label, count});
    }
    const max = Math.max(1, ...days.map((d) => d.count));
    return {days, max};
  }, [history]);

  const totalMinutes = useMemo(
    () => history.reduce((sum, item) => sum + item.durationMinutes, 0),
    [history]
  );

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImportJson(text);
    setFeedback(
      ok
        ? 'Harmonogram został wczytany poprawnie.'
        : 'Nie udało się odczytać pliku. Upewnij się, że to kopia zapasowa z aplikacji Rytm.'
    );
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
          Postępy i ustawienia
        </h1>
        <p className="mt-1 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
          Przypomnienie o wodzie, 4 ciche śmiechy, 10 subtelnych dźwięków, motyw i kopia zapasowa.
        </p>
      </div>

      <PWAInstallButton variant="card" />

      <div className="rounded-2xl border border-[#e5e5e5] bg-white p-5 dark:border-[#1c2d45] dark:bg-[#101c2d]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
              Film wprowadzający z lektorem
            </h3>
            <p className="mt-1 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
              Przewodnik po wszystkich funkcjach aplikacji — na prawdziwych widokach i z ludzkim głosem.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenIntro}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d6dce4] bg-white px-5 py-2.5 text-sm font-medium text-[#0c3f80] transition-colors hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
          >
            <Play className="h-4 w-4 fill-current" />
            Obejrzyj film
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Settings column */}
        <section className="space-y-5 rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d] lg:col-span-6">
          <h2 className="text-base font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
            Budzik i wygląd
          </h2>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">Motyw wyglądu</p>
              <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                Jasny na dzień lub ciemny granat na wieczór
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-[#f0f3f7] p-1 dark:bg-[#0a1320]">
              <button
                type="button"
                onClick={() => onUpdateSettings({theme: 'light'})}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                  settings.theme === 'light'
                    ? 'bg-white text-[#0c3f80] shadow-xs'
                    : 'text-[#4b4f58] dark:text-[#9cb1ca]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Jasny
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({theme: 'dark'})}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                  settings.theme === 'dark'
                    ? 'bg-[#172c47] text-white shadow-xs'
                    : 'text-[#4b4f58] dark:text-[#9cb1ca]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Ciemny
              </button>
            </div>
          </div>

          <div className="h-px bg-[#ececec] dark:bg-[#1c2d45]" />

          {/* Full water reminder settings */}
          <div className="space-y-3 rounded-2xl border border-[#e5e5e5] bg-[#f7f9fc] p-4 dark:border-[#1c2d45] dark:bg-[#0a1320]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Droplets className="h-4 w-4 text-[#0c3f80] dark:text-[#6ec1e4]" />
                <p className="text-sm font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
                  Przypomnienie o piciu wody
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={waterReminder.enabled}
                aria-label="Włącz przypomnienie o piciu wody"
                onClick={() => onUpdateWaterReminder({enabled: !waterReminder.enabled})}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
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
            <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
              Jedno ciche piknięcie w ciągu dnia. Dzisiaj wypite:{' '}
              <span className="font-mono font-medium tabular-nums">{waterReminder.cupsToday}</span> szkl.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <select
                aria-label="Odstęp przypomnienia o wodzie"
                value={waterReminder.intervalMinutes}
                onChange={(e) =>
                  onUpdateWaterReminder({intervalMinutes: Number(e.target.value) === 30 ? 30 : 60})
                }
                className="min-h-[40px] rounded-xl border border-[#d6dce4] bg-white px-2.5 text-xs text-[#3a3a3a] outline-none dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
              >
                <option value={30}>Co 30 min</option>
                <option value={60}>Co 60 min</option>
              </select>
              <input
                type="time"
                aria-label="Woda od godziny"
                value={waterReminder.startTime}
                onChange={(e) => onUpdateWaterReminder({startTime: e.target.value})}
                className="min-h-[40px] rounded-xl border border-[#d6dce4] bg-white px-2.5 font-mono text-xs text-[#3a3a3a] outline-none tabular-nums dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
              />
              <input
                type="time"
                aria-label="Woda do godziny"
                value={waterReminder.endTime}
                onChange={(e) => onUpdateWaterReminder({endTime: e.target.value})}
                className="min-h-[40px] rounded-xl border border-[#d6dce4] bg-white px-2.5 font-mono text-xs text-[#3a3a3a] outline-none tabular-nums dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
              />
            </div>
            <button
              type="button"
              onClick={() => playWaterBeep(settings.volume)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#d6dce4] bg-white px-3 text-xs font-medium text-[#0c3f80] hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#6ec1e4]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Test pojedynczego piknięcia
            </button>
            <SoundLevelSlider
              name="piknięcie wody"
              level={settings.soundLevels?.water}
              onChange={(v) => onSoundLevel('water', v)}
              onPreview={() => playWaterBeep(settings.volume)}
            />
          </div>

          <div className="h-px bg-[#ececec] dark:bg-[#1c2d45]" />

          {/* Interactive 4 subtle laugh sounds for Wewnętrzny uśmiech */}
          <div>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                4 ciche śmiechy (wewnętrzny uśmiech)
              </p>
              <span className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                Kliknij, aby odsłuchać
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {LAUGH_SOUND_OPTIONS.map((opt) => {
                const selected = settings.defaultSound === opt.id;
                return (
                  <div key={opt.id} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSettings({defaultSound: opt.id as SoundId});
                      playChime(opt.id as SoundId, settings.volume);
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                      selected
                        ? 'border-[#0c3f80] bg-[#e8f0fa] text-[#0c3f80] dark:border-[#6ec1e4] dark:bg-[#172c47] dark:text-[#e8eef6]'
                        : 'border-[#e5e5e5] bg-[#f7f9fc] text-[#3a3a3a] hover:bg-[#eef2f8] dark:border-[#1c2d45] dark:bg-[#0a1320] dark:text-[#c0d0e3]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{opt.label}</p>
                      <p className="truncate text-[11px] text-[#4b4f58] dark:text-[#9cb1ca]">
                        {opt.description}
                      </p>
                    </div>
                    {selected ? (
                      <Check className="h-4 w-4 shrink-0 text-[#0c3f80] dark:text-[#6ec1e4]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#7a8694]" />
                    )}
                  </button>
                  <SoundLevelSlider
                    name={opt.label}
                    level={settings.soundLevels?.[opt.id]}
                    onChange={(v) => onSoundLevel(opt.id, v)}
                    onPreview={() => playChime(opt.id as SoundId, settings.volume)}
                  />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive 10 quiet sounds picker */}
          <div>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                10 subtelnych dźwięków alarmu
              </p>
              <span className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                Kliknij, aby odsłuchać
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {QUIET_SOUND_OPTIONS.map((opt) => {
                const selected = settings.defaultSound === opt.id;
                return (
                  <div key={opt.id} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSettings({defaultSound: opt.id as SoundId});
                      playChime(opt.id as SoundId, settings.volume);
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                      selected
                        ? 'border-[#0c3f80] bg-[#e8f0fa] text-[#0c3f80] dark:border-[#6ec1e4] dark:bg-[#172c47] dark:text-[#e8eef6]'
                        : 'border-[#e5e5e5] bg-[#f7f9fc] text-[#3a3a3a] hover:bg-[#eef2f8] dark:border-[#1c2d45] dark:bg-[#0a1320] dark:text-[#c0d0e3]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{opt.label}</p>
                      <p className="truncate text-[11px] text-[#4b4f58] dark:text-[#9cb1ca]">
                        {opt.description}
                      </p>
                    </div>
                    {selected ? (
                      <Check className="h-4 w-4 shrink-0 text-[#0c3f80] dark:text-[#6ec1e4]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#7a8694]" />
                    )}
                  </button>
                  <SoundLevelSlider
                    name={opt.label}
                    level={settings.soundLevels?.[opt.id]}
                    onChange={(v) => onSoundLevel(opt.id, v)}
                    onPreview={() => playChime(opt.id as SoundId, settings.volume)}
                  />
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="volume-range" className="font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Głośność aplikacji (10–100% głośności telefonu)
              </label>
              <span className="font-mono text-xs text-[#4b4f58] tabular-nums dark:text-[#9cb1ca]">
                {Math.round(settings.volume * 100)}%
              </span>
            </div>
            <input
              id="volume-range"
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => onUpdateSettings({volume: Number(e.target.value)})}
              className="mt-2 w-full accent-[#0c3f80] dark:accent-[#6ec1e4]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="snooze-select" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Czas drzemki
              </label>
              <select
                id="snooze-select"
                value={settings.snoozeMinutes}
                onChange={(e) => onUpdateSettings({snoozeMinutes: Number(e.target.value)})}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3 text-sm text-[#3a3a3a] outline-none dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              >
                <option value={2}>2 min</option>
                <option value={5}>5 min</option>
                <option value={10}>10 min</option>
                <option value={15}>15 min</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => onUpdateSettings({vibration: !settings.vibration})}
                className={`flex min-h-[44px] w-full items-center justify-center rounded-xl border text-xs font-medium transition-colors ${
                  settings.vibration
                    ? 'border-[#0c3f80] bg-[#e8f0fa] text-[#0c3f80] dark:border-[#6ec1e4] dark:bg-[#172c47] dark:text-[#6ec1e4]'
                    : 'border-[#d6dce4] bg-white text-[#4b4f58] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#9cb1ca]'
                }`}
              >
                Wibracje: {settings.vibration ? 'Włączone' : 'Wyłączone'}
              </button>
            </div>
          </div>

          <div className="h-px bg-[#ececec] dark:bg-[#1c2d45]" />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Powiadomienia systemowe
              </p>
              <p className="mt-0.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                {notificationStatus === 'granted'
                  ? 'Zezwolono — pojawią się także poza kartą.'
                  : notificationStatus === 'denied'
                    ? 'Zablokowane w ustawieniach przeglądarki.'
                    : notificationStatus === 'unsupported'
                      ? 'Twoja przeglądarka nie obsługuje powiadomień.'
                      : 'Włącz, aby otrzymać baner z przypomnieniem.'}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                const perm = await onRequestNotifications();
                if (perm === 'granted') {
                  setFeedback('Powiadomienia przeglądarki zostały włączone.');
                } else if (perm === 'denied') {
                  setFeedback('Przeglądarka zablokowała powiadomienia. Możesz nadal używać alarmu na ekranie.');
                }
              }}
              disabled={notificationStatus === 'unsupported'}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d6dce4] bg-white px-4 text-xs font-medium text-[#0c3f80] hover:bg-[#f0f4fa] disabled:opacity-50 dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
            >
              <Bell className="h-4 w-4" />
              {notificationStatus === 'granted' ? 'Aktywne' : 'Włącz powiadomienia'}
            </button>
          </div>

          <div className="h-px bg-[#ececec] dark:bg-[#1c2d45]" />

          <div className="space-y-3">
            <p className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Przenieś plan na telefon (kopia zapasowa)
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onExportJson();
                  setFeedback('Pobrano kopię zapasową harmonogramu.');
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#d6dce4] bg-white px-4 text-xs font-medium text-[#3a3a3a] hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              >
                <Download className="h-4 w-4" />
                Eksportuj JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#d6dce4] bg-white px-4 text-xs font-medium text-[#3a3a3a] hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              >
                <Upload className="h-4 w-4" />
                Importuj JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#4b4f58] hover:text-[#b42318] dark:text-[#9cb1ca]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Przywróć domyślne
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onResetDefaults();
                    setConfirmReset(false);
                    setFeedback('Przywrócono domyślne 6 ćwiczeń i ustawienia.');
                  }}
                  className="inline-flex min-h-[42px] items-center rounded-xl bg-[#b42318] px-3.5 text-xs font-medium text-white"
                >
                  Potwierdź reset
                </button>
              )}
            </div>
            {feedback && (
              <p className="text-xs font-medium text-[#0c3f80] dark:text-[#6ec1e4]">{feedback}</p>
            )}
          </div>
        </section>

        {/* Weekly progress & completion history */}
        <section className="flex flex-col space-y-5 rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d] lg:col-span-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-base font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
              Ostatnie 7 dni
            </h2>
            <p className="text-xs text-[#4b4f58] tabular-nums dark:text-[#9cb1ca]">
              Łącznie {history.length} ćw. · {totalMinutes} min
            </p>
          </div>

          <div className="grid grid-cols-7 items-end gap-2 pt-2">
            {weeklyStats.days.map((day) => {
              const pct = Math.max(8, Math.round((day.count / weeklyStats.max) * 100));
              return (
                <div key={day.dateKey} className="flex flex-col items-center gap-2">
                  <span className="font-mono text-xs text-[#4b4f58] tabular-nums dark:text-[#9cb1ca]">
                    {day.count}
                  </span>
                  <div className="flex h-24 w-full items-end justify-center rounded-xl bg-[#f0f3f7] p-1 dark:bg-[#0a1320]">
                    <div
                      style={{height: day.count === 0 ? '4px' : `${pct}%`}}
                      className={`w-full rounded-lg transition-all duration-300 ${
                        day.count > 0
                          ? 'bg-[#0c3f80] dark:bg-[#6ec1e4]'
                          : 'bg-[#d6dce4] dark:bg-[#1c2d45]'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] capitalize text-[#4b4f58] dark:text-[#9cb1ca]">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="h-px bg-[#ececec] dark:bg-[#1c2d45]" />

          <div className="flex-1">
            <h3 className="text-sm font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
              Historia wykonanych ćwiczeń
            </h3>

            {history.length === 0 ? (
              <p className="mt-4 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
                Gdy wykonasz pierwsze ćwiczenie mentalne, pojawi się ono na tej liście.
              </p>
            ) : (
              <ul className="mt-3 max-h-80 divide-y divide-[#ececec] overflow-y-auto dark:divide-[#1c2d45]">
                {history.slice(0, 25).map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                        <span>{item.date}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{CATEGORY_LABELS[item.category]}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>
                          {item.source === 'manual'
                            ? 'Ręczny'
                            : item.source === 'random'
                              ? 'Losowy'
                              : item.source === 'wake'
                                ? 'Budzik'
                                : 'Baza'}
                        </span>
                      </p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-xs text-[#4b4f58] tabular-nums dark:text-[#9cb1ca]">
                      <p>{item.timeLabel}</p>
                      <p>{item.durationMinutes} min</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
