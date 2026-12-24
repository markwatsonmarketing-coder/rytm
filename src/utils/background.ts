import {Capacitor} from '@capacitor/core';
import {IsoWeekday, ManualAlarm, WakeAlarm} from '../types';

const ICS_DAY_MAP: Record<IsoWeekday, string> = {
  1: 'MO',
  2: 'TU',
  3: 'WE',
  4: 'TH',
  5: 'FR',
  6: 'SA',
  7: 'SU',
};

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsDateTime(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function nextOccurrenceDate(timeHHMM: string, days: IsoWeekday[]): Date {
  const [hStr, mStr] = timeHHMM.split(':');
  const h = Number(hStr) || 7;
  const m = Number(mStr) || 0;
  const base = new Date();
  for (let offset = 0; offset < 8; offset++) {
    const candidate = new Date(base);
    candidate.setDate(base.getDate() + offset);
    candidate.setHours(h, m, 0, 0);
    const jsDay = candidate.getDay();
    const isoDay = (jsDay === 0 ? 7 : jsDay) as IsoWeekday;
    if (days.includes(isoDay) && candidate.getTime() > Date.now() - 60_000) {
      return candidate;
    }
  }
  const fallback = new Date(base);
  fallback.setDate(base.getDate() + 1);
  fallback.setHours(h, m, 0, 0);
  return fallback;
}

/**
 * Generates an RFC 5545 .ics calendar file containing enabled wake-up alarms and manual alarms.
 * Importing it into the phone's built-in calendar lets the OS fire alarms even when the app is closed.
 */
export function buildAlarmsIcs(wakeAlarms: WakeAlarm[], manualAlarms: ManualAlarm[]): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Rytm//Cwiczenia mentalne//PL',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const dtStamp = formatIcsDateTime(new Date()) + 'Z';

  for (const wake of wakeAlarms.filter((a) => a.enabled)) {
    const start = nextOccurrenceDate(wake.time, wake.days);
    const end = new Date(start.getTime() + 10 * 60_000);
    const byDay = wake.days.map((d) => ICS_DAY_MAP[d]).join(',');
    lines.push(
      'BEGIN:VEVENT',
      `UID:rytm-wake-${wake.id}@rytm.app`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${formatIcsDateTime(start)}`,
      `DTEND:${formatIcsDateTime(end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
      `SUMMARY:${escapeIcsText(`Budzik: ${wake.label}`)}`,
      `DESCRIPTION:${escapeIcsText('Poranny budzik z aplikacji Rytm.')}`,
      'BEGIN:VALARM',
      'TRIGGER:PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(wake.label)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  for (const alarm of manualAlarms.filter((a) => a.enabled)) {
    const start = nextOccurrenceDate(alarm.time, alarm.days);
    const end = new Date(start.getTime() + Math.max(2, alarm.durationMinutes) * 60_000);
    const byDay = alarm.days.map((d) => ICS_DAY_MAP[d]).join(',');
    lines.push(
      'BEGIN:VEVENT',
      `UID:rytm-manual-${alarm.id}@rytm.app`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${formatIcsDateTime(start)}`,
      `DTEND:${formatIcsDateTime(end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
      `SUMMARY:${escapeIcsText(alarm.title)}`,
      `DESCRIPTION:${escapeIcsText(alarm.description || 'Ćwiczenie mentalne z aplikacji Rytm.')}`,
      'BEGIN:VALARM',
      'TRIGGER:PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(alarm.title)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadAlarmsIcs(wakeAlarms: WakeAlarm[], manualAlarms: ManualAlarm[]): boolean {
  const count =
    wakeAlarms.filter((a) => a.enabled).length + manualAlarms.filter((a) => a.enabled).length;
  if (count === 0) return false;
  const content = buildAlarmsIcs(wakeAlarms, manualAlarms);
  const blob = new Blob([content], {type: 'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'rytm-alarmy.ics';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}

/**
 * Fires a system notification via active Service Worker when available (better mobile background handling).
 */
export async function showSystemNotification(
  title: string,
  body: string,
  tag: string
): Promise<void> {
  // The Android app gets its notifications from the system alarms.
  if (Capacitor.isNativePlatform()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: `${import.meta.env.BASE_URL}pwa-192x192.png`,
          badge: `${import.meta.env.BASE_URL}pwa-192x192.png`,
          tag,
          requireInteraction: true,
        });
        return;
      }
    }
  } catch {
    // Fallback to Notification constructor
  }

  try {
    new Notification(title, {
      body,
      icon: `${import.meta.env.BASE_URL}pwa-192x192.png`,
      tag,
    });
  } catch {
    // Ignore in restricted iframe contexts
  }
}

export function isWakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

export type WakeLockHandle = {
  release: () => Promise<void>;
};

export async function acquireScreenWakeLock(): Promise<WakeLockHandle | null> {
  if (!isWakeLockSupported()) return null;
  try {
    const sentinel = await (
      navigator as unknown as {
        wakeLock: {request: (type: 'screen') => Promise<{release: () => Promise<void>}>};
      }
    ).wakeLock.request('screen');
    return sentinel;
  } catch {
    return null;
  }
}

/**
 * Checks if `targetHHMM` matches `nowHHMM` or happened 1 minute ago (catches throttled background wake-ups).
 */
export function isDueWithinCatchup(targetHHMM: string, now: Date): boolean {
  const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (targetHHMM === nowHHMM) return true;
  const prev = new Date(now.getTime() - 60_000);
  const prevHHMM = `${String(prev.getHours()).padStart(2, '0')}:${String(prev.getMinutes()).padStart(2, '0')}`;
  return targetHHMM === prevHHMM;
}
