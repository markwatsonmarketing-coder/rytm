/**
 * Android app only: hands alarms to the system, so they ring while the app is
 * closed. In the browser every function here does nothing.
 */
import {Capacitor, registerPlugin} from '@capacitor/core';
import {AppState, IsoWeekday, RandomSlot, SnoozedItem, WakeAlarmSoundId} from '../types';
import {loadLocalSong} from './media';
import {generateRandomSlotsForRule, getDateKey, getIsoWeekday} from './scheduler';

export type PermissionName = 'notifications' | 'exact' | 'fullScreen' | 'battery';
export type NativeStatus = Record<PermissionName, boolean>;

interface Entry {
  key: string;
  /** Weekly entry. */
  hour?: number;
  minute?: number;
  days?: IsoWeekday[];
  /** One-off entry (ms since 1970). */
  at?: number;
  title: string;
  body: string;
  wake: boolean;
  sound: string;
  volume?: number;
  vibrate?: boolean;
}

const plugin = registerPlugin<{
  sync(options: {alarms: Entry[]}): Promise<void>;
  saveSong(options: {data: string}): Promise<void>;
  stop(): Promise<void>;
  status(): Promise<NativeStatus>;
  openPermission(options: {name: PermissionName}): Promise<void>;
  saveBackup(options: {name: string; content: string}): Promise<void>;
}>('RytmAlarm');

export const isNativeApp = Capacitor.isNativePlatform();

const FUTURE_KEY = 'rytm_native_future_slots_v1';
const DAYS_AHEAD = 14;
const ALL_DAYS: IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];

function readFuture(): RandomSlot[] {
  try {
    return JSON.parse(window.localStorage.getItem(FUTURE_KEY) || '[]') as RandomSlot[];
  } catch {
    return [];
  }
}

/** Slots already promised to the system for this day, so the screen shows the same times. */
export function plannedSlots(ruleId: string, dateKey: string): RandomSlot[] {
  return isNativeApp ? readFuture().filter((s) => s.ruleId === ruleId && s.date === dateKey) : [];
}

/** Random reminders for the coming days, drawn once and remembered. */
function upcomingSlots(state: AppState): RandomSlot[] {
  const stored = readFuture();
  const next: RandomSlot[] = [];
  for (let offset = 1; offset <= DAYS_AHEAD; offset++) {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const dateKey = getDateKey(date);
    const weekday = getIsoWeekday(date);
    for (const rule of state.randomRules) {
      if (!rule.enabled || !rule.days.includes(weekday)) continue;
      const kept = stored.filter(
        (s) =>
          s.ruleId === rule.id &&
          s.date === dateKey &&
          s.time >= rule.startTime &&
          s.time <= rule.endTime
      );
      next.push(
        ...(kept.length
          ? kept
          : generateRandomSlotsForRule(rule, state.exercises, dateKey, weekday, []))
      );
    }
  }
  window.localStorage.setItem(FUTURE_KEY, JSON.stringify(next));
  return next;
}

function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function buildEntries(state: AppState, snoozed: SnoozedItem[]): Entry[] {
  const {settings} = state;
  const vibrate = settings.vibration;
  const reminderSound = (sound?: string) => (sound?.startsWith('laugh_') ? sound : 'notify');
  const wakeSound = (sound?: WakeAlarmSoundId) =>
    sound?.startsWith('youtube_') ? 'song' : 'ringtone';
  const wakeVolume = (sound: string) =>
    Math.min(1, settings.volume * (settings.soundLevels?.[sound] ?? 1));
  const entries: Entry[] = [];

  for (const wake of state.wakeAlarms) {
    if (!wake.enabled) continue;
    const [hour, minute] = wake.time.split(':').map(Number);
    entries.push({
      key: `wake:${wake.id}`,
      hour,
      minute,
      days: wake.days,
      title: wake.label || 'Budzik',
      body: `Budzik ${wake.time}`,
      wake: true,
      sound: wakeSound(wake.sound),
      volume: wakeVolume(wake.sound),
      vibrate,
    });
  }

  for (const alarm of state.manualAlarms) {
    if (!alarm.enabled) continue;
    const [hour, minute] = alarm.time.split(':').map(Number);
    entries.push({
      key: `manual:${alarm.id}`,
      hour,
      minute,
      days: alarm.days,
      title: alarm.title,
      body: alarm.description,
      wake: false,
      sound: reminderSound(alarm.sound),
    });
  }

  const water = state.waterReminder;
  if (water.enabled) {
    for (let t = 0; t < 24 * 60; t += 30) {
      if (t % 60 % water.intervalMinutes !== 0) continue;
      if (t < minutes(water.startTime) || t > minutes(water.endTime)) continue;
      entries.push({
        key: `water:${t}`,
        hour: Math.floor(t / 60),
        minute: t % 60,
        days: ALL_DAYS,
        title: 'Picie wody',
        body: 'Czas na łyk wody.',
        wake: false,
        sound: 'notify',
      });
    }
  }

  const today = state.randomSlots.filter((s) => s.status === 'pending');
  for (const slot of [...today, ...upcomingSlots(state)]) {
    const at = new Date(`${slot.date}T${slot.time}:00`).getTime();
    if (at <= Date.now()) continue;
    entries.push({
      key: `random:${slot.id}`,
      at,
      title: slot.title,
      body: slot.description,
      wake: false,
      sound: reminderSound(slot.sound),
    });
  }

  for (const item of snoozed) {
    const {payload} = item;
    const wake = payload.source === 'wake';
    entries.push({
      key: `snooze:${item.id}`,
      at: item.fireAtMs,
      title: payload.title,
      body: payload.description,
      wake,
      sound: wake ? wakeSound(payload.wakeSound) : reminderSound(payload.sound),
      volume: wake ? wakeVolume(payload.wakeSound || 'youtube_default') : undefined,
      vibrate,
    });
  }

  return entries;
}

export async function syncNativeAlarms(state: AppState, snoozed: SnoozedItem[]): Promise<void> {
  if (!isNativeApp) return;
  await plugin.sync({alarms: buildEntries(state, snoozed)});
}

/** Copies the chosen song out of the browser storage, where the system cannot read it. */
export async function syncNativeSong(): Promise<void> {
  if (!isNativeApp) return;
  const blob = await loadLocalSong();
  if (!blob) {
    await plugin.saveSong({data: ''});
    return;
  }
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  await plugin.saveSong({data});
}

export function stopNativeRinging(): void {
  if (isNativeApp) void plugin.stop();
}

export function getNativeStatus(): Promise<NativeStatus> {
  return plugin.status();
}

export function openNativePermission(name: PermissionName): void {
  void plugin.openPermission({name});
}

export function saveNativeBackup(name: string, content: string): Promise<void> {
  return plugin.saveBackup({name, content});
}
