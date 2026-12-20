import {Trash2, Volume2, X} from 'lucide-react';
import React, {useState} from 'react';
import {SOUND_OPTIONS, WEEKDAYS} from '../data/defaults';
import {Exercise, IsoWeekday, ManualAlarm, SoundId} from '../types';
import {playChime} from '../utils/audio';
import {createId} from '../utils/scheduler';

interface ManualAlarmModalProps {
  existing?: ManualAlarm;
  prefillExercise?: Exercise;
  exercises: Exercise[];
  defaultSound: SoundId;
  volume: number;
  onSave: (alarm: ManualAlarm) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export const ManualAlarmModal: React.FC<ManualAlarmModalProps> = ({
  existing,
  prefillExercise,
  exercises,
  defaultSound,
  volume,
  onSave,
  onDelete,
  onClose,
}) => {
  const [time, setTime] = useState(existing?.time || '09:00');
  const [title, setTitle] = useState(existing?.title || prefillExercise?.title || '');
  const [description, setDescription] = useState(
    existing?.description ||
      prefillExercise?.personalNote?.trim() ||
      prefillExercise?.instructions ||
      ''
  );
  const [exerciseId, setExerciseId] = useState<string>(
    existing?.exerciseId || prefillExercise?.id || ''
  );
  const [durationMinutes, setDurationMinutes] = useState(
    existing?.durationMinutes || prefillExercise?.durationMinutes || 2
  );
  const [days, setDays] = useState<IsoWeekday[]>(existing?.days || [1, 2, 3, 4, 5, 6, 7]);
  const [sound, setSound] = useState<SoundId>(
    existing?.sound || (prefillExercise?.id === 'ex-inner-smile' ? 'laugh_haha' : defaultSound)
  );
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

  const handleSelectExercise = (id: string) => {
    setExerciseId(id);
    const ex = exercises.find((e) => e.id === id);
    if (ex) {
      setTitle(ex.title);
      setDescription(ex.personalNote?.trim() || ex.instructions);
      setDurationMinutes(ex.durationMinutes);
      if (ex.id === 'ex-inner-smile') {
        setSound('laugh_haha');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Wpisz nazwę ćwiczenia lub przypomnienia.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(time)) {
      setError('Wybierz poprawną godzinę.');
      return;
    }
    onSave({
      id: existing?.id || createId('alarm'),
      time,
      title: title.trim(),
      description: description.trim(),
      exerciseId: exerciseId || undefined,
      durationMinutes: Math.max(1, Math.min(60, Number(durationMinutes) || 2)),
      days,
      enabled: existing ? existing.enabled : true,
      sound,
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
            {existing ? 'Edytuj alarm ręczny' : 'Nowy alarm / własne ćwiczenie'}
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
          <div className="flex flex-col items-center rounded-2xl bg-[#f7f9fc] p-5 dark:bg-[#0a1320]">
            <label htmlFor="alarm-time" className="text-xs font-medium text-[#4b4f58] dark:text-[#9cb1ca]">
              Godzina alarmu
            </label>
            <input
              id="alarm-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-2 bg-transparent font-mono text-5xl font-medium text-[#0c3f80] outline-none tabular-nums dark:text-[#e8eef6]"
            />
          </div>

          <div>
            <label htmlFor="alarm-preset" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Wybierz z bazy lub wpisz własne
            </label>
            <select
              id="alarm-preset"
              value={exerciseId}
              onChange={(e) => handleSelectExercise(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
            >
              <option value="">Własne ćwiczenie / notatka</option>
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({ex.durationMinutes} min)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="alarm-title" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Nazwa przypomnienia
            </label>
            <input
              id="alarm-title"
              type="text"
              placeholder="np. Wewnętrzny uśmiech"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
            />
          </div>

          <div>
            <label htmlFor="alarm-desc" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Indywidualny szybki opis
            </label>
            <textarea
              id="alarm-desc"
              rows={3}
              placeholder="Wpisz krótką wskazówkę lub własny opis..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 py-2.5 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="alarm-duration" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Czas ćwiczenia (min)
              </label>
              <input
                id="alarm-duration"
                type="number"
                min={1}
                max={60}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 font-mono text-sm text-[#3a3a3a] outline-none tabular-nums focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              />
            </div>

            <div>
              <label htmlFor="alarm-sound" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Dźwięk (4 śmiechy / 10 cichych)
              </label>
              <div className="mt-1.5 flex gap-2">
                <select
                  id="alarm-sound"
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
          </div>

          {error && (
            <p className="text-sm font-medium text-[#b42318] dark:text-[#f97066]">{error}</p>
          )}

          <div className="flex items-center gap-3 pt-2 pb-safe">
            {existing && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(existing.id)}
                aria-label="Usuń alarm"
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
