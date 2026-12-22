export type ExerciseCategory =
  | 'oddech'
  | 'uwaznosc'
  | 'koncentracja'
  | 'wyciszenie'
  | 'wdziecznosc';

export type LaughSoundId =
  | 'laugh_haha'
  | 'laugh_soft'
  | 'laugh_warm'
  | 'laugh_chuckle';

export type QuietSoundId =
  | 'bowl'
  | 'gong'
  | 'drops'
  | 'pulse'
  | 'wind'
  | 'glass'
  | 'bell'
  | 'fifth'
  | 'dew'
  | 'lullaby';

export type SoundId = QuietSoundId | LaughSoundId;

export type WakeAlarmSoundId =
  | 'youtube_default'
  | 'youtube_custom'
  | 'wake_classic'
  | 'wake_digital'
  | 'wake_marimba'
  | 'wake_sunrise'
  | 'wake_bell'
  | 'wake_waves'
  | 'wake_birds'
  | 'wake_chord'
  | 'wake_radar'
  | 'wake_chime_rise';

/** 1 = Poniedziałek ... 7 = Niedziela (ISO weekday) */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Exercise {
  id: string;
  title: string;
  category: ExerciseCategory;
  durationMinutes: number;
  instructions: string;
  personalNote?: string;
  isBreathing?: boolean;
  breathPattern?: [number, number, number, number];
  includeInRandom: boolean;
  isCustom?: boolean;
}

export interface ManualAlarm {
  id: string;
  time: string; // "HH:MM"
  title: string;
  description: string;
  exerciseId?: string;
  durationMinutes: number;
  days: IsoWeekday[];
  enabled: boolean;
  sound: SoundId;
}

export interface WakeAlarm {
  id: string;
  time: string; // "HH:MM"
  label: string;
  days: IsoWeekday[];
  enabled: boolean;
  sound: WakeAlarmSoundId;
  customSongUrl?: string;
  showQuote: boolean;
}

export interface WaterReminderSettings {
  enabled: boolean;
  intervalMinutes: 30 | 60;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  cupsToday: number;
  cupsDate: string; // "YYYY-MM-DD"
}

export type RandomAlertMode = 'sound_only' | 'sound_and_screen';

export interface RandomRule {
  id: string;
  name: string;
  enabled: boolean;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  countPerDay: number;
  minGapMinutes: number;
  days: IsoWeekday[];
  exerciseIds: string[];
  sound: SoundId;
  hideTimes: boolean;
  alertMode?: RandomAlertMode;
}

export type ScheduledStatus = 'pending' | 'done' | 'skipped';

export interface RandomSlot {
  id: string;
  ruleId: string;
  date: string;
  time: string;
  exerciseId: string;
  title: string;
  description: string;
  durationMinutes: number;
  sound: SoundId;
  status: ScheduledStatus;
}

export interface CompletionLog {
  id: string;
  date: string;
  completedAt: string;
  timeLabel: string;
  title: string;
  source: 'manual' | 'random' | 'library' | 'wake';
  durationMinutes: number;
  category: ExerciseCategory;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  defaultSound: SoundId;
  volume: number; // 0..1
  /** Own level of each signal (0.1..1), multiplied by `volume`. Missing = 1. */
  soundLevels?: Record<string, number>;
  vibration: boolean;
  browserNotifications: boolean;
  snoozeMinutes: number;
  defaultWakeSongUrl: string;
  customWakeSongUrl: string;
}

export interface ActiveAlarmPayload {
  id: string;
  source: 'manual' | 'random' | 'test' | 'wake';
  scheduledTime: string;
  title: string;
  description: string;
  durationMinutes: number;
  sound?: SoundId;
  wakeSound?: WakeAlarmSoundId;
  youtubeUrl?: string;
  quote?: string;
  exerciseId?: string;
  slotId?: string;
  ruleId?: string;
  isSnoozed?: boolean;
}

export interface SnoozedItem {
  id: string;
  fireAtMs: number;
  payload: ActiveAlarmPayload;
}

export interface AppState {
  exercises: Exercise[];
  manualAlarms: ManualAlarm[];
  wakeAlarms: WakeAlarm[];
  waterReminder: WaterReminderSettings;
  randomRules: RandomRule[];
  randomSlots: RandomSlot[];
  manualStatusByDate: Record<string, Record<string, ScheduledStatus>>;
  history: CompletionLog[];
  settings: AppSettings;
  lastTriggeredKeys: string[];
}

export type NavTab = 'today' | 'wake' | 'manual' | 'random' | 'library' | 'settings';
