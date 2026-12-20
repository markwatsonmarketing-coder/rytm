import {Download, Share, Smartphone, X} from 'lucide-react';
import React, {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({variant = 'compact'}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="rounded-2xl border border-[#e5e5e5] bg-white p-5 dark:border-[#1c2d45] dark:bg-[#101c2d]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f0fa] text-[#0c3f80] dark:bg-[#172c47] dark:text-[#6ec1e4]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
                Aplikacja zainstalowana
              </h3>
              <p className="mt-1 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
                Rytm działa teraz na tym urządzeniu jako aplikacja z dostępem offline.
              </p>
            </div>
          </div>
        </div>
      );
    }
    return null;
  }

  if (variant === 'card') {
    return (
      <>
        <div className="rounded-2xl border border-[#e5e5e5] bg-white p-5 dark:border-[#1c2d45] dark:bg-[#101c2d]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f0fa] text-[#0c3f80] dark:bg-[#172c47] dark:text-[#6ec1e4]">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
                  Zainstaluj na telefonie
                </h3>
                <p className="mt-1 text-sm text-[#4b4f58] dark:text-[#9cb1ca]">
                  Dodaj Rytm do ekranu głównego, aby uruchamiać go jak zwykły budzik i korzystać offline.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (isInstallable) {
                  void install();
                } else {
                  setShowGuide(true);
                }
              }}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#0c3f80] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#00337f] active:scale-[0.98] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
            >
              <Download className="h-4 w-4" />
              {isInstallable ? 'Zainstaluj teraz' : 'Jak zainstalować'}
            </button>
          </div>
        </div>

        {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
      </>
    );
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowGuide(true);
          }
        }}
        className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#d6dce4] bg-white px-3 py-2 text-xs font-medium text-[#0c3f80] transition-colors hover:bg-[#f0f4fa] dark:border-[#243955] dark:bg-[#101c2d] dark:text-[#e8eef6]"
      >
        <Download className="h-3.5 w-3.5" />
        Zainstaluj
      </button>

      {showGuide && <InstallGuideModal isIOS={isIOS} onClose={() => setShowGuide(false)} />}
    </>
  );
};

const InstallGuideModal: React.FC<{isIOS: boolean; onClose: () => void}> = ({isIOS, onClose}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-fade-up w-full max-w-md rounded-t-3xl border border-[#e5e5e5] bg-white p-6 dark:border-[#1c2d45] dark:bg-[#101c2d] sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#d6dce4] dark:bg-[#243955] sm:hidden" />
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-lg font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
            Dodaj Rytm do ekranu głównego
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#4b4f58] hover:bg-[#f0f4fa] dark:text-[#9cb1ca]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#3a3a3a] dark:text-[#c0d0e3]">
          <div className="rounded-2xl bg-[#f5f7fa] p-4 dark:bg-[#0a1320]">
            <p className="font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
              {isIOS ? 'iPhone / iPad (Safari)' : 'iPhone / iPad (Safari)'}
            </p>
            <ol className="mt-2 list-inside list-decimal space-y-1.5">
              <li>
                Stuknij ikonę <Share className="mx-0.5 inline h-3.5 w-3.5" /> <strong>Udostępnij</strong> na dolnym pasku Safari.
              </li>
              <li>Przewiń listę i wybierz <strong>Do ekranu początkowego</strong>.</li>
              <li>Potwierdź przyciskiem <strong>Dodaj</strong> w prawym górnym rogu.</li>
            </ol>
          </div>

          <div className="rounded-2xl bg-[#f5f7fa] p-4 dark:bg-[#0a1320]">
            <p className="font-semibold text-[#0c3f80] dark:text-[#e8eef6]">
              Android (Chrome)
            </p>
            <ol className="mt-2 list-inside list-decimal space-y-1.5">
              <li>Otwórz stronę w Chrome na telefonie.</li>
              <li>Stuknij menu <strong>⋮</strong> w prawym górnym rogu przeglądarki.</li>
              <li>Wybierz <strong>Zainstaluj aplikację</strong> lub <strong>Dodaj do ekranu głównego</strong>.</li>
            </ol>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0c3f80] text-sm font-medium text-white transition-colors hover:bg-[#00337f] dark:bg-[#6ec1e4] dark:text-[#0a1320]"
        >
          Rozumiem
        </button>
      </div>
    </div>
  );
};
