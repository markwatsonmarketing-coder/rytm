import {Moon, Smartphone, Trash2, Volume2, X} from 'lucide-react';
import React, {useState} from 'react';
import {SOUND_OPTIONS, WEEKDAYS} from '../data/defaults';
import {Exercise, IsoWeekday, RandomAlertMode, RandomRule, SoundId} from '../types';
import {playChime} from '../utils/audio';
import {createId, minutesToTime, timeToMinutes} from '../utils/scheduler';

interface RandomRuleModalProps {
  existing?: RandomRule;
  exercises: Exercise[];
  defaultSound: SoundId;
  volume: number;
  onSave: (rule: RandomRule) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

const WINDOW_PRESETS = [
  {label: '08:00–20:00', start: '08:00', end: '20:00'},
  {label: '09:00–18:00', start: '09:00', end: '18:00'},
  {label: '07:00–21:00', start: '07:00', end: '21:00'},
  {label: '10:00–19:00', start: '10:00', end: '19:00'},
];

export const RandomRuleModal: React.FC<RandomRuleModalProps> = ({
  existing,
  exercises,
  defaultSound,
  volume,
  onSave,
  onDelete,
  onClose,
}) => {
  const [name, setName] = useState(existing?.name || '');
  const [startTime, setStartTime] = useState(existing?.startTime || '08:00');
  const [endTime, setEndTime] = useState(existing?.endTime || '20:00');
  const [countPerDay, setCountPerDay] = useState(existing?.countPerDay || 3);
  const [minGapMinutes, setMinGapMinutes] = useState(existing?.minGapMinutes || 90);
  const [days, setDays] = useState<IsoWeekday[]>(existing?.days || [1, 2, 3, 4, 5, 6, 7]);
  const [exerciseIds, setExerciseIds] = useState<string[]>(existing?.exerciseIds || []);
  const [sound, setSound] = useState<SoundId>(existing?.sound || defaultSound);
  const [hideTimes, setHideTimes] = useState(Boolean(existing?.hideTimes));
  const [alertMode, setAlertMode] = useState<RandomAlertMode>(
    existing?.alertMode || 'sound_and_screen'
  );
  const [error, setError] = useState('');

  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  const isWindowValid = endMin > startMin;

  const toggleDay = (d: IsoWeekday) => {
    setDays((prev) =>
      prev.includes(d)
        ? prev.length > 1
          ? prev.filter((item) => item !== d)
          : prev
        : [...prev, d].sort((a, b) => a - b)
    );
  };

  const toggleExercise = (id: string) => {
    setExerciseIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Podaj nazwę harmonogramu losowego.');
      return;
    }
    if (!isWindowValid) {
      setError(
        'Godzina zakończenia musi być późniejsza niż rozpoczęcia w ciągu dnia, aby alarm nigdy nie włączył się w nocy.'
      );
      return;
    }
    onSave({
      id: existing?.id || createId('rule'),
      name: name.trim(),
      enabled: existing ? existing.enabled : true,
      startTime,
      endTime,
      countPerDay: Math.max(1, Math.min(12, Number(countPerDay) || 3)),
      minGapMinutes: Math.max(15, Math.min(240, Number(minGapMinutes) || 60)),
      days,
      exerciseIds,
      sound,
      hideTimes,
      alertMode,
    });
  };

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
            {existing ? 'Edytuj losowe przypomnienia' : 'Nowe losowe przypomnienia'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#4b4f58] hover:bg-[#f0f4fa] dark:text-[#9cb1ca] dark:hover:bg-[#16263c]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <label htmlFor="rule-name" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Nazwa reguły
            </label>
            <input
              id="rule-name"
              type="text"
              placeholder="np. Uważne przerwy w ciągu dnia"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
            />
          </div>

          {/* Smooth daytime window selector with hard night-hours safety */}
          <div className="space-y-3 rounded-2xl border border-[#e5e5e5] bg-[#f7f9fc] p-4 dark:border-[#1c2d45] dark:bg-[#0a1320]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
                Dozwolone godziny
              </span>
              <span className="font-mono text-xs font-medium text-[#0c3f80] tabular-nums dark:text-[#6ec1e4]">
                {startTime} – {endTime}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {WINDOW_PRESETS.map((preset) => {
                const active = startTime === preset.start && endTime === preset.end;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setStartTime(preset.start);
                      setEndTime(preset.end);
                      setError('');
                    }}
                    className={`min-h-[34px] rounded-lg px-2.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                      active
                        ? 'bg-[#0c3f80] text-white dark:bg-[#6ec1e4] dark:text-[#0a1320]'
                        : 'bg-white text-[#4b4f58] hover:bg-[#e8f0fa] dark:bg-[#101c2d] dark:text-[#9cb1ca]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label htmlFor="rule-start" className="block text-xs font-medium text-[#4b4f58] dark:text-[#9cb1ca]">
                  Od godziny
                </label>
                <input
                  id="rule-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    setError('');
                  }}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d6dce4] bg-white px-3 font-mono text-base text-[#3a3a3a] outline-none tabular-nums focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
                />
                <input
                  type="range"
                  aria-label="Suwak godziny rozpoczęcia"
                  min={300}
                  max={1320}
                  step={15}
                  value={Math.max(300, Math.min(1320, startMin))}
                  onChange={(e) => {
                    const nextStart = Number(e.target.value);
                    setStartTime(minutesToTime(nextStart));
                    if (endMin <= nextStart) {
                      setEndTime(minutesToTime(Math.min(1410, nextStart + 60)));
                    }
                    setError('');
                  }}
                  className="mt-2 w-full accent-[#0c3f80] dark:accent-[#6ec1e4]"
                />
              </div>

              <div>
                <label htmlFor="rule-end" className="block text-xs font-medium text-[#4b4f58] dark:text-[#9cb1ca]">
                  Do godziny
                </label>
                <input
                  id="rule-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => {
                    setEndTime(e.target.value);
                    setError('');
                  }}
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d6dce4] bg-white px-3 font-mono text-base text-[#3a3a3a] outline-none tabular-nums focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
                />
                <input
                  type="range"
                  aria-label="Suwak godziny zakończenia"
                  min={360}
                  max={1410}
                  step={15}
                  value={Math.max(360, Math.min(1410, endMin))}
                  onChange={(e) => {
                    const nextEnd = Number(e.target.value);
                    setEndTime(minutesToTime(nextEnd));
                    if (startMin >= nextEnd) {
                      setStartTime(minutesToTime(Math.max(300, nextEnd - 60)));
                    }
                    setError('');
                  }}
                  className="mt-2 w-full accent-[#0c3f80] dark:accent-[#6ec1e4]"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 pt-1 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
              <Moon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0c3f80] dark:text-[#6ec1e4]" />
              <span>
                {isWindowValid ? (
                  <>
                    Cisza nocna: <strong className="font-mono text-[#3a3a3a] tabular-nums dark:text-[#e8eef6]">{endTime} – {startTime}</strong> — żadne losowe przypomnienie nie włączy się w tych godzinach.
                  </>
                ) : (
                  'Wybierz godzinę zakończenia późniejszą niż rozpoczęcia.'
                )}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rule-count" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Ile razy dziennie
              </label>
              <input
                id="rule-count"
                type="number"
                min={1}
                max={12}
                value={countPerDay}
                onChange={(e) => setCountPerDay(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 font-mono text-sm text-[#3a3a3a] outline-none tabular-nums focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              />
            </div>
            <div>
              <label htmlFor="rule-gap" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Min. odstęp (min)
              </label>
              <select
                id="rule-gap"
                value={minGapMinutes}
                onChange={(e) => setMinGapMinutes(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              >
                <option value={30}>30 min</option>
                <option value={45}>45 min</option>
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
                <option value={120}>120 min</option>
                <option value={180}>180 min</option>
              </select>
            </div>
          </div>

          <div>
            <span className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">Aktywne dni</span>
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

          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Losowane ćwiczenia
              </span>
              <span className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                {exerciseIds.length === 0 ? 'Wszystkie z puli' : `Wybrano: ${exerciseIds.length}`}
              </span>
            </div>
            <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto rounded-2xl border border-[#e5e5e5] p-2.5 dark:border-[#1c2d45]">
              {exercises.map((ex) => {
                const checked = exerciseIds.includes(ex.id);
                return (
                  <label
                    key={ex.id}
                    className="flex min-h-[40px] cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm transition-colors hover:bg-[#f5f7fa] dark:hover:bg-[#16263c]"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleExercise(ex.id)}
                      className="h-4 w-4 rounded accent-[#0c3f80] dark:accent-[#6ec1e4]"
                    />
                    <span className="flex-1 text-[#3a3a3a] dark:text-[#e8eef6]">{ex.title}</span>
                    <span className="text-xs text-[#4b4f58] tabular-nums dark:text-[#9cb1ca]">
                      {ex.durationMinutes} min
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#f5f7fa] p-4 dark:bg-[#0a1320]">
            <div>
              <p className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Tryb niespodzianki
              </p>
              <p className="mt-0.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                Ukrywa wylosowane godziny, dopóki alarm nie zadzwoni.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hideTimes}
              onClick={() => setHideTimes((v) => !v)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                hideTimes ? 'bg-[#0c3f80] dark:bg-[#6ec1e4]' : 'bg-[#cbd2d8] dark:bg-[#243955]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                  hideTimes ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="space-y-2.5">
            <span className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Sposób przypomnienia
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={alertMode === 'sound_only'}
                onClick={() => setAlertMode('sound_only')}
                className={`flex min-h-[56px] items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors ${
                  alertMode === 'sound_only'
                    ? 'border-[#0c3f80] bg-[#e8f0fa] text-[#0c3f80] dark:border-[#6ec1e4] dark:bg-[#172c47] dark:text-[#e8eef6]'
                    : 'border-[#e5e5e5] bg-[#f7f9fc] text-[#3a3a3a] hover:bg-[#eef2f8] dark:border-[#1c2d45] dark:bg-[#0a1320] dark:text-[#c0d0e3]'
                }`}
              >
                <Volume2 className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">Tylko dźwięk</p>
                  <p className="mt-0.5 text-[11px] text-[#4b4f58] dark:text-[#9cb1ca]">
                    Samo ciche przypomnienie bez ekranu alarmu
                  </p>
                </div>
              </button>
              <button
                type="button"
                aria-pressed={alertMode === 'sound_and_screen'}
                onClick={() => setAlertMode('sound_and_screen')}
                className={`flex min-h-[56px] items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors ${
                  alertMode === 'sound_and_screen'
                    ? 'border-[#0c3f80] bg-[#e8f0fa] text-[#0c3f80] dark:border-[#6ec1e4] dark:bg-[#172c47] dark:text-[#e8eef6]'
                    : 'border-[#e5e5e5] bg-[#f7f9fc] text-[#3a3a3a] hover:bg-[#eef2f8] dark:border-[#1c2d45] dark:bg-[#0a1320] dark:text-[#c0d0e3]'
                }`}
              >
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="text-xs font-semibold">Dźwięk i ekran</p>
                  <p className="mt-0.5 text-[11px] text-[#4b4f58] dark:text-[#9cb1ca]">
                    Dźwięk wraz z pełnym ekranem przypomnienia
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="rule-sound" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Dźwięk (4 ciche śmiechy lub 10 subtelnych)
            </label>
            <div className="mt-1.5 flex gap-2">
              <select
                id="rule-sound"
                value={sound}
                onChange={(e) => setSound(e.target.value as SoundId)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#d6dce4] bg-white px-3 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              >
                <optgroup label="4 ciche śmiechy (wewnętrzny uśmiech)">
                  {SOUND_OPTIONS.filter((opt) => opt.group === 'laugh').map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="10 cichych dźwięków">
                  {SOUND_OPTIONS.filter((opt) => opt.group === 'quiet').map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </optgroup>
              </select>
              <button
                type="button"
                onClick={() => playChime(sound, volume)}
                aria-label="Odsłuchaj dźwięk"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#d6dce4] bg-white text-[#0c3f80] hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#6ec1e4]"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {error && (
            <p className="text-sm font-medium text-[#b42318] dark:text-[#f97066]">{error}</p>
          )}

          <div className="flex items-center gap-3 pt-2 pb-safe">
            {existing && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(existing.id)}
                aria-label="Usuń regułę"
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
              Zapisz
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
