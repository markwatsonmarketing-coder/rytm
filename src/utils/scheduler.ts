import {
  Exercise,
  IsoWeekday,
  ManualAlarm,
  RandomRule,
  RandomSlot,
  ScheduledStatus,
} from '../types';

export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTimeHHMM(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getTimeWithSeconds(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function getIsoWeekday(date: Date = new Date()): IsoWeekday {
  const day = date.getDay(); // 0=Sun..6=Sat
  return (day === 0 ? 7 : day) as IsoWeekday;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Checks strictly whether a given HH:MM time is inside a rule's daytime window [startTime, endTime].
 * Prevents random exercises from ever firing at night (e.g. 02:00).
 */
export function isTimeWithinWindow(hhmm: string, startTime: string, endTime: string): boolean {
  const t = timeToMinutes(hhmm);
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (end <= start) return false;
  return t >= start && t <= end;
}

export function formatDaysShort(days: IsoWeekday[]): string {
  const sorted = [...days].sort((a, b) => a - b);
  const key = sorted.join(',');
  if (key === '1,2,3,4,5,6,7') return 'Codziennie';
  if (key === '1,2,3,4,5') return 'Dni robocze';
  if (key === '6,7') return 'Weekendy';
  const labels: Record<IsoWeekday, string> = {
    1: 'Pn',
    2: 'Wt',
    3: 'Śr',
    4: 'Cz',
    5: 'Pt',
    6: 'So',
    7: 'Nd',
  };
  return sorted.map((d) => labels[d]).join(', ');
}

export function formatPolishDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('pl-PL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatCountdown(targetMinutesFromNow: number): string {
  if (targetMinutesFromNow <= 0) return 'Teraz';
  const h = Math.floor(targetMinutesFromNow / 60);
  const m = targetMinutesFromNow % 60;
  if (h === 0) return `za ${m} min`;
  if (m === 0) return `za ${h} godz.`;
  return `za ${h} godz. ${m} min`;
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Generates well-spaced random timestamps strictly inside [startTime, endTime]
 * respecting countPerDay and minGapMinutes so nothing ever fires outside allowed hours.
 */
export function generateRandomSlotsForRule(
  rule: RandomRule,
  exercises: Exercise[],
  dateKey: string,
  weekday: IsoWeekday,
  preserveCompleted: RandomSlot[] = []
): RandomSlot[] {
  if (!rule.enabled || !rule.days.includes(weekday)) {
    return preserveCompleted;
  }

  const startMin = timeToMinutes(rule.startTime);
  const endMin = timeToMinutes(rule.endTime);
  if (endMin <= startMin) {
    return preserveCompleted;
  }

  const pool =
    rule.exerciseIds.length > 0
      ? exercises.filter((e) => rule.exerciseIds.includes(e.id))
      : exercises.filter((e) => e.includeInRandom);

  const fallbackPool = pool.length > 0 ? pool : exercises;
  if (fallbackPool.length === 0) {
    return preserveCompleted;
  }

  const desiredTotal = Math.max(1, Math.min(16, rule.countPerDay));
  const remainingCount = Math.max(0, desiredTotal - preserveCompleted.length);
  if (remainingCount === 0) {
    return preserveCompleted;
  }

  const gap = Math.max(10, rule.minGapMinutes);
  const occupiedMinutes = preserveCompleted.map((s) => timeToMinutes(s.time));
  const picked: number[] = [];

  const maxAttempts = 500;
  for (let attempt = 0; attempt < maxAttempts && picked.length < remainingCount; attempt++) {
    const candidate = startMin + Math.floor(Math.random() * (endMin - startMin + 1));
    const tooClose = [...occupiedMinutes, ...picked].some((m) => Math.abs(m - candidate) < gap);
    if (!tooClose) {
      picked.push(candidate);
    }
  }

  if (picked.length < remainingCount) {
    const span = endMin - startMin;
    const needed = remainingCount - picked.length;
    const step = span / (needed + 1);
    for (let i = 1; i <= needed; i++) {
      const jitter = Math.round((Math.random() - 0.5) * Math.min(step * 0.45, 20));
      const candidate = Math.max(
        startMin,
        Math.min(endMin, Math.round(startMin + step * i + jitter))
      );
      if (![...occupiedMinutes, ...picked].some((m) => Math.abs(m - candidate) < 5)) {
        picked.push(candidate);
      }
    }
  }

  // Hard clamp to guarantee every slot stays strictly inside [startMin, endMin]
  const safePicked = picked
    .filter((m) => m >= startMin && m <= endMin)
    .sort((a, b) => a - b);

  const shuffled = [...fallbackPool].sort(() => Math.random() - 0.5);

  const generated: RandomSlot[] = safePicked.map((min, idx) => {
    const ex = shuffled[idx % shuffled.length];
    return {
      id: createId('slot'),
      ruleId: rule.id,
      date: dateKey,
      time: minutesToTime(min),
      exerciseId: ex.id,
      title: ex.title,
      description: ex.personalNote?.trim() ? ex.personalNote.trim() : ex.instructions,
      durationMinutes: ex.durationMinutes,
      sound: rule.sound,
      status: 'pending',
    };
  });

  return [...preserveCompleted, ...generated].sort(
    (a, b) => timeToMinutes(a.time) - timeToMinutes(b.time)
  );
}

export interface TimelineEntry {
  id: string;
  time: string;
  minutes: number;
  title: string;
  description: string;
  durationMinutes: number;
  source: 'manual';
  status: ScheduledStatus;
  exerciseId?: string;
  alarmId: string;
}

/**
 * Builds today's clean manual plan (no random plans injected into "Plan na dziś").
 */
export function buildTodayManualTimeline(
  date: Date,
  manualAlarms: ManualAlarm[],
  manualStatusByDate: Record<string, Record<string, ScheduledStatus>>
): TimelineEntry[] {
  const dateKey = getDateKey(date);
  const weekday = getIsoWeekday(date);
  const todayManualStatuses = manualStatusByDate[dateKey] || {};

  return manualAlarms
    .filter((a) => a.enabled && a.days.includes(weekday))
    .map((a) => ({
      id: `m-${a.id}`,
      alarmId: a.id,
      time: a.time,
      minutes: timeToMinutes(a.time),
      title: a.title,
      description: a.description,
      durationMinutes: a.durationMinutes,
      source: 'manual' as const,
      status: todayManualStatuses[a.id] || 'pending',
      exerciseId: a.exerciseId,
    }))
    .sort((a, b) => a.minutes - b.minutes);
}
