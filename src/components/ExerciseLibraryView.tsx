import {CalendarPlus, Play, Plus} from 'lucide-react';
import React, {useState} from 'react';
import {CATEGORY_LABELS} from '../data/defaults';
import {Exercise, ExerciseCategory} from '../types';

interface ExerciseLibraryViewProps {
  exercises: Exercise[];
  onAdd: () => void;
  onEdit: (exercise: Exercise) => void;
  onStart: (exercise: Exercise) => void;
  onSchedule: (exercise: Exercise) => void;
  onToggleRandom: (id: string) => void;
}

export const ExerciseLibraryView: React.FC<ExerciseLibraryViewProps> = ({
  exercises,
  onAdd,
  onEdit,
  onStart,
  onSchedule,
  onToggleRandom,
}) => {
  const [filter, setFilter] = useState<'all' | ExerciseCategory>('all');

  const filtered =
    filter === 'all' ? exercises : exercises.filter((ex) => ex.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
            Baza ćwiczeń
          </h1>
          <p className="mt-1 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
            Twoje ćwiczenia mentalne — możesz dodawać własne, wpisywać indywidualny opis lub usunąć dowolne z listy.
          </p>
        </div>

        <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#0c3f80] px-5 text-sm font-medium text-white transition-colors hover:bg-[#00337f] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
        >
          <Plus className="h-4 w-4" />
          Dodaj ćwiczenie
        </button>
      </div>

      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-3.5 text-xs font-medium transition-colors ${
            filter === 'all'
              ? 'bg-[#0c3f80] text-white dark:bg-[#6ec1e4] dark:text-[#0a1320]'
              : 'bg-white text-[#4b4f58] hover:bg-[#eaeef4] dark:bg-[#101c2d] dark:text-[#9cb1ca] dark:hover:bg-[#172840]'
          }`}
        >
          Wszystkie ({exercises.length})
        </button>
        {(Object.keys(CATEGORY_LABELS) as ExerciseCategory[]).map((key) => {
          const count = exercises.filter((e) => e.category === key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-xl px-3.5 text-xs font-medium transition-colors ${
                filter === key
                  ? 'bg-[#0c3f80] text-white dark:bg-[#6ec1e4] dark:text-[#0a1320]'
                  : 'bg-white text-[#4b4f58] hover:bg-[#eaeef4] dark:bg-[#101c2d] dark:text-[#9cb1ca] dark:hover:bg-[#172840]'
              }`}
            >
              {CATEGORY_LABELS[key]} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#e5e5e5] bg-white p-10 text-center dark:border-[#1c2d45] dark:bg-[#101c2d]">
          <p className="text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
            Brak ćwiczeń w tej kategorii.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((ex) => (
            <article
              key={ex.id}
              className="flex flex-col rounded-3xl border border-[#e5e5e5] bg-white p-5 dark:border-[#1c2d45] dark:bg-[#101c2d]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                    <span>{CATEGORY_LABELS[ex.category]}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="tabular-nums">{ex.durationMinutes} min</span>
                    {ex.isBreathing && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>Rytm oddechu</span>
                      </>
                    )}
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
                    {ex.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onStart(ex)}
                  aria-label={`Rozpocznij ${ex.title}`}
                  className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl bg-[#e8f0fa] text-[#0c3f80] transition-colors hover:bg-[#d8e6f6] dark:bg-[#172c47] dark:text-[#6ec1e4] dark:hover:bg-[#1e3758]"
                >
                  <Play className="h-4 w-4 fill-current" />
                </button>
              </div>

              {ex.personalNote?.trim() ? (
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#3a3a3a] dark:text-[#d5e1f0]">
                  {ex.personalNote}
                </p>
              ) : (
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-[#4b4f58] dark:text-[#b2c3d8]">
                  {ex.instructions}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ececec] pt-3.5 dark:border-[#1c2d45]">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#4b4f58] dark:text-[#9cb1ca]">
                  <input
                    type="checkbox"
                    checked={ex.includeInRandom}
                    onChange={() => onToggleRandom(ex.id)}
                    className="h-4 w-4 rounded accent-[#0c3f80] dark:accent-[#6ec1e4]"
                  />
                  W puli losowej
                </label>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSchedule(ex)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#0c3f80] transition-colors hover:bg-[#e8f0fa] dark:text-[#6ec1e4] dark:hover:bg-[#172c47]"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    Do planu
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(ex)}
                    className="inline-flex min-h-[34px] items-center rounded-lg px-2.5 text-xs font-medium text-[#4b4f58] transition-colors hover:bg-[#f0f4fa] hover:text-[#0c3f80] dark:text-[#9cb1ca] dark:hover:bg-[#16263c] dark:hover:text-[#e8eef6]"
                  >
                    Opis / Edytuj
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
