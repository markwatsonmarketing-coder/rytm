import {BellRing, Music, Trash2, Volume2, X} from 'lucide-react';
import React, {useState} from 'react';
import {WAKE_SOUND_OPTIONS, WEEKDAYS} from '../data/defaults';
import {IsoWeekday, WakeAlarm, WakeAlarmSoundId} from '../types';
import {playWakeSound} from '../utils/audio';
import {isDirectAudioUrl, LOCAL_SONG_URL} from '../utils/media';
import {createId} from '../utils/scheduler';

interface WakeAlarmModalProps {
  existing?: WakeAlarm;
  defaultSongUrl: string;
  defaultCustomSongUrl: string;
  volume: number;
  onSave: (alarm: WakeAlarm) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export const WakeAlarmModal: React.FC<WakeAlarmModalProps> = ({
  existing,
  defaultSongUrl,
  defaultCustomSongUrl,
  volume,
  onSave,
  onDelete,
  onClose,
}) => {
  const [time, setTime] = useState(existing?.time || '07:00');
  const [label, setLabel] = useState(existing?.label || 'Poranna pobudka');
  const [days, setDays] = useState<IsoWeekday[]>(existing?.days || [1, 2, 3, 4, 5]);
  const [sound, setSound] = useState<WakeAlarmSoundId>(existing?.sound || 'youtube_default');
  const [customSongUrl, setCustomSongUrl] = useState(
    existing?.customSongUrl || defaultCustomSongUrl || ''
  );
  const [showQuote, setShowQuote] = useState(existing ? existing.showQuote : true);
  const [error, setError] = useState('');

  const toggleDay = (d: IsoWeekday) => {
    setDays((prev) =>
      prev.includes(d)
        ? prev.length > 1
          ? prev.filter((item) => item !== d)
          : prev
        : [...prev, d].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{2}:\d{2}$/.test(time)) {
      setError('Wybierz poprawną godzinę budzika.');
      return;
    }
    if (sound === 'youtube_custom') {
      const url = customSongUrl.trim();
      if (!url || !isDirectAudioUrl(url)) {
        setError('Najpierw wybierz plik z piosenką w zakładce Budzik albo wklej link do pliku audio (.mp3/.wav).');
        return;
      }
    }
    onSave({
      id: existing?.id || createId('wake'),
      time,
      label: label.trim() || 'Poranna pobudka',
      days,
      enabled: existing ? existing.enabled : true,
      sound,
      customSongUrl: customSongUrl.trim(),
      showQuote,
    });
  };

  const standardSounds = WAKE_SOUND_OPTIONS.filter((s) => !s.isYoutube);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="animate-fade-up flex max-h-[92vh] w-full max-w-lg flex-col rounded-t-3xl border border-[#e5e5e5] bg-white dark:border-[#1c2d45] dark:bg-[#101c2d] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-[#d6dce4] dark:bg-[#243955] sm:hidden" />
        <div className="flex items-center justify-between border-b border-[#ececec] px-6 py-4 dark:border-[#1c2d45]">
          <h2 className="text-lg font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
            {existing ? 'Edytuj budzik' : 'Nowy budzik'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#4b4f58] hover:bg-[#f0f4fa] dark:text-[#9cb1ca]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          <div className="flex flex-col items-center rounded-2xl bg-[#f7f9fc] p-5 dark:bg-[#0a1320]">
            <label htmlFor="wake-time" className="text-xs font-medium text-[#4b4f58] dark:text-[#9cb1ca]">
              Godzina budzika
            </label>
            <input
              id="wake-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-2 bg-transparent font-mono text-5xl font-medium text-[#0c3f80] outline-none tabular-nums dark:text-[#e8eef6]"
            />
          </div>

          <div>
            <label htmlFor="wake-label" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Nazwa budzika
            </label>
            <input
              id="wake-label"
              type="text"
              placeholder="np. Poranna pobudka"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">Powtarzaj</span>
              <div className="flex items-center gap-3 text-xs font-medium text-[#0c3f80] dark:text-[#6ec1e4]">
                <button type="button" onClick={() => setDays([1, 2, 3, 4, 5])} className="hover:underline">
                  Dni robocze
                </button>
                <button type="button" onClick={() => setDays([1, 2, 3, 4, 5, 6, 7])} className="hover:underline">
                  Codziennie
                </button>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map(({day, short}) => {
                const active = days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`flex min-h-[44px] items-center justify-center rounded-xl text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0c3f80] text-white dark:bg-[#6ec1e4] dark:text-[#0a1320]'
                        : 'bg-[#f0f3f7] text-[#4b4f58] hover:bg-[#e3e8f0] dark:bg-[#172840] dark:text-[#9cb1ca]'
                    }`}
                  >
                    {short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <label htmlFor="wake-sound-select" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Dźwięk budzika
            </label>
            <div className="flex gap-2">
              <select
                id="wake-sound-select"
                value={sound}
                onChange={(e) => {
                  setSound(e.target.value as WakeAlarmSoundId);
                  setError('');
                }}
                className="min-h-[44px] flex-1 rounded-xl border border-[#d6dce4] bg-white px-3 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              >
                <optgroup label="Piosenka">
                  <option value="youtube_default">Główna piosenka budzika (domyślna)</option>
                  <option value="youtube_custom">Własna piosenka (plik audio)</option>
                </optgroup>
                <optgroup label="10 standardowych budzików">
                  {standardSounds.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
              </select>
              {sound !== 'youtube_default' && sound !== 'youtube_custom' && (
                <button
                  type="button"
                  onClick={() => playWakeSound(sound, volume)}
                  aria-label="Odsłuchaj budzik"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#d6dce4] bg-white text-[#0c3f80] hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#6ec1e4]"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              )}
            </div>

            {sound === 'youtube_default' && (
              <p className="flex items-center gap-1.5 truncate text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                <Music className="h-3.5 w-3.5 shrink-0 text-[#0c3f80] dark:text-[#6ec1e4]" />
                <span className="truncate">{defaultSongUrl}</span>
              </p>
            )}

            {sound === 'youtube_custom' && (
              <div className="space-y-1.5">
                <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                  {customSongUrl === LOCAL_SONG_URL
                    ? 'Używany jest plik wybrany w zakładce Budzik.'
                    : 'Plik wybierzesz w zakładce Budzik. Możesz też wkleić link do pliku .mp3/.wav.'}
                </p>
                <input
                  type="text"
                  placeholder="https://.../piosenka.mp3"
                  value={customSongUrl}
                  onChange={(e) => {
                    setCustomSongUrl(e.target.value);
                    setError('');
                  }}
                  className="min-h-[42px] w-full rounded-xl border border-[#d6dce4] bg-[#f7f9fc] px-3.5 text-xs text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#f5f7fa] p-4 dark:bg-[#0a1320]">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                <BellRing className="h-4 w-4 text-[#0c3f80] dark:text-[#6ec1e4]" />
                Inspiracja na dziś
              </p>
              <p className="mt-0.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                Przy każdym dzwonieniu pokaż losową inspirację na dziś.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={showQuote}
              onClick={() => setShowQuote((v) => !v)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                showQuote ? 'bg-[#0c3f80] dark:bg-[#6ec1e4]' : 'bg-[#cbd2d8] dark:bg-[#243955]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                  showQuote ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {error && (
            <p className="text-sm font-medium text-[#b42318] dark:text-[#f97066]">{error}</p>
          )}

          <div className="flex items-center gap-3 pt-2 pb-safe">
            {existing && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(existing.id)}
                aria-label="Usuń budzik"
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#e5e5e5] text-[#b42318] transition-colors hover:bg-[#fef3f2] dark:border-[#243955] dark:text-[#f97066]"
              >
                <Trash2 className="h-5 w-5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#d6dce4] bg-white text-sm font-medium text-[#3a3a3a] hover:bg-[#f5f5f5] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
            >
              Anuluj
            </button>
            <button
              type="submit"
              className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#0c3f80] text-sm font-semibold text-white transition-colors hover:bg-[#00337f] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
            >
              Zapisz budzik
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
