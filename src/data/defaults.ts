import {
  AppSettings,
  AppState,
  Exercise,
  ExerciseCategory,
  IsoWeekday,
  LaughSoundId,
  ManualAlarm,
  RandomRule,
  SoundId,
  WakeAlarm,
  WakeAlarmSoundId,
  WaterReminderSettings,
} from '../types';

export const DEFAULT_WAKE_YOUTUBE_URL =
  'https://www.youtube.com/watch?v=smHoA9rWrZw&list=RDsmHoA9rWrZw&start_radio=1';

export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  oddech: 'Oddech',
  uwaznosc: 'Uważność',
  koncentracja: 'Koncentracja',
  wyciszenie: 'Wyciszenie',
  wdziecznosc: 'Wdzięczność',
};

export const LAUGH_SOUND_OPTIONS: {id: LaughSoundId; label: string; description: string}[] = [
  {id: 'laugh_haha', label: 'Ciche „ha ha”', description: 'Delikatny, ciepły śmiech „ha ha”'},
  {id: 'laugh_soft', label: 'Subtelny chichot', description: 'Bardzo cichy, lekki uśmiech w głosie'},
  {id: 'laugh_warm', label: 'Ciepły śmiech', description: 'Spokojny, miękki śmiech z serca'},
  {id: 'laugh_chuckle', label: 'Łagodny rechot', description: 'Niski, rozluźniający cichy śmiech'},
];

export const QUIET_SOUND_OPTIONS: {id: SoundId; label: string; description: string}[] = [
  {id: 'bowl', label: 'Misa tybetańska', description: 'Ciepłe, bardzo łagodne wybrzmienie'},
  {id: 'gong', label: 'Delikatny gong', description: 'Cichy, niski rezonans w oddali'},
  {id: 'drops', label: 'Poranne krople', description: 'Miękki, spokojny trójdźwięk'},
  {id: 'pulse', label: 'Cichy puls', description: 'Subtelny, przytłumiony sygnał'},
  {id: 'wind', label: 'Leśny wiatr', description: 'Delikatna fala harmoniczna'},
  {id: 'glass', label: 'Szklana harfa', description: 'Przejrzysty, kruchy ton'},
  {id: 'bell', label: 'Daleki dzwonek', description: 'Cichy pojedynczy akcent'},
  {id: 'fifth', label: 'Ciepła kwinta', description: 'Spokojny dwudźwięk bez ostrości'},
  {id: 'dew', label: 'Kropla rosy', description: 'Lekkie, pojedyncze dotknięcie dźwięku'},
  {id: 'lullaby', label: 'Wieczorna nuta', description: 'Dwie łagodne opadające nuty'},
];

export const SOUND_OPTIONS: {id: SoundId; label: string; description: string; group: 'laugh' | 'quiet'}[] = [
  ...LAUGH_SOUND_OPTIONS.map((s) => ({...s, group: 'laugh' as const})),
  ...QUIET_SOUND_OPTIONS.map((s) => ({...s, group: 'quiet' as const})),
];

export const WAKE_SOUND_OPTIONS: {id: WakeAlarmSoundId; label: string; description: string; isYoutube?: boolean}[] = [
  {
    id: 'youtube_default',
    label: 'Główna piosenka (YouTube)',
    description: 'Domyślny utwór budzika z podanego linku',
    isYoutube: true,
  },
  {
    id: 'youtube_custom',
    label: 'Własna piosenka (YouTube / audio)',
    description: 'Wklej własny link np. z YouTube',
    isYoutube: true,
  },
  {id: 'wake_classic', label: 'Klasyczny budzik', description: 'Wyraźne, równomierne dzwonienie'},
  {id: 'wake_digital', label: 'Cyfrowy poranek', description: 'Czysty potrójny sygnał budzika'},
  {id: 'wake_marimba', label: 'Marimba', description: 'Radosna drewniana melodia'},
  {id: 'wake_sunrise', label: 'Wschód słońca', description: 'Stopniowo narastający akord'},
  {id: 'wake_bell', label: 'Poranny dzwon', description: 'Czysty, nośny dźwięk dzwonka'},
  {id: 'wake_waves', label: 'Fale energii', description: 'Miękkie falujące tony'},
  {id: 'wake_birds', label: 'Ptasi świt', description: 'Lekkie poranne trele'},
  {id: 'wake_chord', label: 'Jasny akord', description: 'Ciepłe harmoniczne budzenie'},
  {id: 'wake_radar', label: 'Radar', description: 'Wyrazisty nowoczesny puls'},
  {id: 'wake_chime_rise', label: 'Wznoszące dzwonki', description: 'Narastająca melodia w górę'},
];

export const WEEKDAYS: {day: IsoWeekday; short: string; full: string}[] = [
  {day: 1, short: 'Pn', full: 'Poniedziałek'},
  {day: 2, short: 'Wt', full: 'Wtorek'},
  {day: 3, short: 'Śr', full: 'Środa'},
  {day: 4, short: 'Cz', full: 'Czwartek'},
  {day: 5, short: 'Pt', full: 'Piątek'},
  {day: 6, short: 'So', full: 'Sobota'},
  {day: 7, short: 'Nd', full: 'Niedziela'},
];

export const DEFAULT_EXERCISES: Exercise[] = [
  {
    id: 'ex-box-breath',
    title: 'Oddech pudełkowy 4-4-4-4',
    category: 'oddech',
    durationMinutes: 2,
    isBreathing: true,
    breathPattern: [4, 4, 4, 4],
    includeInRandom: true,
    instructions:
      'Usiądź wygodnie i wyprostuj plecy. Wdychaj powietrze nosem przez 4 sekundy, zatrzymaj na 4 sekundy, wypuszczaj przez 4 sekundy i znów zatrzymaj na 4.',
    personalNote: '',
  },
  {
    id: 'ex-grounding',
    title: 'Uziemienie 5-4-3-2-1',
    category: 'uwaznosc',
    durationMinutes: 3,
    includeInRandom: true,
    instructions:
      'Zatrzymaj się na chwilę i nazwij w myślach: 5 rzeczy, które widzisz, 4, których możesz dotknąć, 3 dźwięki wokół siebie, 2 zapachy oraz 1 odczucie w ciele.',
    personalNote: '',
  },
  {
    id: 'ex-body-scan',
    title: 'Szybki skan ciała',
    category: 'wyciszenie',
    durationMinutes: 3,
    includeInRandom: true,
    instructions:
      'Przenieś uwagę kolejno na czoło, szczękę, barki, klatkę piersiową, brzuch i dłonie. Przy każdym obszarze puść zbędne napięcie na wydechu.',
    personalNote: '',
  },
  {
    id: 'ex-eyes-reset',
    title: 'Reset wzroku 20-20-20',
    category: 'koncentracja',
    durationMinutes: 1,
    includeInRandom: true,
    instructions:
      'Oderwij wzrok od ekranu. Spojrzyj na obiekt oddalony o co najmniej 6 metrów przez minimum 20 sekund, pozwalając oczom się rozluźnić i zamrugać kilka razy.',
    personalNote: '',
  },
  {
    id: 'ex-inner-smile',
    title: 'Wewnętrzny uśmiech',
    category: 'wyciszenie',
    durationMinutes: 2,
    includeInRandom: true,
    instructions:
      'Złagodź wyraz twarzy i unieś lekko kąciki ust. Poczuj ciepło i życzliwość w okolicy oczu oraz serca, a potem pozwól temu spokojowi rozlać się po całym ciele.',
    personalNote: '',
  },
  {
    id: 'ex-gratitude',
    title: 'Wdzięczność',
    category: 'wdziecznosc',
    durationMinutes: 2,
    includeInRandom: true,
    instructions:
      'Zatrzymaj się na chwilę i zauważ to, za co możesz być dziś wdzięczny — spokojną chwilę, bliską osobę lub drobny dobry moment z dzisiejszego dnia.',
    personalNote: '',
  },
];

export const DEFAULT_MANUAL_ALARMS: ManualAlarm[] = [
  {
    id: 'alarm-morning',
    time: '09:00',
    title: 'Wewnętrzny uśmiech',
    description: 'Zacznij dzień od łagodnego uśmiechu wewnątrz i chwili życzliwości.',
    exerciseId: 'ex-inner-smile',
    durationMinutes: 2,
    days: [1, 2, 3, 4, 5, 6, 7],
    enabled: true,
    sound: 'laugh_haha',
  },
  {
    id: 'alarm-evening',
    time: '20:00',
    title: 'Wdzięczność',
    description: 'Krótka wieczorna chwila wdzięczności za dzisiejszy dzień.',
    exerciseId: 'ex-gratitude',
    durationMinutes: 2,
    days: [1, 2, 3, 4, 5, 6, 7],
    enabled: true,
    sound: 'lullaby',
  },
];

export const DEFAULT_WAKE_ALARMS: WakeAlarm[] = [
  {
    id: 'wake-morning',
    time: '07:00',
    label: 'Poranna pobudka',
    days: [1, 2, 3, 4, 5],
    enabled: false,
    sound: 'youtube_default',
    customSongUrl: '',
    showQuote: true,
  },
];

export const DEFAULT_WATER_REMINDER: WaterReminderSettings = {
  enabled: false,
  intervalMinutes: 60,
  startTime: '08:00',
  endTime: '20:00',
  cupsToday: 0,
  cupsDate: '',
};

export const DEFAULT_RANDOM_RULES: RandomRule[] = [
  {
    id: 'rule-daytime',
    name: 'Wdzięczność na dany moment i wewnętrzny uśmiech',
    enabled: false,
    startTime: '08:00',
    endTime: '20:00',
    countPerDay: 3,
    minGapMinutes: 90,
    days: [1, 2, 3, 4, 5, 6, 7],
    exerciseIds: ['ex-inner-smile', 'ex-gratitude'],
    sound: 'laugh_haha',
    hideTimes: false,
    alertMode: 'sound_and_screen',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  defaultSound: 'bowl',
  volume: 0.45,
  vibration: true,
  browserNotifications: false,
  snoozeMinutes: 5,
  defaultWakeSongUrl: DEFAULT_WAKE_YOUTUBE_URL,
  customWakeSongUrl: '',
};

export function createInitialState(): AppState {
  return {
    exercises: DEFAULT_EXERCISES,
    manualAlarms: DEFAULT_MANUAL_ALARMS,
    wakeAlarms: DEFAULT_WAKE_ALARMS,
    waterReminder: DEFAULT_WATER_REMINDER,
    randomRules: DEFAULT_RANDOM_RULES,
    randomSlots: [],
    manualStatusByDate: {},
    history: [],
    settings: DEFAULT_SETTINGS,
    lastTriggeredKeys: [],
  };
}
