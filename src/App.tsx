/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AlarmClock,
  Bell,
  BookOpen,
  CalendarClock,
  Plus,
  Settings,
  Shuffle,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AlarmModal} from './components/AlarmModal';
import {ExerciseLibraryView} from './components/ExerciseLibraryView';
import {ExerciseModal} from './components/ExerciseModal';
import {
  GuidedExerciseItem,
  GuidedExerciseModal,
} from './components/GuidedExerciseModal';
import {IntroVideoModal} from './components/IntroVideoModal';
import {ManualAlarmModal} from './components/ManualAlarmModal';
import {ManualAlarmsView} from './components/ManualAlarmsView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PWAInstallButton} from './components/PWAInstallButton';
import {RandomRuleModal} from './components/RandomRuleModal';
import {RandomRulesView} from './components/RandomRulesView';
import {SettingsHistoryView} from './components/SettingsHistoryView';
import {TodayView} from './components/TodayView';
import {WakeAlarmModal} from './components/WakeAlarmModal';
import {WakeAlarmView} from './components/WakeAlarmView';
import {WaterToast} from './components/WaterToast';
import {createInitialState, DEFAULT_WAKE_SONG_URL} from './data/defaults';
import {
  ActiveAlarmPayload,
  AppSettings,
  AppState,
  CompletionLog,
  Exercise,
  ManualAlarm,
  NavTab,
  RandomRule,
  RandomSlot,
  SnoozedItem,
  WakeAlarm,
  WaterReminderSettings,
} from './types';
import {
  playChime,
  playWaterBeep,
  startAlarmLoop,
  startWakeAlarmLoop,
  stopAlarmLoop,
  unlockAudio, setSoundLevels,
} from './utils/audio';
import {
  acquireScreenWakeLock,
  downloadAlarmsIcs,
  isDueWithinCatchup,
  isWakeLockSupported,
  showSystemNotification,
  WakeLockHandle,
} from './utils/background';
import {isDirectAudioUrl} from './utils/media';
import {
  isNativeApp,
  plannedSlots,
  saveNativeBackup,
  stopNativeRinging,
  syncNativeAlarms,
  syncNativeSong,
} from './utils/nativeAlarms';
import {NativeAlarmCard} from './components/NativeAlarmCard';
import {loadAllQuotes, pickRandomQuote} from './utils/quotes';
import {
  buildTodayManualTimeline,
  createId,
  generateRandomSlotsForRule,
  getDateKey,
  getIsoWeekday,
  getTimeHHMM,
  isTimeWithinWindow,
  TimelineEntry,
} from './utils/scheduler';
import {
  exportStateAsJson,
  loadAppState,
  parseImportedState,
  saveAppState,
} from './utils/storage';

const NAV_ITEMS: {id: NavTab; label: string; icon: typeof CalendarClock}[] = [
  {id: 'today', label: 'Dziś', icon: CalendarClock},
  {id: 'wake', label: 'Budzik', icon: Bell},
  {id: 'manual', label: 'Przypominajka', icon: AlarmClock},
  {id: 'random', label: 'Losowe', icon: Shuffle},
  {id: 'library', label: 'Baza', icon: BookOpen},
  {id: 'settings', label: 'Więcej', icon: Settings},
];

function ensureTodaySlots(current: AppState, date: Date = new Date()): AppState {
  const todayKey = getDateKey(date);
  const weekday = getIsoWeekday(date);
  let nextSlots = current.randomSlots.filter((s) => s.date === todayKey);
  let changed = nextSlots.length !== current.randomSlots.length;

  for (const rule of current.randomRules) {
    const existingForRule = nextSlots.filter((s) => s.ruleId === rule.id);
    if (rule.enabled && rule.days.includes(weekday) && existingForRule.length === 0) {
      const planned = plannedSlots(rule.id, todayKey);
      const created = planned.length
        ? planned
        : generateRandomSlotsForRule(rule, current.exercises, todayKey, weekday, []);
      if (created.length > 0) {
        nextSlots = [...nextSlots, ...created];
        changed = true;
      }
    } else if (!rule.enabled && existingForRule.length > 0) {
      nextSlots = nextSlots.filter((s) => s.ruleId !== rule.id);
      changed = true;
    }
  }

  let nextWater = current.waterReminder;
  if (current.waterReminder.cupsDate !== todayKey) {
    nextWater = {...current.waterReminder, cupsDate: todayKey, cupsToday: 0};
    changed = true;
  }

  return changed ? {...current, randomSlots: nextSlots, waterReminder: nextWater} : current;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => ensureTodaySlots(loadAppState()));
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [now, setNow] = useState<Date>(() => new Date());

  const [quotes, setQuotes] = useState<string[]>([
    'Każdy spokojny poranek zaczyna się od jednej życzliwej myśli.',
  ]);
  const [currentQuote, setCurrentQuote] = useState<string>(
    'Każdy spokojny poranek zaczyna się od jednej życzliwej myśli.'
  );
  const [showWaterToast, setShowWaterToast] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockHandle | null>(null);
  const [soundOnlyNotice, setSoundOnlyNotice] = useState<string | null>(null);

  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarmPayload | null>(null);
  const [snoozed, setSnoozed] = useState<SnoozedItem[]>([]);
  const [guidedExercise, setGuidedExercise] = useState<GuidedExerciseItem | null>(null);
  const [editingAlarm, setEditingAlarm] = useState<ManualAlarm | 'new' | null>(null);
  const [editingWakeAlarm, setEditingWakeAlarm] = useState<WakeAlarm | 'new' | null>(null);
  const [prefillExercise, setPrefillExercise] = useState<Exercise | undefined>(undefined);
  const [editingRule, setEditingRule] = useState<RandomRule | 'new' | null>(null);
  const [editingExercise, setEditingExercise] = useState<Exercise | 'new' | null>(null);
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('rytm_intro_seen_v1') !== 'true';
    } catch {
      return false;
    }
  });

  const stateRef = useRef(state);
  const activeAlarmRef = useRef(activeAlarm);
  const snoozedRef = useRef(snoozed);
  const quotesRef = useRef(quotes);
  stateRef.current = state;
  activeAlarmRef.current = activeAlarm;
  snoozedRef.current = snoozed;
  quotesRef.current = quotes;

  // Load all 500 quotes from user attachment
  useEffect(() => {
    let active = true;
    void loadAllQuotes().then((list) => {
      if (!active || list.length === 0) return;
      setQuotes(list);
      setCurrentQuote(pickRandomQuote(list));
    });
    return () => {
      active = false;
    };
  }, []);

  const handleNextQuote = useCallback(() => {
    setCurrentQuote((prev) => {
      const next = pickRandomQuote(quotesRef.current, prev);
      setActiveAlarm((alarm) => (alarm && alarm.source === 'wake' ? {...alarm, quote: next} : alarm));
      return next;
    });
  }, []);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', state.settings.theme === 'dark' ? '#0a1320' : '#0c3f80');
    }
  }, [state.settings.theme]);

  useEffect(() => {
    const handleGesture = () => unlockAudio();
    window.addEventListener('pointerdown', handleGesture, {once: true});
    window.addEventListener('keydown', handleGesture, {once: true});
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, []);

  // Re-acquire wake lock on visibility change if user kept bedside mode active
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && wakeLockActive && !wakeLockRef.current) {
        void acquireScreenWakeLock().then((handle) => {
          if (handle) wakeLockRef.current = handle;
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [wakeLockActive]);

  useEffect(() => {
    return () => {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
  }, []);

  const handleToggleWakeLock = async () => {
    if (wakeLockActive) {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
      setWakeLockActive(false);
    } else {
      const handle = await acquireScreenWakeLock();
      if (handle) {
        wakeLockRef.current = handle;
        setWakeLockActive(true);
      } else {
        setSoundOnlyNotice('Przeglądarka nie pozwoliła utrzymać ekranu włączonego.');
        window.setTimeout(() => setSoundOnlyNotice(null), 4000);
      }
    }
  };

  const triggerAlarm = useCallback((payload: ActiveAlarmPayload) => {
    setActiveAlarm(payload);
    // In the Android app the system rings, so the web player stays silent.
    if (isNativeApp) return;
    if (payload.source === 'wake') {
      const wakeSound = payload.wakeSound || 'youtube_default';
      startWakeAlarmLoop(
        wakeSound,
        stateRef.current.settings.volume,
        stateRef.current.settings.vibration,
        payload.youtubeUrl && isDirectAudioUrl(payload.youtubeUrl)
          ? payload.youtubeUrl
          : undefined
      );
      void showSystemNotification(
        `Rytm · Budzik ${payload.scheduledTime}`,
        payload.quote ? `„${payload.quote}”` : payload.title,
        payload.id
      );
      return;
    }

    startAlarmLoop(
      payload.sound || stateRef.current.settings.defaultSound,
      stateRef.current.settings.volume,
      stateRef.current.settings.vibration
    );
    void showSystemNotification(
      `Rytm · ${payload.scheduledTime}`,
      payload.title,
      payload.id
    );
  }, []);

  useEffect(() => () => stopAlarmLoop(), []);

  // Android app: keep the system alarms in step with what is set here.
  const {wakeAlarms, manualAlarms, randomRules, randomSlots, waterReminder, settings} = state;
  useEffect(() => {
    void syncNativeAlarms(stateRef.current, snoozed);
  }, [wakeAlarms, manualAlarms, randomRules, randomSlots, waterReminder, settings, snoozed]);

  useEffect(() => {
    void syncNativeSong();
  }, [settings.customWakeSongUrl]);

  // Closing the alarm window in the app also silences the system alarm.
  const hadAlarmRef = useRef(false);
  useEffect(() => {
    if (!activeAlarm && hadAlarmRef.current) stopNativeRinging();
    hadAlarmRef.current = activeAlarm !== null;
  }, [activeAlarm]);

  const handleTestInOneMinute = () => {
    const fireAtMs = Date.now() + 60_000;
    setSnoozed((prev) => [
      ...prev.filter((item) => item.id !== 'test'),
      {
        id: 'test',
        fireAtMs,
        payload: {
          id: 'test',
          source: 'wake',
          scheduledTime: getTimeHHMM(new Date(fireAtMs)),
          title: 'Test budzika',
          description: 'Jeśli to słyszysz, budzik działa.',
          durationMinutes: 1,
          wakeSound: 'youtube_default',
        },
      },
    ]);
  };

  // Main scheduler loop (runs every second + catches up 1 minute if browser tab was throttled)
  const checkSchedules = useCallback(() => {
    const currentNow = new Date();
    setNow(currentNow);

    const currentState = stateRef.current;
    const dateKey = getDateKey(currentNow);
    const weekday = getIsoWeekday(currentNow);
    const hhmm = getTimeHHMM(currentNow);

    const hasStaleOrMissing =
      currentState.waterReminder.cupsDate !== dateKey ||
      currentState.randomSlots.some((s) => s.date !== dateKey) ||
      currentState.randomRules.some(
        (r) =>
          r.enabled &&
          r.days.includes(weekday) &&
          !currentState.randomSlots.some((s) => s.date === dateKey && s.ruleId === r.id)
      );
    if (hasStaleOrMissing) {
      setState((prev) => ensureTodaySlots(prev, currentNow));
    }

    // Check water reminder (single quiet beep every 30 or 60 min inside daytime window)
    const water = currentState.waterReminder;
    if (
      water.enabled &&
      isTimeWithinWindow(hhmm, water.startTime, water.endTime) &&
      currentNow.getMinutes() % water.intervalMinutes === 0
    ) {
      const waterKey = `${dateKey}|water|${hhmm}`;
      if (!currentState.lastTriggeredKeys.includes(waterKey)) {
        setState((prev) => ({
          ...prev,
          lastTriggeredKeys: [...prev.lastTriggeredKeys, waterKey],
        }));
        if (!isNativeApp) playWaterBeep(currentState.settings.volume);
        setShowWaterToast(true);
        void showSystemNotification('Rytm · Picie wody', 'Czas na łyk wody.', waterKey);
      }
    }

    if (activeAlarmRef.current) return;

    // 1. Check snoozed items (still honoring random daytime window safety!)
    const dueSnooze = snoozedRef.current.find((item) => currentNow.getTime() >= item.fireAtMs);
    if (dueSnooze) {
      setSnoozed((prev) => prev.filter((item) => item.id !== dueSnooze.id));
      if (dueSnooze.payload.source === 'random' && dueSnooze.payload.ruleId) {
        const rule = currentState.randomRules.find((r) => r.id === dueSnooze.payload.ruleId);
        if (rule && (!rule.enabled || !isTimeWithinWindow(hhmm, rule.startTime, rule.endTime))) {
          return;
        }
      }
      triggerAlarm({...dueSnooze.payload, scheduledTime: hhmm, isSnoozed: true});
      return;
    }

    // 2. Check enabled wake-up alarms
    for (const wake of currentState.wakeAlarms) {
      if (!wake.enabled || !wake.days.includes(weekday)) continue;
      if (!isDueWithinCatchup(wake.time, currentNow)) continue;
      const triggerKey = `${dateKey}|wake|${wake.id}|${wake.time}`;
      if (currentState.lastTriggeredKeys.includes(triggerKey)) continue;

      setState((prev) => ({
        ...prev,
        lastTriggeredKeys: [...prev.lastTriggeredKeys, triggerKey],
      }));
      const quote = wake.showQuote ? pickRandomQuote(quotesRef.current) : undefined;
      if (quote) setCurrentQuote(quote);
      const songUrl =
        wake.sound === 'youtube_default'
          ? currentState.settings.defaultWakeSongUrl || DEFAULT_WAKE_SONG_URL
          : wake.sound === 'youtube_custom'
            ? wake.customSongUrl || currentState.settings.customWakeSongUrl
            : undefined;
      triggerAlarm({
        id: wake.id,
        source: 'wake',
        scheduledTime: wake.time,
        title: wake.label,
        description: '',
        durationMinutes: 1,
        wakeSound: wake.sound,
        youtubeUrl: songUrl,
        quote,
      });
      return;
    }

    // 3. Check enabled manual alarms
    const todayManualStatuses = currentState.manualStatusByDate[dateKey] || {};
    for (const alarm of currentState.manualAlarms) {
      if (!alarm.enabled || !alarm.days.includes(weekday)) continue;
      if (!isDueWithinCatchup(alarm.time, currentNow)) continue;
      if (todayManualStatuses[alarm.id] === 'done') continue;
      const triggerKey = `${dateKey}|manual|${alarm.id}|${alarm.time}`;
      if (currentState.lastTriggeredKeys.includes(triggerKey)) continue;

      setState((prev) => ({
        ...prev,
        lastTriggeredKeys: [...prev.lastTriggeredKeys, triggerKey],
      }));
      triggerAlarm({
        id: alarm.id,
        source: 'manual',
        scheduledTime: alarm.time,
        title: alarm.title,
        description: alarm.description,
        durationMinutes: alarm.durationMinutes,
        sound: alarm.sound,
        exerciseId: alarm.exerciseId,
      });
      return;
    }

    // 4. Check enabled random slots WITH HARD daytime window check + sound-only mode
    for (const slot of currentState.randomSlots) {
      if (slot.date !== dateKey || slot.status !== 'pending') continue;
      if (!isDueWithinCatchup(slot.time, currentNow)) continue;
      const rule = currentState.randomRules.find((r) => r.id === slot.ruleId);
      if (!rule || !rule.enabled || !rule.days.includes(weekday)) continue;
      if (!isTimeWithinWindow(hhmm, rule.startTime, rule.endTime)) continue;

      const triggerKey = `${dateKey}|random|${slot.id}|${slot.time}`;
      if (currentState.lastTriggeredKeys.includes(triggerKey)) continue;

      setState((prev) => ({
        ...prev,
        lastTriggeredKeys: [...prev.lastTriggeredKeys, triggerKey],
        randomSlots:
          rule.alertMode === 'sound_only'
            ? prev.randomSlots.map((s) => (s.id === slot.id ? {...s, status: 'done'} : s))
            : prev.randomSlots,
      }));

      if (rule.alertMode === 'sound_only') {
        if (!isNativeApp) playChime(slot.sound, currentState.settings.volume);
        if (
          currentState.settings.vibration &&
          typeof navigator !== 'undefined' &&
          'vibrate' in navigator
        ) {
          try {
            navigator.vibrate([120, 120, 120]);
          } catch {
            // Ignore
          }
        }
        void showSystemNotification(
          `Rytm · ${slot.time}`,
          `${slot.title} (tylko dźwięk)`,
          triggerKey
        );
        setSoundOnlyNotice(`Ciche przypomnienie: ${slot.title}`);
        window.setTimeout(() => setSoundOnlyNotice(null), 4500);
        return;
      }

      triggerAlarm({
        id: slot.id,
        source: 'random',
        scheduledTime: slot.time,
        title: slot.title,
        description: slot.description,
        durationMinutes: slot.durationMinutes,
        sound: slot.sound,
        exerciseId: slot.exerciseId,
        slotId: slot.id,
        ruleId: rule.id,
      });
      return;
    }
  }, [triggerAlarm]);

  useEffect(() => {
    const interval = window.setInterval(checkSchedules, 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkSchedules();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [checkSchedules]);

  const todayKey = getDateKey(now);

  // "Plan na dziś" strictly displays manual alarms / exercises only (NO random plans here)
  const timeline = useMemo(
    () => buildTodayManualTimeline(now, state.manualAlarms, state.manualStatusByDate),
    [now, state.manualAlarms, state.manualStatusByDate]
  );

  const completedTodayCount = useMemo(
    () => state.history.filter((h) => h.date === todayKey).length,
    [state.history, todayKey]
  );

  const streakDays = useMemo(() => {
    const uniqueDates = new Set(state.history.map((h) => h.date));
    let streak = 0;
    const cursor = new Date(now);
    if (!uniqueDates.has(getDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (uniqueDates.has(getDateKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }, [state.history, now]);

  const activeSnoozeTime = useMemo(() => {
    if (snoozed.length === 0) return null;
    const earliest = [...snoozed].sort((a, b) => a.fireAtMs - b.fireAtMs)[0];
    return getTimeHHMM(new Date(earliest.fireAtMs));
  }, [snoozed]);

  const recordCompletion = useCallback(
    (payload: {
      title: string;
      durationMinutes: number;
      source: 'manual' | 'random' | 'library' | 'wake';
      category: CompletionLog['category'];
      alarmId?: string;
      slotId?: string;
    }) => {
      const stamp = new Date();
      const dateKey = getDateKey(stamp);
      const timeLabel = getTimeHHMM(stamp);

      const log: CompletionLog = {
        id: createId('log'),
        date: dateKey,
        completedAt: stamp.toISOString(),
        timeLabel,
        title: payload.title,
        source: payload.source,
        durationMinutes: payload.durationMinutes,
        category: payload.category,
      };

      setState((prev) => {
        let nextManualStatus = prev.manualStatusByDate;
        if (payload.alarmId) {
          nextManualStatus = {
            ...prev.manualStatusByDate,
            [dateKey]: {
              ...(prev.manualStatusByDate[dateKey] || {}),
              [payload.alarmId]: 'done',
            },
          };
        }
        let nextRandomSlots = prev.randomSlots;
        if (payload.slotId) {
          nextRandomSlots = prev.randomSlots.map((slot) =>
            slot.id === payload.slotId ? {...slot, status: 'done'} : slot
          );
        }
        return {
          ...prev,
          manualStatusByDate: nextManualStatus,
          randomSlots: nextRandomSlots,
          history: [log, ...prev.history].slice(0, 200),
        };
      });
    },
    []
  );

  const handleStartFromAlarm = () => {
    if (!activeAlarm) return;
    stopAlarmLoop();
    const linked = activeAlarm.exerciseId
      ? state.exercises.find((e) => e.id === activeAlarm.exerciseId)
      : undefined;

    setGuidedExercise({
      title: activeAlarm.title,
      instructions:
        activeAlarm.description ||
        linked?.personalNote?.trim() ||
        linked?.instructions ||
        'Zatrzymaj się na chwilę i skup spokojnie na swoim oddechu.',
      durationMinutes: activeAlarm.durationMinutes,
      category: linked?.category || 'uwaznosc',
      isBreathing: linked?.isBreathing,
      breathPattern: linked?.breathPattern,
      source: activeAlarm.source === 'test' || activeAlarm.source === 'wake' ? 'library' : activeAlarm.source,
      alarmId: activeAlarm.source === 'manual' ? activeAlarm.id : undefined,
      slotId: activeAlarm.slotId,
    });
    setActiveAlarm(null);
  };

  const handleSnoozeAlarm = () => {
    if (!activeAlarm) return;
    stopAlarmLoop();
    const fireAtMs = Date.now() + state.settings.snoozeMinutes * 60 * 1000;
    setSnoozed((prev) => [
      ...prev,
      {
        id: createId('snooze'),
        fireAtMs,
        payload: activeAlarm,
      },
    ]);
    setActiveAlarm(null);
  };

  const handleDismissAlarm = () => {
    if (!activeAlarm) return;
    stopAlarmLoop();
    const dateKey = getDateKey(new Date());
    if (activeAlarm.source === 'random' && activeAlarm.slotId) {
      setState((prev) => ({
        ...prev,
        randomSlots: prev.randomSlots.map((slot) =>
          slot.id === activeAlarm.slotId && slot.status === 'pending'
            ? {...slot, status: 'skipped'}
            : slot
        ),
      }));
    } else if (activeAlarm.source === 'manual') {
      setState((prev) => ({
        ...prev,
        manualStatusByDate: {
          ...prev.manualStatusByDate,
          [dateKey]: {
            ...(prev.manualStatusByDate[dateKey] || {}),
            [activeAlarm.id]: 'skipped',
          },
        },
      }));
    } else if (activeAlarm.source === 'wake') {
      recordCompletion({
        title: activeAlarm.title,
        durationMinutes: 1,
        source: 'wake',
        category: 'uwaznosc',
      });
    }
    setActiveAlarm(null);
  };

  const handleTestAlarm = () => {
    const sample = state.exercises.find((e) => e.id === 'ex-inner-smile') || state.exercises[0];
    triggerAlarm({
      id: createId('test'),
      source: 'test',
      scheduledTime: getTimeHHMM(new Date()),
      title: sample ? sample.title : 'Wewnętrzny uśmiech',
      description: sample
        ? sample.personalNote?.trim() || sample.instructions
        : 'To jest podgląd ekranu i cichego dźwięku alarmu Rytm.',
      durationMinutes: sample ? sample.durationMinutes : 2,
      sound: sample?.id === 'ex-inner-smile' ? 'laugh_haha' : state.settings.defaultSound,
      exerciseId: sample?.id,
    });
  };

  const handlePreviewWakeAlarm = (alarm?: WakeAlarm) => {
    const target = alarm || state.wakeAlarms[0];
    const sound = target?.sound || 'youtube_default';
    const quote =
      !target || target.showQuote ? pickRandomQuote(quotesRef.current, currentQuote) : undefined;
    if (quote) setCurrentQuote(quote);
    const youtubeUrl =
      sound === 'youtube_default'
        ? state.settings.defaultWakeSongUrl || DEFAULT_WAKE_SONG_URL
        : sound === 'youtube_custom'
          ? target?.customSongUrl || state.settings.customWakeSongUrl
          : undefined;
    triggerAlarm({
      id: createId('wake-test'),
      source: 'wake',
      scheduledTime: target?.time || getTimeHHMM(new Date()),
      title: target?.label || 'Poranna pobudka',
      description: '',
      durationMinutes: 1,
      wakeSound: sound,
      youtubeUrl,
      quote,
    });
  };

  const handleUpdateWaterReminder = (patch: Partial<WaterReminderSettings>) => {
    setState((prev) => ({
      ...prev,
      waterReminder: {
        ...prev.waterReminder,
        ...patch,
      },
    }));
  };

  const handleDrinkWater = () => {
    const dateKey = getDateKey(new Date());
    setState((prev) => ({
      ...prev,
      waterReminder: {
        ...prev.waterReminder,
        cupsDate: dateKey,
        cupsToday: prev.waterReminder.cupsDate === dateKey ? prev.waterReminder.cupsToday + 1 : 1,
      },
    }));
    setShowWaterToast(false);
  };

  const handleQuickAddCustom = ({
    time,
    title,
    description,
  }: {
    time: string;
    title: string;
    description: string;
  }) => {
    const alarm: ManualAlarm = {
      id: createId('alarm'),
      time,
      title,
      description,
      durationMinutes: 2,
      days: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      sound: state.settings.defaultSound,
    };
    setState((prev) => ({
      ...prev,
      manualAlarms: [...prev.manualAlarms, alarm],
    }));
  };

  const handleStartTimelineEntry = (entry: TimelineEntry) => {
    const linked = entry.exerciseId
      ? state.exercises.find((e) => e.id === entry.exerciseId)
      : undefined;
    setGuidedExercise({
      title: entry.title,
      instructions:
        entry.description ||
        linked?.personalNote?.trim() ||
        linked?.instructions ||
        'Wykonaj ćwiczenie spokojnie i uważnie.',
      durationMinutes: entry.durationMinutes,
      category: linked?.category || 'uwaznosc',
      isBreathing: linked?.isBreathing,
      breathPattern: linked?.breathPattern,
      source: 'manual',
      alarmId: entry.alarmId,
    });
  };

  const handleMarkEntryDone = (entry: TimelineEntry) => {
    const linked = entry.exerciseId
      ? state.exercises.find((e) => e.id === entry.exerciseId)
      : undefined;
    recordCompletion({
      title: entry.title,
      durationMinutes: entry.durationMinutes,
      source: 'manual',
      category: linked?.category || 'uwaznosc',
      alarmId: entry.alarmId,
    });
  };

  const handleStartLibraryExercise = (ex: Exercise) => {
    setGuidedExercise({
      title: ex.title,
      instructions: ex.personalNote?.trim() || ex.instructions,
      durationMinutes: ex.durationMinutes,
      category: ex.category,
      isBreathing: ex.isBreathing,
      breathPattern: ex.breathPattern,
      source: 'library',
    });
  };

  const handleStartRandomSlot = (slot: RandomSlot) => {
    const linked = state.exercises.find((e) => e.id === slot.exerciseId);
    setGuidedExercise({
      title: slot.title,
      instructions: slot.description,
      durationMinutes: slot.durationMinutes,
      category: linked?.category || 'uwaznosc',
      isBreathing: linked?.isBreathing,
      breathPattern: linked?.breathPattern,
      source: 'random',
      slotId: slot.id,
    });
  };

  const handleSaveManualAlarm = (alarm: ManualAlarm) => {
    setState((prev) => {
      const exists = prev.manualAlarms.some((a) => a.id === alarm.id);
      return {
        ...prev,
        manualAlarms: exists
          ? prev.manualAlarms.map((a) => (a.id === alarm.id ? alarm : a))
          : [...prev.manualAlarms, alarm],
      };
    });
    setEditingAlarm(null);
    setPrefillExercise(undefined);
  };

  const handleDeleteManualAlarm = (id: string) => {
    setState((prev) => ({
      ...prev,
      manualAlarms: prev.manualAlarms.filter((a) => a.id !== id),
    }));
    setEditingAlarm(null);
    setPrefillExercise(undefined);
  };

  const handleToggleManualAlarm = (id: string) => {
    setState((prev) => ({
      ...prev,
      manualAlarms: prev.manualAlarms.map((a) =>
        a.id === id ? {...a, enabled: !a.enabled} : a
      ),
    }));
  };

  const handleSaveWakeAlarm = (alarm: WakeAlarm) => {
    setState((prev) => {
      const exists = prev.wakeAlarms.some((a) => a.id === alarm.id);
      return {
        ...prev,
        wakeAlarms: exists
          ? prev.wakeAlarms.map((a) => (a.id === alarm.id ? alarm : a))
          : [...prev.wakeAlarms, alarm],
      };
    });
    setEditingWakeAlarm(null);
  };

  const handleDeleteWakeAlarm = (id: string) => {
    setState((prev) => ({
      ...prev,
      wakeAlarms: prev.wakeAlarms.filter((a) => a.id !== id),
    }));
    setEditingWakeAlarm(null);
  };

  const handleToggleWakeAlarm = (id: string) => {
    setState((prev) => ({
      ...prev,
      wakeAlarms: prev.wakeAlarms.map((a) => (a.id === id ? {...a, enabled: !a.enabled} : a)),
    }));
  };

  const rerollRules = useCallback((ruleIds?: string[]) => {
    const currentDate = new Date();
    const dateKey = getDateKey(currentDate);
    const weekday = getIsoWeekday(currentDate);

    setState((prev) => {
      const targetRules = ruleIds
        ? prev.randomRules.filter((r) => ruleIds.includes(r.id))
        : prev.randomRules.filter((r) => r.enabled);

      const untouchedSlots = prev.randomSlots.filter(
        (s) => s.date === dateKey && !targetRules.some((r) => r.id === s.ruleId)
      );

      let regenerated: RandomSlot[] = [];
      for (const rule of targetRules) {
        const doneForRule = prev.randomSlots.filter(
          (s) => s.date === dateKey && s.ruleId === rule.id && s.status === 'done'
        );
        const created = generateRandomSlotsForRule(
          rule,
          prev.exercises,
          dateKey,
          weekday,
          doneForRule
        );
        regenerated = [...regenerated, ...created];
      }

      return {
        ...prev,
        randomSlots: [...untouchedSlots, ...regenerated],
      };
    });
  }, []);

  const handleSaveRandomRule = (rule: RandomRule) => {
    const currentDate = new Date();
    const dateKey = getDateKey(currentDate);
    const weekday = getIsoWeekday(currentDate);

    setState((prev) => {
      const exists = prev.randomRules.some((r) => r.id === rule.id);
      const nextRules = exists
        ? prev.randomRules.map((r) => (r.id === rule.id ? rule : r))
        : [...prev.randomRules, rule];

      const otherSlots = prev.randomSlots.filter(
        (s) => s.date === dateKey && s.ruleId !== rule.id
      );
      const doneForRule = prev.randomSlots.filter(
        (s) => s.date === dateKey && s.ruleId === rule.id && s.status === 'done'
      );
      const freshSlots = generateRandomSlotsForRule(
        rule,
        prev.exercises,
        dateKey,
        weekday,
        doneForRule
      );

      return {
        ...prev,
        randomRules: nextRules,
        randomSlots: [...otherSlots, ...freshSlots],
      };
    });
    setEditingRule(null);
  };

  const handleDeleteRandomRule = (id: string) => {
    setState((prev) => ({
      ...prev,
      randomRules: prev.randomRules.filter((r) => r.id !== id),
      randomSlots: prev.randomSlots.filter((s) => s.ruleId !== id),
    }));
    setEditingRule(null);
  };

  const handleToggleRandomRule = (id: string) => {
    const currentDate = new Date();
    const dateKey = getDateKey(currentDate);
    const weekday = getIsoWeekday(currentDate);

    setState((prev) => {
      const nextRules = prev.randomRules.map((r) =>
        r.id === id ? {...r, enabled: !r.enabled} : r
      );
      const toggled = nextRules.find((r) => r.id === id);
      const otherSlots = prev.randomSlots.filter(
        (s) => s.date === dateKey && s.ruleId !== id
      );
      if (!toggled || !toggled.enabled) {
        return {
          ...prev,
          randomRules: nextRules,
          randomSlots: otherSlots,
        };
      }
      const freshSlots = generateRandomSlotsForRule(
        toggled,
        prev.exercises,
        dateKey,
        weekday,
        []
      );
      return {
        ...prev,
        randomRules: nextRules,
        randomSlots: [...otherSlots, ...freshSlots],
      };
    });
  };

  const handleSaveExercise = (exercise: Exercise) => {
    setState((prev) => {
      const exists = prev.exercises.some((e) => e.id === exercise.id);
      return {
        ...prev,
        exercises: exists
          ? prev.exercises.map((e) => (e.id === exercise.id ? exercise : e))
          : [...prev.exercises, exercise],
      };
    });
    setEditingExercise(null);
  };

  const handleDeleteExercise = (id: string) => {
    setState((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((e) => e.id !== id),
    }));
    setEditingExercise(null);
  };

  const handleToggleExerciseRandom = (id: string) => {
    setState((prev) => ({
      ...prev,
      exercises: prev.exercises.map((e) =>
        e.id === id ? {...e, includeInRandom: !e.includeInRandom} : e
      ),
    }));
  };

  useEffect(() => {
    setSoundLevels(state.settings.soundLevels);
  }, [state.settings.soundLevels]);

  const handleSoundLevel = (id: string, level: number) => {
    setState((prev) => ({
      ...prev,
      settings: {...prev.settings, soundLevels: {...prev.settings.soundLevels, [id]: level}},
    }));
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {...prev.settings, ...patch},
    }));
  };

  const handleRequestNotifications = async (): Promise<NotificationPermission | 'unsupported'> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    const perm = await Notification.requestPermission();
    handleUpdateSettings({browserNotifications: perm === 'granted'});
    return perm;
  };

  const handleExportIcs = () => {
    const ok = downloadAlarmsIcs(state.wakeAlarms, state.manualAlarms);
    setSoundOnlyNotice(
      ok
        ? 'Pobrano plik rytm-alarmy.ics — otwórz go, aby dodać alarmy do kalendarza telefonu.'
        : 'Włącz najpierw przynajmniej jeden budzik lub alarm ręczny.'
    );
    window.setTimeout(() => setSoundOnlyNotice(null), 5000);
  };

  const handleExportJson = () => {
    const content = exportStateAsJson(state);
    if (isNativeApp) {
      void saveNativeBackup(`rytm-kopia-${getDateKey(new Date())}.json`, content).then(
        () => setSoundOnlyNotice('Kopia zapisana w folderze „Pobrane”.'),
        () => setSoundOnlyNotice('Nie udało się zapisać kopii.')
      );
      window.setTimeout(() => setSoundOnlyNotice(null), 5000);
      return;
    }
    const blob = new Blob([content], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rytm-kopia-${getDateKey(new Date())}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (raw: string): boolean => {
    const parsed = parseImportedState(raw);
    if (!parsed) return false;
    setState(ensureTodaySlots(parsed, new Date()));
    return true;
  };

  const handleResetDefaults = () => {
    setState(ensureTodaySlots(createInitialState(), new Date()));
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#3a3a3a] transition-colors dark:bg-[#0a1320] dark:text-[#e8eef6]">
      <OfflineIndicator />

      <header className="sticky top-0 z-30 border-b border-[#e5e5e5] bg-white/95 backdrop-blur-md pt-safe dark:border-[#1c2d45] dark:bg-[#0a1320]/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:h-16">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-[#0c3f80] dark:text-[#6ec1e4]"
          >
            Rytm
          </button>

          <nav className="hidden items-center gap-5 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
                    active
                      ? 'border-[#0c3f80] text-[#0c3f80] dark:border-[#6ec1e4] dark:text-[#e8eef6]'
                      : 'border-transparent text-[#4b4f58] hover:text-[#0c3f80] dark:text-[#9cb1ca] dark:hover:text-[#e8eef6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="md:hidden">
              <PWAInstallButton variant="compact" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'wake') {
                  setEditingWakeAlarm('new');
                } else {
                  setPrefillExercise(undefined);
                  setEditingAlarm('new');
                }
              }}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#0c3f80] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#00337f] active:scale-[0.98] dark:bg-[#6ec1e4] dark:text-[#0a1320] dark:hover:bg-[#8cd0ec]"
            >
              <Plus className="h-4 w-4" />
              {activeTab === 'wake' ? 'Nowy budzik' : 'Nowy alarm'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 md:pb-12 md:pt-8">
        {activeTab === 'today' && (
          <TodayView
            now={now}
            timeline={timeline}
            completedTodayCount={completedTodayCount}
            streakDays={streakDays}
            activeSnoozeTime={activeSnoozeTime}
            waterReminder={state.waterReminder}
            volume={state.settings.volume}
            onUpdateWaterReminder={handleUpdateWaterReminder}
            onDrinkWater={handleDrinkWater}
            onAddManual={() => {
              setPrefillExercise(undefined);
              setEditingAlarm('new');
            }}
            onQuickAddCustom={handleQuickAddCustom}
            onTestAlarm={handleTestAlarm}
            onStartEntry={handleStartTimelineEntry}
            onMarkEntryDone={handleMarkEntryDone}
            onOpenIntro={() => setShowIntro(true)}
          />
        )}

        {activeTab === 'wake' && isNativeApp && (
          <div className="mb-6">
            <NativeAlarmCard onTest={handleTestInOneMinute} />
          </div>
        )}

        {activeTab === 'wake' && (
          <WakeAlarmView
            now={now}
            wakeAlarms={state.wakeAlarms}
            defaultSongUrl={state.settings.defaultWakeSongUrl || DEFAULT_WAKE_SONG_URL}
            customSongUrl={state.settings.customWakeSongUrl || ''}
            volume={state.settings.volume}
            soundLevels={state.settings.soundLevels || {}}
            onSoundLevel={handleSoundLevel}
            currentQuote={currentQuote}
            wakeLockSupported={isWakeLockSupported()}
            wakeLockActive={wakeLockActive}
            onToggleWakeLock={handleToggleWakeLock}
            onExportIcs={handleExportIcs}
            onNextQuote={handleNextQuote}
            onUpdateCustomSongUrl={(url) => handleUpdateSettings({customWakeSongUrl: url})}
            onAddAlarm={() => setEditingWakeAlarm('new')}
            onEditAlarm={(alarm) => setEditingWakeAlarm(alarm)}
            onToggleAlarm={handleToggleWakeAlarm}
            onPreviewAlarm={handlePreviewWakeAlarm}
          />
        )}

        {activeTab === 'manual' && (
          <ManualAlarmsView
            alarms={state.manualAlarms}
            onAdd={() => {
              setPrefillExercise(undefined);
              setEditingAlarm('new');
            }}
            onEdit={(alarm) => {
              setPrefillExercise(undefined);
              setEditingAlarm(alarm);
            }}
            onToggle={handleToggleManualAlarm}
            onRingNow={(alarm) =>
              triggerAlarm({
                id: alarm.id,
                source: 'test',
                scheduledTime: alarm.time,
                title: alarm.title,
                description: alarm.description,
                durationMinutes: alarm.durationMinutes,
                sound: alarm.sound,
                exerciseId: alarm.exerciseId,
              })
            }
          />
        )}

        {activeTab === 'random' && (
          <RandomRulesView
            rules={state.randomRules}
            slots={state.randomSlots}
            exercises={state.exercises}
            onAddRule={() => setEditingRule('new')}
            onEditRule={(rule) => setEditingRule(rule)}
            onToggleRule={handleToggleRandomRule}
            onRerollAll={() => rerollRules()}
            onRerollRule={(ruleId) => rerollRules([ruleId])}
            onStartSlot={handleStartRandomSlot}
          />
        )}

        {activeTab === 'library' && (
          <ExerciseLibraryView
            exercises={state.exercises}
            onAdd={() => setEditingExercise('new')}
            onEdit={(exercise) => setEditingExercise(exercise)}
            onStart={handleStartLibraryExercise}
            onSchedule={(exercise) => {
              setPrefillExercise(exercise);
              setEditingAlarm('new');
            }}
            onToggleRandom={handleToggleExerciseRandom}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsHistoryView
            settings={state.settings}
            waterReminder={state.waterReminder}
            history={state.history}
            onUpdateSettings={handleUpdateSettings}
            onSoundLevel={handleSoundLevel}
            onUpdateWaterReminder={handleUpdateWaterReminder}
            onRequestNotifications={handleRequestNotifications}
            onBuildBackupJson={() => exportStateAsJson(state)}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onResetDefaults={handleResetDefaults}
            onOpenIntro={() => setShowIntro(true)}
          />
        )}
      </main>

      <nav
        aria-label="Nawigacja mobilna"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#e5e5e5] bg-white/95 backdrop-blur-md pb-safe dark:border-[#1c2d45] dark:bg-[#0d1828]/95 md:hidden"
      >
        <div className="grid h-16 grid-cols-6 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[#0c3f80] dark:text-[#6ec1e4]'
                    : 'text-[#4b4f58] dark:text-[#9cb1ca]'
                }`}
              >
                <Icon className="h-[20px] w-[20px]" strokeWidth={active ? 2.2 : 1.8} />
                <span className="text-[10px] font-medium leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {soundOnlyNotice && (
        <div
          role="status"
          className="animate-fade-up fixed bottom-20 left-4 right-4 z-40 mx-auto max-w-md rounded-2xl border border-[#0c3f80]/20 bg-white px-4 py-3 text-xs font-medium text-[#0c3f80] shadow-lg dark:border-[#6ec1e4]/35 dark:bg-[#101c2d] dark:text-[#e8eef6] md:bottom-6"
        >
          {soundOnlyNotice}
        </div>
      )}

      {showWaterToast && (
        <WaterToast
          cupsToday={state.waterReminder.cupsToday}
          onDrink={handleDrinkWater}
          onDismiss={() => setShowWaterToast(false)}
        />
      )}

      {activeAlarm && (
        <AlarmModal
          alarm={activeAlarm}
          snoozeMinutes={state.settings.snoozeMinutes}
          onStartExercise={handleStartFromAlarm}
          onSnooze={handleSnoozeAlarm}
          onDismiss={handleDismissAlarm}
          onNextQuote={handleNextQuote}
        />
      )}

      {guidedExercise && (
        <GuidedExerciseModal
          exercise={guidedExercise}
          volume={state.settings.volume}
          onComplete={() => {
            recordCompletion({
              title: guidedExercise.title,
              durationMinutes: guidedExercise.durationMinutes,
              source: guidedExercise.source,
              category: guidedExercise.category,
              alarmId: guidedExercise.alarmId,
              slotId: guidedExercise.slotId,
            });
            setGuidedExercise(null);
          }}
          onClose={() => setGuidedExercise(null)}
        />
      )}

      {editingAlarm && (
        <ManualAlarmModal
          existing={editingAlarm === 'new' ? undefined : editingAlarm}
          prefillExercise={prefillExercise}
          exercises={state.exercises}
          defaultSound={state.settings.defaultSound}
          volume={state.settings.volume}
          onSave={handleSaveManualAlarm}
          onDelete={handleDeleteManualAlarm}
          onClose={() => {
            setEditingAlarm(null);
            setPrefillExercise(undefined);
          }}
        />
      )}

      {editingWakeAlarm && (
        <WakeAlarmModal
          existing={editingWakeAlarm === 'new' ? undefined : editingWakeAlarm}
          defaultSongUrl={state.settings.defaultWakeSongUrl || DEFAULT_WAKE_SONG_URL}
          defaultCustomSongUrl={state.settings.customWakeSongUrl || ''}
          volume={state.settings.volume}
          onSave={handleSaveWakeAlarm}
          onDelete={handleDeleteWakeAlarm}
          onClose={() => setEditingWakeAlarm(null)}
        />
      )}

      {editingRule && (
        <RandomRuleModal
          existing={editingRule === 'new' ? undefined : editingRule}
          exercises={state.exercises}
          defaultSound={state.settings.defaultSound}
          volume={state.settings.volume}
          onSave={handleSaveRandomRule}
          onDelete={handleDeleteRandomRule}
          onClose={() => setEditingRule(null)}
        />
      )}

      {editingExercise && (
        <ExerciseModal
          existing={editingExercise === 'new' ? undefined : editingExercise}
          onSave={handleSaveExercise}
          onDelete={handleDeleteExercise}
          onClose={() => setEditingExercise(null)}
        />
      )}

      {showIntro && (
        <IntroVideoModal
          defaultVolume={state.settings.volume}
          onClose={(dontShowAgain) => {
            try {
              if (dontShowAgain) {
                window.localStorage.setItem('rytm_intro_seen_v1', 'true');
              } else {
                window.localStorage.removeItem('rytm_intro_seen_v1');
              }
            } catch {
              // Ignore storage errors
            }
            setShowIntro(false);
          }}
        />
      )}
    </div>
  );
}
