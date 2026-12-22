import {createInitialState, REMOVED_EXERCISE_IDS} from '../data/defaults';
import {AppState} from '../types';

const STORAGE_KEY = 'rytm_app_state_v3';

export function loadAppState(): AppState {
  if (typeof window === 'undefined') {
    return createInitialState();
  }
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('rytm_app_state_v2');
    if (!raw) {
      return createInitialState();
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialState();
    return {
      exercises:
        Array.isArray(parsed.exercises) && parsed.exercises.length > 0
          ? parsed.exercises.filter((e) => !REMOVED_EXERCISE_IDS.includes(e.id))
          : defaults.exercises,
      manualAlarms: Array.isArray(parsed.manualAlarms)
        ? parsed.manualAlarms
        : defaults.manualAlarms,
      wakeAlarms: Array.isArray(parsed.wakeAlarms)
        ? parsed.wakeAlarms
        : defaults.wakeAlarms,
      waterReminder: {
        ...defaults.waterReminder,
        ...(parsed.waterReminder || {}),
      },
      randomRules: Array.isArray(parsed.randomRules)
        ? parsed.randomRules.map((r) => ({
            ...r,
            alertMode: r.alertMode === 'sound_only' ? 'sound_only' : 'sound_and_screen',
          }))
        : defaults.randomRules,
      randomSlots: Array.isArray(parsed.randomSlots) ? parsed.randomSlots : [],
      manualStatusByDate:
        parsed.manualStatusByDate && typeof parsed.manualStatusByDate === 'object'
          ? parsed.manualStatusByDate
          : {},
      history: Array.isArray(parsed.history) ? parsed.history : [],
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {}),
      },
      lastTriggeredKeys: Array.isArray(parsed.lastTriggeredKeys)
        ? parsed.lastTriggeredKeys.slice(-160)
        : [],
    };
  } catch {
    return createInitialState();
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    const pruned: AppState = {
      ...state,
      lastTriggeredKeys: state.lastTriggeredKeys.slice(-160),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pruned));
  } catch {
    // Ignore storage quota issues
  }
}

export function exportStateAsJson(state: AppState): string {
  return JSON.stringify(
    {
      app: 'Rytm',
      version: 3,
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2
  );
}

export function parseImportedState(raw: string): AppState | null {
  try {
    const parsed = JSON.parse(raw) as {data?: Partial<AppState>} & Partial<AppState>;
    const payload = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
    if (!Array.isArray(payload.exercises) && !Array.isArray(payload.manualAlarms)) {
      return null;
    }
    const defaults = createInitialState();
    return {
      exercises:
        Array.isArray(payload.exercises) && payload.exercises.length > 0
          ? payload.exercises.filter((e) => !REMOVED_EXERCISE_IDS.includes(e.id))
          : defaults.exercises,
      manualAlarms: Array.isArray(payload.manualAlarms) ? payload.manualAlarms : [],
      wakeAlarms: Array.isArray(payload.wakeAlarms)
        ? payload.wakeAlarms
        : defaults.wakeAlarms,
      waterReminder: {
        ...defaults.waterReminder,
        ...(payload.waterReminder || {}),
      },
      randomRules: Array.isArray(payload.randomRules)
        ? payload.randomRules.map((r) => ({
            ...r,
            alertMode: r.alertMode === 'sound_only' ? 'sound_only' : 'sound_and_screen',
          }))
        : [],
      randomSlots: Array.isArray(payload.randomSlots) ? payload.randomSlots : [],
      manualStatusByDate: payload.manualStatusByDate || {},
      history: Array.isArray(payload.history) ? payload.history : [],
      settings: {
        ...defaults.settings,
        ...(payload.settings || {}),
      },
      lastTriggeredKeys: [],
    };
  } catch {
    return null;
  }
}
