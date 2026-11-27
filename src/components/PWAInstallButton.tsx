import React, {useState} from 'react';
import {Download, ExternalLink, Share, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({compact = false}) => {
  const {isInstallable, isInstalled, isIOS, isInIframe, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#F4F4F6] px-3.5 py-2 text-xs font-semibold text-[#0D0D0F] transition-colors hover:bg-white active:scale-[0.98] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" />
        <span>{compact ? 'Установить' : 'Установить на телефон'}</span>
      </button>
    );
  }

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#17171A] px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-[#202024] hover:text-white active:scale-[0.98] whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 text-zinc-400" />
        <span>{compact ? 'На экран' : 'Установить PWA'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#17171A] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-zinc-700 sm:hidden" />
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-lg font-semibold text-[#F4F4F6]">
                Установка на телефон
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Закрыть"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-400 hover:bg-[#202024] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isInIframe ? (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-300">
                <p>
                  Сейчас приложение открыто внутри встроенного окна предпросмотра — браузеры запрещают установку PWA из рамки.
                </p>
                <p className="text-zinc-400 text-xs">
                  Откройте дневник в отдельной вкладке браузера (на телефоне в Chrome или Safari), после чего кнопка «Установить» сработает сразу.
                </p>
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F4F4F6] text-sm font-semibold text-[#0D0D0F] transition-colors hover:bg-white"
                >
                  <span>Открыть в отдельной вкладке</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            ) : isIOS ? (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-300">
                <p>Чтобы дневник работал как отдельное приложение на iPhone или iPad:</p>
                <ol className="space-y-2.5 text-zinc-200">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-zinc-400 pt-0.5">01.</span>
                    <span>
                      Нажмите кнопку{' '}
                      <strong className="text-white inline-flex items-center gap-1">
                        Поделиться <Share className="h-3.5 w-3.5" />
                      </strong>{' '}
                      в нижней панели Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-zinc-400 pt-0.5">02.</span>
                    <span>
                      Прокрутите меню вниз и выберите{' '}
                      <strong className="text-white">«На экран «Домой»</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-zinc-400 pt-0.5">03.</span>
                    <span>
                      Нажмите <strong className="text-white">«Добавить»</strong> в правом верхнем углу.
                    </span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-zinc-300">
                <p>Чтобы добавить дневник на главный экран смартфона или ПК:</p>
                <ol className="space-y-2.5 text-zinc-200">
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-zinc-400 pt-0.5">01.</span>
                    <span>Откройте меню браузера (три точки в углу экрана).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-zinc-400 pt-0.5">02.</span>
                    <span>
                      Выберите <strong className="text-white">«Установить приложение»</strong> или{' '}
                      <strong className="text-white">«Добавить на гл. экран»</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 flex h-12 w-full items-center justify-center rounded-xl border border-white/12 bg-[#202024] text-sm font-medium text-zinc-200 transition-colors hover:bg-[#2A2A30]"
            >
              Закрыть
            </button>
          </div>
        </div>
      )}
    </>
  );
};
