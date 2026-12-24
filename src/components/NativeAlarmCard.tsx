import {Smartphone} from 'lucide-react';
import {useEffect, useState} from 'react';
import {
  getNativeStatus,
  NativeStatus,
  openNativePermission,
  PermissionName,
} from '../utils/nativeAlarms';

const ROWS: {name: PermissionName; label: string; action: string}[] = [
  {name: 'notifications', label: 'Powiadomienia', action: 'Włącz'},
  {name: 'exact', label: 'Budziki o dokładnej godzinie', action: 'Włącz'},
  {name: 'fullScreen', label: 'Alarm na zablokowanym ekranie', action: 'Włącz'},
  {name: 'battery', label: 'Bez oszczędzania baterii dla Rytmu', action: 'Ustawienia'},
];

/** Shown only in the Android app: what the phone still has to allow. */
export function NativeAlarmCard({onTest}: {onTest: () => void}) {
  const [status, setStatus] = useState<NativeStatus | null>(null);

  useEffect(() => {
    const refresh = () => void getNativeStatus().then(setStatus);
    refresh();
    // The settings screens give no callback, so look again from time to time.
    const timer = window.setInterval(refresh, 2000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="rounded-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d]">
      <h2 className="flex items-center gap-2 text-base font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
        <Smartphone className="h-4 w-4" />
        Budzik przy zamkniętej aplikacji
      </h2>
      <p className="mt-1.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
        Zezwól na wszystko poniżej. Na baterii wybierz „Bez ograniczeń”, jeśli telefon ma taką opcję.
      </p>
      <ul className="mt-4 space-y-2 text-xs text-[#3a3a3a] dark:text-[#e8eef6]">
        {ROWS.map((row) => (
          <li key={row.name} className="flex items-center justify-between gap-3">
            <span>{row.label}</span>
            {status?.[row.name] ? (
              <span className="font-semibold text-emerald-600">gotowe</span>
            ) : (
              <button
                type="button"
                onClick={() => openNativePermission(row.name)}
                className="min-h-[36px] rounded-xl bg-[#0c3f80] px-3.5 font-medium text-white dark:bg-[#6ec1e4] dark:text-[#0a1320]"
              >
                {row.action}
              </button>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={onTest}
        className="mt-4 min-h-[42px] rounded-xl border border-[#d6dce4] px-4 text-xs font-medium text-[#0c3f80] dark:border-[#243955] dark:text-[#e8eef6]"
      >
        Zadzwoń za minutę (test)
      </button>
    </section>
  );
}
