import {Trash2, X} from 'lucide-react';
import React, {useState} from 'react';
import {CATEGORY_LABELS} from '../data/defaults';
import {Exercise, ExerciseCategory} from '../types';
import {createId} from '../utils/scheduler';

interface ExerciseModalProps {
  existing?: Exercise;
  onSave: (exercise: Exercise) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export const ExerciseModal: React.FC<ExerciseModalProps> = ({
  existing,
  onSave,
  onDelete,
  onClose,
}) => {
  const [title, setTitle] = useState(existing?.title || '');
  const [category, setCategory] = useState<ExerciseCategory>(existing?.category || 'uwaznosc');
  const [durationMinutes, setDurationMinutes] = useState(existing?.durationMinutes || 2);
  const [instructions, setInstructions] = useState(existing?.instructions || '');
  const [personalNote, setPersonalNote] = useState(existing?.personalNote || '');
  const [isBreathing, setIsBreathing] = useState(Boolean(existing?.isBreathing));
  const [includeInRandom, setIncludeInRandom] = useState(
    existing ? existing.includeInRandom : true
  );
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Wpisz nazwę ćwiczenia.');
      return;
    }
    if (!instructions.trim() && !personalNote.trim()) {
      setError('Dodaj krótki opis lub instrukcję ćwiczenia.');
      return;
    }
    onSave({
      id: existing?.id || createId('ex'),
      title: title.trim(),
      category,
      durationMinutes: Math.max(1, Math.min(45, Number(durationMinutes) || 2)),
      instructions: (instructions.trim() || personalNote.trim()),
      personalNote: personalNote.trim(),
      isBreathing,
      breathPattern: isBreathing ? existing?.breathPattern || [4, 4, 4, 4] : undefined,
      includeInRandom,
      isCustom: existing ? existing.isCustom : true,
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
            {existing ? 'Edytuj ćwiczenie' : 'Nowe własne ćwiczenie'}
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
            <label htmlFor="ex-title" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Nazwa ćwiczenia
            </label>
            <input
              id="ex-title"
              type="text"
              placeholder="np. Spokój w sercu"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ex-cat" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Kategoria
              </label>
              <select
                id="ex-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExerciseCategory)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              >
                {(Object.keys(CATEGORY_LABELS) as ExerciseCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {CATEGORY_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ex-dur" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                Czas (min)
              </label>
              <input
                id="ex-dur"
                type="number"
                min={1}
                max={45}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 font-mono text-sm text-[#3a3a3a] outline-none tabular-nums focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ex-personal-note" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Twój szybki, indywidualny opis
            </label>
            <textarea
              id="ex-personal-note"
              rows={2}
              placeholder="Zapisz własnymi słowami, jak to ćwiczenie ma działać dla Ciebie..."
              value={personalNote}
              onChange={(e) => {
                setPersonalNote(e.target.value);
                setError('');
              }}
              className="mt-1.5 w-full rounded-xl border border-[#d6dce4] bg-[#f7f9fc] px-3.5 py-2.5 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
            />
          </div>

          <div>
            <label htmlFor="ex-instructions" className="block text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
              Instrukcja ćwiczenia
            </label>
            <textarea
              id="ex-instructions"
              rows={3}
              placeholder="Opis krok po kroku wyświetlany przy uruchomieniu minutnika..."
              value={instructions}
              onChange={(e) => {
                setInstructions(e.target.value);
                setError('');
              }}
              className="mt-1.5 w-full rounded-xl border border-[#d6dce4] bg-white px-3.5 py-2.5 text-sm text-[#3a3a3a] outline-none focus:border-[#0c3f80] dark:border-[#243955] dark:bg-[#0a1320] dark:text-[#e8eef6]"
            />
          </div>

          <div className="space-y-3 rounded-2xl bg-[#f5f7fa] p-4 dark:bg-[#0a1320]">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                  Dostępne w losowaniach dziennych
                </p>
                <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                  Tylko jeśli samodzielnie włączysz losowe przypomnienia.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={includeInRandom}
                onClick={() => setIncludeInRandom((v) => !v)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  includeInRandom ? 'bg-[#0c3f80] dark:bg-[#6ec1e4]' : 'bg-[#cbd2d8] dark:bg-[#243955]'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                    includeInRandom ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="h-px bg-[#e5e5e5] dark:bg-[#1c2d45]" />

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                  Animacja oddechu
                </p>
                <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                  Pokaż rytm wdechu i wydechu 4-4-4-4 podczas wykonywania.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isBreathing}
                onClick={() => setIsBreathing((v) => !v)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  isBreathing ? 'bg-[#0c3f80] dark:bg-[#6ec1e4]' : 'bg-[#cbd2d8] dark:bg-[#243955]'
                }`}
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white transition-transform ${
                    isBreathing ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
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
                aria-label="Usuń ćwiczenie"
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#e5e5e5] text-[#b42318] transition-colors hover:bg-[#fef3f2] dark:border-[#243955] dark:text-[#f97066] dark:hover:bg-[#2a1817]"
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
