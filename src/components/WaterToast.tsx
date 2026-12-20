import {Droplets, X} from 'lucide-react';
import React from 'react';

interface WaterToastProps {
  cupsToday: number;
  onDrink: () => void;
  onDismiss: () => void;
}

export const WaterToast: React.FC<WaterToastProps> = ({cupsToday, onDrink, onDismiss}) => {
  return (
    <div
      role="status"
      className="animate-fade-up fixed bottom-20 left-4 right-4 z-40 mx-auto max-w-md rounded-2xl border border-[#0c3f80]/20 bg-white p-4 shadow-lg dark:border-[#6ec1e4]/35 dark:bg-[#101c2d] md:bottom-6 md:left-auto md:right-6 md:w-96"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f0fa] text-[#0c3f80] dark:bg-[#172c47] dark:text-[#6ec1e4]">
          <Droplets className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
            Czas na łyk wody
          </p>
          <p className="mt-0.5 text-xs text-[#4b4f58] dark:text-[#9cb1ca]">
            Dzisiaj wypite: <span className="font-mono tabular-nums">{cupsToday}</span> szkl.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onDrink}
              className="min-h-[36px] rounded-xl bg-[#0c3f80] px-3.5 text-xs font-medium text-white hover:bg-[#00337f] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
            >
              Wypiłem (+1)
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[36px] rounded-xl border border-[#d6dce4] px-3 text-xs font-medium text-[#4b4f58] hover:bg-[#f0f4fa] dark:border-[#243955] dark:text-[#9cb1ca]"
            >
              Później
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Zamknij przypomnienie o wodzie"
          className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg text-[#4b4f58] hover:bg-[#f0f4fa] dark:text-[#9cb1ca]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
