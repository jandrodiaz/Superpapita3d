import React, {useEffect, useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [gameFullscreen, setGameFullscreen] = useState(false);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as {type?: string; active?: boolean} | null;
      if (!data) return;
      if (data.type === 'papita-ios-fullscreen-hint') {
        setShowIOSGuide(true);
      } else if (data.type === 'papita-fs-state') {
        setGameFullscreen(!!data.active);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      {!dismissed && !gameFullscreen && (isInstallable || isIOS) && (
        <div className="fixed bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-md border-[3px] border-black bg-[#1b1740]/95 px-2.5 py-1.5 text-[#f7f4ea] shadow-[3px_3px_0_#000]">
          <img
            src="/pwa-192x192.png"
            alt="Super Papita"
            className="h-7 w-7 shrink-0 rounded border-2 border-black object-cover"
            referrerPolicy="no-referrer"
          />
          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="flex cursor-pointer items-center gap-1.5 rounded border-2 border-black bg-[#ffd36b] px-2.5 py-1 text-xs font-bold text-[#10102a] transition hover:brightness-105 active:translate-y-0.5"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Instalar app</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="flex cursor-pointer items-center gap-1.5 rounded border-2 border-black bg-[#ffd36b] px-2.5 py-1 text-xs font-bold text-[#10102a] transition hover:brightness-105 active:translate-y-0.5"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Pantalla completa iOS</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Cerrar aviso de instalación"
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border-2 border-black bg-[#f7f4ea] text-[#10102a] hover:bg-[#ffd36b]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-guide-title"
        >
          <div className="w-full max-w-sm rounded-lg border-4 border-black bg-[#1b1740] p-5 text-[#f7f4ea] shadow-[6px_6px_0_#000]">
            <div className="flex items-center gap-3">
              <img
                src="/apple-touch-icon.png"
                alt="Icono de Super Papita"
                className="h-14 w-14 shrink-0 rounded-lg border-[3px] border-black object-cover"
                referrerPolicy="no-referrer"
              />
              <div>
                <h2 id="ios-guide-title" className="text-lg font-bold leading-tight text-[#ffd36b]">
                  Pantalla completa en Safari (iOS)
                </h2>
                <p className="mt-0.5 text-xs text-[#d6d3eb]">
                  Abre el juego como app para ocultar todos los menús del navegador.
                </p>
              </div>
            </div>

            <ol className="mt-4 space-y-2.5 text-sm">
              <li className="flex items-start gap-2 rounded border-2 border-black bg-[#10102a] p-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-black bg-[#ffd36b] text-xs font-bold text-[#10102a]">
                  1
                </span>
                <span>
                  Pulsa el botón <strong className="text-[#ffd36b]">Compartir</strong>{' '}
                  <Share className="inline h-4 w-4 text-[#ffd36b]" /> en la barra de Safari.
                </span>
              </li>
              <li className="flex items-start gap-2 rounded border-2 border-black bg-[#10102a] p-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-black bg-[#ffd36b] text-xs font-bold text-[#10102a]">
                  2
                </span>
                <span>
                  Desliza y selecciona{' '}
                  <strong className="text-[#ffd36b]">Añadir a pantalla de inicio</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2 rounded border-2 border-black bg-[#10102a] p-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-black bg-[#ffd36b] text-xs font-bold text-[#10102a]">
                  3
                </span>
                <span>
                  Ábrelo desde el icono de <strong className="text-[#ffd36b]">Super Papita</strong> en tu escritorio sin barras ni menús.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full cursor-pointer rounded border-[3px] border-black bg-[#ffd36b] py-2 text-sm font-bold text-[#10102a] shadow-[3px_3px_0_#000] active:translate-y-0.5"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};
