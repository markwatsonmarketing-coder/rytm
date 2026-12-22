import {BellRing, Plus} from 'lucide-react';
import React from 'react';
import {SOUND_OPTIONS} from '../data/defaults';
import {ManualAlarm} from '../types';
import {formatDaysShort, timeToMinutes} from '../utils/scheduler';

interface ManualAlarmsViewProps {
  alarms: ManualAlarm[];
  onAdd: () => void;
  onEdit: (alarm: ManualAlarm) => void;
  onToggle: (id: string) => void;
  onRingNow: (alarm: ManualAlarm) => void;
}

export const ManualAlarmsView: React.FC<ManualAlarmsViewProps> = ({
  alarms,
  onAdd,
  onEdit,
  onToggle,
  onRingNow,
}) => {
  const sorted = [...alarms].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  const soundLabel = (id: string) => SOUND_OPTIONS.find((s) => s.id === id)?.label || id;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
            Przypominajka
          </h1>
          <p className="mt-1 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
            Ustaw dokładne godziny jak w zwykłym budziku w telefonie oraz własne opisy ćwiczeń.
          </p>
        </div>

        <button
          type="button"
          onClick={onAdd}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#0c3f80] px-5 text-sm font-medium text-white transition-colors hover:bg-[#00337f] active:scale-[0.98] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
        >
          <Plus className="h-4 w-4" />
          Dodaj alarm
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-3xl border border-[#e5e5e5] bg-white px-6 py-14 text-center dark:border-[#1c2d45] dark:bg-[#101c2d]">
          <p className="text-base font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
            Nie masz jeszcze żadnych alarmów ręcznych
          </p>
          <p className="mt-1.5 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
            Dodaj pierwsze przypomnienie na stałą godzinę w ciągu dnia.
          </p>
          <button
            type="button"
            onClick={onAdd}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0c3f80] px-5 text-sm font-medium text-white dark:bg-[#6ec1e4] dark:text-[#0a1320]"
          >
            <Plus className="h-4 w-4" />
            Utwórz pierwszy alarm
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sorted.map((alarm) => (
            <div
              key={alarm.id}
              className={`rounded-3xl border border-[#e5e5e5] bg-white p-5 transition-opacity dark:border-[#1c2d45] dark:bg-[#101c2d] ${
                alarm.enabled ? '' : 'opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <button
                  type="button"
                  onClick={() => onEdit(alarm)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="font-mono text-4xl font-medium tracking-tight text-[#0c3f80] tabular-nums dark:text-[#e8eef6]">
                    {alarm.time}
                  </p>
                  <h2 className="mt-2 truncate text-base font-semibold text-[#3a3a3a] dark:text-[#e8eef6]">
                    {alarm.title}
                  </h2>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={alarm.enabled}
                  aria-label={`${alarm.enabled ? 'Wyłącz' : 'Włącz'} alarm ${alarm.time}`}
                  onClick={() => onToggle(alarm.id)}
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

              {alarm.description && (
                <p className="mt-2 line-clamp-2 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
                  {alarm.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#ececec] pt-3.5 dark:border-[#1c2d45]">
                <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                  <span>{formatDaysShort(alarm.days)}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="tabular-nums">{alarm.durationMinutes} min</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{soundLabel(alarm.sound)}</span>
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRingNow(alarm)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#0c3f80] transition-colors hover:bg-[#e8f0fa] dark:text-[#6ec1e4] dark:hover:bg-[#172c47]"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    Podgląd
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(alarm)}
                    className="inline-flex min-h-[36px] items-center rounded-lg px-2.5 text-xs font-medium text-[#4b4f58] transition-colors hover:bg-[#f0f4fa] hover:text-[#0c3f80] dark:text-[#9cb1ca] dark:hover:bg-[#16263c] dark:hover:text-[#e8eef6]"
                  >
                    Edytuj
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
