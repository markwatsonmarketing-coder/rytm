import {EyeOff, Moon, Play, Plus, Shuffle} from 'lucide-react';
import React from 'react';
import {Exercise, RandomRule, RandomSlot} from '../types';
import {formatDaysShort, getDateKey} from '../utils/scheduler';

interface RandomRulesViewProps {
  rules: RandomRule[];
  slots: RandomSlot[];
  exercises: Exercise[];
  onAddRule: () => void;
  onEditRule: (rule: RandomRule) => void;
  onToggleRule: (id: string) => void;
  onRerollAll: () => void;
  onRerollRule: (ruleId: string) => void;
  onStartSlot: (slot: RandomSlot) => void;
}

export const RandomRulesView: React.FC<RandomRulesViewProps> = ({
  rules,
  slots,
  exercises,
  onAddRule,
  onEditRule,
  onToggleRule,
  onRerollAll,
  onRerollRule,
  onStartSlot,
}) => {
  const todayKey = getDateKey(new Date());
  const todaySlots = slots.filter((s) => s.date === todayKey);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
            Losowe przypomnienia
          </h1>
          <p className="mt-1 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
            Opcjonalny harmonogram oddzielny od „Planu na dziś”. Ustaw dokładne godziny dzienne, aby alarm nigdy nie zadzwonił w nocy.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {rules.some((r) => r.enabled) && (
            <button
              type="button"
              onClick={onRerollAll}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#d6dce4] bg-white px-4 text-sm font-medium text-[#0c3f80] transition-colors hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
            >
              <Shuffle className="h-4 w-4" />
              Wylosuj ponownie
            </button>
          )}
          <button
            type="button"
            onClick={onAddRule}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#0c3f80] px-5 text-sm font-medium text-white transition-colors hover:bg-[#00337f] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
          >
            <Plus className="h-4 w-4" />
            Nowa reguła
          </button>
        </div>
      </div>

      {rules.length === 0 ? (
        <div className="rounded-3xl border border-[#e5e5e5] bg-white px-6 py-14 text-center dark:border-[#1c2d45] dark:bg-[#101c2d]">
          <p className="text-base font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
            Brak reguł losowych przypomnień
          </p>
          <p className="mt-1.5 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
            Możesz dodać przedział dzienny, np. od 08:00 do 20:00 — poza tymi godzinami panuje cisza nocna.
          </p>
          <button
            type="button"
            onClick={onAddRule}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0c3f80] px-5 text-sm font-medium text-white dark:bg-[#6ec1e4] dark:text-[#0a1320]"
          >
            <Plus className="h-4 w-4" />
            Utwórz regułę dzienną
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {rules.map((rule) => {
            const ruleSlots = todaySlots.filter((s) => s.ruleId === rule.id);
            const poolSize =
              rule.exerciseIds.length > 0
                ? rule.exerciseIds.length
                : exercises.filter((e) => e.includeInRandom).length;

            return (
              <section
                key={rule.id}
                className={`rounded-3xl border border-[#e5e5e5] bg-white p-6 transition-opacity dark:border-[#1c2d45] dark:bg-[#101c2d] ${
                  rule.enabled ? '' : 'opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => onEditRule(rule)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <h2 className="text-lg font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
                      {rule.name}
                    </h2>
                    <p className="mt-1 font-mono text-sm font-medium text-[#0c3f80] tabular-nums dark:text-[#6ec1e4]">
                      Dozwolone: {rule.startTime} – {rule.endTime}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                      <Moon className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Cisza nocna: <span className="font-mono tabular-nums">{rule.endTime} – {rule.startTime}</span>
                      </span>
                    </p>
                    <p className="mt-1.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                      <span className="tabular-nums">{rule.countPerDay} razy dziennie</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">min. odstęp {rule.minGapMinutes} min</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{formatDaysShort(rule.days)}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="tabular-nums">pula: {poolSize} ćw.</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>
                        {rule.alertMode === 'sound_only' ? 'Tylko dźwięk' : 'Dźwięk i ekran'}
                      </span>
                    </p>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={`${rule.enabled ? 'Wyłącz' : 'Włącz'} regułę ${rule.name}`}
                    onClick={() => onToggleRule(rule.id)}
                    className={`relative mt-1 h-8 w-14 shrink-0 rounded-full transition-colors ${
                      rule.enabled
                        ? 'bg-[#0c3f80] dark:bg-[#6ec1e4]'
                        : 'bg-[#cbd2d8] dark:bg-[#243955]'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white transition-transform ${
                        rule.enabled ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {!rule.enabled && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#ececec] pt-3.5 text-xs text-[#4b4f58] dark:border-[#1c2d45] dark:text-[#9cb1ca]">
                    <span>Wyłączone — żadne losowe przypomnienia nie są obecnie aktywne.</span>
                    <button
                      type="button"
                      onClick={() => onEditRule(rule)}
                      className="font-medium text-[#0c3f80] hover:underline dark:text-[#6ec1e4]"
                    >
                      Ustaw godziny
                    </button>
                  </div>
                )}

                {rule.enabled && (
                  <div className="mt-5 border-t border-[#ececec] pt-4 dark:border-[#1c2d45]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-[#4b4f58] dark:text-[#9cb1ca]">
                        Wylosowane godziny na dziś (wyłącznie {rule.startTime}–{rule.endTime})
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onRerollRule(rule.id)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#0c3f80] transition-colors hover:bg-[#e8f0fa] dark:text-[#6ec1e4] dark:hover:bg-[#172c47]"
                        >
                          <Shuffle className="h-3.5 w-3.5" />
                          Przelosuj
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditRule(rule)}
                          className="inline-flex min-h-[34px] items-center rounded-lg px-2.5 text-xs font-medium text-[#4b4f58] transition-colors hover:bg-[#f0f4fa] dark:text-[#9cb1ca] dark:hover:bg-[#16263c]"
                        >
                          Edytuj
                        </button>
                      </div>
                    </div>

                    {ruleSlots.length === 0 ? (
                      <p className="mt-3 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
                        Brak losowań na dziś (sprawdź wybrane dni tygodnia).
                      </p>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {ruleSlots.map((slot) => {
                          const hidden = rule.hideTimes && slot.status === 'pending';
                          return (
                            <div
                              key={slot.id}
                              className={`flex items-center gap-3 rounded-2xl bg-[#f5f7fa] px-3.5 py-3 dark:bg-[#0a1320] ${
                                slot.status === 'done' ? 'opacity-65' : ''
                              }`}
                            >
                              <div className="w-12 shrink-0 font-mono text-sm font-medium text-[#0c3f80] tabular-nums dark:text-[#6ec1e4]">
                                {hidden ? (
                                  <span className="inline-flex items-center gap-1 text-[#4b4f58] dark:text-[#9cb1ca]">
                                    <EyeOff className="h-3.5 w-3.5" />
                                  </span>
                                ) : (
                                  slot.time
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-[#3a3a3a] dark:text-[#e8eef6]">
                                  {hidden ? 'Niespodzianka' : slot.title}
                                </p>
                                <p className="text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
                                  <span className="tabular-nums">{slot.durationMinutes} min</span>
                                  {slot.status === 'done' && ' · Wykonane'}
                                  {slot.status === 'skipped' && ' · Pominięte'}
                                </p>
                              </div>
                              {slot.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => onStartSlot(slot)}
                                  aria-label={`Uruchom ${slot.title}`}
                                  className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-[#0c3f80] hover:bg-[#e8f0fa] dark:text-[#6ec1e4] dark:hover:bg-[#172c47]"
                                >
                                  <Play className="h-4 w-4 fill-current" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
